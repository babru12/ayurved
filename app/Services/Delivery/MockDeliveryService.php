<?php

namespace App\Services\Delivery;

use App\Models\DeliveryPartner;
use App\Models\Order;
use App\Models\Shipment;
use Illuminate\Support\Str;
use RuntimeException;

class MockDeliveryService implements DeliveryPartnerInterface
{
    protected DeliveryPartner $partner;

    public function __construct(DeliveryPartner $partner)
    {
        $this->partner = $partner;
    }

    public function checkPincodeServiceability(string $pincode, bool $isCod = false, array $package = []): array
    {
        $pincode = trim($pincode);
        if (! preg_match('/^[1-9][0-9]{5}$/', $pincode)) {
            return [
                'serviceable' => false,
                'pincode' => $pincode,
                'cod_available' => false,
                'carrier' => $this->partner->name ?: 'Internal Express',
                'sandbox' => true,
                'message' => 'Please enter a valid 6-digit Indian PIN code.',
            ];
        }

        $expected = now()->addWeekdays(3)->format('D, d M Y');

        return [
            'serviceable' => true,
            'pincode' => $pincode,
            'cod_available' => true,
            'max_cod_amount' => 49999.0,
            'sla_days' => 3,
            'tat_min' => 2,
            'tat_max' => 3,
            'expected_delivery' => $expected,
            'estimated_freight' => 49.0,
            'service_type' => strtoupper((string) ($package['service_type'] ?? 'SURFACE')),
            'carrier' => $this->partner->name ?: 'Internal Express',
            'hub' => 'Internal Dispatch Hub',
            'sandbox' => true,
            'message' => "Internal Express delivers to {$pincode}. Estimated delivery: {$expected}.",
        ];
    }

    public function createShipment(Order $order, ?string $serviceType = null): Shipment
    {
        $order->loadMissing('items', 'shipment');

        $existing = $order->shipment;
        if ($existing && filled($existing->tracking_number) && ! in_array($existing->status, ['cancelled', 'failed'], true)) {
            return $existing;
        }

        $trackingId = 'INT'.now()->format('ymd').strtoupper(Str::random(6));
        $isCod = strtolower((string) $order->payment_method) === 'cod';
        $weightGrams = max(200, (int) $order->items->sum(fn ($item) => max(100, (int) ($item->weight_grams ?: 250)) * $item->quantity));

        $shipment = Shipment::query()->updateOrCreate(
            ['order_id' => $order->id],
            [
                'delivery_partner_id' => $this->partner->id,
                'delivery_partner_code' => $this->partner->code ?: 'mock',
                'carrier_name' => $this->partner->name ?: 'Internal Express',
                'tracking_number' => $trackingId,
                'waybill' => $trackingId,
                'client_id' => $this->partner->client_id ?: 'INTERNAL_FLEET',
                'service_type' => strtolower((string) ($serviceType ?: 'surface')),
                'pickup_pincode' => $this->partner->pickup_pincode ?: '751012',
                'destination_pincode' => $order->shipping_pincode,
                'package_weight_kg' => round($weightGrams / 1000, 3),
                'is_cod' => $isCod,
                'cod_amount' => $isCod ? round((float) $order->total_amount, 2) : 0,
                'status' => 'manifested',
                'expected_delivery_date' => now()->addWeekdays(3),
                'dispatched_at' => now(),
                'last_synced_at' => now(),
                'public_tracking_url' => url('/track-order?tracking_number='.urlencode($trackingId)),
                'tracking_history' => [[
                    'time' => now()->format('d M Y, h:i A'),
                    'timestamp' => now()->toIso8601String(),
                    'status' => 'Manifested',
                    'location' => 'Internal Dispatch Hub',
                    'description' => 'Shipment manifested with Internal Express.',
                ]],
                'api_response' => ['status' => true, 'tracking_id' => $trackingId, 'sandbox' => true],
            ]
        );

        $order->update([
            'order_status' => 'shipped',
            'delivery_partner_code' => $this->partner->code ?: 'mock',
            'shipped_at' => $order->shipped_at ?: now(),
        ]);

        return $shipment;
    }

    public function trackShipment(Shipment|string $trackingOrShipment): array
    {
        $shipment = $trackingOrShipment instanceof Shipment
            ? $trackingOrShipment->loadMissing('order.items')
            : Shipment::with('order.items')
                ->where('tracking_number', trim((string) $trackingOrShipment))
                ->orWhereHas('order', fn ($q) => $q->where('order_number', trim((string) $trackingOrShipment)))
                ->first();

        if (! $shipment) {
            return ['status' => 'error', 'message' => 'Shipment not found.'];
        }

        return [
            'status' => 'success',
            'tracking_number' => $shipment->tracking_number,
            'waybill' => $shipment->waybill,
            'order_number' => $shipment->order?->order_number,
            'order_id' => $shipment->order_id,
            'shipment_status' => $shipment->status,
            'carrier_name' => $shipment->carrier_name,
            'delivery_partner_code' => $shipment->delivery_partner_code,
            'service_type' => strtoupper((string) $shipment->service_type),
            'pickup_pincode' => $shipment->pickup_pincode,
            'destination_pincode' => $shipment->destination_pincode,
            'expected_delivery' => $shipment->expected_delivery_date?->format('D, d M Y') ?? '2-4 business days',
            'is_cod' => $shipment->is_cod,
            'cod_amount' => (float) $shipment->cod_amount,
            'public_tracking_url' => $shipment->public_tracking_url,
            'is_sandbox' => true,
            'history' => array_values(array_reverse($shipment->tracking_history ?? [])),
            'shipment' => $shipment,
        ];
    }

    public function cancelShipment(Shipment $shipment, ?string $reason = null): bool
    {
        if (! $shipment->isCancellable()) {
            throw new RuntimeException("Shipment cannot be cancelled from status '{$shipment->status}'.");
        }

        $history = $shipment->tracking_history ?? [];
        $history[] = [
            'time' => now()->format('d M Y, h:i A'),
            'timestamp' => now()->toIso8601String(),
            'status' => 'Cancelled',
            'location' => 'Internal Dispatch',
            'description' => $reason ?: 'Shipment cancelled.',
        ];

        $shipment->update([
            'status' => 'cancelled',
            'cancelled_at' => now(),
            'tracking_history' => $history,
        ]);

        if ($shipment->order && $shipment->order->order_status !== 'cancelled') {
            $shipment->order->update([
                'order_status' => 'cancelled',
                'cancelled_at' => now(),
            ]);
        }

        return true;
    }

    public function getShippingLabel(Shipment $shipment): ?array
    {
        return null;
    }

    public function fetchPickupAddresses(): array
    {
        return [[
            'alias' => $this->partner->pickup_alias ?: 'Bhubaneswar',
            'address_line1' => $this->partner->pickup_address ?: 'Krisna tower, Bhubaneswar, Odisha',
            'city' => $this->partner->pickup_city ?: 'Bhubaneswar',
            'state' => $this->partner->pickup_state ?: 'Odisha',
            'pincode' => $this->partner->pickup_pincode ?: '751012',
            'phone' => $this->partner->pickup_phone ?: '9853009996',
        ]];
    }
}
