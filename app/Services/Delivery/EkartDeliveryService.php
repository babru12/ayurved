<?php

namespace App\Services\Delivery;

use App\Models\DeliveryPartner;
use App\Models\Order;
use App\Models\Shipment;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use RuntimeException;

class EkartDeliveryService implements DeliveryPartnerInterface
{
    private const BLOCKED_SANDBOX_PINCODES = ['999999', '999000', '100000'];

    private const SANDBOX_MILESTONES = [
        'manifested' => [
            'next' => 'picked_up',
            'label' => 'Picked Up',
            'location' => 'Bhubaneswar Central Fulfillment Hub (751012)',
            'description' => 'Package picked up by Ekart Logistics executive.',
        ],
        'picked_up' => [
            'next' => 'in_transit',
            'label' => 'In Transit',
            'location' => 'East Regional Sorting Hub',
            'description' => 'Shipment scanned and dispatched to destination city hub.',
        ],
        'in_transit' => [
            'next' => 'out_for_delivery',
            'label' => 'Out for Delivery',
            'location' => 'Destination Delivery Center',
            'description' => 'Out for delivery with Ekart field executive.',
        ],
        'out_for_delivery' => [
            'next' => 'delivered',
            'label' => 'Delivered',
            'location' => 'Customer Doorstep',
            'description' => 'Package delivered successfully.',
        ],
    ];

    protected DeliveryPartner $partner;
    protected string $baseUrl;
    protected string $clientId;
    protected string $username;
    protected string $password;
    protected bool $isSandbox;

    public function __construct(DeliveryPartner $partner)
    {
        $this->partner = $partner;
        $this->baseUrl = rtrim($partner->api_base_url ?: 'https://app.elite.ekartlogistics.in', '/');
        $this->clientId = (string) ($partner->client_id ?: config('services.ekart.client_id', ''));
        $this->username = (string) ($partner->api_key ?: config('services.ekart.username', ''));
        $this->password = (string) ($partner->api_secret ?: config('services.ekart.password', ''));
        $this->isSandbox = (bool) $partner->is_sandbox;
    }

    public function getAccessToken(bool $forceRefresh = false): string
    {
        if (filled($this->partner->bearer_token) && ! $forceRefresh) {
            return (string) $this->partner->bearer_token;
        }

        if ($this->clientId === '' || $this->username === '' || $this->password === '') {
            throw new RuntimeException('Ekart API credentials (client_id, username, password) are not configured.');
        }

        $cacheKey = 'ekart_access_token_'.md5($this->baseUrl.'|'.$this->clientId.'|'.$this->username);
        if ($forceRefresh) {
            Cache::forget($cacheKey);
        } else {
            $cached = Cache::get($cacheKey);
            if (is_string($cached) && $cached !== '') {
                return $cached;
            }
        }

        $response = Http::timeout(12)
            ->acceptJson()
            ->post("{$this->baseUrl}/integrations/v2/auth/token/{$this->clientId}", [
                'username' => $this->username,
                'password' => $this->password,
            ]);

        if (! $response->successful()) {
            $message = $this->extractErrorMessage($response->json(), 'Ekart authentication failed (HTTP '.$response->status().').');
            throw new RuntimeException($message);
        }

        $data = $response->json();
        $token = $data['access_token'] ?? null;
        if (! is_string($token) || $token === '') {
            throw new RuntimeException('Ekart authentication did not return an access_token.');
        }

        $ttlSeconds = max(300, ((int) ($data['expires_in'] ?? 86400)) - 600);
        Cache::put($cacheKey, $token, $ttlSeconds);

        return $token;
    }

