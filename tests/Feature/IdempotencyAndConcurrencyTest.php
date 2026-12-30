<?php

use App\Models\Coupon;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use App\Models\WebhookEvent;
use App\Services\EkartService;
use App\Services\OrderService;
use App\Services\RazorpayService;
use Database\Seeders\DeliveryPartnerSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

beforeEach(function () {
    $this->seed(DeliveryPartnerSeeder::class);

    config([
        'services.razorpay.key_id' => 'rzp_test_idem_key',
        'services.razorpay.key_secret' => 'idem_api_secret_123',
        'services.razorpay.webhook_secret' => 'idem_hook_secret_xyz',
    ]);
});

function idemProduct(float $price = 599.00, int $stock = 10): Product
{
    return Product::create([
        'name' => 'Idempotency Oil',
        'slug' => 'idem-oil-'.uniqid(),
        'sku' => 'IDEM-'.uniqid(),
        'price' => $price,
        'stock' => $stock,
        'weight_grams' => 250,
        'is_active' => true,
    ]);
}

function checkoutPayload(string $idempotencyKey, string $method = 'online'): array
{
    return [
        'idempotency_key' => $idempotencyKey,
        'customer_name' => 'Aarav Patel',
        'customer_email' => 'aarav@example.com',
        'customer_phone' => '9876543210',
        'shipping_address_line_1' => '88 Nayapalli',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751012',
        'payment_method' => $method,
    ];
}

test('duplicate POST /checkout with same idempotency_key returns existing order without double-charging stock or coupon', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $other = User::factory()->create(['role' => 'customer']);
    $product = idemProduct(599.00, 10);
    $coupon = Coupon::create([
        'code' => 'IDEM50',
        'name' => 'Idem Discount',
        'type' => 'fixed',
        'value' => 50,
        'per_user_limit' => 5,
        'is_active' => true,
    ]);

    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/cart/coupon', ['code' => 'IDEM50']);

    $key = (string) Str::uuid();
    $res1 = $this->actingAs($customer)->post('/checkout', checkoutPayload($key, 'online'));
    $order = Order::firstOrFail();
    $res1->assertRedirect(route('checkout.payment', $order));

    // Duplicate retry with identical key returns the same order
    $res2 = $this->actingAs($customer)->post('/checkout', checkoutPayload($key, 'online'));
    $res2->assertRedirect(route('checkout.payment', $order));

    expect(Order::count())->toBe(1)
        ->and($order->idempotency_key)->toBe($key)
        ->and($product->fresh()->stock)->toBe(9)
        ->and($coupon->fresh()->usage_count)->toBe(1)
        ->and($order->payments()->count())->toBe(1);

    // Another user cannot hijack the same idempotency_key
    $this->actingAs($other)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($other)->post('/checkout', checkoutPayload($key, 'online'))
        ->assertSessionHasErrors('cart');
    expect(Order::count())->toBe(1);

    // After order is marked paid, retrying the old checkout key redirects to confirmation
    $order->update(['payment_status' => 'paid', 'order_status' => 'confirmed']);
    $this->actingAs($customer)->post('/checkout', checkoutPayload($key, 'online'))
        ->assertRedirect(route('orders.confirmation', $order));

    // After order is cancelled, retrying the old checkout key redirects to order details
    $order->update(['payment_status' => 'failed', 'order_status' => 'cancelled']);
    $this->actingAs($customer)->post('/checkout', checkoutPayload($key, 'online'))
        ->assertRedirect(route('account.orders.show', $order));
});

test('create-order acquires atomic lock, returns 409 when contended, and persists unique razorpay_order_id column', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $product = idemProduct(599.00, 5);
    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/checkout', checkoutPayload((string) Str::uuid(), 'online'));
    $order = Order::firstOrFail();

    $mock = Mockery::mock(RazorpayService::class)->makePartial();
    $mock->shouldReceive('createOrder')
        ->once()
        ->andReturn([
            'order_id' => 'order_Locked001',
            'amount' => 59900,
            'currency' => 'INR',
        ]);
    app()->instance(RazorpayService::class, $mock);

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [
        'order_id' => $order->id,
    ])->assertOk()->assertJson(['order_id' => 'order_Locked001']);

    $payment = $order->payments()->latest()->firstOrFail();
    expect($payment->razorpay_order_id)->toBe('order_Locked001');

    // Simulate another worker holding the per-order creation lock
    $lock = Cache::lock("razorpay:create-order:{$order->id}", 15);
    expect($lock->get())->toBeTrue();
    try {
        config(['cache.default' => 'array']);
        // Force short lock wait behavior check via mocked lock timeout
        $mockLock = Mockery::mock(\Illuminate\Contracts\Cache\Lock::class);
        $mockLock->shouldReceive('block')
            ->once()
            ->andThrow(new \Illuminate\Contracts\Cache\LockTimeoutException);
        Cache::shouldReceive('lock')
            ->once()
            ->with("razorpay:create-order:{$order->id}", 15)
            ->andReturn($mockLock);

        $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [
            'order_id' => $order->id,
        ])->assertStatus(409);
    } finally {
        $lock->release();
    }
});

