<?php

use App\Models\Coupon;
use App\Models\DeliveryPartner;
use App\Models\Order;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\DeliveryPartnerSeeder;

beforeEach(function () {
    $this->seed(DeliveryPartnerSeeder::class);
});

function createProduct(array $overrides = []): Product
{
    return Product::create(array_merge([
        'name' => 'Onion Hair Oil',
        'slug' => 'onion-hair-oil-'.uniqid(),
        'sku' => 'TC45-OHO-200',
        'price' => 349.00,
        'stock' => 15,
        'weight_grams' => 240,
        'is_active' => true,
    ], $overrides));
}

test('public pincode check validates format and returns ekart serviceability', function () {
    $this->postJson('/shipping/check-pincode', ['pincode' => '123'])
        ->assertOk()
        ->assertJson(['serviceable' => false]);

    $this->postJson('/shipping/check-pincode', ['pincode' => '999999'])
        ->assertOk()
        ->assertJson(['serviceable' => false]);

    $this->postJson('/shipping/check-pincode', ['pincode' => '751001', 'is_cod' => true])
        ->assertOk()
        ->assertJson([
            'serviceable' => true,
            'pincode' => '751001',
            'cod_available' => true,
            'carrier' => 'Ekart Logistics',
        ]);
});

test('guests are redirected from checkout and orders routes', function () {
    $this->get('/checkout')->assertRedirect('/login');
    $this->get('/account/orders')->assertRedirect('/login');
});

test('COD checkout is rejected and customer can checkout online, auto-manifest Ekart shipment, track order, and cancel before transit', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $product = createProduct(['price' => 300.00, 'stock' => 10]);

    $coupon = Coupon::create([
        'code' => 'HERB50',
        'name' => 'Herbal Discount',
        'type' => 'fixed',
        'value' => 50,
        'per_user_limit' => 5,
        'is_active' => true,
    ]);

    $this->actingAs($customer)->post('/cart/items', [
        'product_id' => $product->id,
        'quantity' => 2,
    ])->assertRedirect();

    $this->actingAs($customer)->post('/cart/coupon', ['code' => 'HERB50'])->assertRedirect();

    // COD option is completely disabled
    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Ananya Mishra',
        'customer_email' => 'ananya@example.com',
        'customer_phone' => '9876543210',
        'shipping_address_line_1' => '12 Forest Park',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751009',
        'payment_method' => 'cod',
    ])->assertSessionHasErrors('payment_method');

    // Unserviceable pincode must fail checkout and preserve stock
    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Ananya Mishra',
        'customer_email' => 'ananya@example.com',
        'customer_phone' => '9876543210',
        'shipping_address_line_1' => '12 Forest Park',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '999999',
        'payment_method' => 'online',
    ])->assertSessionHasErrors('shipping_pincode');

    expect($product->fresh()->stock)->toBe(10);

    // Serviceable pincode completes checkout (subtotal 600 >= 499 free shipping, minus 50 coupon = 550)
    $response = $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Ananya Mishra',
        'customer_email' => 'ananya@example.com',
        'customer_phone' => '9876543210',
        'shipping_address_line_1' => '12 Forest Park',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751009',
        'payment_method' => 'online',
        'save_address' => true,
    ]);

    $order = Order::first();
    $response->assertRedirect(route('checkout.payment', $order));
    app(\App\Services\OrderService::class)->completeOnlinePayment($order, 'pay_OnlineFlow1', ['verified' => true], 'razorpay');

    $order = Order::with('shipment')->first();
    expect($order)->not->toBeNull()
        ->and((float) $order->subtotal)->toBe(600.0)
        ->and((float) $order->discount_amount)->toBe(50.0)
        ->and((float) $order->shipping_charges)->toBe(0.0)
        ->and((float) $order->total_amount)->toBe(550.0)
        ->and($order->order_status)->toBe('shipped')
        ->and($order->shipment)->not->toBeNull()
        ->and($order->shipment->tracking_number)->toStartWith('EKT')
        ->and($product->fresh()->stock)->toBe(8)
        ->and($coupon->fresh()->usage_count)->toBe(1)
        ->and($customer->addresses()->count())->toBe(1);

    // Customer confirmation, order list, order details, and public track order work
    $this->actingAs($customer)->get(route('orders.confirmation', $order))->assertOk();
    $this->actingAs($customer)->get(route('account.orders'))->assertOk();
    $this->actingAs($customer)->get(route('account.orders.show', $order))->assertOk();
    $this->get(route('track-order', ['tracking_number' => $order->shipment->tracking_number]))->assertOk();
    $this->get(route('track-order', ['tracking_number' => $order->order_number]))->assertOk();

    // Another customer cannot view or cancel this order
    $otherCustomer = User::factory()->create(['role' => 'customer']);
    $this->actingAs($otherCustomer)->get(route('account.orders.show', $order))->assertNotFound();

    // Customer cancels order while manifested -> shipment cancelled + stock & coupon restored
    $this->actingAs($customer)->post(route('account.orders.cancel', $order))->assertRedirect();
    expect($order->fresh()->order_status)->toBe('cancelled')
        ->and($order->shipment->fresh()->status)->toBe('cancelled')
        ->and($product->fresh()->stock)->toBe(10)
        ->and($coupon->fresh()->usage_count)->toBe(0);
});