    public function checkPincodeServiceability(string $pincode, bool $isCod = false, array $package = []): array
    {
        $pincode = trim($pincode);
        if (! preg_match('/^[1-9][0-9]{5}$/', $pincode)) {
            return [
                'serviceable' => false,
                'pincode' => $pincode,
                'cod_available' => false,
                'max_cod_amount' => 0,
                'sla_days' => null,
                'expected_delivery' => null,
                'estimated_freight' => null,
                'carrier' => 'Ekart Logistics',
                'sandbox' => $this->isSandbox,
                'message' => 'Please enter a valid 6-digit Indian PIN code.',
            ];
        }

        $invoiceAmount = (float) ($package['invoice_amount'] ?? 499);
        $weightGrams = max(100, (int) ($package['weight_grams'] ?? 500));
        $length = max(1, (int) ($package['length'] ?? 20));
        $width = max(1, (int) ($package['width'] ?? 15));
        $height = max(1, (int) ($package['height'] ?? 10));
        $serviceType = strtoupper((string) ($package['service_type'] ?? $this->partner->default_service_type ?? 'SURFACE'));
        $pickupPincode = $this->partner->pickup_pincode ?: '751012';

        if ($this->isSandbox) {
            return $this->sandboxServiceability($pincode, $isCod, $invoiceAmount, $serviceType);
        }

        try {
            $token = $this->getAccessToken();
            $v2Response = Http::withToken($token)
                ->timeout(10)
                ->acceptJson()
                ->get("{$this->baseUrl}/api/v2/serviceability/{$pincode}");

            if (! $v2Response->successful()) {
                return [
                    'serviceable' => false,
                    'api_error' => true,
                    'pincode' => $pincode,
                    'cod_available' => false,
                    'carrier' => 'Ekart Logistics',
                    'sandbox' => false,
                    'message' => $this->extractErrorMessage($v2Response->json(), 'Unable to verify PIN code with Ekart API.'),
                ];
            }

            $v2 = $v2Response->json() ?? [];
            $details = is_array($v2['details'] ?? null) ? $v2['details'] : [];
            $isServiceable = (bool) ($v2['status'] ?? false) && (($details['forward_drop'] ?? true) !== false);

            if (! $isServiceable) {
                return [
                    'serviceable' => false,
                    'pincode' => $pincode,
                    'cod_available' => false,
                    'max_cod_amount' => 0,
                    'city' => $details['city'] ?? null,
                    'state' => $details['state'] ?? null,
                    'carrier' => 'Ekart Logistics',
                    'sandbox' => false,
                    'message' => (string) ($v2['remark'] ?? "PIN code {$pincode} is currently not serviceable by Ekart Logistics."),
                ];
            }

            $codAvailable = (bool) ($details['cod'] ?? false);
            $maxCodAmount = (float) ($details['max_cod_amount'] ?? 49999);
            if ($isCod && (! $codAvailable || $invoiceAmount > $maxCodAmount)) {
                $codAvailable = false;
            }

            // Enrich with v3 TAT and freight estimate; fall back to SURFACE if EXPRESS contract returns []
            $v3Estimate = $this->queryV3Serviceability(
                $token,
                $pickupPincode,
                $pincode,
                $weightGrams,
                $length,
                $width,
                $height,
                $invoiceAmount,
                $serviceType
            );

            $tatMin = (int) ($v3Estimate['tat']['min'] ?? 3);
            $tatMax = (int) ($v3Estimate['tat']['max'] ?? 5);
            $expectedDate = now()->addWeekdays($tatMax)->format('D, d M Y');
            $freight = isset($v3Estimate['forwardDeliveredCharges']['totalForwardDeliveredEstimate'])
                ? (float) $v3Estimate['forwardDeliveredCharges']['totalForwardDeliveredEstimate']
                : null;

            return [
                'serviceable' => true,
                'pincode' => $pincode,
                'city' => $details['city'] ?? null,
                'state' => $details['state'] ?? null,
                'cod_available' => $codAvailable,
                'max_cod_amount' => $maxCodAmount,
                'forward_pickup' => (bool) ($details['forward_pickup'] ?? true),
                'forward_drop' => (bool) ($details['forward_drop'] ?? true),
                'sla_days' => $tatMax,
                'tat_min' => $tatMin,
                'tat_max' => $tatMax,
                'expected_delivery' => $expectedDate,
                'estimated_freight' => $freight,
                'service_type' => $v3Estimate['_resolved_service_type'] ?? $serviceType,
                'carrier' => 'Ekart Logistics',
                'hub' => trim(($details['city'] ?? '').' '.($details['state'] ?? '')) ?: 'Ekart Network',
                'sandbox' => false,
                'message' => "Serviceable to {$pincode}"
                    .(isset($details['city']) ? " ({$details['city']}, {$details['state']})" : '')
                    .". Estimated delivery: {$expectedDate} ({$tatMin}-{$tatMax} days).",
            ];
        } catch (\Throwable $e) {
            Log::warning('Ekart serviceability error', ['pincode' => $pincode, 'error' => $e->getMessage()]);

            return [
                'serviceable' => false,
                'api_error' => true,
                'pincode' => $pincode,
                'cod_available' => false,
                'carrier' => 'Ekart Logistics',
                'sandbox' => false,
                'message' => $e->getMessage(),
            ];
        }
    }