test('database enforces unique razorpay_order_id and transaction_id on payments', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $product = idemProduct(599.00, 10);

    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/checkout', checkoutPayload((string) Str::uuid(), 'online'));
    $order1 = Order::latest('id')->firstOrFail();
    $order1->latestPayment->update([
        'gateway' => 'razorpay',
        'razorpay_order_id' => 'order_UniqueCol1',
        'transaction_id' => 'pay_UniqueCol1',
    ]);

    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/checkout', checkoutPayload((string) Str::uuid(), 'online'));
    $order2 = Order::latest('id')->firstOrFail();

    expect(fn () => Payment::query()->whereKey($order2->latestPayment->id)->update([
        'razorpay_order_id' => 'order_UniqueCol1',
    ]))->toThrow(QueryException::class);

    expect(fn () => Payment::query()->whereKey($order2->latestPayment->id)->update([
        'transaction_id' => 'pay_UniqueCol1',
    ]))->toThrow(QueryException::class);
});

test('completeOnlinePayment does not invoke autoManifestIfEnabled when order was already paid', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $product = idemProduct(599.00, 5);
    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/checkout', checkoutPayload((string) Str::uuid(), 'online'));
    $order = Order::firstOrFail();

    // Simulate a stale Order object where another concurrent call already marked it paid in DB
    $staleOrder = clone $order;
    $order->update(['payment_status' => 'paid', 'order_status' => 'pending']);

    $ekartMock = Mockery::mock(EkartService::class);
    $ekartMock->shouldNotReceive('createShipment');
    app()->instance(EkartService::class, $ekartMock);

    app(OrderService::class)->completeOnlinePayment($staleOrder, 'pay_AlreadyPaid1', ['verified' => true], 'razorpay');
    expect($order->fresh()->shipment)->toBeNull();
});

test('webhook deduplicates by X-Razorpay-Event-Id and prevents duplicate failed attempts', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $product = idemProduct(599.00, 5);
    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/checkout', checkoutPayload((string) Str::uuid(), 'online'));
    $order = Order::firstOrFail();
    $order->latestPayment->update([
        'gateway' => 'razorpay',
        'razorpay_order_id' => 'order_Dedup01',
        'payload' => ['razorpay_order_id' => 'order_Dedup01', 'amount' => 59900, 'currency' => 'INR'],
    ]);

    $payload = [
        'event' => 'payment.failed',
        'payload' => [
            'payment' => [
                'entity' => [
                    'id' => 'pay_FailDedup1',
                    'order_id' => 'order_Dedup01',
                    'amount' => 59900,
                    'currency' => 'INR',
                    'error_code' => 'BAD_REQUEST_ERROR',
                    'error_reason' => 'card_declined',
                    'error_description' => 'Card declined by bank.',
                ],
            ],
        ],
    ];
    $raw = json_encode($payload, JSON_THROW_ON_ERROR);
    $sig = hash_hmac('sha256', $raw, 'idem_hook_secret_xyz');

    // First delivery
    $this->call('POST', route('webhooks.razorpay'), [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_ACCEPT' => 'application/json',
        'HTTP_X_RAZORPAY_SIGNATURE' => $sig,
        'HTTP_X_RAZORPAY_EVENT_ID' => 'evt_Fail001',
    ], $raw)->assertOk()->assertJson(['status' => 'processed']);

    // Exact retry with same X-Razorpay-Event-Id
    $this->call('POST', route('webhooks.razorpay'), [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_ACCEPT' => 'application/json',
        'HTTP_X_RAZORPAY_SIGNATURE' => $sig,
        'HTTP_X_RAZORPAY_EVENT_ID' => 'evt_Fail001',
    ], $raw)->assertOk()->assertJson(['status' => 'ok', 'duplicate' => true]);

    // Retry with new event_id but same payment_id still does not duplicate attempts array
    $this->call('POST', route('webhooks.razorpay'), [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_ACCEPT' => 'application/json',
        'HTTP_X_RAZORPAY_SIGNATURE' => $sig,
        'HTTP_X_RAZORPAY_EVENT_ID' => 'evt_Fail002',
    ], $raw)->assertOk()->assertJson(['status' => 'processed']);

    expect(WebhookEvent::count())->toBe(2)
        ->and($order->payments()->latest()->first()->payload['attempts'])->toHaveCount(1);
});
