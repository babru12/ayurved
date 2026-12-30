<?php

use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use App\Services\OrderService;
use Database\Seeders\DeliveryPartnerSeeder;

beforeEach(function () {
    $this->seed(DeliveryPartnerSeeder::class);

    config([
        'services.razorpay.key_id' => 'rzp_test_hook_key',
        'services.razorpay.key_secret' => 'hook_api_secret_123',
        'services.razorpay.webhook_secret' => 'hook_signing_secret_xyz',
    ]);
});

function hookOrder(User $customer, string $razorpayOrderId = 'order_Hook001', float $price = 599.00): Order
{
    $product = Product::create([
        'name' => 'Herbal Tonic',
        'slug' => 'herbal-tonic-'.uniqid(),
        'sku' => 'HT-'.uniqid(),
        'price' => $price,
        'stock' => 10,
        'weight_grams' => 250,
        'is_active' => true,
    ]);

    test()->actingAs($customer)->post('/cart/items', [
        'product_id' => $product->id,
        'quantity' => 1,
    ]);

    test()->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Meera Nair',
        'customer_email' => $customer->email,
        'customer_phone' => '9876543210',
        'shipping_address_line_1' => '22 Jaydev Vihar',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751013',
        'payment_method' => 'online',
    ]);

    $order = Order::with('latestPayment')->latest('id')->firstOrFail();
    $order->latestPayment->update([
        'gateway' => 'razorpay',
        'payload' => [
            'razorpay_order_id' => $razorpayOrderId,
            'amount' => (int) round((float) $order->total_amount * 100),
            'currency' => 'INR',
        ],
    ]);

    return $order->fresh(['latestPayment', 'items']);
}

function postSignedRazorpayWebhook(array $payload, ?string $secret = null, ?string $signatureOverride = null)
{
    $raw = json_encode($payload, JSON_THROW_ON_ERROR);
    $signingSecret = $secret ?? (string) config('services.razorpay.webhook_secret');
    $signature = $signatureOverride ?? hash_hmac('sha256', $raw, $signingSecret);

    $headers = ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'];
    if ($signature !== '') {
        $headers['HTTP_X_RAZORPAY_SIGNATURE'] = $signature;
    }

    return test()->call('POST', route('webhooks.razorpay'), [], [], [], $headers, $raw);
}

test('webhook fails closed when secret is unset, signature missing/invalid, raw body tampered, or payload malformed', function () {
    $payload = ['event' => 'payment.captured', 'payload' => []];

    config(['services.razorpay.webhook_secret' => '']);
    postSignedRazorpayWebhook($payload, 'any-secret')->assertStatus(500);

    config(['services.razorpay.webhook_secret' => 'hook_signing_secret_xyz']);
    postSignedRazorpayWebhook($payload, null, '')->assertStatus(401);
    postSignedRazorpayWebhook($payload, 'wrong_secret')->assertStatus(401);

    // Tampered whitespace / value after signing
    $originalRaw = json_encode($payload, JSON_THROW_ON_ERROR);
    $sig = hash_hmac('sha256', $originalRaw, 'hook_signing_secret_xyz');
    $tamperedRaw = $originalRaw.' ';
    $this->call('POST', route('webhooks.razorpay'), [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_ACCEPT' => 'application/json',
        'HTTP_X_RAZORPAY_SIGNATURE' => $sig,
    ], $tamperedRaw)->assertStatus(401);

    // Valid signature with invalid payload
    postSignedRazorpayWebhook(['foo' => 'bar'])->assertStatus(400);
});

