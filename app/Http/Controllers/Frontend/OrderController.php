<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\OrderService;
use App\Services\RazorpayService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $orders = $request->user()
            ->orders()
            ->with(['items', 'shipment'])
            ->latest()
            ->get()
            ->map(fn (Order $order) => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'status' => $order->order_status,
                'payment_method' => $order->payment_method,
                'payment_status' => $order->payment_status,
                'total_amount' => (float) $order->total_amount,
                'items_count' => $order->items->sum('quantity'),
                'created_at' => $order->created_at?->format('d M Y, h:i A'),
                'tracking_number' => $order->shipment?->tracking_number,
                'shipment_status' => $order->shipment?->status,
                'carrier_name' => $order->shipment?->carrier_name,
            ]);

        return Inertia::render('frontend/orders/OrderList', [
            'orders' => $orders,
        ]);
    }

    public function show(Request $request, Order $order): Response
    {
        abort_unless((int) $order->user_id === (int) $request->user()->id, 404);
        $order->load(['items', 'shipment', 'payments', 'latestPayment']);

        return Inertia::render('frontend/orders/OrderDetails', [
            'order' => $this->serializeOrder($order),
        ]);
    }

    public function confirmation(Request $request, Order $order): Response
    {
        abort_unless((int) $order->user_id === (int) $request->user()->id, 404);
        $order->load(['items', 'shipment', 'payments', 'latestPayment']);

        return Inertia::render('frontend/orders/OrderConfirmation', [
            'order' => $this->serializeOrder($order),
        ]);
    }

    public function cancel(Request $request, Order $order, OrderService $orderService): RedirectResponse
    {
        abort_unless((int) $order->user_id === (int) $request->user()->id, 404);

        if (in_array($order->order_status, ['in_transit', 'out_for_delivery', 'delivered', 'rto_initiated'], true)) {
            return back()->with('error', 'Orders already in transit or delivered cannot be cancelled online.');
        }

        try {
            $orderService->cancelOrder($order, 'Cancelled by customer.');

            return back()->with('success', "Order {$order->order_number} has been cancelled.");
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    private function serializeOrder(Order $order): array
    {
        $shipment = $order->shipment;

        return [
            'id' => $order->id,
            'order_number' => $order->order_number,
            'order_status' => $order->order_status,
            'payment_method' => $order->payment_method,
            'payment_status' => $order->payment_status,
            'payment_reference' => $order->payment_reference,
            'payment_state' => RazorpayService::describeOrderPayment($order),
            'customer_name' => $order->customer_name,
            'customer_email' => $order->customer_email,
            'customer_phone' => $order->customer_phone,
            'shipping_address_line_1' => $order->shipping_address_line_1,
            'shipping_address_line_2' => $order->shipping_address_line_2,
            'shipping_city' => $order->shipping_city,
            'shipping_state' => $order->shipping_state,
            'shipping_pincode' => $order->shipping_pincode,
            'shipping_landmark' => $order->shipping_landmark,
            'coupon_code' => $order->coupon_code,
            'subtotal' => (float) $order->subtotal,
            'discount_amount' => (float) $order->discount_amount,
            'shipping_charges' => (float) $order->shipping_charges,
            'total_amount' => (float) $order->total_amount,
            'order_notes' => $order->order_notes,
            'created_at' => $order->created_at?->format('d M Y, h:i A'),
            'can_cancel' => in_array($order->order_status, ['pending', 'confirmed', 'processing', 'shipped'], true)
                && (! $shipment || ! in_array($shipment->status, ['in_transit', 'out_for_delivery', 'delivered', 'rto_initiated'], true)),
            'items' => $order->items->map(fn ($item) => [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'product_name' => $item->product_name,
                'sku' => $item->sku,
                'product_image' => $this->imageUrl($item->product_image),
                'unit_price' => (float) $item->unit_price,
                'quantity' => $item->quantity,
                'total_price' => (float) $item->total_price,
            ]),
            'shipment' => $shipment ? [
                'id' => $shipment->id,
                'tracking_number' => $shipment->tracking_number,
                'waybill' => $shipment->waybill,
                'carrier_name' => $shipment->carrier_name,
                'delivery_partner_code' => $shipment->delivery_partner_code,
                'service_type' => strtoupper((string) $shipment->service_type),
                'status' => $shipment->status,
                'pickup_pincode' => $shipment->pickup_pincode,
                'destination_pincode' => $shipment->destination_pincode,
                'expected_delivery' => $shipment->expected_delivery_date?->format('D, d M Y'),
                'public_tracking_url' => $shipment->public_tracking_url,
                'tracking_history' => array_values(array_reverse($shipment->tracking_history ?? [])),
                'last_error' => $shipment->last_error,
            ] : null,
        ];
    }

    private function imageUrl(?string $path): ?string
    {
        if (! filled($path)) {
            return null;
        }
        $host = parse_url($path, PHP_URL_HOST);
        $urlPath = parse_url($path, PHP_URL_PATH) ?: $path;
        if ($host && ! in_array($host, ['localhost', '127.0.0.1', '::1'], true)) {
            return $path;
        }

        return str_starts_with($urlPath, '/storage/') ? $urlPath : ($host ? $path : '/storage/'.ltrim($urlPath, '/'));
    }
}
