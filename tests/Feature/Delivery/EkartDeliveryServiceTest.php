<?php

use App\Models\DeliveryPartner;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use App\Services\Delivery\EkartDeliveryService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

function createSampleOrder(array $overrides = []): Order
{
    $user = User::factory()->create();
    $product = Product::create([
        'name' => 'Amla Zing Blast',
        'slug' => 'amla-zing-'.uniqid(),
        'price' => 299.00,
        'stock' => 20,
        'weight_grams' => 245,
        'is_active' => true,
    ]);

    $order = Order::create(array_merge([
        'order_number' => Order::generateOrderNumber(),
        'user_id' => $user->id,
        'customer_name' => 'Rohan Das',
        'customer_email' => 'rohan@example.com',
        'customer_phone' => '9876543210',
        'shipping_address_line_1' => 'Plot 12, Saheed Nagar',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751007',
        'shipping_country' => 'India',
        'subtotal' => 598.00,
        'discount_amount' => 0.00,
        'shipping_charges' => 0.00,
        'total_amount' => 598.00,
        'payment_method' => 'cod',
        'payment_status' => 'pending',
        'order_status' => 'confirmed',
        'placed_at' => now(),
    ], $overrides));

    OrderItem::create([
        'order_id' => $order->id,
        'product_id' => $product->id,
        'product_name' => $product->name,
        'sku' => 'TC45-AZB-200',
        'weight_grams' => 245,
        'unit_price' => 299.00,
        'quantity' => 2,
        'total_price' => 598.00,
    ]);

    Payment::create([
        'order_id' => $order->id,
        'method' => $order->payment_method,
        'gateway' => $order->payment_method === 'cod' ? 'cod' : 'online',
        'amount' => $order->total_amount,
        'currency' => 'INR',
        'status' => $order->payment_status,
    ]);

    return $order->fresh(['items', 'payments']);
}

function makeLiveEkartPartner(): DeliveryPartner
{
    return DeliveryPartner::create([
        'name' => 'Ekart Logistics (Elite API)',
        'code' => 'ekart',
        'client_id' => 'EKART_TEST_CLIENT',
        'api_key' => 'merchant@example.com',
        'api_secret' => 'secret123',
        'api_base_url' => 'https://app.elite.ekartlogistics.in',
        'tracking_url_template' => 'https://app.elite.ekartlogistics.in/track/{tracking_id}',
        'pickup_alias' => 'Bhubaneswar',
        'pickup_name' => 'AyurVeda Central Dispatch',
        'pickup_pincode' => '751012',
        'pickup_address' => 'Krisna tower',
        'pickup_city' => 'Bhubaneshwar',
        'pickup_state' => 'Orissa',
        'pickup_phone' => '9853009996',
        'seller_gst_tin' => '21CSQPM0662Q3Z5',
        'default_service_type' => 'SURFACE',
        'is_sandbox' => false,
        'is_default' => true,
        'is_active' => true,
    ]);
}

beforeEach(function () {
    Cache::flush();
});

test('live ekart service checks v2 and v3 serviceability with surface fallback', function () {
    Http::fake([
        'https://app.elite.ekartlogistics.in/integrations/v2/auth/token/EKART_TEST_CLIENT' => Http::response([
            'access_token' => 'live_jwt_token_123',
            'expires_in' => 86400,
        ], 200),
        'https://app.elite.ekartlogistics.in/api/v2/serviceability/751001' => Http::response([
            'status' => true,
            'pincode' => 751001,
            'remark' => 'Pincode is serviceable',
            'details' => [
                'cod' => true,
                'max_cod_amount' => 49999,
                'forward_pickup' => true,
                'forward_drop' => true,
                'city' => 'Bhubaneshwar',
                'state' => 'Orissa',
            ],
        ], 200),
        'https://app.elite.ekartlogistics.in/data/v3/serviceability' => Http::sequence()
            ->push([], 200) // EXPRESS returns empty
            ->push([[
                'tat' => ['min' => 1, 'max' => 2],
                'forwardDeliveredCharges' => [
                    'totalForwardDeliveredEstimate' => '106.20',
                ],
            ]], 200),
    ]);

    $service = new EkartDeliveryService(makeLiveEkartPartner());
    $result = $service->checkPincodeServiceability('751001', true, [
        'invoice_amount' => 598,
        'weight_grams' => 490,
        'service_type' => 'EXPRESS',
    ]);

    expect($result['serviceable'])->toBeTrue()
        ->and($result['cod_available'])->toBeTrue()
        ->and($result['city'])->toBe('Bhubaneshwar')
        ->and($result['tat_min'])->toBe(1)
        ->and($result['tat_max'])->toBe(2)
        ->and($result['estimated_freight'])->toBe(106.2)
        ->and($result['service_type'])->toBe('SURFACE')
        ->and($result['sandbox'])->toBeFalse();
});