    public function createShipment(Order $order, ?string $serviceType = null): Shipment
    {
        $order->loadMissing('items', 'shipment');

        $existing = $order->shipment;
        if ($existing && filled($existing->tracking_number) && ! in_array($existing->status, ['cancelled', 'failed'], true)) {
            return $existing;
        }

        $isCod = strtolower((string) $order->payment_method) === 'cod';
        $codAmount = $isCod ? round((float) $order->total_amount, 2) : 0.0;
        $totalItems = max(1, (int) $order->items->sum('quantity'));
        $weightGrams = max(200, (int) $order->items->sum(fn ($item) => max(100, (int) ($item->weight_grams ?: 250)) * $item->quantity));
        $resolvedService = strtoupper((string) ($serviceType ?: $this->partner->default_service_type ?: 'SURFACE'));
        if (! in_array($resolvedService, ['SURFACE', 'EXPRESS'], true)) {
            $resolvedService = 'SURFACE';
        }

        $pickupLocation = [
            'name' => $this->partner->pickup_alias ?: ($this->partner->pickup_name ?: 'Bhubaneswar'),
            'address' => $this->partner->pickup_address ?: 'Krisna tower, Bhubaneswar, Odisha',
            'city' => $this->partner->pickup_city ?: 'Bhubaneshwar',
            'state' => $this->partner->pickup_state ?: 'Orissa',
            'pincode' => (string) ($this->partner->pickup_pincode ?: '751012'),
            'phone' => (string) ($this->partner->pickup_phone ?: '9853009996'),
        ];

        $dropLocation = [
            'name' => $order->customer_name,
            'address' => $order->full_address ?: $order->shipping_address_line_1,
            'city' => $order->shipping_city,
            'state' => $order->shipping_state,
            'pincode' => (string) $order->shipping_pincode,
            'phone' => (string) $order->customer_phone,
        ];

        $productsDesc = $order->items
            ->map(fn ($item) => "{$item->product_name} x{$item->quantity}")
            ->implode(', ');

        $payload = [
            'seller_name' => $this->partner->pickup_name ?: 'AyurVeda Central Dispatch',
            'seller_address' => $pickupLocation['address'],
            'seller_gst_tin' => $this->partner->seller_gst_tin ?: '21CSQPM0662Q3Z5',
            'consignee_gst_amount' => 0.0,
            'order_number' => $order->order_number,
            'invoice_number' => 'INV-'.$order->order_number,
            'invoice_date' => ($order->placed_at ?: now())->format('Y-m-d'),
            'consignee_name' => $order->customer_name,
            'consignee_alternate_phone' => $order->customer_phone,
            'products_desc' => Str::limit($productsDesc ?: 'Ayurvedic Natural Wellness Products', 240),
            'payment_mode' => $isCod ? 'COD' : 'Prepaid',
            'category_of_goods' => 'Personal Care & Health',
            'total_amount' => round((float) $order->total_amount, 2),
            'tax_value' => 0.0,
            'taxable_amount' => round((float) $order->total_amount, 2),
            'commodity_value' => (string) round((float) $order->total_amount, 2),
            'cod_amount' => $codAmount,
            'quantity' => $totalItems,
            'weight' => $weightGrams,
            'length' => 20,
            'height' => 10,
            'width' => 15,
            'service' => $resolvedService,
            'pickup_location' => $pickupLocation,
            'drop_location' => $dropLocation,
            'return_location' => $pickupLocation,
        ];

        if (! $this->isSandbox) {
            return $this->dispatchLiveShipment($order, $payload, $resolvedService, $weightGrams, $isCod, $codAmount, $pickupLocation);
        }

        $trackingId = 'EKT'.now()->format('ymd').strtoupper(Str::random(6));
        $wbnBarcode = 'WBN_'.now()->format('Ymd').random_int(1000, 9999);
        $apiResponse = [
            'status' => true,
            'sandbox' => true,
            'remark' => 'Sandbox shipment manifested successfully',
            'tracking_id' => $trackingId,
            'vendor' => 'EKART_ELITE_SANDBOX',
            'barcodes' => [
                'wbn' => $wbnBarcode,
                'order' => $order->order_number,
                'cod' => $isCod ? 'COD_'.$wbnBarcode : null,
            ],
        ];

        return $this->persistManifestedShipment(
            $order,
            $trackingId,
            $wbnBarcode,
            $resolvedService,
            $weightGrams,
            $isCod,
            $codAmount,
            $pickupLocation,
            $payload,
            $apiResponse
        );
    }