test('online payment flow handles failure rollback and success dispatch', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $product = createProduct(['price' => 250.00, 'stock' => 5]);
    $coupon = Coupon::create([
        'code' => 'ONCE25',
        'name' => 'Single Use',
        'type' => 'fixed',
        'value' => 25,
        'per_user_limit' => 1,
        'is_active' => true,
    ]);

    $this->actingAs($customer)->post('/cart/items', [
        'product_id' => $product->id,
        'quantity' => 1,
    ]);
    $this->actingAs($customer)->post('/cart/coupon', ['code' => 'ONCE25']);

    // Subtotal 250 < 499 => shipping 49, minus 25 coupon => total 274
    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Kiran Sahoo',
        'customer_phone' => '9876543211',
        'shipping_address_line_1' => 'Plot 5, Patia',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751024',
        'payment_method' => 'online',
    ]);

    $order = Order::first();
    expect((float) $order->shipping_charges)->toBe(49.0)
        ->and((float) $order->total_amount)->toBe(274.0)
        ->and($order->order_status)->toBe('pending')
        ->and($product->fresh()->stock)->toBe(4)
        ->and($coupon->fresh()->usage_count)->toBe(1);

    // Failed payment restores stock + coupon usage and keeps cart items for retry
    $this->actingAs($customer)->post(route('checkout.payment.confirm', $order), [
        'action' => 'fail',
    ])->assertRedirect(route('checkout.index'));

    expect($order->fresh()->payment_status)->toBe('failed')
        ->and($order->fresh()->order_status)->toBe('cancelled')
        ->and($product->fresh()->stock)->toBe(5)
        ->and($coupon->fresh()->usage_count)->toBe(0)
        ->and($customer->cart->items()->count())->toBe(1);

    // Retry and verify via Razorpay order creation + HMAC-SHA256 signature verification
    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Kiran Sahoo',
        'customer_phone' => '9876543211',
        'shipping_address_line_1' => 'Plot 5, Patia',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751024',
        'payment_method' => 'online',
    ]);

    $order2 = Order::latest('id')->first();

    // Unverified confirmPayment success shortcut must be rejected
    $this->actingAs($customer)->post(route('checkout.payment.confirm', $order2), [
        'action' => 'success',
    ])->assertSessionHasErrors('action');
    expect($order2->fresh()->payment_status)->toBe('pending');

    config([
        'services.razorpay.key_id' => 'rzp_test_dummykey',
        'services.razorpay.key_secret' => 'dummy_secret_value',
    ]);

    $mockRazorpay = Mockery::mock(\App\Services\RazorpayService::class)->makePartial();
    $mockRazorpay->shouldReceive('createOrder')
        ->once()
        ->with(27400, 'INR', $order2->order_number, Mockery::type('array'))
        ->andReturn([
            'order_id' => 'order_RzpTest123',
            'amount' => 27400,
            'currency' => 'INR',
        ]);
    app()->instance(\App\Services\RazorpayService::class, $mockRazorpay);

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [
        'order_id' => $order2->id,
    ])->assertOk()->assertJson([
        'order_id' => 'order_RzpTest123',
        'amount' => 27400,
        'currency' => 'INR',
    ]);

    // Missing fields return 400
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $order2->id,
    ])->assertStatus(400);

    // Mismatched razorpay_order_id returns 400 and does not mark paid
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $order2->id,
        'razorpay_order_id' => 'order_Wrong999',
        'razorpay_payment_id' => 'pay_RzpTest456',
        'razorpay_signature' => hash_hmac('sha256', 'order_Wrong999|pay_RzpTest456', 'dummy_secret_value'),
    ])->assertStatus(400)->assertJson(['verified' => false]);
    expect($order2->fresh()->payment_status)->toBe('pending');

    // Invalid signature returns 400 and does not mark paid
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $order2->id,
        'razorpay_order_id' => 'order_RzpTest123',
        'razorpay_payment_id' => 'pay_RzpTest456',
        'razorpay_signature' => 'invalid_signature',
    ])->assertStatus(400)->assertJson(['verified' => false]);
    expect($order2->fresh()->payment_status)->toBe('pending');

    // Valid HMAC-SHA256 signature succeeds and dispatches order
    $validSignature = hash_hmac('sha256', 'order_RzpTest123|pay_RzpTest456', 'dummy_secret_value');
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $order2->id,
        'razorpay_order_id' => 'order_RzpTest123',
        'razorpay_payment_id' => 'pay_RzpTest456',
        'razorpay_signature' => $validSignature,
    ])->assertOk()->assertJson([
        'verified' => true,
        'order_id' => $order2->id,
        'payment_id' => 'pay_RzpTest456',
        'redirect_url' => route('orders.confirmation', $order2),
    ]);

    expect($order2->fresh()->payment_status)->toBe('paid')
        ->and($order2->fresh()->payment_reference)->toBe('pay_RzpTest456')
        ->and($order2->fresh()->order_status)->toBe('shipped')
        ->and($order2->shipment->fresh()->tracking_number)->toStartWith('EKT')
        ->and($customer->cart->items()->count())->toBe(0);

    // Same user cannot reuse ONCE25 after confirmed order
    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/cart/coupon', ['code' => 'ONCE25'])
        ->assertSessionHasErrors('code');
});

