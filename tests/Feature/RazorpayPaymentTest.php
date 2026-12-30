<?php

use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\OrderService;
use App\Services\RazorpayService;
use Database\Seeders\DeliveryPartnerSeeder;
use Razorpay\Api\Errors\Error as RazorpayError;

beforeEach(function () {
    $this->seed(DeliveryPartnerSeeder::class);

    config([
        'services.razorpay.key_id' => 'rzp_test_suite_key',
        'services.razorpay.key_secret' => 'suite_secret_123456',
    ]);
});

function rzpProduct(array $overrides = []): Product
{
    return Product::create(array_merge([
        'name' => 'Amla Digestion Powder',
        'slug' => 'amla-powder-'.uniqid(),
        'sku' => 'RZP-'.uniqid(),
        'price' => 299.00,
        'stock' => 20,
        'weight_grams' => 245,
        'is_active' => true,
    ], $overrides));
}

function createOnlineOrderFor(User $customer, float $price = 299.00, int $qty = 1): Order
{
    $product = rzpProduct(['price' => $price]);

    test()->actingAs($customer)->post('/cart/items', [
        'product_id' => $product->id,
        'quantity' => $qty,
    ]);

    test()->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Riya Sen',
        'customer_email' => $customer->email,
        'customer_phone' => '9876543210',
        'shipping_address_line_1' => '14 Saheed Nagar',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751007',
        'payment_method' => 'online',
    ]);

    return Order::with('latestPayment')->latest('id')->firstOrFail();
}

function bindRazorpayCreateMock(string $razorpayOrderId, int $expectedAmount, string $currency = 'INR'): void
{
    $mock = Mockery::mock(RazorpayService::class)->makePartial();
    $mock->shouldReceive('createOrder')
        ->once()
        ->with($expectedAmount, $currency, Mockery::type('string'), Mockery::type('array'))
        ->andReturn([
            'order_id' => $razorpayOrderId,
            'amount' => $expectedAmount,
            'currency' => $currency,
        ]);
    app()->instance(RazorpayService::class, $mock);
}

test('unauthenticated requests to razorpay endpoints return 401', function () {
    $this->postJson(route('api.razorpay.create-order'), ['order_id' => 1])->assertUnauthorized();
    $this->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => 1,
        'razorpay_order_id' => 'order_123',
        'razorpay_payment_id' => 'pay_123',
        'razorpay_signature' => 'sig_123',
    ])->assertUnauthorized();
});

test('payment page passes only public razorpay key and handles status redirects and ownership', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $other = User::factory()->create(['role' => 'customer']);
    $order = createOnlineOrderFor($customer);

    $response = $this->actingAs($customer)->get(route('checkout.payment', $order))->assertOk();
    $page = $response->viewData('page');

    expect($page['props']['razorpayKeyId'])->toBe('rzp_test_suite_key')
        ->and($page['props']['order']['customer_email'])->toBe($customer->email)
        ->and($response->getContent())->not->toContain('suite_secret_123456');

    $this->actingAs($other)->get(route('checkout.payment', $order))->assertNotFound();

    $order->update(['payment_status' => 'paid']);
    $this->actingAs($customer)->get(route('checkout.payment', $order))
        ->assertRedirect(route('orders.confirmation', $order));

    $cancelledOrder = createOnlineOrderFor($customer);
    $cancelledOrder->update(['order_status' => 'cancelled']);
    $this->actingAs($customer)->get(route('checkout.payment', $cancelledOrder))
        ->assertRedirect(route('account.orders.show', $cancelledOrder));
});

test('create-order validates input, ownership, state, minimum amount, and credentials', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $other = User::factory()->create(['role' => 'customer']);
    $order = createOnlineOrderFor($customer);

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [])
        ->assertStatus(400);

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), ['order_id' => 'abc'])
        ->assertStatus(400);

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), ['order_id' => 999999])
        ->assertNotFound();

    $this->actingAs($other)->postJson(route('api.razorpay.create-order'), ['order_id' => $order->id])
        ->assertNotFound();

    $order->update(['payment_method' => 'cod']);
    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), ['order_id' => $order->id])
        ->assertStatus(400);

    $order->update(['payment_method' => 'online', 'order_status' => 'cancelled']);
    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), ['order_id' => $order->id])
        ->assertStatus(400);

    $order->update(['order_status' => 'pending', 'payment_status' => 'paid']);
    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), ['order_id' => $order->id])
        ->assertStatus(409);

    $order->update(['payment_status' => 'pending', 'total_amount' => 0.99]);
    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), ['order_id' => $order->id])
        ->assertStatus(400);

    $order->update(['total_amount' => 299.00]);
    config(['services.razorpay.key_secret' => '']);
    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), ['order_id' => $order->id])
        ->assertStatus(401);
});

