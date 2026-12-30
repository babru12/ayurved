<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Services\EkartService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TrackingController extends Controller
{
    public function show(Request $request, EkartService $ekartService): Response
    {
        $query = trim((string) ($request->query('tracking_number')
            ?? $request->query('awb')
            ?? $request->query('order_number')
            ?? ''));

        $tracking = null;
        $pendingInfo = null;
        $error = null;

        if ($query !== '') {
            try {
                $result = $ekartService->trackShipment($query);
                if (($result['status'] ?? '') === 'success') {
                    $shipment = $result['shipment'] ?? null;
                    $tracking = [
                        'tracking_number' => $result['tracking_number'],
                        'waybill' => $result['waybill'] ?? null,
                        'order_number' => $result['order_number'] ?? null,
                        'shipment_status' => $result['shipment_status'],
                        'carrier_name' => $result['carrier_name'],
                        'delivery_partner_code' => $result['delivery_partner_code'],
                        'service_type' => $result['service_type'] ?? 'SURFACE',
                        'pickup_pincode' => $result['pickup_pincode'] ?? null,
                        'destination_pincode' => $result['destination_pincode'] ?? null,
                        'expected_delivery' => $result['expected_delivery'],
                        'is_cod' => (bool) ($result['is_cod'] ?? false),
                        'cod_amount' => (float) ($result['cod_amount'] ?? 0),
                        'public_tracking_url' => $result['public_tracking_url'] ?? null,
                        'ndr_details' => $result['ndr_details'] ?? null,
                        'last_synced_at' => $result['last_synced_at'] ?? null,
                        'is_sandbox' => (bool) ($result['is_sandbox'] ?? false),
                        'history' => $result['history'] ?? [],
                        'customer_city' => $shipment?->order?->shipping_city,
                        'customer_state' => $shipment?->order?->shipping_state,
                    ];
                } elseif (($result['status'] ?? '') === 'awaiting_dispatch') {
                    $pendingInfo = [
                        'order_number' => $result['order_number'] ?? $query,
                        'order_status' => $result['order_status'] ?? 'confirmed',
                        'message' => $result['message'] ?? 'Awaiting Ekart AWB dispatch.',
                    ];
                } else {
                    $error = $result['message'] ?? 'No shipment found for that tracking number or order reference.';
                }
            } catch (\Throwable $e) {
                $error = $e->getMessage();
            }
        }

        return Inertia::render('frontend/orders/TrackOrder', [
            'query' => $query,
            'tracking' => $tracking,
            'pendingInfo' => $pendingInfo,
            'error' => $error,
        ])->withViewData([
            'seo' => [
                'title' => 'Track Order',
                'description' => 'Track your tijocity45 order and live shipment delivery status using your order number or tracking ID.',
                'canonical' => route('track-order'),
                'robots' => $query !== '' ? 'noindex,nofollow' : 'index,follow',
            ],
        ]);
    }
}
