<?php

namespace App\Services\Delivery;

use App\Models\DeliveryPartner;

class DeliveryManager
{
    public static function getDefaultPartner(): DeliveryPartner
    {
        return DeliveryPartner::getDefaultPartner() ?: self::fallbackEkartPartner();
    }

    public static function getPartner(?string $code = null): DeliveryPartner
    {
        if (filled($code)) {
            $partner = DeliveryPartner::query()
                ->where('code', strtolower(trim($code)))
                ->where('is_active', true)
                ->first();

            if ($partner) {
                return $partner;
            }
        }

        return self::getDefaultPartner();
    }

    public static function getService(DeliveryPartner|string|null $partner = null): DeliveryPartnerInterface
    {
        if (! $partner instanceof DeliveryPartner) {
            $partner = self::getPartner(is_string($partner) ? $partner : null);
        }

        return match (strtolower((string) $partner->code)) {
            'mock' => new MockDeliveryService($partner),
            default => new EkartDeliveryService($partner),
        };
    }

    private static function fallbackEkartPartner(): DeliveryPartner
    {
        $ekart = config('services.ekart', []);

        return new DeliveryPartner([
            'name' => 'Ekart Logistics (Elite API)',
            'code' => 'ekart',
            'client_id' => $ekart['client_id'] ?? null,
            'api_key' => $ekart['username'] ?? null,
            'api_secret' => $ekart['password'] ?? null,
            'bearer_token' => $ekart['bearer_token'] ?? null,
            'api_base_url' => $ekart['base_url'] ?? 'https://app.elite.ekartlogistics.in',
            'tracking_url_template' => 'https://app.elite.ekartlogistics.in/track/{tracking_id}',
            'webhook_secret' => $ekart['webhook_secret'] ?? null,
            'pickup_alias' => $ekart['pickup_alias'] ?? 'Bhubaneswar',
            'pickup_name' => $ekart['pickup_name'] ?? 'AyurVeda Central Dispatch',
            'pickup_pincode' => $ekart['pickup_pincode'] ?? '751012',
            'pickup_address' => $ekart['pickup_address'] ?? 'Krisna tower, Bhubaneswar, Odisha',
            'pickup_city' => $ekart['pickup_city'] ?? 'Bhubaneshwar',
            'pickup_state' => $ekart['pickup_state'] ?? 'Orissa',
            'pickup_phone' => $ekart['pickup_phone'] ?? '9853009996',
            'seller_gst_tin' => $ekart['seller_gst_tin'] ?? null,
            'default_service_type' => $ekart['default_service_type'] ?? 'SURFACE',
            'is_sandbox' => (bool) ($ekart['sandbox'] ?? true),
            'is_default' => true,
            'is_active' => true,
        ]);
    }
}