test('create-order ignores client amount tampering, persists pending payment, reuses matching order, and recreates on mismatch', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    StoreSetting::setValue('shipping_charge', '0');
    $order = createOnlineOrderFor($customer, 299.50, 2); // 599.00 => 59900 paise

    bindRazorpayCreateMock('order_First111', 59900, 'INR');

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [
        'order_id' => $order->id,
        'amount' => 100, // tampered client amount must be ignored
    ])->assertOk()->assertJson([
        'order_id' => 'order_First111',
        'amount' => 59900,
        'currency' => 'INR',
    ]);

    $payment = $order->payments()->latest()->firstOrFail();
    expect($payment->gateway)->toBe('razorpay')
        ->and($payment->status)->toBe('pending')
        ->and($payment->payload['razorpay_order_id'])->toBe('order_First111')
        ->and($payment->payload['amount'])->toBe(59900)
        ->and($payment->payload['currency'])->toBe('INR');

    // Second call with matching amount/currency reuses pending Razorpay order without invoking API again
    $reuseMock = Mockery::mock(RazorpayService::class)->makePartial();
    $reuseMock->shouldNotReceive('createOrder');
    app()->instance(RazorpayService::class, $reuseMock);

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [
        'order_id' => $order->id,
    ])->assertOk()->assertJson([
        'order_id' => 'order_First111',
        'amount' => 59900,
        'currency' => 'INR',
    ]);

    // If persisted order total changes, create-order creates a fresh Razorpay order
    $order->update(['total_amount' => 649.00]);
    bindRazorpayCreateMock('order_Second222', 64900, 'INR');

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [
        'order_id' => $order->id,
    ])->assertOk()->assertJson([
        'order_id' => 'order_Second222',
        'amount' => 64900,
        'currency' => 'INR',
    ]);

    expect($order->payments()->latest()->first()->payload['razorpay_order_id'])->toBe('order_Second222');
});

test('create-order creates a pending payment row if missing', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    StoreSetting::setValue('shipping_charge', '0');
    $order = createOnlineOrderFor($customer, 250.00, 1);
    $order->payments()->delete();

    bindRazorpayCreateMock('order_Recreated01', 25000, 'INR');

    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [
        'order_id' => $order->id,
    ])->assertOk()->assertJson([
        'order_id' => 'order_Recreated01',
        'amount' => 25000,
        'currency' => 'INR',
    ]);

    expect($order->payments()->count())->toBe(1)
        ->and($order->payments()->first()->payload['razorpay_order_id'])->toBe('order_Recreated01');
});

test('create-order maps invalid argument, auth error, api error, and unexpected failure', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $order = createOnlineOrderFor($customer, 300.00, 1);

    $invalidMock = Mockery::mock(RazorpayService::class)->makePartial();
    $invalidMock->shouldReceive('createOrder')->once()->andThrow(new \InvalidArgumentException('Bad amount'));
    app()->instance(RazorpayService::class, $invalidMock);
    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), ['order_id' => $order->id])
        ->assertStatus(400);

    $authMock = Mockery::mock(RazorpayService::class)->makePartial();
    $authMock->shouldReceive('createOrder')->once()->andThrow(new RazorpayError('Unauthorized', 'BAD_REQUEST_ERROR', 401));
    app()->instance(RazorpayService::class, $authMock);
    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), ['order_id' => $order->id])
        ->assertStatus(401);

    $apiMock = Mockery::mock(RazorpayService::class)->makePartial();
    $apiMock->shouldReceive('createOrder')->once()->andThrow(new RazorpayError('Gateway timeout', 'GATEWAY_ERROR', 504));
    app()->instance(RazorpayService::class, $apiMock);
    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), ['order_id' => $order->id])
        ->assertStatus(500);

    $unexpectedMock = Mockery::mock(RazorpayService::class)->makePartial();
    $unexpectedMock->shouldReceive('createOrder')->once()->andThrow(new \RuntimeException('Socket reset'));
    app()->instance(RazorpayService::class, $unexpectedMock);
    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), ['order_id' => $order->id])
        ->assertStatus(500);
});

