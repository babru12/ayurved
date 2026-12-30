<?php

namespace App\Services;

use App\Models\Address;
use App\Models\Cart;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\Delivery\DeliveryManager;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class OrderService
{
    public function __construct(
        private readonly CouponService $couponService,
        private readonly InventoryService $inventoryService,
        private readonly PaymentService $paymentService,
        private readonly EkartService $ekartService,
    ) {}

    public function createFromCart(User $user, array $input): Order
    {
        $idempotencyKey = filled($input['idempotency_key'] ?? null)
            ? trim((string) $input['idempotency_key'])
            : null;

        if ($idempotencyKey !== null) {
            $existing = Order::query()
                ->with(['items', 'shipment', 'payments'])
                ->where('idempotency_key', $idempotencyKey)
                ->first();

            if ($existing) {
                if ((int) $existing->user_id !== (int) $user->id) {
                    throw ValidationException::withMessages([
                        'cart' => 'Invalid checkout submission key. Please refresh and try again.',
                    ]);
                }

                return $existing;
            }
        }

        $cart = $user->cart()->with(['items.product', 'coupon'])->first();
        if (! $cart || $cart->items->isEmpty()) {
            throw ValidationException::withMessages([
                'cart' => 'Your cart is empty.',
            ]);
        }

        $activeItems = $cart->items->filter(fn ($item) => $item->product && $item->product->is_active);
        if ($activeItems->isEmpty()) {
            throw ValidationException::withMessages([
                'cart' => 'No active products remain in your cart.',
            ]);
        }

        $subtotal = round((float) $activeItems->sum(fn ($item) => (float) $item->product->price * $item->quantity), 2);
        $discount = $this->couponService->discount($cart);
        $shipping = StoreSetting::calculateShipping($subtotal);
        $total = round(max(0, $subtotal - $discount + $shipping), 2);
        $weightGrams = max(200, (int) $activeItems->sum(fn ($item) => max(100, (int) ($item->product->weight_grams ?: 250)) * $item->quantity));

        if (($input['payment_method'] ?? '') !== 'online') {
            throw ValidationException::withMessages([
                'payment_method' => 'Only online payment is available for checkout.',
            ]);
        }

        $serviceability = $this->ekartService->checkPincodeServiceability(
            $input['shipping_pincode'],
            false,
            [
                'invoice_amount' => $total,
                'weight_grams' => $weightGrams,
            ]
        );

        if (! ($serviceability['serviceable'] ?? false)) {
            throw ValidationException::withMessages([
                'shipping_pincode' => $serviceability['message'] ?? 'Delivery is not available for this PIN code.',
            ]);
        }

        try {
            $order = DB::transaction(function () use ($user, $cart, $activeItems, $input, $subtotal, $discount, $shipping, $total, $idempotencyKey) {
                $addressId = $input['address_id'] ?? null;
                if (! $addressId && ! empty($input['save_address'])) {
                    $makeDefault = ! $user->addresses()->exists();
                    $saved = $user->addresses()->create([
                        'label' => $input['address_label'] ?? 'Home',
                        'recipient_name' => $input['customer_name'],
                        'phone' => $input['customer_phone'],
                        'address_line_1' => $input['shipping_address_line_1'],
                        'address_line_2' => $input['shipping_address_line_2'] ?? null,
                        'city' => $input['shipping_city'],
                        'state' => $input['shipping_state'],
                        'postal_code' => $input['shipping_pincode'],
                        'country' => $input['shipping_country'] ?? 'India',
                        'is_default' => $makeDefault,
                    ]);
                    $addressId = $saved->id;
                } elseif ($addressId) {
                    $addressId = Address::query()->where('user_id', $user->id)->where('id', $addressId)->value('id');
                }

                $coupon = ($cart->coupon && $discount > 0) ? $cart->coupon : null;

                $order = Order::query()->create([
                    'order_number' => Order::generateOrderNumber(),
                    'idempotency_key' => $idempotencyKey,
                    'user_id' => $user->id,
                    'address_id' => $addressId,
                    'coupon_id' => $coupon?->id,
                    'customer_name' => trim($input['customer_name']),
                    'customer_email' => filled($input['customer_email'] ?? null) ? trim($input['customer_email']) : $user->email,
                    'customer_phone' => trim($input['customer_phone']),
                    'shipping_address_line_1' => trim($input['shipping_address_line_1']),
                    'shipping_address_line_2' => filled($input['shipping_address_line_2'] ?? null) ? trim($input['shipping_address_line_2']) : null,
                    'shipping_city' => trim($input['shipping_city']),
                    'shipping_state' => trim($input['shipping_state']),
                    'shipping_pincode' => trim($input['shipping_pincode']),
                    'shipping_country' => trim($input['shipping_country'] ?? 'India'),
                    'shipping_landmark' => filled($input['shipping_landmark'] ?? null) ? trim($input['shipping_landmark']) : null,
                    'coupon_code' => $coupon?->code,
                    'subtotal' => $subtotal,
                    'discount_amount' => $discount,
                    'shipping_charges' => $shipping,
                    'total_amount' => $total,
                    'payment_method' => 'online',
                    'payment_status' => 'pending',
                    'order_status' => 'pending',
                    'order_notes' => filled($input['order_notes'] ?? null) ? trim($input['order_notes']) : null,
                    'placed_at' => now(),
                    'confirmed_at' => null,
                ]);

                foreach ($activeItems as $item) {
                    $unitPrice = round((float) $item->product->price, 2);
                    $order->items()->create([
                        'product_id' => $item->product_id,
                        'product_name' => $item->product->name,
                        'sku' => $item->product->sku,
                        'product_image' => $item->product->image,
                        'weight_grams' => max(100, (int) ($item->product->weight_grams ?: 250)),
                        'unit_price' => $unitPrice,
                        'quantity' => (int) $item->quantity,
                        'total_price' => round($unitPrice * (int) $item->quantity, 2),
                    ]);
                }

                $this->inventoryService->deductForOrder($order);
                $this->paymentService->createPendingPayment($order, 'online', 'razorpay');

                if ($coupon) {
                    $coupon->increment('usage_count');
                }

                return $order->load('items', 'payments');
            });
        } catch (UniqueConstraintViolationException $e) {
            if ($idempotencyKey !== null) {
                $existing = Order::query()
                    ->with(['items', 'shipment', 'payments'])
                    ->where('idempotency_key', $idempotencyKey)
                    ->where('user_id', $user->id)
                    ->first();

                if ($existing) {
                    return $existing;
                }
            }

            throw $e;
        }

        return $order->fresh(['items', 'shipment', 'payments']);
    }

    public function completeOnlinePayment(Order $order, ?string $transactionId = null, array $payload = [], ?string $gateway = null): Order
    {
        if ($order->payment_status === 'paid' && in_array($order->order_status, ['confirmed', 'processing', 'shipped', 'in_transit', 'out_for_delivery', 'delivered'], true)) {
            return $order->fresh(['items', 'shipment', 'payments']);
        }

        $transitioned = DB::transaction(function () use ($order, $transactionId, $payload, $gateway): bool {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);
            if ($locked->payment_status === 'paid') {
                return false;
            }

            $this->paymentService->markPaid(
                $locked,
                $transactionId,
                $payload ?: ['verified' => true],
                $gateway
            );

            $locked->update([
                'order_status' => $locked->order_status === 'pending' ? 'confirmed' : $locked->order_status,
                'confirmed_at' => $locked->confirmed_at ?: now(),
            ]);

            if ($locked->user?->cart) {
                $this->clearCart($locked->user->cart);
            }

            return true;
        });

        $order = $order->fresh(['items', 'shipment', 'payments']);
        if ($transitioned) {
            $this->autoManifestIfEnabled($order);
        }

        return $order->fresh(['items', 'shipment', 'payments']);
    }

    public function failOnlinePayment(Order $order, string $reason = 'Payment cancelled', array $meta = []): Order
    {
        return DB::transaction(function () use ($order, $reason, $meta) {
            $locked = Order::query()->with(['items', 'latestPayment'])->lockForUpdate()->findOrFail($order->id);
            if ($locked->order_status === 'cancelled' || $locked->payment_status === 'paid') {
                return $locked;
            }

            if (($meta['skip_if_authorized'] ?? false) && (($locked->latestPayment?->payload['last_event'] ?? null) === 'payment.authorized')) {
                return $locked;
            }

            unset($meta['skip_if_authorized']);

            $this->paymentService->markFailed($locked, $reason, $meta);
            $locked->update([
                'order_status' => 'cancelled',
                'cancelled_at' => now(),
            ]);
            $this->releaseCouponUsage($locked);
            $this->inventoryService->restoreForOrder($locked);

            return $locked->fresh(['items', 'shipment', 'payments']);
        });
    }

    public function cancelOrder(Order $order, ?string $reason = null): Order
    {
        return DB::transaction(function () use ($order, $reason) {
            $locked = Order::query()->with(['items', 'shipment'])->lockForUpdate()->findOrFail($order->id);

            if ($locked->order_status === 'cancelled') {
                return $locked;
            }

            if ($locked->order_status === 'delivered') {
                throw new RuntimeException('Delivered orders cannot be cancelled.');
            }

            if ($locked->shipment && $locked->shipment->isCancellable()) {
                $this->ekartService->cancelShipment($locked->shipment, $reason);
            }

            $locked->update([
                'order_status' => 'cancelled',
                'cancelled_at' => now(),
            ]);

            $this->releaseCouponUsage($locked);
            $this->inventoryService->restoreForOrder($locked);

            return $locked->fresh(['items', 'shipment', 'payments']);
        });
    }

    private function releaseCouponUsage(Order $order): void
    {
        if ($order->coupon_id) {
            Coupon::query()
                ->where('id', $order->coupon_id)
                ->where('usage_count', '>', 0)
                ->decrement('usage_count');
        }
    }

    public function createShipmentForOrder(Order $order, ?string $partnerCode = null, ?string $serviceType = null): Shipment
    {
        return $this->ekartService->createShipment($order, $serviceType, $partnerCode);
    }

    private function autoManifestIfEnabled(Order $order): void
    {
        $config = StoreSetting::shippingConfig();
        if (! $config['auto_create_shipment']) {
            return;
        }

        if ($order->shipment && filled($order->shipment->tracking_number) && ! in_array($order->shipment->status, ['cancelled', 'failed'], true)) {
            return;
        }

        try {
            $partner = DeliveryManager::getDefaultPartner();
            $this->ekartService->createShipment($order, $config['default_service_type'], $partner->code);
        } catch (\Throwable $e) {
            Log::error('Ekart auto-manifest failed for order '.$order->order_number.': '.$e->getMessage());
        }
    }

    private function clearCart(Cart $cart): void
    {
        $cart->items()->delete();
        Cart::query()->whereKey($cart->id)->update(['coupon_id' => null]);
        $cart->coupon_id = null;
        $cart->unsetRelation('coupon');
    }
}