test('razorpay create-order validates minimum amount and maps auth and api errors', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $otherCustomer = User::factory()->create(['role' => 'customer']);
    $product = createProduct(['price' => 0.50, 'stock' => 5]);
    StoreSetting::setValue('shipping_charge', '0');

    config([
        'services.razorpay.key_id' => 'rzp_test_dummykey',
        'services.razorpay.key_secret' => 'dummy_secret_value',
    ]);

    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Low Amount',
        'customer_phone' => '9876543211',
        'shipping_address_line_1' => 'Plot 5, Patia',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751024',
        'payment_method' => 'online',
    ]);
    $lowOrder = Order::latest('id')->first();

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [
        'order_id' => $lowOrder->id,
    ])->assertStatus(400);

    $this->actingAs($otherCustomer)->postJson(route('api.razorpay.create-order'), [
        'order_id' => $lowOrder->id,
    ])->assertNotFound();

    $lowOrder->update(['total_amount' => 199.00]);

    $authFailMock = Mockery::mock(\App\Services\RazorpayService::class)->makePartial();
    $authFailMock->shouldReceive('createOrder')
        ->once()
        ->andThrow(new \Razorpay\Api\Errors\Error('Authentication failed', 'BAD_REQUEST_ERROR', 401));
    app()->instance(\App\Services\RazorpayService::class, $authFailMock);

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [
        'order_id' => $lowOrder->id,
    ])->assertStatus(401);

    $apiFailMock = Mockery::mock(\App\Services\RazorpayService::class)->makePartial();
    $apiFailMock->shouldReceive('createOrder')
        ->once()
        ->andThrow(new \Razorpay\Api\Errors\Error('Server down', 'SERVER_ERROR', 500));
    app()->instance(\App\Services\RazorpayService::class, $apiFailMock);

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [
        'order_id' => $lowOrder->id,
    ])->assertStatus(500);
});

