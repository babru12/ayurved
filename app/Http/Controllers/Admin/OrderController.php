<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DeliveryPartner;
use App\Models\Order;
use App\Models\StoreSetting;
use App\Services\Delivery\DeliveryManager;
use App\Services\Delivery\EkartDeliveryService;
use App\Services\EkartService;
use App\Services\OrderService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $status = trim((string) $request->query('status', 'all'));
        $search = trim((string) $request->query('search', ''));

        $query = Order::query()
            ->with(['items', 'shipment', 'user'])
            ->latest();

        if ($status !== '' && $status !== 'all') {
            $query->where('order_status', $status);
        }

        if ($search !== '') {
            $term = "%{$search}%";
            $query->where(function ($q) use ($term) {
                $q->where('order_number', 'like', $term)
                    ->orWhere('customer_name', 'like', $term)
                    ->orWhere('customer_phone', 'like', $term)
                    ->orWhere('shipping_city', 'like', $term)
                    ->orWhere('shipping_pincode', 'like', $term)
                    ->orWhereHas('shipment', fn ($sq) => $sq->where('tracking_number', 'like', $term));
            });
        }

        $orders = $query->get()->map(fn (Order $order) => [
            'id' => $order->id,
            'order_number' => $order->order_number,
            'customer_name' => $order->customer_name,
            'customer_phone' => $order->customer_phone,
            'shipping_city' => $order->shipping_city,
            'shipping_state' => $order->shipping_state,
            'shipping_pincode' => $order->shipping_pincode,
            'payment_method' => $order->payment_method,
            'payment_status' => $order->payment_status,
            'order_status' => $order->order_status,
            'total_amount' => (float) $order->total_amount,
            'items_count' => $order->items->sum('quantity'),
            'created_at' => $order->created_at?->format('d M Y, h:i A'),
            'shipment' => $order->shipment ? [
                'tracking_number' => $order->shipment->tracking_number,
                'status' => $order->shipment->status,
                'carrier_name' => $order->shipment->carrier_name,
                'delivery_partner_code' => $order->shipment->delivery_partner_code,
                'last_error' => $order->shipment->last_error,
            ] : null,
        ]);

        $counts = [
            'all' => Order::count(),
            'pending' => Order::where('order_status', 'pending')->count(),
            'confirmed' => Order::where('order_status', 'confirmed')->count(),
            'processing' => Order::where('order_status', 'processing')->count(),
            'shipped' => Order::where('order_status', 'shipped')->count(),
            'in_transit' => Order::where('order_status', 'in_transit')->count(),
            'out_for_delivery' => Order::where('order_status', 'out_for_delivery')->count(),
            'delivered' => Order::where('order_status', 'delivered')->count(),
            'cancelled' => Order::where('order_status', 'cancelled')->count(),
        ];

        return Inertia::render('admin/orders/OrderList', [
            'orders' => $orders,
            'counts' => $counts,
            'filters' => [
                'status' => $status ?: 'all',
                'search' => $search,
            ],
        ]);
    }

    public function show(Order $order): Response
    {
        $order->load(['items.product', 'shipment', 'payments', 'user']);

        $activePartners = DeliveryPartner::query()
            ->where('is_active', true)
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->get()
            ->map(fn (DeliveryPartner $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'code' => $p->code,
                'is_default' => $p->is_default,
                'is_sandbox' => $p->is_sandbox,
                'default_service_type' => $p->default_service_type,
                'pickup_pincode' => $p->pickup_pincode,
            ]);

        $shipment = $order->shipment;
        $partnerIsSandbox = $shipment
            ? (bool) DeliveryManager::getPartner($shipment->delivery_partner_code)->is_sandbox
            : (bool) DeliveryManager::getDefaultPartner()->is_sandbox;

        return Inertia::render('admin/orders/OrderDetails', [
            'order' => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'order_status' => $order->order_status,
                'payment_method' => $order->payment_method,
                'payment_status' => $order->payment_status,
                'payment_reference' => $order->payment_reference,
                'customer_name' => $order->customer_name,
                'customer_email' => $order->customer_email,
                'customer_phone' => $order->customer_phone,
                'is_registered_user' => (bool) $order->user,
                'shipping_address_line_1' => $order->shipping_address_line_1,
                'shipping_address_line_2' => $order->shipping_address_line_2,
                'shipping_city' => $order->shipping_city,
                'shipping_state' => $order->shipping_state,
                'shipping_pincode' => $order->shipping_pincode,
                'shipping_country' => $order->shipping_country,
                'shipping_landmark' => $order->shipping_landmark,
                'coupon_code' => $order->coupon_code,
                'subtotal' => (float) $order->subtotal,
                'discount_amount' => (float) $order->discount_amount,
                'shipping_charges' => (float) $order->shipping_charges,
                'total_amount' => (float) $order->total_amount,
                'order_notes' => $order->order_notes,
                'created_at' => $order->created_at?->format('d M Y, h:i A'),
                'items' => $order->items->map(fn ($item) => [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'product_name' => $item->product_name,
                    'sku' => $item->sku,
                    'weight_grams' => $item->weight_grams,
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
                    'pickup_pincode' => $shipment->pickup_pincode,
                    'destination_pincode' => $shipment->destination_pincode,
                    'package_weight_kg' => (float) $shipment->package_weight_kg,
                    'dimensions' => "{$shipment->length_cm} x {$shipment->width_cm} x {$shipment->height_cm} cm",
                    'is_cod' => $shipment->is_cod,
                    'cod_amount' => (float) $shipment->cod_amount,
                    'status' => $shipment->status,
                    'is_cancellable' => $shipment->isCancellable(),
                    'is_sandbox' => $partnerIsSandbox,
                    'expected_delivery' => $shipment->expected_delivery_date?->format('d M, Y'),
                    'dispatched_at' => $shipment->dispatched_at?->format('d M Y, h:i A'),
                    'last_synced_at' => $shipment->last_synced_at?->format('d M Y, h:i A'),
                    'public_tracking_url' => $shipment->public_tracking_url,
                    'tracking_history' => array_values(array_reverse($shipment->tracking_history ?? [])),
                    'ndr_details' => $shipment->ndr_details,
                    'last_error' => $shipment->last_error,
                ] : null,
            ],
            'activePartners' => $activePartners,
            'shippingConfig' => StoreSetting::shippingConfig(),
        ]);
    }

    public function createShipment(Request $request, Order $order, EkartService $ekartService): RedirectResponse
    {
        $validated = $request->validate([
            'partner_code' => ['nullable', 'string', 'max:60'],
            'service_type' => ['nullable', 'in:SURFACE,EXPRESS,surface,express'],
        ]);

        if ($order->order_status === 'cancelled') {
            return back()->with('error', 'Cannot create a shipment for a cancelled order.');
        }

        try {
            $shipment = $ekartService->createShipment(
                $order,
                $validated['service_type'] ?? null,
                $validated['partner_code'] ?? null
            );

            return back()->with('success', "Shipment dispatched via {$shipment->carrier_name}. Tracking AWB: {$shipment->tracking_number}");
        } catch (\Throwable $e) {
            return back()->with('error', 'Shipment booking failed: '.$e->getMessage());
        }
    }

    public function syncTracking(Order $order, EkartService $ekartService): RedirectResponse
    {
        if (! $order->shipment || blank($order->shipment->tracking_number)) {
            return back()->with('error', 'No active shipment found for this order.');
        }

        try {
            $result = $ekartService->trackShipment($order->shipment);
            if (($result['status'] ?? '') === 'success') {
                return back()->with('success', 'Tracking synced. Current status: '.str_replace('_', ' ', ucfirst($result['shipment_status'])));
            }

            return back()->with('error', $result['message'] ?? 'Unable to sync tracking status.');
        } catch (\Throwable $e) {
            return back()->with('error', 'Tracking sync failed: '.$e->getMessage());
        }
    }

    public function advanceSandbox(Order $order): RedirectResponse
    {
        $shipment = $order->shipment;
        if (! $shipment) {
            return back()->with('error', 'No shipment created yet.');
        }

        $partner = DeliveryManager::getPartner($shipment->delivery_partner_code);
        $service = DeliveryManager::getService($partner);
        if (! $service instanceof EkartDeliveryService) {
            return back()->with('error', 'Sandbox milestone progression is supported on Ekart sandbox shipments.');
        }

        try {
            $updated = $service->advanceSandboxMilestone($shipment);

            return back()->with('success', 'Shipment moved to: '.str_replace('_', ' ', ucfirst($updated->status)));
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function cancelShipment(Request $request, Order $order, OrderService $orderService): RedirectResponse
    {
        $shipment = $order->shipment;
        if (! $shipment) {
            return back()->with('error', 'No shipment found for this order.');
        }

        try {
            $trackingNumber = $shipment->tracking_number;
            $orderService->cancelOrder($order, $request->input('reason', 'Cancelled by admin'));

            return back()->with('success', "Shipment {$trackingNumber} and order cancelled.");
        } catch (\Throwable $e) {
            return back()->with('error', 'Cancellation failed: '.$e->getMessage());
        }
    }

    public function shippingLabel(Request $request, Order $order, EkartService $ekartService): View|HttpResponse|RedirectResponse
    {
        $order->load(['items', 'shipment']);
        if (! $order->shipment || blank($order->shipment->tracking_number)) {
            return back()->with('error', 'Shipment has not been created for this order yet.');
        }

        if ($request->boolean('pdf')) {
            $label = $ekartService->getShippingLabel($order->shipment);
            if ($label && ($label['type'] ?? '') === 'pdf') {
                return response($label['content'], 200, [
                    'Content-Type' => 'application/pdf',
                    'Content-Disposition' => 'inline; filename="'.$label['filename'].'"',
                ]);
            }
            if ($label && ($label['type'] ?? '') === 'url') {
                return redirect()->away($label['url']);
            }
        }

        $partner = DeliveryManager::getPartner($order->shipment->delivery_partner_code);

        return view('admin.shipping_label', [
            'order' => $order,
            'shipment' => $order->shipment,
            'partner' => $partner,
            'merchantName' => $partner->pickup_name ?: 'AyurVeda Central Dispatch',
            'pickupAddress' => $partner->pickup_address ?: 'Krisna tower, Bhubaneswar, Odisha',
            'pickupPincode' => $order->shipment->pickup_pincode ?: $partner->pickup_pincode,
        ]);
    }

    public function updateStatus(Request $request, Order $order, OrderService $orderService): RedirectResponse
    {
        $validated = $request->validate([
            'order_status' => ['required', 'in:pending,confirmed,processing,shipped,in_transit,out_for_delivery,delivered,rto_initiated,cancelled'],
            'payment_status' => ['required', 'in:pending,paid,failed,refunded'],
        ]);

        if ($validated['order_status'] === 'cancelled' && $order->order_status !== 'cancelled') {
            try {
                $orderService->cancelOrder($order, 'Cancelled from admin order panel.');
            } catch (\Throwable $e) {
                return back()->with('error', $e->getMessage());
            }
        } else {
            $updates = [
                'order_status' => $validated['order_status'],
                'payment_status' => $validated['payment_status'],
            ];
            if ($validated['order_status'] === 'confirmed' && ! $order->confirmed_at) {
                $updates['confirmed_at'] = now();
            }
            if ($validated['order_status'] === 'shipped' && ! $order->shipped_at) {
                $updates['shipped_at'] = now();
            }
            if ($validated['order_status'] === 'delivered' && ! $order->delivered_at) {
                $updates['delivered_at'] = now();
            }
            $order->update($updates);
        }

        if ($validated['payment_status'] === 'paid') {
            $order->payments()->where('status', 'pending')->update([
                'status' => 'paid',
                'paid_at' => now(),
            ]);
        }

        return back()->with('success', 'Order status updated.');
    }
}
