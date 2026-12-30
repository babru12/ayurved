<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Http\Requests\CheckoutRequest;
use App\Models\Order;
use App\Models\StoreSetting;
use App\Services\CartService;
use App\Services\CouponService;
use App\Services\EkartService;
use App\Services\OrderService;
use App\Services\RazorpayService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CheckoutController extends Controller
{
    public function index(
        Request $request,
        CartService $cartService,
        CouponService $couponService,
        EkartService $ekartService
    ): Response|RedirectResponse {
        $user = $request->user();
        $cartService->addPendingItem($request, $user);

        $cart = $user->cart()->with(['items.product', 'coupon'])->first();
        $activeItems = $cart?->items->filter(fn ($item) => $item->product && $item->product->is_active) ?? collect();
        if ($activeItems->isEmpty()) {
            return redirect()->route('cart.index')->with('error', 'Your cart is empty.');
        }

        $addresses = $user->addresses()->orderByDesc('is_default')->latest()->get();
        $defaultAddress = $addresses->first();

        $subtotal = round((float) $activeItems->sum(fn ($item) => (float) $item->product->price * $item->quantity), 2);
        $discount = $cart ? $couponService->discount($cart) : 0.0;
        $shippingFee = StoreSetting::calculateShipping($subtotal);
        $total = round(max(0, $subtotal - $discount + $shippingFee), 2);
        $weightGrams = max(200, (int) $activeItems->sum(fn ($item) => max(100, (int) ($item->product->weight_grams ?: 250)) * $item->quantity));

        $initialServiceability = null;
        if ($defaultAddress && preg_match('/^[1-9][0-9]{5}$/', (string) $defaultAddress->postal_code)) {
            $initialServiceability = $ekartService->checkPincodeServiceability(
                $defaultAddress->postal_code,
                false,
                ['invoice_amount' => $total, 'weight_grams' => $weightGrams]
            );
        }

        return Inertia::render('frontend/checkout/Checkout', [
            'addresses' => $addresses,
            'defaultAddress' => $defaultAddress,
            'shippingConfig' => StoreSetting::shippingConfig(),
            'summary' => [
                'subtotal' => $subtotal,
                'discount' => $discount,
                'shipping' => $shippingFee,
                'total' => $total,
                'weight_grams' => $weightGrams,
            ],
            'initialServiceability' => $initialServiceability,
        ]);
    }

    public function store(CheckoutRequest $request, OrderService $orderService): RedirectResponse
    {
        $order = $orderService->createFromCart($request->user(), $request->validated());

        if ($order->payment_method === 'online' && $order->payment_status !== 'paid') {
            if ($order->order_status === 'cancelled') {
                return redirect()->route('account.orders.show', $order)
                    ->with('error', 'This order was cancelled. Place a new order to retry.');
            }

            return redirect()->route('checkout.payment', $order);
        }

        return redirect()->route('orders.confirmation', $order)
            ->with('success', "Order {$order->order_number} confirmed.");
    }

    public function payment(Request $request, Order $order): Response|RedirectResponse
    {
        abort_unless((int) $order->user_id === (int) $request->user()->id, 404);

        if ($order->payment_status === 'paid') {
            return redirect()->route('orders.confirmation', $order);
        }

        if ($order->order_status === 'cancelled') {
            return redirect()->route('account.orders.show', $order)
                ->with('error', 'This order was cancelled.');
        }

        $order->load(['items', 'latestPayment']);

        return Inertia::render('frontend/checkout/Payment', [
            'order' => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'customer_name' => $order->customer_name,
                'customer_email' => $order->customer_email,
                'customer_phone' => $order->customer_phone,
                'shipping_pincode' => $order->shipping_pincode,
                'subtotal' => (float) $order->subtotal,
                'discount_amount' => (float) $order->discount_amount,
                'shipping_charges' => (float) $order->shipping_charges,
                'total_amount' => (float) $order->total_amount,
                'items_count' => $order->items->sum('quantity'),
            ],
            'razorpayKeyId' => config('services.razorpay.key_id'),
            'paymentState' => RazorpayService::describeOrderPayment($order),
        ]);
    }

    public function confirmPayment(Request $request, Order $order, OrderService $orderService): RedirectResponse
    {
        abort_unless((int) $order->user_id === (int) $request->user()->id, 404);

        $validated = $request->validate([
            'action' => ['required', 'in:fail'],
        ]);

        if ($order->payment_status === 'paid') {
            return redirect()->route('orders.confirmation', $order);
        }

        $orderService->failOnlinePayment($order, 'Payment declined or cancelled by customer.');

        return redirect()->route('checkout.index')
            ->with('error', 'Payment was cancelled. Your items are still in your cart.');
    }
}