    public function trackShipment(Shipment|string $trackingOrShipment): array
    {
        $shipment = $trackingOrShipment instanceof Shipment
            ? $trackingOrShipment->loadMissing('order.items')
            : $this->resolveShipmentByQuery($trackingOrShipment);

        if (! $shipment) {
            if (is_string($trackingOrShipment)) {
                $pendingOrder = Order::query()->where('order_number', trim($trackingOrShipment))->first();
                if ($pendingOrder) {
                    return [
                        'status' => 'awaiting_dispatch',
                        'order_number' => $pendingOrder->order_number,
                        'order_status' => $pendingOrder->order_status,
                        'message' => "Order {$pendingOrder->order_number} is currently '{$pendingOrder->order_status}' and awaiting Ekart AWB dispatch.",
                    ];
                }
            }

            return [
                'status' => 'error',
                'message' => 'No shipment found for tracking number or order reference: '.$trackingOrShipment,
            ];
        }

        if (! $this->isSandbox && filled($shipment->tracking_number)) {
            $token = $this->getAccessToken();
            $response = Http::withToken($token)
                ->timeout(12)
                ->acceptJson()
                ->get("{$this->baseUrl}/api/v1/track/{$shipment->tracking_number}");

            if (! $response->successful()) {
                $err = $this->extractErrorMessage($response->json(), 'Ekart tracking lookup failed (HTTP '.$response->status().').');
                $shipment->update(['last_error' => $err, 'last_synced_at' => now()]);

                return [
                    'status' => 'error',
                    'message' => $err,
                    'shipment' => $shipment,
                ];
            }

            $apiData = $response->json() ?? [];
            $this->applyEkartTrackingPayload($shipment, $apiData);
        } else {
            $shipment->update(['last_synced_at' => now()]);
        }

        $shipment->refresh()->loadMissing('order.items');

        return $this->formatTrackingResult($shipment);
    }

    public function advanceSandboxMilestone(Shipment $shipment): Shipment
    {
        if (! $this->isSandbox) {
            throw new RuntimeException('Simulated milestone progression is only allowed in sandbox mode.');
        }

        $currentStatus = strtolower((string) $shipment->status);
        $transition = self::SANDBOX_MILESTONES[$currentStatus] ?? null;
        if (! $transition) {
            throw new RuntimeException("Shipment cannot advance from status '{$shipment->status}'.");
        }

        $history = $shipment->tracking_history ?? [];
        $location = $transition['next'] === 'out_for_delivery' || $transition['next'] === 'delivered'
            ? trim(($shipment->order?->shipping_city ?: 'Destination').' ('.$shipment->destination_pincode.')')
            : $transition['location'];

        $history[] = [
            'time' => now()->format('d M Y, h:i A'),
            'timestamp' => now()->toIso8601String(),
            'status' => $transition['label'],
            'location' => $location,
            'description' => $transition['description'],
        ];

        $updates = [
            'status' => $transition['next'],
            'tracking_history' => $history,
            'last_synced_at' => now(),
            'last_error' => null,
        ];

        if ($transition['next'] === 'delivered') {
            $updates['delivered_at'] = now();
        }

        $shipment->update($updates);
        $this->syncOrderWithShipment($shipment, $transition['next']);

        return $shipment->fresh(['order.items']);
    }

