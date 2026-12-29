<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\Address;
use App\Models\Cart;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Services\OrderService;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class CheckoutController extends Controller
{
    public function show(Request $request): Response|RedirectResponse
    {
        $cart = $request->user()->cart()->with('items.product', 'coupon')->first();
        if (! $cart || $cart->items->filter(fn ($item) => $item->product && $item->product->is_active)->isEmpty()) {
            return redirect()->route('cart.index')->with('error', 'Add an available product before checkout.');
        }

        return $this->checkoutPage($request, $cart);
    }

    public function createPaymentOrder(Request $request, OrderService $orders): Response
    {
        $validated = $request->validate(['address_id' => ['required', 'integer']]);
        $address = $request->user()->addresses()->find($validated['address_id']);
        if (! $address) {
            throw ValidationException::withMessages(['address_id' => 'Choose one of your saved delivery addresses.']);
        }

        $keyId = config('services.razorpay.key_id');
        $keySecret = config('services.razorpay.key_secret');
        if (blank($keyId) || blank($keySecret)) {
            throw ValidationException::withMessages(['payment' => 'Online payment is not configured yet. Please contact the store.']);
        }

        $cart = $request->user()->cart()->with('items.product', 'coupon')->first();
        if (! $cart || $cart->items->isEmpty()) {
            throw ValidationException::withMessages(['payment' => 'Your cart is empty.']);
        }

        foreach ($cart->items as $item) {
            if (! $item->product || ! $item->product->is_active) {
                $productName = $item->product?->name ?? 'A product';
                throw ValidationException::withMessages(['payment' => "{$productName} is currently inactive. Remove it from your cart or ask the store administrator to activate it."]);
            }
            if ($item->quantity > $item->product->stock) {
                $available = (int) $item->product->stock;
                throw ValidationException::withMessages(['payment' => "Only {$available} of {$item->product->name} are currently in stock. Update the quantity in your cart."]);
            }
        }

        $totals = $orders->totals($cart);
        if ($totals['total'] <= 0) {
            throw ValidationException::withMessages(['payment' => 'The order total must be greater than zero.']);
        }

        $coupon = $cart->coupon;
        if ($coupon && $totals['discount'] > 0) {
            if ($coupon->usage_limit !== null && $coupon->usage_count >= $coupon->usage_limit) {
                throw ValidationException::withMessages(['payment' => 'This coupon has reached its total usage limit. Remove it from your cart and try again.']);
            }
            $customerUses = Order::query()
                ->where('user_id', $request->user()->id)
                ->where('coupon_id', $coupon->id)
                ->where('payment_status', 'paid')
                ->count();
            if ($customerUses >= $coupon->per_user_limit) {
                throw ValidationException::withMessages(['payment' => 'You have already used this coupon the maximum number of times.']);
            }
        } else {
            $coupon = null;
        }

        $orderNumber = 'TJC-'.now()->format('ymd').'-'.Str::upper(Str::random(8));
        $receipt = Str::lower(Str::random(30));
        try {
            $gatewayOrder = Http::withBasicAuth($keyId, $keySecret)
                ->acceptJson()
                ->asJson()
                ->timeout(20)
                ->post('https://api.razorpay.com/v1/orders', [
                    'amount' => (int) round($totals['total'] * 100),
                    'currency' => 'INR',
                    'receipt' => $receipt,
                    'notes' => ['store_order_number' => $orderNumber],
                ])
                ->throw()
                ->json();
        } catch (Throwable $exception) {
            report($exception);
            throw ValidationException::withMessages(['payment' => 'Razorpay could not start the payment. Please try again in a moment.']);
        }

        try {
            $order = DB::transaction(function () use ($request, $cart, $address, $coupon, $totals, $gatewayOrder, $orderNumber): Order {
                $order = Order::create([
                    'user_id' => $request->user()->id,
                    'number' => $orderNumber,
                    'status' => 'pending',
                    'payment_status' => 'pending',
                    'payment_method' => 'razorpay',
                    'coupon_id' => $coupon?->id,
                    'coupon_code' => $coupon?->code,
                    'razorpay_order_id' => $gatewayOrder['id'],
                    ...$totals,
                    'recipient_name' => $address->recipient_name,
                    'phone' => $address->phone,
                    'address_line_1' => $address->address_line_1,
                    'address_line_2' => $address->address_line_2,
                    'city' => $address->city,
                    'state' => $address->state,
                    'postal_code' => $address->postal_code,
                    'country' => $address->country,
                ]);

                foreach ($cart->items as $item) {
                    $order->items()->create([
                        'product_id' => $item->product->id,
                        'product_name' => $item->product->name,
                        'sku' => $item->product->sku,
                        'unit_price' => $item->product->price,
                        'quantity' => $item->quantity,
                        'line_total' => round((float) $item->product->price * $item->quantity, 2),
                    ]);
                }

                return $order;
            });
        } catch (QueryException $exception) {
            report($exception);
            throw ValidationException::withMessages(['payment' => 'We could not save your order. Please try again.']);
        }

        return $this->checkoutPage($request, $cart->fresh(['items.product', 'coupon']), [
            'key' => $keyId,
            'order_id' => $gatewayOrder['id'],
            'local_order_id' => $order->id,
            'amount' => (int) $gatewayOrder['amount'],
            'currency' => $gatewayOrder['currency'],
            'name' => config('app.name', 'Tijocity'),
            'customer_name' => $request->user()->name,
            'customer_email' => $request->user()->email,
            'customer_phone' => $address->phone,
            'description' => 'Order '.$order->number,
        ]);
    }

    public function verifyPayment(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'local_order_id' => ['required', 'integer'],
            'razorpay_order_id' => ['required', 'string', 'max:100'],
            'razorpay_payment_id' => ['required', 'string', 'max:100'],
            'razorpay_signature' => ['required', 'string', 'size:64'],
        ]);

        $order = $request->user()->orders()->with('items')->findOrFail($data['local_order_id']);
        if ($order->payment_status === 'paid') {
            return redirect()->route('account.orders')->with('success', 'Your payment is confirmed.');
        }
        if ($order->razorpay_order_id !== $data['razorpay_order_id']) {
            throw ValidationException::withMessages(['payment' => 'The payment does not match this order.']);
        }

        $expectedSignature = hash_hmac(
            'sha256',
            $order->razorpay_order_id.'|'.$data['razorpay_payment_id'],
            (string) config('services.razorpay.key_secret'),
        );
        if (! hash_equals($expectedSignature, $data['razorpay_signature'])) {
            throw ValidationException::withMessages(['payment' => 'Razorpay payment verification failed. Please contact customer care before retrying.']);
        }

        try {
            $payment = Http::withBasicAuth(config('services.razorpay.key_id'), config('services.razorpay.key_secret'))
                ->acceptJson()->timeout(20)
                ->get('https://api.razorpay.com/v1/payments/'.$data['razorpay_payment_id'])
                ->throw()->json();

            if (($payment['order_id'] ?? null) !== $order->razorpay_order_id
                || (int) ($payment['amount'] ?? 0) !== (int) round((float) $order->total * 100)
                || ($payment['currency'] ?? null) !== 'INR') {
                throw ValidationException::withMessages(['payment' => 'The payment details do not match the order amount.']);
            }

            if (($payment['status'] ?? null) === 'authorized') {
                $payment = Http::withBasicAuth(config('services.razorpay.key_id'), config('services.razorpay.key_secret'))
                    ->acceptJson()->asJson()->timeout(20)
                    ->post('https://api.razorpay.com/v1/payments/'.$data['razorpay_payment_id'].'/capture', [
                        'amount' => (int) round((float) $order->total * 100),
                        'currency' => 'INR',
                    ])->throw()->json();
            }
            if (($payment['status'] ?? null) !== 'captured') {
                throw ValidationException::withMessages(['payment' => 'Razorpay has not confirmed the payment yet. Please refresh your orders shortly.']);
            }
        } catch (ValidationException $exception) {
            throw $exception;
        } catch (Throwable $exception) {
            report($exception);
            throw ValidationException::withMessages(['payment' => 'We could not confirm the payment with Razorpay. Please contact customer care before retrying.']);
        }

        DB::transaction(function () use ($order, $data): void {
            $lockedOrder = Order::query()->with('items')->lockForUpdate()->findOrFail($order->id);
            if ($lockedOrder->payment_status === 'paid') {
                return;
            }

            $stockAvailable = true;
            foreach ($lockedOrder->items as $item) {
                $product = $item->product_id ? Product::query()->lockForUpdate()->find($item->product_id) : null;
                if (! $product || $product->stock < $item->quantity) {
                    $stockAvailable = false;
                    break;
                }
            }

            if ($stockAvailable) {
                foreach ($lockedOrder->items as $item) {
                    Product::query()->whereKey($item->product_id)->decrement('stock', $item->quantity);
                }
            }

            $lockedOrder->update([
                'payment_status' => 'paid',
                'status' => $stockAvailable ? 'confirmed' : 'review_required',
                'razorpay_payment_id' => $data['razorpay_payment_id'],
                'paid_at' => now(),
            ]);

            if ($lockedOrder->coupon_id) {
                Coupon::query()->whereKey($lockedOrder->coupon_id)->lockForUpdate()->increment('usage_count');
            }

            if ($stockAvailable) {
                $lockedOrder->user->cart?->items()->delete();
                $lockedOrder->user->cart?->update(['coupon_id' => null]);
            }
        });

        return redirect()->route('account.orders')->with('success', 'Payment received. Your order is confirmed.');
    }

    private function checkoutPage(Request $request, Cart $cart, ?array $razorpayPayment = null): Response
    {
        $addresses = $request->user()->addresses()->latest()->get();

        return Inertia::render('frontend/checkout/Checkout', [
            'addresses' => $addresses,
            'defaultAddressId' => $addresses->firstWhere('is_default', true)?->id ?? $addresses->first()?->id,
            'razorpayKeyConfigured' => filled(config('services.razorpay.key_id')) && filled(config('services.razorpay.key_secret')),
            'razorpayPayment' => $razorpayPayment,
        ]);
    }
}
