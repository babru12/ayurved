<?php

namespace App\Http\Controllers\Webhooks;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Models\WebhookEvent;
use App\Services\OrderService;
use App\Services\RazorpayService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class RazorpayWebhookController extends Controller
{
    public function handle(
        Request $request,
        RazorpayService $razorpayService,
        OrderService $orderService
    ): JsonResponse {
        if (! $razorpayService->isWebhookConfigured()) {
            Log::error('Razorpay webhook rejected: RAZORPAY_WEBHOOK_SECRET is not configured.');

            return response()->json([
                'status' => 'error',
                'message' => 'Webhook secret is not configured.',
            ], 500);
        }

        $signature = (string) $request->header('X-Razorpay-Signature', '');
        if ($signature === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'Missing webhook signature.',
            ], 401);
        }

        $rawBody = $request->getContent();
        if (! $razorpayService->verifyWebhookSignature($rawBody, $signature)) {
            Log::warning('Razorpay webhook signature verification failed.');

            return response()->json([
                'status' => 'error',
                'message' => 'Invalid webhook signature.',
            ], 401);
        }

        $data = json_decode($rawBody, true);
        if (! is_array($data) || ! filled($data['event'] ?? null)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid webhook payload.',
            ], 400);
        }

        $event = (string) $data['event'];
        $eventId = trim((string) $request->header('X-Razorpay-Event-Id', ''));
        $payloadHash = hash('sha256', $rawBody);

        if ($eventId !== '' && WebhookEvent::query()->where('provider', 'razorpay')->where('event_id', $eventId)->exists()) {
            return response()->json([
                'status' => 'ok',
                'event' => $event,
                'event_id' => $eventId,
                'duplicate' => true,
            ]);
        }

        $paymentEntity = $data['payload']['payment']['entity'] ?? [];
        $orderEntity = $data['payload']['order']['entity'] ?? [];
        $refundEntity = $data['payload']['refund']['entity'] ?? [];

        $response = match ($event) {
            'payment.captured', 'order.paid' => $this->handleCaptured($event, $paymentEntity, $orderEntity, $orderService),
            'payment.authorized' => $this->handleAuthorized($paymentEntity, $orderEntity),
            'payment.failed' => $this->handleFailed($paymentEntity, $orderEntity, $eventId),
            'refund.processed' => $this->handleRefundProcessed($refundEntity, $paymentEntity),
            'refund.failed' => $this->handleRefundFailed($refundEntity, $paymentEntity),
            default => response()->json([
                'status' => 'ignored',
                'event' => $event,
            ]),
        };

        if ($eventId !== '' && $response->getStatusCode() >= 200 && $response->getStatusCode() < 300) {
            $this->recordWebhookEvent($eventId, $event, $payloadHash);
        }

        return $response;
    }

    private function recordWebhookEvent(string $eventId, string $eventType, string $payloadHash): void
    {
        try {
            WebhookEvent::query()->create([
                'provider' => 'razorpay',
                'event_id' => $eventId,
                'event_type' => $eventType,
                'payload_hash' => $payloadHash,
                'processed_at' => now(),
            ]);
        } catch (UniqueConstraintViolationException) {
            // Another concurrent delivery already recorded this event ID.
        }
    }

    private function handleCaptured(
        string $event,
        array $paymentEntity,
        array $orderEntity,
        OrderService $orderService
    ): JsonResponse {
        $razorpayOrderId = $paymentEntity['order_id'] ?? $orderEntity['id'] ?? null;
        $razorpayPaymentId = $paymentEntity['id'] ?? null;
        $order = $this->resolveOrder($razorpayOrderId, $razorpayPaymentId, $paymentEntity, $orderEntity);

        if (! $order) {
            Log::warning('Razorpay webhook order not found.', [
                'event' => $event,
                'razorpay_order_id' => $razorpayOrderId,
                'razorpay_payment_id' => $razorpayPaymentId,
            ]);

            return response()->json([
                'status' => 'ignored',
                'reason' => 'order_not_found',
            ]);
        }

        $amount = $paymentEntity['amount'] ?? $orderEntity['amount_paid'] ?? $orderEntity['amount'] ?? null;
        $currency = strtoupper((string) ($paymentEntity['currency'] ?? $orderEntity['currency'] ?? ''));
        $expectedPaise = (int) round((float) $order->total_amount * 100);

        if ($amount === null || (int) $amount !== $expectedPaise || $currency !== 'INR') {
            Log::critical('Razorpay webhook amount/currency mismatch.', [
                'order_id' => $order->id,
                'event' => $event,
                'received_amount' => $amount,
                'expected_amount' => $expectedPaise,
                'currency' => $currency,
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Payment amount or currency mismatch.',
            ], 400);
        }

        $result = DB::transaction(function () use ($order, $event, $razorpayOrderId, $razorpayPaymentId, $paymentEntity, $expectedPaise) {
            $locked = Order::query()->with('latestPayment')->lockForUpdate()->findOrFail($order->id);

            if ($locked->payment_status === 'paid') {
                return ['state' => 'already_paid', 'order' => $locked];
            }

            $payment = $locked->payments()->latest()->first();
            $existingPayload = $payment?->payload ?? [];
            $meta = array_merge($existingPayload, [
                'razorpay_order_id' => $razorpayOrderId ?: ($existingPayload['razorpay_order_id'] ?? null),
                'razorpay_payment_id' => $razorpayPaymentId ?: ($existingPayload['razorpay_payment_id'] ?? null),
                'amount' => $expectedPaise,
                'currency' => 'INR',
                'method_detail' => $paymentEntity['method'] ?? null,
                'last_event' => $event,
                'verified' => true,
                'recovered_via_webhook' => true,
                'failure_category' => null,
                'failure_message' => null,
                'webhook_captured_at' => now()->toIso8601String(),
            ]);

            // Do not auto-ship an order whose stock was already restored by cancellation.
            if ($locked->order_status === 'cancelled') {
                $meta['captured_after_cancel'] = true;
                $meta['needs_manual_review'] = true;

                if ($payment) {
                    $payment->update([
                        'gateway' => 'razorpay',
                        'transaction_id' => $razorpayPaymentId ?: $payment->transaction_id,
                        'razorpay_order_id' => $razorpayOrderId ?: $payment->razorpay_order_id,
                        'status' => 'paid',
                        'payload' => $meta,
                        'paid_at' => now(),
                    ]);
                } else {
                    Payment::query()->create([
                        'order_id' => $locked->id,
                        'method' => 'online',
                        'gateway' => 'razorpay',
                        'transaction_id' => $razorpayPaymentId,
                        'razorpay_order_id' => $razorpayOrderId,
                        'amount' => $locked->total_amount,
                        'currency' => 'INR',
                        'status' => 'paid',
                        'payload' => $meta,
                        'paid_at' => now(),
                    ]);
                }

                $locked->update([
                    'payment_status' => 'paid',
                    'payment_reference' => $razorpayPaymentId ?: $locked->payment_reference,
                ]);

                Log::critical('Razorpay payment captured after order cancellation; manual review required.', [
                    'order_id' => $locked->id,
                    'order_number' => $locked->order_number,
                    'razorpay_payment_id' => $razorpayPaymentId,
                ]);

                return ['state' => 'requires_review', 'order' => $locked];
            }

            return ['state' => 'capture_pending', 'order' => $locked, 'meta' => $meta];
        });

        if ($result['state'] === 'already_paid') {
            return response()->json([
                'status' => 'ok',
                'event' => $event,
                'order_number' => $result['order']->order_number,
                'payment_status' => 'paid',
                'order_status' => $result['order']->order_status,
                'idempotent' => true,
            ]);
        }

        if ($result['state'] === 'requires_review') {
            return response()->json([
                'status' => 'requires_review',
                'event' => $event,
                'order_number' => $result['order']->order_number,
                'payment_status' => 'paid',
                'order_status' => 'cancelled',
            ]);
        }

        $updated = $orderService->completeOnlinePayment(
            $result['order'],
            $razorpayPaymentId,
            $result['meta'],
            'razorpay'
        );

        return response()->json([
            'status' => 'processed',
            'event' => $event,
            'order_number' => $updated->order_number,
            'payment_status' => $updated->payment_status,
            'order_status' => $updated->order_status,
        ]);
    }

    private function handleAuthorized(array $paymentEntity, array $orderEntity): JsonResponse
    {
        $razorpayOrderId = $paymentEntity['order_id'] ?? $orderEntity['id'] ?? null;
        $razorpayPaymentId = $paymentEntity['id'] ?? null;
        $order = $this->resolveOrder($razorpayOrderId, $razorpayPaymentId, $paymentEntity, $orderEntity);

        if (! $order) {
            return response()->json(['status' => 'ignored', 'reason' => 'order_not_found']);
        }

        DB::transaction(function () use ($order, $razorpayOrderId, $razorpayPaymentId, $paymentEntity) {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);
            if ($locked->payment_status === 'paid' || $locked->payment_status === 'refunded') {
                return;
            }

            $payment = $locked->payments()->latest()->first();
            $payload = array_merge($payment?->payload ?? [], [
                'razorpay_order_id' => $razorpayOrderId ?: ($payment?->payload['razorpay_order_id'] ?? null),
                'authorized_payment_id' => $razorpayPaymentId,
                'method_detail' => $paymentEntity['method'] ?? null,
                'last_event' => 'payment.authorized',
                'authorized_at' => now()->toIso8601String(),
            ]);

            if ($payment) {
                $payment->update([
                    'gateway' => 'razorpay',
                    'payload' => $payload,
                ]);
            }
        });

        return response()->json([
            'status' => 'processed',
            'event' => 'payment.authorized',
            'order_number' => $order->order_number,
            'payment_status' => $order->fresh()->payment_status,
        ]);
    }

    private function handleFailed(array $paymentEntity, array $orderEntity, string $eventId = ''): JsonResponse
    {
        $razorpayOrderId = $paymentEntity['order_id'] ?? $orderEntity['id'] ?? null;
        $razorpayPaymentId = $paymentEntity['id'] ?? null;
        $order = $this->resolveOrder($razorpayOrderId, $razorpayPaymentId, $paymentEntity, $orderEntity);

        if (! $order) {
            return response()->json(['status' => 'ignored', 'reason' => 'order_not_found']);
        }

        $classified = RazorpayService::classifyFailure([
            'code' => $paymentEntity['error_code'] ?? '',
            'reason' => $paymentEntity['error_reason'] ?? '',
            'description' => $paymentEntity['error_description'] ?? '',
        ]);

        $updated = DB::transaction(function () use ($order, $razorpayOrderId, $razorpayPaymentId, $paymentEntity, $classified, $eventId) {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);

            // Never downgrade an already captured or refunded order due to an out-of-order failure event.
            if (in_array($locked->payment_status, ['paid', 'refunded'], true)) {
                return $locked;
            }

            $payment = $locked->payments()->latest()->first();
            $existingPayload = $payment?->payload ?? [];
            $attempts = $existingPayload['attempts'] ?? [];
            $alreadyRecorded = collect($attempts)->contains(function ($attempt) use ($eventId, $razorpayPaymentId) {
                if ($eventId !== '' && ($attempt['event_id'] ?? '') === $eventId) {
                    return true;
                }

                return filled($razorpayPaymentId) && ($attempt['payment_id'] ?? null) === $razorpayPaymentId;
            });

            if (! $alreadyRecorded) {
                $attempts[] = [
                    'event_id' => $eventId !== '' ? $eventId : null,
                    'payment_id' => $razorpayPaymentId,
                    'status' => 'failed',
                    'category' => $classified['category'],
                    'error_code' => $paymentEntity['error_code'] ?? null,
                    'error_reason' => $paymentEntity['error_reason'] ?? null,
                    'error_description' => $paymentEntity['error_description'] ?? null,
                    'error_source' => $paymentEntity['error_source'] ?? null,
                    'error_step' => $paymentEntity['error_step'] ?? null,
                    'method' => $paymentEntity['method'] ?? null,
                    'at' => now()->toIso8601String(),
                ];
            }

            $payload = array_merge($existingPayload, [
                'razorpay_order_id' => $razorpayOrderId ?: ($existingPayload['razorpay_order_id'] ?? null),
                'last_event' => 'payment.failed',
                'failed_payment_id' => $razorpayPaymentId,
                'failure_category' => $classified['category'],
                'failure_message' => $classified['message'],
                'error_code' => $paymentEntity['error_code'] ?? null,
                'error_reason' => $paymentEntity['error_reason'] ?? null,
                'reason' => $classified['message'],
                'attempts' => array_slice($attempts, -10),
            ]);

            if ($payment) {
                $payment->update([
                    'gateway' => 'razorpay',
                    'razorpay_order_id' => $razorpayOrderId ?: $payment->razorpay_order_id,
                    'status' => 'failed',
                    'payload' => $payload,
                ]);
            } else {
                Payment::query()->create([
                    'order_id' => $locked->id,
                    'method' => 'online',
                    'gateway' => 'razorpay',
                    'razorpay_order_id' => $razorpayOrderId,
                    'amount' => $locked->total_amount,
                    'currency' => 'INR',
                    'status' => 'failed',
                    'payload' => $payload,
                ]);
            }

            // Keep order_status pending so customer can retry another card/UPI inside Razorpay without losing stock.
            $locked->update([
                'payment_status' => 'failed',
            ]);

            return $locked->fresh();
        });

        return response()->json([
            'status' => 'processed',
            'event' => 'payment.failed',
            'order_number' => $updated->order_number,
            'payment_status' => $updated->payment_status,
            'order_status' => $updated->order_status,
            'failure_category' => $classified['category'],
            'message' => $classified['message'],
        ]);
    }

    private function handleRefundProcessed(array $refundEntity, array $paymentEntity): JsonResponse
    {
        $razorpayPaymentId = $refundEntity['payment_id'] ?? $paymentEntity['id'] ?? null;
        $razorpayOrderId = $paymentEntity['order_id'] ?? null;
        $order = $this->resolveOrder($razorpayOrderId, $razorpayPaymentId, $paymentEntity, []);

        if (! $order) {
            return response()->json(['status' => 'ignored', 'reason' => 'order_not_found']);
        }

        $updated = DB::transaction(function () use ($order, $refundEntity) {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);
            $payment = $locked->payments()->latest()->first();
            $payload = array_merge($payment?->payload ?? [], [
                'last_event' => 'refund.processed',
                'refund_id' => $refundEntity['id'] ?? null,
                'refund_amount' => $refundEntity['amount'] ?? null,
                'refund_status' => $refundEntity['status'] ?? 'processed',
                'refunded_at' => now()->toIso8601String(),
            ]);

            if ($payment) {
                $payment->update([
                    'status' => 'refunded',
                    'payload' => $payload,
                ]);
            }

            $locked->update([
                'payment_status' => 'refunded',
            ]);

            return $locked->fresh();
        });

        return response()->json([
            'status' => 'processed',
            'event' => 'refund.processed',
            'order_number' => $updated->order_number,
            'payment_status' => $updated->payment_status,
        ]);
    }

    private function handleRefundFailed(array $refundEntity, array $paymentEntity): JsonResponse
    {
        $razorpayPaymentId = $refundEntity['payment_id'] ?? $paymentEntity['id'] ?? null;
        $razorpayOrderId = $paymentEntity['order_id'] ?? null;
        $order = $this->resolveOrder($razorpayOrderId, $razorpayPaymentId, $paymentEntity, []);

        if (! $order) {
            return response()->json(['status' => 'ignored', 'reason' => 'order_not_found']);
        }

        $payment = $order->payments()->latest()->first();
        if ($payment) {
            $payment->update([
                'payload' => array_merge($payment->payload ?? [], [
                    'last_event' => 'refund.failed',
                    'refund_id' => $refundEntity['id'] ?? null,
                    'refund_status' => 'failed',
                ]),
            ]);
        }

        Log::warning('Razorpay refund failed.', [
            'order_id' => $order->id,
            'refund_id' => $refundEntity['id'] ?? null,
        ]);

        return response()->json([
            'status' => 'processed',
            'event' => 'refund.failed',
            'order_number' => $order->order_number,
            'payment_status' => $order->payment_status,
        ]);
    }

    private function resolveOrder(
        ?string $razorpayOrderId,
        ?string $razorpayPaymentId,
        array $paymentEntity,
        array $orderEntity
    ): ?Order {
        if (filled($razorpayOrderId)) {
            $payment = Payment::query()
                ->with('order')
                ->where('gateway', 'razorpay')
                ->where(function ($query) use ($razorpayOrderId) {
                    $query->where('razorpay_order_id', $razorpayOrderId)
                        ->orWhere('payload->razorpay_order_id', $razorpayOrderId);
                })
                ->latest()
                ->first();

            if ($payment?->order) {
                return $payment->order;
            }
        }

        if (filled($razorpayPaymentId)) {
            $payment = Payment::query()
                ->with('order')
                ->where('transaction_id', $razorpayPaymentId)
                ->latest()
                ->first();

            if ($payment?->order) {
                return $payment->order;
            }
        }

        $localOrderId = $paymentEntity['notes']['local_order_id'] ?? $orderEntity['notes']['local_order_id'] ?? null;
        if (is_numeric($localOrderId)) {
            $candidate = Order::query()->with('latestPayment')->find((int) $localOrderId);
            $storedOrderId = $candidate?->latestPayment?->payload['razorpay_order_id'] ?? null;

            if ($candidate && $candidate->payment_method === 'online' && (! filled($storedOrderId) || ! filled($razorpayOrderId) || hash_equals((string) $storedOrderId, (string) $razorpayOrderId))) {
                return $candidate;
            }
        }

        return null;
    }
}