test('verify-payment rejects missing fields, unauthorized access, state errors, replay attacks, and invalid signatures', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $other = User::factory()->create(['role' => 'customer']);
    $orderA = createOnlineOrderFor($customer, 200.00, 1);
    $orderB = createOnlineOrderFor($customer, 500.00, 1);

    $orderA->latestPayment->update(['gateway' => 'razorpay', 'payload' => ['razorpay_order_id' => 'order_A100']]);
    $orderB->latestPayment->update(['gateway' => 'razorpay', 'payload' => ['razorpay_order_id' => 'order_B500']]);

    foreach (['order_id', 'razorpay_order_id', 'razorpay_payment_id', 'razorpay_signature'] as $missingKey) {
        $payload = [
            'order_id' => $orderA->id,
            'razorpay_order_id' => 'order_A100',
            'razorpay_payment_id' => 'pay_A100',
            'razorpay_signature' => hash_hmac('sha256', 'order_A100|pay_A100', 'suite_secret_123456'),
        ];
        unset($payload[$missingKey]);

        $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), $payload)
            ->assertStatus(400)
            ->assertJson(['verified' => false]);
    }

    // Wrong user
    $this->actingAs($other)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $orderA->id,
        'razorpay_order_id' => 'order_A100',
        'razorpay_payment_id' => 'pay_A100',
        'razorpay_signature' => hash_hmac('sha256', 'order_A100|pay_A100', 'suite_secret_123456'),
    ])->assertNotFound();

    // Cross-order replay: valid signature for orderA submitted against orderB
    $validSigForA = hash_hmac('sha256', 'order_A100|pay_A100', 'suite_secret_123456');
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $orderB->id,
        'razorpay_order_id' => 'order_A100',
        'razorpay_payment_id' => 'pay_A100',
        'razorpay_signature' => $validSigForA,
    ])->assertStatus(400)->assertJson(['verified' => false]);
    expect($orderB->fresh()->payment_status)->toBe('pending');

    // Missing razorpay_order_id stored on pending payment
    $orderB->latestPayment->update(['payload' => []]);
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $orderB->id,
        'razorpay_order_id' => 'order_B500',
        'razorpay_payment_id' => 'pay_B500',
        'razorpay_signature' => hash_hmac('sha256', 'order_B500|pay_B500', 'suite_secret_123456'),
    ])->assertStatus(400)->assertJson(['verified' => false]);

    // Missing secret returns 401
    config(['services.razorpay.key_secret' => '']);
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $orderA->id,
        'razorpay_order_id' => 'order_A100',
        'razorpay_payment_id' => 'pay_A100',
        'razorpay_signature' => $validSigForA,
    ])->assertStatus(401);

    // Invalid signature returns 400 and does not mark paid
    config(['services.razorpay.key_secret' => 'suite_secret_123456']);
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $orderA->id,
        'razorpay_order_id' => 'order_A100',
        'razorpay_payment_id' => 'pay_A100',
        'razorpay_signature' => hash_hmac('sha256', 'order_A100|pay_A100', 'wrong_secret'),
    ])->assertStatus(400)->assertJson(['verified' => false]);
    expect($orderA->fresh()->payment_status)->toBe('pending');

    // Cancelled order rejected
    $orderA->update(['order_status' => 'cancelled']);
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $orderA->id,
        'razorpay_order_id' => 'order_A100',
        'razorpay_payment_id' => 'pay_A100',
        'razorpay_signature' => $validSigForA,
    ])->assertStatus(400);

    // COD order rejected
    $orderA->update(['order_status' => 'pending', 'payment_method' => 'cod']);
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $orderA->id,
        'razorpay_order_id' => 'order_A100',
        'razorpay_payment_id' => 'pay_A100',
        'razorpay_signature' => $validSigForA,
    ])->assertStatus(400);
});