test('payment.captured webhook confirms order when user dropped off before frontend verification', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $order = hookOrder($customer, 'order_DroppedPaid01', 599.00);

    $response = postSignedRazorpayWebhook([
        'event' => 'payment.captured',
        'payload' => [
            'payment' => [
                'entity' => [
                    'id' => 'pay_DroppedPaid01',
                    'order_id' => 'order_DroppedPaid01',
                    'amount' => 59900,
                    'currency' => 'INR',
                    'status' => 'captured',
                    'method' => 'upi',
                ],
            ],
        ],
    ]);

    $response->assertOk()->assertJson([
        'status' => 'processed',
        'event' => 'payment.captured',
        'order_number' => $order->order_number,
        'payment_status' => 'paid',
        'order_status' => 'shipped',
    ]);

    $order->refresh();
    $payment = $order->payments()->latest()->firstOrFail();

    expect($order->payment_status)->toBe('paid')
        ->and($order->payment_reference)->toBe('pay_DroppedPaid01')
        ->and($order->order_status)->toBe('shipped')
        ->and($order->shipment)->not->toBeNull()
        ->and($customer->cart->items()->count())->toBe(0)
        ->and($payment->payload['recovered_via_webhook'])->toBeTrue()
        ->and($payment->payload['last_event'])->toBe('payment.captured');

    // Duplicate delivery is idempotent
    postSignedRazorpayWebhook([
        'event' => 'order.paid',
        'payload' => [
            'order' => ['entity' => ['id' => 'order_DroppedPaid01', 'amount' => 59900, 'amount_paid' => 59900, 'currency' => 'INR']],
            'payment' => ['entity' => ['id' => 'pay_DroppedPaid01', 'order_id' => 'order_DroppedPaid01', 'amount' => 59900, 'currency' => 'INR']],
        ],
    ])->assertOk()->assertJson([
        'status' => 'ok',
        'payment_status' => 'paid',
        'idempotent' => true,
    ]);

    // payment-status endpoint returns redirect to confirmation for user who reloads payment tab
    $this->actingAs($customer)->getJson(route('api.razorpay.payment-status', $order))
        ->assertOk()
        ->assertJson([
            'payment_status' => 'paid',
            'redirect_url' => route('orders.confirmation', $order),
            'state' => [
                'status' => 'paid',
                'category' => 'success',
                'recovered_via_webhook' => true,
            ],
        ]);
});

test('order.paid webhook also confirms pending order and rejects amount or currency mismatch', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $order = hookOrder($customer, 'order_PaidEvent01', 599.00);

    // Tampered / mismatched amount rejected
    postSignedRazorpayWebhook([
        'event' => 'order.paid',
        'payload' => [
            'order' => ['entity' => ['id' => 'order_PaidEvent01', 'amount' => 100, 'amount_paid' => 100, 'currency' => 'INR']],
            'payment' => ['entity' => ['id' => 'pay_Mismatch01', 'order_id' => 'order_PaidEvent01', 'amount' => 100, 'currency' => 'INR']],
        ],
    ])->assertStatus(400);
    expect($order->fresh()->payment_status)->toBe('pending');

    // Mismatched currency rejected
    postSignedRazorpayWebhook([
        'event' => 'order.paid',
        'payload' => [
            'order' => ['entity' => ['id' => 'order_PaidEvent01', 'amount' => 59900, 'amount_paid' => 59900, 'currency' => 'USD']],
            'payment' => ['entity' => ['id' => 'pay_Mismatch02', 'order_id' => 'order_PaidEvent01', 'amount' => 59900, 'currency' => 'USD']],
        ],
    ])->assertStatus(400);
    expect($order->fresh()->payment_status)->toBe('pending');

    // Exact match confirms order
    postSignedRazorpayWebhook([
        'event' => 'order.paid',
        'payload' => [
            'order' => ['entity' => ['id' => 'order_PaidEvent01', 'amount' => 59900, 'amount_paid' => 59900, 'currency' => 'INR']],
            'payment' => ['entity' => ['id' => 'pay_PaidEvent01', 'order_id' => 'order_PaidEvent01', 'amount' => 59900, 'currency' => 'INR', 'method' => 'card']],
        ],
    ])->assertOk()->assertJson(['status' => 'processed', 'payment_status' => 'paid']);

    expect($order->fresh()->payment_status)->toBe('paid')
        ->and($order->fresh()->payment_reference)->toBe('pay_PaidEvent01');
});

