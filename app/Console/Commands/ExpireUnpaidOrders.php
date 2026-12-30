<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class ExpireUnpaidOrders extends Command
{
    protected $signature = 'orders:expire-unpaid
        {--minutes= : Expire pending online orders older than this many minutes}
        {--dry-run : List matching orders without cancelling or restoring stock}';

    protected $description = 'Cancel stale unpaid online orders and restore reserved stock and coupon usage';

    public function handle(OrderService $orderService): int
    {
        $minutesOption = $this->option('minutes');
        $minutes = $minutesOption !== null
            ? (int) $minutesOption
            : (int) config('services.razorpay.order_expiry_minutes', 30);

        if ($minutes < 1) {
            $this->error('The --minutes option must be at least 1.');

            return self::FAILURE;
        }

        $dryRun = (bool) $this->option('dry-run');
        $cutoff = now()->subMinutes($minutes);
        $reason = "Order expired because payment was not completed within {$minutes} minutes.";

        $expired = 0;
        $skippedAuthorized = 0;

        Order::query()
            ->with('latestPayment')
            ->where('payment_method', 'online')
            ->where('order_status', 'pending')
            ->whereIn('payment_status', ['pending', 'failed'])
            ->where(function ($query) use ($cutoff) {
                $query->where('placed_at', '<=', $cutoff)
                    ->orWhere(function ($fallback) use ($cutoff) {
                        $fallback->whereNull('placed_at')
                            ->where('created_at', '<=', $cutoff);
                    });
            })
            ->orderBy('id')
            ->chunkById(100, function ($orders) use ($orderService, $dryRun, $reason, &$expired, &$skippedAuthorized) {
                foreach ($orders as $order) {
                    if (($order->latestPayment?->payload['last_event'] ?? null) === 'payment.authorized') {
                        $skippedAuthorized++;
                        $this->line("Skipped authorized order {$order->order_number}");

                        continue;
                    }

                    if ($dryRun) {
                        $expired++;
                        $this->line("Would expire {$order->order_number}");

                        continue;
                    }

                    $updated = $orderService->failOnlinePayment($order, $reason, [
                        'skip_if_authorized' => true,
                        'failure_category' => 'order_expired',
                        'failure_message' => $reason,
                        'last_event' => 'order.expired',
                        'expired_at' => now()->toIso8601String(),
                    ]);

                    if ($updated->order_status === 'cancelled' && $updated->payment_status === 'failed') {
                        $expired++;
                        $this->info("Expired {$updated->order_number}");
                        Log::info('Expired stale unpaid online order.', [
                            'order_id' => $updated->id,
                            'order_number' => $updated->order_number,
                        ]);
                    } else {
                        $skippedAuthorized++;
                    }
                }
            });

        $verb = $dryRun ? 'matched' : 'expired';
        $this->line("Done: {$expired} {$verb}, {$skippedAuthorized} skipped.");

        return self::SUCCESS;
    }
}