test('ekart webhook enforces secret and updates shipment and order status', function () {
    $partner = DeliveryPartner::where('code', 'ekart')->first();
    $partner->update(['webhook_secret' => 'super-secret-hook']);

    $customer = User::factory()->create();
    $product = createProduct(['price' => 550.00, 'stock' => 5]);
    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Smita Panda',
        'customer_phone' => '9876543212',
        'shipping_address_line_1' => 'Lane 4',
        'shipping_city' => 'Cuttack',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '753001',
        'payment_method' => 'online',
    ]);

    $order = Order::first();
    app(\App\Services\OrderService::class)->completeOnlinePayment($order, 'pay_HookTest1', ['verified' => true], 'razorpay');
    $order = $order->fresh('shipment');
    $awb = $order->shipment->tracking_number;

    $this->postJson('/webhooks/ekart', [
        'tracking_id' => $awb,
        'status' => 'Delivered',
    ])->assertUnauthorized();

    $this->withHeader('X-Webhook-Secret', 'super-secret-hook')
        ->postJson('/webhooks/ekart', [
            'tracking_id' => $awb,
            'status' => 'Delivered',
            'location' => 'Cuttack Hub',
            'description' => 'Handed over to recipient',
        ])
        ->assertOk()
        ->assertJson([
            'status' => 'success',
            'shipment_status' => 'delivered',
            'order_status' => 'delivered',
        ]);

    expect($order->fresh()->payment_status)->toBe('paid')
        ->and($order->fresh()->delivered_at)->not->toBeNull();
});