test('payment.authorized records pending confirmation state before capture completes', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $order = hookOrder($customer, 'order_AuthOnly01', 599.00);

    postSignedRazorpayWebhook([
        'event' => 'payment.authorized',
        'payload' => [
            'payment' => [
                'entity' => [
                    'id' => 'pay_Auth01',
                    'order_id' => 'order_AuthOnly01',
                    'amount' => 59900,
                    'currency' => 'INR',
                    'status' => 'authorized',
                    'method' => 'card',
                ],
            ],
        ],
    ])->assertOk()->assertJson([
        'status' => 'processed',
        'event' => 'payment.authorized',
        'payment_status' => 'pending',
    ]);

    expect($order->fresh()->payment_status)->toBe('pending')
        ->and($order->fresh()->order_status)->toBe('pending');

    $this->actingAs($customer)->getJson(route('api.razorpay.payment-status', $order))
        ->assertOk()
        ->assertJson([
            'state' => [
                'status' => 'authorized',
                'category' => 'authorized',
            ],
            'redirect_url' => null,
        ]);

    // Subsequent capture finalizes the order
    postSignedRazorpayWebhook([
        'event' => 'payment.captured',
        'payload' => [
            'payment' => [
                'entity' => [
                    'id' => 'pay_Auth01',
                    'order_id' => 'order_AuthOnly01',
                    'amount' => 59900,
                    'currency' => 'INR',
                    'status' => 'captured',
                    'method' => 'card',
                ],
            ],
        ],
    ])->assertOk()->assertJson(['payment_status' => 'paid']);
});

dataset('failure_scenarios', [
    'card declined' => [
        'BAD_REQUEST_ERROR', 'card_declined', 'Your card was declined by the issuing bank.', 'card_declined', 'declined this transaction',
    ],
    'insufficient funds' => [
        'BAD_REQUEST_ERROR', 'payment_failed', 'Payment failed due to insufficient funds.', 'insufficient_funds', 'Insufficient balance',
    ],
    'user dropped' => [
        'BAD_REQUEST_ERROR', 'payment_cancelled', 'Payment was cancelled by user.', 'user_dropped', 'cancelled before completion',
    ],
    'otp / 3ds authentication failed' => [
        'BAD_REQUEST_ERROR', 'authentication_failed', '3D Secure authentication failed.', 'authentication_failed', 'OTP / 3D Secure / PIN',
    ],
    'expired or invalid card' => [
        'BAD_REQUEST_ERROR', 'invalid_card', 'Card expired or invalid CVV.', 'invalid_card', 'invalid or the card has expired',
    ],
    'upi declined or expired' => [
        'BAD_REQUEST_ERROR', 'payment_failed', 'UPI collect request expired.', 'upi_failed', 'UPI payment was declined or timed out',
    ],
    'timeout' => [
        'GATEWAY_ERROR', 'payment_timed_out', 'Payment timed out waiting for bank.', 'timeout', 'timed out before confirmation',
    ],
    'gateway or bank downtime' => [
        'GATEWAY_ERROR', 'bank_error', 'Bank server unavailable.', 'gateway_error', 'temporarily unavailable',
    ],
]);

test('payment.failed webhook classifies failure scenarios, keeps order retryable, and surfaces messages in API and Inertia props', function (
    string $errorCode,
    string $errorReason,
    string $errorDescription,
    string $expectedCategory,
    string $expectedSnippet
) {
    $customer = User::factory()->create(['role' => 'customer']);
    $rzpOrderId = 'order_Fail_'.uniqid();
    $order = hookOrder($customer, $rzpOrderId, 599.00);

    $res = postSignedRazorpayWebhook([
        'event' => 'payment.failed',
        'payload' => [
            'payment' => [
                'entity' => [
                    'id' => 'pay_Fail_'.uniqid(),
                    'order_id' => $rzpOrderId,
                    'amount' => 59900,
                    'currency' => 'INR',
                    'status' => 'failed',
                    'method' => 'card',
                    'error_code' => $errorCode,
                    'error_reason' => $errorReason,
                    'error_description' => $errorDescription,
                    'error_source' => 'bank',
                    'error_step' => 'payment_authentication',
                ],
            ],
        ],
    ])->assertOk()->assertJson([
        'status' => 'processed',
        'event' => 'payment.failed',
        'payment_status' => 'failed',
        'order_status' => 'pending',
        'failure_category' => $expectedCategory,
    ]);

    expect($res->json('message'))->toContain($expectedSnippet);

    $statusRes = $this->actingAs($customer)->getJson(route('api.razorpay.payment-status', $order))
        ->assertOk()
        ->assertJson([
            'payment_status' => 'failed',
            'state' => [
                'status' => 'failed',
                'category' => $expectedCategory,
                'can_retry' => true,
            ],
        ]);
    expect($statusRes->json('state.message'))->toContain($expectedSnippet);

    $detailsPage = $this->actingAs($customer)->get(route('account.orders.show', $order))
        ->assertOk()
        ->viewData('page');
    expect($detailsPage['props']['order']['payment_state']['category'])->toBe($expectedCategory)
        ->and($detailsPage['props']['order']['payment_state']['can_retry'])->toBeTrue();

    // Preserves razorpay_order_id for retry
    expect($order->payments()->latest()->first()->payload['razorpay_order_id'])->toBe($rzpOrderId);
})->with('failure_scenarios');