    public function cancelShipment(Shipment $shipment, ?string $reason = null): bool
    {
        if (! $shipment->isCancellable()) {
            throw new RuntimeException("Shipment in status '{$shipment->status}' cannot be cancelled.");
        }

        if (! $this->isSandbox) {
            $token = $this->getAccessToken();
            $response = Http::withToken($token)
                ->timeout(12)
                ->acceptJson()
                ->delete("{$this->baseUrl}/api/v1/package/cancel", [
                    'tracking_id' => $shipment->tracking_number,
                ]);

            if (! $response->successful()) {
                $err = $this->extractErrorMessage($response->json(), 'Ekart cancellation failed (HTTP '.$response->status().').');
                $shipment->update(['last_error' => $err]);
                throw new RuntimeException($err);
            }
        }

        $history = $shipment->tracking_history ?? [];
        $history[] = [
            'time' => now()->format('d M Y, h:i A'),
            'timestamp' => now()->toIso8601String(),
            'status' => 'Cancelled',
            'location' => 'Merchant Cancellation',
            'description' => $reason ?: 'Shipment cancelled via merchant console.',
        ];

        $shipment->update([
            'status' => 'cancelled',
            'cancelled_at' => now(),
            'tracking_history' => $history,
            'last_synced_at' => now(),
            'last_error' => null,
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
        if ($this->isSandbox || blank($shipment->tracking_number)) {
            return null;
        }

        try {
            $token = $this->getAccessToken();
            $response = Http::withToken($token)
                ->timeout(15)
                ->post("{$this->baseUrl}/api/v1/package/label", [
                    'ids' => [$shipment->tracking_number],
                ]);

            if (! $response->successful()) {
                return null;
            }

            $contentType = strtolower((string) $response->header('Content-Type'));
            if (str_contains($contentType, 'application/pdf') || str_starts_with($response->body(), '%PDF')) {
                return [
                    'type' => 'pdf',
                    'content' => $response->body(),
                    'filename' => "ekart-label-{$shipment->tracking_number}.pdf",
                ];
            }

            $json = $response->json();
            $url = $json['label_url'] ?? $json['pdf_url'] ?? $json['url'] ?? null;
            if (is_string($url) && $url !== '') {
                return [
                    'type' => 'url',
                    'url' => $url,
                ];
            }
        } catch (\Throwable $e) {
            Log::warning('Ekart label API error', ['tracking' => $shipment->tracking_number, 'error' => $e->getMessage()]);
        }

        return null;
    }

    public function fetchPickupAddresses(): array
    {
        if ($this->isSandbox && ($this->clientId === '' || $this->username === '' || $this->password === '')) {
            return [[
                'alias' => $this->partner->pickup_alias ?: 'Bhubaneswar',
                'address_line1' => $this->partner->pickup_address ?: 'Krisna tower, Bhubaneswar, Odisha',
                'city' => $this->partner->pickup_city ?: 'Bhubaneshwar',
                'state' => $this->partner->pickup_state ?: 'Orissa',
                'pincode' => $this->partner->pickup_pincode ?: '751012',
                'phone' => $this->partner->pickup_phone ?: '9853009996',
                'gstNumber' => $this->partner->seller_gst_tin ?: '21CSQPM0662Q3Z5',
            ]];
        }

        $token = $this->getAccessToken();
        $response = Http::withToken($token)
            ->timeout(10)
            ->acceptJson()
            ->get("{$this->baseUrl}/api/v2/addresses");

        if (! $response->successful()) {
            throw new RuntimeException($this->extractErrorMessage($response->json(), 'Unable to fetch Ekart registered pickup addresses.'));
        }

        $addresses = $response->json();

        return is_array($addresses) ? $addresses : [];
    }

    public function applyWebhookPayload(Shipment $shipment, array $payload): Shipment
    {
        $rawStatus = (string) ($payload['status'] ?? $payload['track']['status'] ?? $payload['event'] ?? '');
        $normalized = self::normalizeStatus($rawStatus);
        $location = (string) ($payload['location'] ?? $payload['track']['location'] ?? 'Ekart Hub');
        $description = (string) ($payload['description'] ?? $payload['desc'] ?? $payload['remark'] ?? $payload['track']['desc'] ?? "Shipment status updated to {$rawStatus}");
        $eventTime = $this->formatTimestamp($payload['ctime'] ?? $payload['timestamp'] ?? $payload['updated_at'] ?? null);

        $history = $shipment->tracking_history ?? [];
        $fingerprint = md5($normalized.'|'.$location.'|'.$description.'|'.$eventTime);
        $alreadyRecorded = collect($history)->contains(fn ($entry) => ($entry['fingerprint'] ?? null) === $fingerprint);

        if (! $alreadyRecorded) {
            $history[] = [
                'time' => $eventTime,
                'timestamp' => now()->toIso8601String(),
                'status' => Str::headline($normalized),
                'location' => $location,
                'description' => $description,
                'fingerprint' => $fingerprint,
            ];
        }

        $updates = [
            'status' => $normalized,
            'tracking_history' => $history,
            'last_synced_at' => now(),
            'last_error' => null,
        ];

        if (! empty($payload['edd'])) {
            $updates['expected_delivery_date'] = $this->parseDate($payload['edd']);
        }
        if (! empty($payload['ndrStatus']) || ! empty($payload['ndr_status'])) {
            $updates['ndr_details'] = [
                'status' => $payload['ndrStatus'] ?? $payload['ndr_status'],
                'actions' => $payload['ndrActions'] ?? $payload['ndr_actions'] ?? [],
            ];
        }
        if ($normalized === 'delivered' && ! $shipment->delivered_at) {
            $updates['delivered_at'] = now();
        }
        if ($normalized === 'cancelled' && ! $shipment->cancelled_at) {
            $updates['cancelled_at'] = now();
        }

        $shipment->update($updates);
        $this->syncOrderWithShipment($shipment, $normalized);

        return $shipment->fresh();
    }

    public static function normalizeStatus(?string $status): string
    {
        $clean = strtolower(trim((string) $status));
        $clean = str_replace(['-', ' '], '_', $clean);

        return match (true) {
            str_contains($clean, 'deliver') && str_contains($clean, 'out') => 'out_for_delivery',
            str_contains($clean, 'deliver') && ! str_contains($clean, 'un') && ! str_contains($clean, 'non') => 'delivered',
            str_contains($clean, 'rto') => 'rto_initiated',
            str_contains($clean, 'cancel') => 'cancelled',
            str_contains($clean, 'pickup') || str_contains($clean, 'picked') => 'picked_up',
            str_contains($clean, 'transit') || str_contains($clean, 'hub') || str_contains($clean, 'dispatch') => 'in_transit',
            str_contains($clean, 'manifest') || str_contains($clean, 'placed') || str_contains($clean, 'booked') => 'manifested',
            default => $clean ?: 'manifested',
        };
    }

    private function dispatchLiveShipment(
        Order $order,
        array $payload,
        string $resolvedService,
        int $weightGrams,
        bool $isCod,
        float $codAmount,
        array $pickupLocation
    ): Shipment {
        $token = $this->getAccessToken();
        $response = Http::withToken($token)
            ->timeout(20)
            ->acceptJson()
            ->put("{$this->baseUrl}/api/v1/package/create", $payload);

        $resData = $response->json() ?? ['raw' => $response->body()];
        $trackingId = $resData['tracking_id'] ?? $resData['barcodes']['wbn'] ?? null;
        $hasError = ! $response->successful() || ($resData['status'] ?? true) === false || blank($trackingId);

        if ($hasError) {
            $errorMsg = $this->extractErrorMessage($resData, 'Ekart shipment booking failed (HTTP '.$response->status().').');
            Shipment::query()->updateOrCreate(
                ['order_id' => $order->id],
                [
                    'delivery_partner_id' => $this->partner->id,
                    'delivery_partner_code' => $this->partner->code ?: 'ekart',
                    'carrier_name' => $this->partner->name ?: 'Ekart Logistics',
                    'client_id' => $this->clientId,
                    'service_type' => strtolower($resolvedService),
                    'pickup_pincode' => $pickupLocation['pincode'],
                    'destination_pincode' => $order->shipping_pincode,
                    'package_weight_kg' => round($weightGrams / 1000, 3),
                    'is_cod' => $isCod,
                    'cod_amount' => $codAmount,
                    'status' => 'failed',
                    'api_request' => $payload,
                    'api_response' => $resData,
                    'last_error' => $errorMsg,
                ]
            );

            throw new RuntimeException($errorMsg);
        }

        $wbnBarcode = $resData['barcodes']['wbn'] ?? $trackingId;

        return $this->persistManifestedShipment(
            $order,
            (string) $trackingId,
            (string) $wbnBarcode,
            $resolvedService,
            $weightGrams,
            $isCod,
            $codAmount,
            $pickupLocation,
            $payload,
            $resData
        );
    }

    private function persistManifestedShipment(
        Order $order,
        string $trackingId,
        string $wbnBarcode,
        string $resolvedService,
        int $weightGrams,
        bool $isCod,
        float $codAmount,
        array $pickupLocation,
        array $payload,
        array $apiResponse
    ): Shipment {
        $initialHistory = [[
            'time' => now()->format('d M Y, h:i A'),
            'timestamp' => now()->toIso8601String(),
            'status' => 'Manifested',
            'location' => ($pickupLocation['city'] ?: 'Bhubaneswar')." ({$pickupLocation['pincode']})",
            'description' => $this->isSandbox
                ? 'Shipment manifested in Ekart Logistics sandbox simulator.'
                : 'Shipment manifested with Ekart Logistics Elite API.',
        ]];

        $publicUrl = $this->isSandbox
            ? url('/track-order?tracking_number='.urlencode($trackingId))
            : str_replace('{tracking_id}', urlencode($trackingId), $this->partner->tracking_url_template ?: 'https://app.elite.ekartlogistics.in/track/{tracking_id}');

        $shipment = Shipment::query()->updateOrCreate(
            ['order_id' => $order->id],
            [
                'delivery_partner_id' => $this->partner->id,
                'delivery_partner_code' => $this->partner->code ?: 'ekart',
                'carrier_name' => $this->partner->name ?: 'Ekart Logistics',
                'tracking_number' => $trackingId,
                'waybill' => $wbnBarcode,
                'client_id' => $this->clientId,
                'service_type' => strtolower($resolvedService),
                'pickup_pincode' => $pickupLocation['pincode'],
                'destination_pincode' => $order->shipping_pincode,
                'package_weight_kg' => round($weightGrams / 1000, 3),
                'length_cm' => 20,
                'width_cm' => 15,
                'height_cm' => 10,
                'is_cod' => $isCod,
                'cod_amount' => $codAmount,
                'status' => 'manifested',
                'expected_delivery_date' => now()->addWeekdays(3),
                'dispatched_at' => now(),
                'cancelled_at' => null,
                'last_synced_at' => now(),
                'public_tracking_url' => $publicUrl,
                'tracking_history' => $initialHistory,
                'api_request' => $payload,
                'api_response' => $apiResponse,
                'last_error' => null,
            ]
        );

        $order->update([
            'order_status' => 'shipped',
            'delivery_partner_code' => $this->partner->code ?: 'ekart',
            'shipped_at' => $order->shipped_at ?: now(),
        ]);

        return $shipment;
    }

    private function queryV3Serviceability(
        string $token,
        string $pickupPincode,
        string $dropPincode,
        int $weightGrams,
        int $length,
        int $width,
        int $height,
        float $invoiceAmount,
        string $serviceType
    ): array {
        $candidates = $serviceType === 'SURFACE' ? ['SURFACE'] : [$serviceType, 'SURFACE'];

        foreach ($candidates as $candidate) {
            $response = Http::withToken($token)
                ->timeout(8)
                ->acceptJson()
                ->post("{$this->baseUrl}/data/v3/serviceability", [
                    'pickupPincode' => $pickupPincode,
                    'dropPincode' => $dropPincode,
                    'invoiceAmount' => (string) max(1, (int) round($invoiceAmount)),
                    'weight' => (string) $weightGrams,
                    'length' => (string) $length,
                    'width' => (string) $width,
                    'height' => (string) $height,
                    'serviceType' => $candidate,
                ]);

            if ($response->successful()) {
                $rows = $response->json();
                if (is_array($rows) && ! empty($rows[0])) {
                    $rows[0]['_resolved_service_type'] = $candidate;

                    return $rows[0];
                }
            }
        }

        return [];
    }

    private function sandboxServiceability(string $pincode, bool $isCod, float $invoiceAmount, string $serviceType): array
    {
        if (in_array($pincode, self::BLOCKED_SANDBOX_PINCODES, true)) {
            return [
                'serviceable' => false,
                'pincode' => $pincode,
                'cod_available' => false,
                'max_cod_amount' => 0,
                'sla_days' => null,
                'expected_delivery' => null,
                'estimated_freight' => null,
                'carrier' => 'Ekart Logistics',
                'sandbox' => true,
                'message' => "PIN code {$pincode} is currently not serviceable by Ekart Logistics.",
            ];
        }

        $firstDigit = (int) substr($pincode, 0, 1);
        [$tatMin, $tatMax] = match (true) {
            str_starts_with($pincode, '75') => [1, 2],
            in_array($firstDigit, [1, 2, 4, 5, 6], true) => [2, 4],
            default => [3, 5],
        };

        $expectedDate = now()->addWeekdays($tatMax)->format('D, d M Y');
        $maxCod = 49999.0;
        $codAvailable = $invoiceAmount <= $maxCod;
        $freight = str_starts_with($pincode, '75') ? 70.80 : 106.20;

        return [
            'serviceable' => true,
            'pincode' => $pincode,
            'city' => str_starts_with($pincode, '751') ? 'Bhubaneswar' : null,
            'state' => str_starts_with($pincode, '75') ? 'Odisha' : null,
            'cod_available' => $codAvailable,
            'max_cod_amount' => $maxCod,
            'forward_pickup' => true,
            'forward_drop' => true,
            'sla_days' => $tatMax,
            'tat_min' => $tatMin,
            'tat_max' => $tatMax,
            'expected_delivery' => $expectedDate,
            'estimated_freight' => $freight,
            'service_type' => $serviceType,
            'carrier' => 'Ekart Logistics',
            'hub' => 'Ekart Hub '.substr($pincode, 0, 3).'X',
            'sandbox' => true,
            'message' => "Ekart Logistics delivers to {$pincode}. Estimated delivery: {$expectedDate} ({$tatMin}-{$tatMax} days)."
                .($isCod && ! $codAvailable ? ' COD limit exceeded.' : ''),
        ];
    }

    private function resolveShipmentByQuery(string $query): ?Shipment
    {
        $clean = trim($query);
        if ($clean === '') {
            return null;
        }

        $shipment = Shipment::with('order.items')
            ->where('tracking_number', $clean)
            ->orWhere('waybill', $clean)
            ->first();

        if ($shipment) {
            return $shipment;
        }

        $order = Order::with('shipment.order.items')
            ->where('order_number', $clean)
            ->first();

        return $order?->shipment;
    }

    private function applyEkartTrackingPayload(Shipment $shipment, array $apiData): void
    {
        $track = is_array($apiData['track'] ?? null) ? $apiData['track'] : [];
        $normalized = self::normalizeStatus($track['status'] ?? $apiData['status'] ?? $shipment->status);

        $details = $track['details'] ?? $apiData['details'] ?? [];
        $history = [];
        if (is_array($details) && count($details) > 0) {
            foreach ($details as $item) {
                $history[] = [
                    'time' => $this->formatTimestamp($item['ctime'] ?? $item['time'] ?? null),
                    'status' => (string) ($item['status'] ?? 'Updated'),
                    'location' => (string) ($item['location'] ?? ''),
                    'description' => (string) ($item['desc'] ?? $item['description'] ?? ''),
                ];
            }
        } else {
            $history = $shipment->tracking_history ?? [];
        }

        $updates = [
            'status' => $normalized,
            'tracking_history' => $history,
            'last_synced_at' => now(),
            'last_error' => null,
        ];

        if (! empty($apiData['edd'])) {
            $updates['expected_delivery_date'] = $this->parseDate($apiData['edd']);
        }
        if (! empty($track['ndrStatus']) || ! empty($track['ndrActions'])) {
            $updates['ndr_details'] = [
                'status' => $track['ndrStatus'] ?? null,
                'actions' => $track['ndrActions'] ?? [],
            ];
        }
        if ($normalized === 'delivered' && ! $shipment->delivered_at) {
            $updates['delivered_at'] = now();
        }
        if ($normalized === 'cancelled' && ! $shipment->cancelled_at) {
            $updates['cancelled_at'] = now();
        }

        $shipment->update($updates);
        $this->syncOrderWithShipment($shipment, $normalized);
    }

    private function syncOrderWithShipment(Shipment $shipment, string $normalized): void
    {
        $order = $shipment->order;
        if (! $order) {
            return;
        }

        $orderStatus = match ($normalized) {
            'manifested', 'picked_up' => 'shipped',
            'in_transit' => 'in_transit',
            'out_for_delivery' => 'out_for_delivery',
            'delivered' => 'delivered',
            'rto_initiated' => 'rto_initiated',
            'cancelled' => 'cancelled',
            default => $order->order_status,
        };

        $orderUpdates = ['order_status' => $orderStatus];
        if ($orderStatus === 'delivered' && ! $order->delivered_at) {
            $orderUpdates['delivered_at'] = now();
            if ($order->payment_method === 'cod' && $order->payment_status !== 'paid') {
                $orderUpdates['payment_status'] = 'paid';
                $order->payments()->where('method', 'cod')->update([
                    'status' => 'paid',
                    'paid_at' => now(),
                ]);
            }
        }
        if ($orderStatus === 'cancelled' && ! $order->cancelled_at) {
            $orderUpdates['cancelled_at'] = now();
        }

        $order->update($orderUpdates);
    }

    private function formatTrackingResult(Shipment $shipment): array
    {
        $history = array_values(array_reverse($shipment->tracking_history ?? []));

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
            'ndr_details' => $shipment->ndr_details,
            'last_synced_at' => $shipment->last_synced_at?->toIso8601String(),
            'is_sandbox' => $this->isSandbox,
            'history' => $history,
            'shipment' => $shipment,
        ];
    }

    private function formatTimestamp(mixed $value): string
    {
        if (is_numeric($value)) {
            $ts = (int) $value;
            if ($ts > 9999999999) {
                $ts = (int) ($ts / 1000);
            }

            return Carbon::createFromTimestamp($ts)->format('d M Y, h:i A');
        }
        if (is_string($value) && trim($value) !== '') {
            try {
                return Carbon::parse($value)->format('d M Y, h:i A');
            } catch (\Throwable) {
                return $value;
            }
        }

        return now()->format('d M Y, h:i A');
    }

    private function parseDate(mixed $value): ?Carbon
    {
        if (is_numeric($value)) {
            $ts = (int) $value;
            if ($ts > 9999999999) {
                $ts = (int) ($ts / 1000);
            }

            return Carbon::createFromTimestamp($ts);
        }
        if (is_string($value) && trim($value) !== '') {
            try {
                return Carbon::parse($value);
            } catch (\Throwable) {
                return null;
            }
        }

        return null;
    }

    private function extractErrorMessage(mixed $json, string $fallback): string
    {
        if (is_array($json)) {
            $desc = $json['description'] ?? $json['message'] ?? $json['remark'] ?? $json['error'] ?? null;
            if (is_string($desc) && trim($desc) !== '') {
                return $desc;
            }
        }

        return $fallback;
    }
}