test('admin can manage delivery partners, shipping settings, manual dispatch, sandbox progression, and thermal label', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $customer = User::factory()->create(['role' => 'customer']);

    // Non-admin cannot access admin logistics routes
    $this->actingAs($customer)->get(route('admin.orders.index'))->assertForbidden();
    $this->actingAs($customer)->get(route('admin.delivery-partners.index'))->assertForbidden();

    // Admin sets auto-create off and updates shipping fee
    $this->actingAs($admin)->post(route('admin.shipping-settings.save'), [
        'shipping_charge' => 60,
        'free_shipping_threshold' => 1000,
        'auto_create_shipment' => false,
        'default_service_type' => 'SURFACE',
    ])->assertRedirect();

    expect(StoreSetting::shippingConfig()['shipping_charge'])->toBe(60.0)
        ->and(StoreSetting::shippingConfig()['auto_create_shipment'])->toBeFalse();

    // Customer places online order without auto-manifest
    $product = createProduct(['price' => 300.00, 'stock' => 6]);
    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Bijoy Nayak',
        'customer_phone' => '9876543213',
        'shipping_address_line_1' => 'Unit 9',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751022',
        'payment_method' => 'online',
    ]);

    $order = Order::first();
    app(\App\Services\OrderService::class)->completeOnlinePayment($order, 'pay_AdminTest1', ['verified' => true], 'razorpay');
    $order = $order->fresh('shipment');
    expect($order->shipment)->toBeNull()
        ->and((float) $order->shipping_charges)->toBe(60.0);

    // Admin views orders list, detail, dispatches manually via Ekart, advances sandbox milestone, prints label
    $this->actingAs($admin)->get(route('admin.orders.index'))->assertOk();
    $this->actingAs($admin)->get(route('admin.orders.show', $order))->assertOk();
    $this->actingAs($admin)->get(route('admin.delivery-partners.index'))->assertOk();

    $this->actingAs($admin)->post(route('admin.orders.shipment.create', $order), [
        'partner_code' => 'ekart',
        'service_type' => 'SURFACE',
    ])->assertRedirect();

    expect($order->fresh()->shipment->tracking_number)->toStartWith('EKT');

    $this->actingAs($admin)->post(route('admin.orders.shipment.advance-sandbox', $order))->assertRedirect();
    $order->refresh();
    expect($order->shipment->status)->toBe('picked_up');

    $this->actingAs($admin)->get(route('admin.orders.shipping-label', $order))
        ->assertOk()
        ->assertSee($order->order_number)
        ->assertSee($order->shipment->tracking_number);

    // Admin cancelling shipment also cancels order and restores stock
    $this->actingAs($admin)->post(route('admin.orders.shipment.cancel', $order), [
        'reason' => 'Test cancel',
    ])->assertRedirect();
    expect($order->fresh()->shipment->status)->toBe('cancelled')
        ->and($order->fresh()->order_status)->toBe('cancelled')
        ->and($product->fresh()->stock)->toBe(6);

    // Admin can set partner default and toggle active status
    $mockPartner = DeliveryPartner::where('code', 'mock')->first();
    $this->actingAs($admin)->patch(route('admin.delivery-partners.default', $mockPartner))->assertRedirect();
    expect($mockPartner->fresh()->is_default)->toBeTrue();

    // Updating partner without sending api_secret preserves existing secret
    $ekart = DeliveryPartner::where('code', 'ekart')->first();
    $ekart->update(['api_secret' => 'keep-this-secret']);
    $this->actingAs($admin)->put(route('admin.delivery-partners.update', $ekart), [
        'name' => 'Ekart Logistics Updated',
        'code' => 'ekart',
        'client_id' => 'NEW_CLIENT',
        'api_key' => 'user@example.com',
        'api_secret' => '',
        'api_base_url' => 'https://app.elite.ekartlogistics.in',
        'pickup_pincode' => '751012',
        'default_service_type' => 'SURFACE',
        'is_sandbox' => true,
        'is_default' => true,
        'is_active' => true,
    ])->assertRedirect();

    expect($ekart->fresh()->api_secret)->toBe('keep-this-secret')
        ->and($ekart->fresh()->name)->toBe('Ekart Logistics Updated');
});

test('cart coupon removal, clear bag, checkout detachment, and per-user limit enforcement work cleanly', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $product = createProduct(['price' => 300.00, 'stock' => 10]);
    $coupon = Coupon::create([
        'code' => 'LIMIT1',
        'name' => 'Single Use Offer',
        'type' => 'fixed',
        'value' => 50,
        'per_user_limit' => 1,
        'is_active' => true,
    ]);

    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/cart/coupon', ['code' => 'LIMIT1']);
    expect($customer->cart->fresh()->coupon_id)->toBe($coupon->id);

    // Explicit remove coupon clears DB coupon_id and Inertia shared cart.coupon
    $this->actingAs($customer)->delete('/cart/coupon')->assertRedirect();
    expect($customer->cart->fresh()->coupon_id)->toBeNull();

    // Clear bag also clears coupon_id
    $this->actingAs($customer)->post('/cart/coupon', ['code' => 'LIMIT1']);
    expect($customer->cart->fresh()->coupon_id)->toBe($coupon->id);
    $this->actingAs($customer)->delete('/cart/items')->assertRedirect();
    expect($customer->cart->fresh()->coupon_id)->toBeNull()
        ->and($customer->cart->items()->count())->toBe(0);

    // Re-add item, apply LIMIT1, and complete online checkout -> cart.coupon_id must be cleared
    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/cart/coupon', ['code' => 'LIMIT1']);
    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Asha Rao',
        'customer_phone' => '9876543214',
        'shipping_address_line_1' => 'Plot 10',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751001',
        'payment_method' => 'online',
    ])->assertRedirect();

    $firstOrder = Order::latest('id')->first();
    app(\App\Services\OrderService::class)->completeOnlinePayment($firstOrder, 'pay_CouponTest1', ['verified' => true], 'razorpay');

    expect($customer->cart->fresh()->coupon_id)->toBeNull();

    // Even if coupon_id were force-attached to cart, discount() & checkout ignore it once per_user_limit is met
    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $customer->cart->forceFill(['coupon_id' => $coupon->id])->save();

    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Asha Rao',
        'customer_phone' => '9876543214',
        'shipping_address_line_1' => 'Plot 10',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751001',
        'payment_method' => 'online',
    ])->assertRedirect();

    $secondOrder = Order::latest('id')->first();
    expect((float) $secondOrder->discount_amount)->toBe(0.0)
        ->and($secondOrder->coupon_code)->toBeNull()
        ->and((float) $secondOrder->total_amount)->toBe(349.0);
});