test('failed attempt followed by successful capture recovers order, preserves attempt history, and ignores stale out-of-order failure', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $order = hookOrder($customer, 'order_RetryFlow01', 599.00);

    // Attempt 1: card declined
    postSignedRazorpayWebhook([
        'event' => 'payment.failed',
        'payload' => [
            'payment' => [
                'entity' => [
                    'id' => 'pay_Attempt1',
                    'order_id' => 'order_RetryFlow01',
                    'amount' => 59900,
                    'currency' => 'INR',
                    'error_code' => 'BAD_REQUEST_ERROR',
                    'error_reason' => 'card_declined',
                    'error_description' => 'Card declined by bank.',
                ],
            ],
        ],
    ])->assertOk();

    // Retry create-order reuses order_RetryFlow01 even while latestPayment status is failed
    $this->actingAs($customer)->postJson(route('api.razorpay.create-order'), [
        'order_id' => $order->id,
    ])->assertOk()->assertJson([
        'order_id' => 'order_RetryFlow01',
        'amount' => 59900,
        'currency' => 'INR',
    ]);

    // Attempt 2: user switched to UPI and succeeded
    postSignedRazorpayWebhook([
        'event' => 'payment.captured',
        'payload' => [
            'payment' => [
                'entity' => [
                    'id' => 'pay_Attempt2',
                    'order_id' => 'order_RetryFlow01',
                    'amount' => 59900,
                    'currency' => 'INR',
                    'method' => 'upi',
                ],
            ],
        ],
    ])->assertOk()->assertJson([
        'payment_status' => 'paid',
        'order_status' => 'shipped',
    ]);

    // Stale failure event for Attempt 1 arriving late must not downgrade paid order
    postSignedRazorpayWebhook([
        'event' => 'payment.failed',
        'payload' => [
            'payment' => [
                'entity' => [
                    'id' => 'pay_Attempt1',
                    'order_id' => 'order_RetryFlow01',
                    'amount' => 59900,
                    'currency' => 'INR',
                    'error_code' => 'BAD_REQUEST_ERROR',
                    'error_reason' => 'card_declined',
                    'error_description' => 'Delayed decline event.',
                ],
            ],
        ],
    ])->assertOk();

    $order->refresh();
    $payment = Payment::where('order_id', $order->id)->latest()->firstOrFail();

    expect($order->payment_status)->toBe('paid')
        ->and($order->payment_reference)->toBe('pay_Attempt2')
        ->and($payment->payload['failure_category'])->toBeNull()
        ->and($payment->payload['attempts'])->toHaveCount(1)
        ->and($payment->payload['attempts'][0]['payment_id'])->toBe('pay_Attempt1');
});

