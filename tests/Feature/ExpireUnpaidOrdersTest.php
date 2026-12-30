<?php

use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\RazorpayService;
use Database\Seeders\DeliveryPartnerSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

beforeEach(function () {
    $this->seed(DeliveryPartnerSeeder::class);

    config([
        'services.razorpay.key_id' => 'rzp_test_exp_key',
        'services.razorpay.key_secret' => 'exp_api_secret_123',
        'services.razorpay.webhook_secret' => 'exp_hook_secret_xyz',
        'services.razorpay.order_expiry_minutes' => 30,
    ]);
});

function createPendingOnlineOrder(User $customer, Product $product, string $rzpOrderId, int $minutesAgo, ?string $couponCode = null): Order
{
    test()->actingAs($customer)->post('/cart/items', [
        'product_id' => $product->id,
        'quantity' => 1,
    ]);

    if ($couponCode) {
        test()->actingAs($customer)->post('/cart/coupon', ['code' => $couponCode]);
    }

    test()->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Dev Rao',
        'customer_email' => $customer->email,
        'customer_phone' => '9876543210',
        'shipping_address_line_1' => '10 Unit 4',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751001',
        'payment_method' => 'online',
    ]);

    $order = Order::with('latestPayment')->latest('id')->firstOrFail();
    $order->forceFill([
        'placed_at' => now()->subMinutes($minutesAgo),
        'created_at' => now()->subMinutes($minutesAgo),
    ])->save();
    $order->latestPayment->update([
        'gateway' => 'razorpay',
        'payload' => [
            'razorpay_order_id' => $rzpOrderId,
            'amount' => (int) round((float) $order->total_amount * 100),
            'currency' => 'INR',
        ],
    ]);

    // Clear cart between helper calls since unpaid online orders intentionally keep cart items intact.
    if ($customer->cart) {
        $customer->cart->items()->delete();
        $customer->cart->update(['coupon_id' => null]);
    }

    return $order->fresh(['latestPayment', 'items']);
}

test('orders:expire-unpaid cancels stale pending and failed online orders, restores stock and coupon, and skips recent, authorized, paid, and cod orders', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $product = Product::create([
        'name' => 'Expiry Test Oil',
        'slug' => 'expiry-test-oil-'.uniqid(),
        'sku' => 'EXP-'.uniqid(),
        'price' => 599.00,
        'stock' => 10,
        'weight_grams' => 200,
        'is_active' => true,
    ]);
    $coupon = Coupon::create([
        'code' => 'EXPIRE50',
        'name' => 'Expiry Coupon',
        'type' => 'fixed',
        'value' => 50,
        'per_user_limit' => 5,
        'is_active' => true,
    ]);

    $stalePending = createPendingOnlineOrder($customer, $product, 'order_StalePend1', 45, 'EXPIRE50');
    $staleFailed = createPendingOnlineOrder($customer, $product, 'order_StaleFail1', 40);
    $staleFailed->update(['payment_status' => 'failed']);
    $staleFailed->latestPayment->update(['status' => 'failed']);

    $recentPending = createPendingOnlineOrder($customer, $product, 'order_Recent1', 10);

    $authorizedOld = createPendingOnlineOrder($customer, $product, 'order_AuthOld1', 60);
    $authorizedOld->latestPayment->update([
        'payload' => array_merge($authorizedOld->latestPayment->payload, [
            'last_event' => 'payment.authorized',
        ]),
    ]);

    $paidOld = createPendingOnlineOrder($customer, $product, 'order_PaidOld1', 60);
    $paidOld->update(['payment_status' => 'paid', 'order_status' => 'confirmed']);

    $codOld = createPendingOnlineOrder($customer, $product, 'order_CodOld1', 60);
    $codOld->update(['payment_method' => 'cod', 'order_status' => 'confirmed']);

    expect($product->fresh()->stock)->toBe(4)
        ->and($coupon->fresh()->usage_count)->toBe(1);

    // Dry-run leaves DB unchanged
    Artisan::call('orders:expire-unpaid', ['--dry-run' => true]);
    $dryRunOutput = Artisan::output();
    expect($dryRunOutput)->toContain("Would expire {$stalePending->order_number}")
        ->and($dryRunOutput)->toContain("Would expire {$staleFailed->order_number}")
        ->and($dryRunOutput)->toContain("Skipped authorized order {$authorizedOld->order_number}")
        ->and($stalePending->fresh()->order_status)->toBe('pending')
        ->and($product->fresh()->stock)->toBe(4);

    // Real run expires only stalePending and staleFailed
    $exitCode = Artisan::call('orders:expire-unpaid');
    expect($exitCode)->toBe(0);

    $stalePending->refresh();
    $staleFailed->refresh();
    expect($stalePending->order_status)->toBe('cancelled')
        ->and($stalePending->payment_status)->toBe('failed')
        ->and($stalePending->latestPayment->payload['razorpay_order_id'])->toBe('order_StalePend1')
        ->and($stalePending->latestPayment->payload['failure_category'])->toBe('order_expired')
        ->and($staleFailed->order_status)->toBe('cancelled')
        ->and($recentPending->fresh()->order_status)->toBe('pending')
        ->and($authorizedOld->fresh()->order_status)->toBe('pending')
        ->and($paidOld->fresh()->order_status)->toBe('confirmed')
        ->and($codOld->fresh()->order_status)->toBe('confirmed')
        ->and($product->fresh()->stock)->toBe(6)
        ->and($coupon->fresh()->usage_count)->toBe(0);

    $state = RazorpayService::describeOrderPayment($stalePending);
    expect($state['status'])->toBe('failed')
        ->and($state['category'])->toBe('order_expired')
        ->and($state['can_retry'])->toBeFalse()
        ->and($state['message'])->toContain('expired');
});