test('verify-payment marks order paid, is idempotent for same payment id, rejects conflict, and blocks late fail', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $order = createOnlineOrderFor($customer, 599.00, 1);

    $order->latestPayment->update([
        'gateway' => 'razorpay',
        'payload' => [
            'razorpay_order_id' => 'order_Verify999',
            'amount' => 59900,
            'currency' => 'INR',
        ],
    ]);

    $paymentId = 'pay_Verify999';
    $validSignature = hash_hmac('sha256', 'order_Verify999|'.$paymentId, 'suite_secret_123456');

    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $order->id,
        'razorpay_order_id' => 'order_Verify999',
        'razorpay_payment_id' => $paymentId,
        'razorpay_signature' => $validSignature,
    ])->assertOk()->assertJson([
        'verified' => true,
        'order_id' => $order->id,
        'order_number' => $order->order_number,
        'payment_id' => $paymentId,
        'redirect_url' => route('orders.confirmation', $order),
    ]);

    $order->refresh();
    $payment = Payment::where('order_id', $order->id)->latest()->firstOrFail();

    expect($order->payment_status)->toBe('paid')
        ->and($order->payment_reference)->toBe($paymentId)
        ->and($order->order_status)->toBe('shipped')
        ->and($payment->gateway)->toBe('razorpay')
        ->and($payment->status)->toBe('paid')
        ->and($payment->transaction_id)->toBe($paymentId)
        ->and($payment->payload['razorpay_order_id'])->toBe('order_Verify999')
        ->and($payment->payload['razorpay_payment_id'])->toBe($paymentId)
        ->and($payment->payload['amount'])->toBe(59900)
        ->and($payment->payload['verified'])->toBeTrue();

    // Replaying identical verification payload returns 200 idempotently
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $order->id,
        'razorpay_order_id' => 'order_Verify999',
        'razorpay_payment_id' => $paymentId,
        'razorpay_signature' => $validSignature,
    ])->assertOk()->assertJson([
        'verified' => true,
        'payment_id' => $paymentId,
    ]);

    // Submitting a different payment_id for an already paid order returns 409
    $this->actingAs($customer)->postJson(route('api.razorpay.verify-payment'), [
        'order_id' => $order->id,
        'razorpay_order_id' => 'order_Verify999',
        'razorpay_payment_id' => 'pay_Other777',
        'razorpay_signature' => hash_hmac('sha256', 'order_Verify999|pay_Other777', 'suite_secret_123456'),
    ])->assertStatus(409);

    // Late fail request must never revert or cancel a paid order
    app(OrderService::class)->failOnlinePayment($order, 'stale cancel');
    expect($order->fresh()->payment_status)->toBe('paid')
        ->and($order->fresh()->order_status)->toBe('shipped');

    $this->actingAs($customer)->post(route('checkout.payment.confirm', $order), [
        'action' => 'fail',
    ])->assertRedirect(route('orders.confirmation', $order));
    expect($order->fresh()->payment_status)->toBe('paid');
});

test('razorpay service helpers validate configuration, minimum amount, and hmac signatures directly', function () {
    $service = app(RazorpayService::class);

    expect($service->isConfigured())->toBeTrue()
        ->and($service->keyId())->toBe('rzp_test_suite_key');

    $validSig = hash_hmac('sha256', 'order_X1|pay_Y1', 'suite_secret_123456');
    expect($service->verifyPaymentSignature('order_X1', 'pay_Y1', $validSig))->toBeTrue()
        ->and($service->verifyPaymentSignature('order_X2', 'pay_Y1', $validSig))->toBeFalse()
        ->and($service->verifyPaymentSignature('order_X1', 'pay_Y2', $validSig))->toBeFalse()
        ->and($service->verifyPaymentSignature('order_X1', 'pay_Y1', 'tampered'))->toBeFalse();

    expect(fn () => $service->createOrder(99, 'INR', 'RCPT-1'))
        ->toThrow(\InvalidArgumentException::class);

    config(['services.razorpay.key_id' => '']);
    expect($service->isConfigured())->toBeFalse()
        ->and($service->keyId())->toBeNull();
});

test('cancelling an order preserves razorpay_order_id in payment payload', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $order = createOnlineOrderFor($customer, 299.00, 1);

    $order->latestPayment->update([
        'gateway' => 'razorpay',
        'payload' => [
            'razorpay_order_id' => 'order_KeepAudit123',
            'amount' => 34800,
            'currency' => 'INR',
        ],
    ]);

    $this->actingAs($customer)->post(route('checkout.payment.confirm', $order), [
        'action' => 'fail',
    ])->assertRedirect(route('checkout.index'));

    $payment = $order->payments()->latest()->firstOrFail();
    expect($payment->status)->toBe('failed')
        ->and($payment->payload['razorpay_order_id'])->toBe('order_KeepAudit123')
        ->and($payment->payload['amount'])->toBe(34800)
        ->and($payment->payload['reason'])->toBe('Payment declined or cancelled by customer.');
});
