<?php

namespace Database\Seeders;

use App\Models\DeliveryPartner;
use App\Models\StoreSetting;
use Illuminate\Database\Seeder;

class DeliveryPartnerSeeder extends Seeder
{
    public function run(): void
    {
        $ekart = config('services.ekart');

        DeliveryPartner::query()->updateOrCreate(
            ['code' => 'ekart'],
            [
                'name' => 'Ekart Logistics (Elite API)',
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
            ]
        );

        DeliveryPartner::query()->updateOrCreate(
            ['code' => 'mock'],
            [
                'name' => 'Internal / Sandbox Express',
                'client_id' => 'INTERNAL_FLEET',
                'api_base_url' => url('/'),
                'tracking_url_template' => url('/track-order?tracking_number={tracking_id}'),
                'pickup_alias' => 'Bhubaneswar',
                'pickup_name' => 'AyurVeda Central Dispatch',
                'pickup_pincode' => '751012',
                'pickup_address' => 'Krisna tower, Bhubaneswar, Odisha',
                'pickup_city' => 'Bhubaneswar',
                'pickup_state' => 'Odisha',
                'pickup_phone' => '9853009996',
                'default_service_type' => 'SURFACE',
                'is_sandbox' => true,
                'is_default' => false,
                'is_active' => true,
            ]
        );

        StoreSetting::setValue('shipping_charge', '49.00', 'Standard Delivery Fee (₹)');
        StoreSetting::setValue('free_shipping_threshold', '499.00', 'Free Shipping Threshold (₹)');
        StoreSetting::setValue('ekart_auto_create_shipment', '1', 'Auto-Create Shipment on Order Confirmation');
        StoreSetting::setValue('default_service_type', $ekart['default_service_type'] ?? 'SURFACE', 'Default Courier Service Type');
    }
}