test('orders:expire-unpaid supports --minutes override, rejects invalid values, and is scheduled every five minutes', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $product = Product::create([
        'name' => 'Override Oil',
        'slug' => 'override-oil-'.uniqid(),
        'sku' => 'OVR-'.uniqid(),
        'price' => 300.00,
        'stock' => 5,
        'weight_grams' => 200,
        'is_active' => true,
    ]);

    expect(Artisan::call('orders:expire-unpaid', ['--minutes' => 0]))->toBe(1);

    $order = createPendingOnlineOrder($customer, $product, 'order_Override1', 12);
    Artisan::call('orders:expire-unpaid', ['--minutes' => 10]);
    expect($order->fresh()->order_status)->toBe('cancelled')
        ->and($product->fresh()->stock)->toBe(5);

    $events = collect(Schedule::events())->filter(
        fn ($event) => str_contains((string) $event->command, 'orders:expire-unpaid')
    );
    expect($events)->not->toBeEmpty()
        ->and($events->first()->expression)->toBe('*/5 * * * *');
});

test('delayed payment.captured webhook after automatic expiry flags order for manual review', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $product = Product::create([
        'name' => 'Late Webhook Oil',
        'slug' => 'late-webhook-oil-'.uniqid(),
        'sku' => 'LW-'.uniqid(),
        'price' => 599.00,
        'stock' => 5,
        'weight_grams' => 200,
        'is_active' => true,
    ]);

    $order = createPendingOnlineOrder($customer, $product, 'order_LateExp1', 45);
    Artisan::call('orders:expire-unpaid');
    expect($order->fresh()->order_status)->toBe('cancelled')
        ->and($product->fresh()->stock)->toBe(5);

    $payload = [
        'event' => 'payment.captured',
        'payload' => [
            'payment' => [
                'entity' => [
                    'id' => 'pay_LateExp1',
                    'order_id' => 'order_LateExp1',
                    'amount' => 59900,
                    'currency' => 'INR',
                    'method' => 'upi',
                ],
            ],
        ],
    ];
    $raw = json_encode($payload, JSON_THROW_ON_ERROR);
    $sig = hash_hmac('sha256', $raw, 'exp_hook_secret_xyz');

    $this->call('POST', route('webhooks.razorpay'), [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_ACCEPT' => 'application/json',
        'HTTP_X_RAZORPAY_SIGNATURE' => $sig,
    ], $raw)->assertOk()->assertJson([
        'status' => 'requires_review',
        'payment_status' => 'paid',
        'order_status' => 'cancelled',
    ]);

    expect($order->fresh()->payment_status)->toBe('paid')
        ->and($order->fresh()->shipment)->toBeNull()
        ->and($product->fresh()->stock)->toBe(5);
});