test('payment captured after order cancellation marks manual review without auto-shipping', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $order = hookOrder($customer, 'order_LateCap01', 599.00);

    app(OrderService::class)->failOnlinePayment($order, 'Customer cancelled.');
    expect($order->fresh()->order_status)->toBe('cancelled');

    postSignedRazorpayWebhook([
        'event' => 'payment.captured',
        'payload' => [
            'payment' => [
                'entity' => [
                    'id' => 'pay_LateCap01',
                    'order_id' => 'order_LateCap01',
                    'amount' => 59900,
                    'currency' => 'INR',
                    'method' => 'upi',
                ],
            ],
        ],
    ])->assertOk()->assertJson([
        'status' => 'requires_review',
        'payment_status' => 'paid',
        'order_status' => 'cancelled',
    ]);

    $order->refresh();
    expect($order->payment_status)->toBe('paid')
        ->and($order->order_status)->toBe('cancelled')
        ->and($order->shipment)->toBeNull()
        ->and($order->latestPayment->payload['captured_after_cancel'])->toBeTrue();

    $this->actingAs($customer)->getJson(route('api.razorpay.payment-status', $order))
        ->assertOk()
        ->assertJson([
            'redirect_url' => route('account.orders.show', $order),
            'state' => [
                'captured_after_cancel' => true,
                'category' => 'captured_after_cancel',
            ],
        ]);
});

test('refund.processed marks payment refunded, refund.failed preserves paid status, and unknown events/orders are ignored cleanly', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $order = hookOrder($customer, 'order_Refund01', 599.00);

    postSignedRazorpayWebhook([
        'event' => 'payment.captured',
        'payload' => [
            'payment' => ['entity' => ['id' => 'pay_Refund01', 'order_id' => 'order_Refund01', 'amount' => 59900, 'currency' => 'INR']],
        ],
    ])->assertOk();

    // refund.failed keeps paid status
    postSignedRazorpayWebhook([
        'event' => 'refund.failed',
        'payload' => [
            'refund' => ['entity' => ['id' => 'rfnd_Fail01', 'payment_id' => 'pay_Refund01', 'amount' => 59900, 'status' => 'failed']],
            'payment' => ['entity' => ['id' => 'pay_Refund01', 'order_id' => 'order_Refund01']],
        ],
    ])->assertOk()->assertJson(['payment_status' => 'paid']);

    // refund.processed updates status to refunded
    postSignedRazorpayWebhook([
        'event' => 'refund.processed',
        'payload' => [
            'refund' => ['entity' => ['id' => 'rfnd_Ok01', 'payment_id' => 'pay_Refund01', 'amount' => 59900, 'status' => 'processed']],
        ],
    ])->assertOk()->assertJson(['payment_status' => 'refunded']);

    expect($order->fresh()->payment_status)->toBe('refunded')
        ->and($order->payments()->latest()->first()->status)->toBe('refunded');

    $this->actingAs($customer)->getJson(route('api.razorpay.payment-status', $order))
        ->assertOk()
        ->assertJson([
            'payment_status' => 'refunded',
            'state' => ['category' => 'refunded'],
        ]);

    // Unknown event & unknown order return 200 ignored
    postSignedRazorpayWebhook(['event' => 'settlement.processed', 'payload' => []])
        ->assertOk()
        ->assertJson(['status' => 'ignored', 'event' => 'settlement.processed']);

    postSignedRazorpayWebhook([
        'event' => 'payment.captured',
        'payload' => [
            'payment' => ['entity' => ['id' => 'pay_Ghost', 'order_id' => 'order_DoesNotExist', 'amount' => 59900, 'currency' => 'INR']],
        ],
    ])->assertOk()->assertJson(['status' => 'ignored', 'reason' => 'order_not_found']);
});

test('payment-status endpoint enforces auth and ownership', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $other = User::factory()->create(['role' => 'customer']);
    $order = hookOrder($customer, 'order_Owner01', 299.00);
    auth()->logout();

    $this->getJson(route('api.razorpay.payment-status', $order))->assertUnauthorized();
    $this->actingAs($other)->getJson(route('api.razorpay.payment-status', $order))->assertNotFound();
    $this->actingAs($customer)->getJson(route('api.razorpay.payment-status', $order))
        ->assertOk()
        ->assertJson([
            'order_id' => $order->id,
            'payment_status' => 'pending',
        ]);
});