test('tracking lookup for confirmed order without AWB returns awaiting_dispatch notice instead of error', function () {
    $customer = User::factory()->create();
    $product = createProduct(['price' => 300.00, 'stock' => 5]);
    StoreSetting::setValue('ekart_auto_create_shipment', '0');

    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Neha Sen',
        'customer_phone' => '9876543215',
        'shipping_address_line_1' => 'Sector 2',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751001',
        'payment_method' => 'online',
    ]);

    $order = Order::first();
    app(\App\Services\OrderService::class)->completeOnlinePayment($order, 'pay_TrackTest1', ['verified' => true], 'razorpay');
    $response = $this->get('/track-order?tracking_number='.$order->order_number);
    $response->assertOk();
    $page = $response->viewData('page');
    expect($page['props']['error'])->toBeNull()
        ->and($page['props']['pendingInfo']['order_number'])->toBe($order->order_number)
        ->and($page['props']['pendingInfo']['order_status'])->toBe('confirmed');
});

test('cart page shows active in-stock related products excluding items already in cart and prioritizing matching categories', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $catHair = \App\Models\Category::create(['name' => 'Hair Care', 'slug' => 'hair-care', 'is_active' => true]);
    $catSkin = \App\Models\Category::create(['name' => 'Skin Care', 'slug' => 'skin-care', 'is_active' => true]);

    $inCart = createProduct(['name' => 'In Cart Oil', 'sku' => 'REL-1', 'category_id' => $catHair->id, 'stock' => 5]);
    $sameCat = createProduct(['name' => 'Same Cat Shampoo', 'sku' => 'REL-2', 'category_id' => $catHair->id, 'stock' => 5, 'is_featured' => false]);
    $otherCat = createProduct(['name' => 'Other Cat Soap', 'sku' => 'REL-3', 'category_id' => $catSkin->id, 'stock' => 5, 'is_featured' => true]);
    $outOfStock = createProduct(['name' => 'Out Of Stock Oil', 'sku' => 'REL-4', 'category_id' => $catHair->id, 'stock' => 0]);
    $inactive = createProduct(['name' => 'Inactive Oil', 'sku' => 'REL-5', 'category_id' => $catHair->id, 'stock' => 5, 'is_active' => false]);

    $this->actingAs($customer)->post('/cart/items', ['product_id' => $inCart->id, 'quantity' => 1]);

    $page = $this->actingAs($customer)->get(route('cart.index'))->assertOk()->viewData('page');
    $related = collect($page['props']['relatedProducts']);
    $ids = $related->pluck('id')->all();

    expect($ids)->not->toContain($inCart->id)
        ->not->toContain($outOfStock->id)
        ->not->toContain($inactive->id)
        ->toContain($sameCat->id)
        ->toContain($otherCat->id)
        ->and($related->first()['id'])->toBe($sameCat->id);
});