test('live ekart service surfaces failure and does not fabricate tracking on package create error', function () {
    Http::fake([
        'https://app.elite.ekartlogistics.in/integrations/v2/auth/token/EKART_TEST_CLIENT' => Http::response([
            'access_token' => 'live_jwt_token_123',
            'expires_in' => 86400,
        ], 200),
        'https://app.elite.ekartlogistics.in/api/v1/package/create' => Http::response([
            'statusCode' => 400,
            'message' => 'SWIFT_VALIDATION_EXCEPTION',
            'description' => 'Invalid pickup_location alias',
        ], 400),
    ]);

    $order = createSampleOrder();
    $service = new EkartDeliveryService(makeLiveEkartPartner());

    expect(fn () => $service->createShipment($order, 'SURFACE'))
        ->toThrow(RuntimeException::class, 'Invalid pickup_location alias');

    $order->refresh();
    expect($order->order_status)->toBe('confirmed')
        ->and($order->shipment)->not->toBeNull()
        ->and($order->shipment->status)->toBe('failed')
        ->and($order->shipment->tracking_number)->toBeNull()
        ->and($order->shipment->last_error)->toBe('Invalid pickup_location alias');
});

test('live ekart service creates, tracks with bearer token, fetches label, and cancels shipment', function () {
    Http::fake([
        'https://app.elite.ekartlogistics.in/integrations/v2/auth/token/EKART_TEST_CLIENT' => Http::response([
            'access_token' => 'live_jwt_token_123',
            'expires_in' => 86400,
        ], 200),
        'https://app.elite.ekartlogistics.in/api/v1/package/create' => Http::response([
            'status' => true,
            'tracking_id' => 'EKTLIVE987654',
            'barcodes' => ['wbn' => 'WBNLIVE987654'],
        ], 200),
        'https://app.elite.ekartlogistics.in/api/v1/track/EKTLIVE987654' => Http::response([
            'edd' => '2026-12-30',
            'track' => [
                'status' => 'Delivered',
                'details' => [
                    [
                        'status' => 'Picked Up',
                        'ctime' => 1766700000,
                        'location' => 'Bhubaneswar Hub',
                        'desc' => 'Picked up from seller',
                    ],
                    [
                        'status' => 'Delivered',
                        'ctime' => 1766800000,
                        'location' => 'Saheed Nagar',
                        'desc' => 'Delivered to consignee',
                    ],
                ],
            ],
        ], 200),
        'https://app.elite.ekartlogistics.in/api/v1/package/label' => Http::response(
            '%PDF-1.4 fake label content',
            200,
            ['Content-Type' => 'application/pdf']
        ),
        'https://app.elite.ekartlogistics.in/api/v1/package/cancel*' => Http::response(['status' => true], 200),
    ]);

    $order = createSampleOrder();
    $service = new EkartDeliveryService(makeLiveEkartPartner());

    $shipment = $service->createShipment($order, 'SURFACE');
    expect($shipment->tracking_number)->toBe('EKTLIVE987654')
        ->and($shipment->waybill)->toBe('WBNLIVE987654')
        ->and($shipment->status)->toBe('manifested')
        ->and($order->fresh()->order_status)->toBe('shipped');

    $label = $service->getShippingLabel($shipment);
    expect($label['type'])->toBe('pdf')
        ->and($label['content'])->toStartWith('%PDF-1.4');

    $tracking = $service->trackShipment($shipment);
    expect($tracking['status'])->toBe('success')
        ->and($tracking['shipment_status'])->toBe('delivered')
        ->and($order->fresh()->order_status)->toBe('delivered')
        ->and($order->fresh()->payment_status)->toBe('paid');

    // Delivered shipments cannot be cancelled
    expect(fn () => $service->cancelShipment($shipment->fresh()))
        ->toThrow(RuntimeException::class);

    // Another non-delivered order cancels cleanly
    $order2 = createSampleOrder();
    $shipment2 = $service->createShipment($order2, 'SURFACE');
    expect($service->cancelShipment($shipment2, 'Customer requested cancellation'))->toBeTrue()
        ->and($shipment2->fresh()->status)->toBe('cancelled')
        ->and($order2->fresh()->order_status)->toBe('cancelled');

    Http::assertSent(fn ($req) => str_contains($req->url(), '/api/v1/track/') && $req->hasHeader('Authorization', 'Bearer live_jwt_token_123'));
});

test('sandbox ekart service supports serviceability, milestone progression, and cancellation', function () {
    $partner = DeliveryPartner::create([
        'name' => 'Ekart Sandbox',
        'code' => 'ekart',
        'pickup_pincode' => '751012',
        'default_service_type' => 'SURFACE',
        'is_sandbox' => true,
        'is_default' => true,
        'is_active' => true,
    ]);

    $service = new EkartDeliveryService($partner);

    expect($service->checkPincodeServiceability('999999')['serviceable'])->toBeFalse();
    expect($service->checkPincodeServiceability('751001', true)['serviceable'])->toBeTrue();

    $order = createSampleOrder();
    $shipment = $service->createShipment($order);
    expect($shipment->tracking_number)->toStartWith('EKT')
        ->and($shipment->status)->toBe('manifested');

    $service->advanceSandboxMilestone($shipment);
    expect($shipment->fresh()->status)->toBe('picked_up');

    $service->advanceSandboxMilestone($shipment->fresh());
    expect($shipment->fresh()->status)->toBe('in_transit');

    $service->advanceSandboxMilestone($shipment->fresh());
    expect($shipment->fresh()->status)->toBe('out_for_delivery');

    $service->advanceSandboxMilestone($shipment->fresh());
    expect($shipment->fresh()->status)->toBe('delivered')
        ->and($order->fresh()->order_status)->toBe('delivered')
        ->and($order->fresh()->payment_status)->toBe('paid');
});
