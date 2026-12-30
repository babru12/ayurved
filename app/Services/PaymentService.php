<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Support\Str;

class PaymentService
{
    public function createPendingPayment(Order $order, string $method, string $gateway = 'cod'): Payment
    {
        return Payment::query()->create([
            'order_id' => $order->id,
            'method' => $method,
            'gateway' => $gateway,
            'amount' => $order->total_amount,
            'currency' => 'INR',
            'status' => 'pending',
        ]);
    }

    public function markPaid(Order $order, ?string $transactionId = null, array $payload = [], ?string $gateway = null): Payment
    {
        $txn = $transactionId ?: 'PAY_'.now()->format('YmdHis').'_'.Str::upper(Str::random(6));
        $payment = $order->payments()->latest()->first();

        if ($payment) {
            $mergedPayload = $payload ? array_merge($payment->payload ?? [], $payload) : $payment->payload;
            $payment->update([
                'gateway' => $gateway ?: $payment->gateway,
                'transaction_id' => $txn,
                'razorpay_order_id' => $payload['razorpay_order_id'] ?? $payment->razorpay_order_id,
                'status' => 'paid',
                'payload' => $mergedPayload,
                'paid_at' => now(),
            ]);
        } else {
            $payment = Payment::query()->create([
                'order_id' => $order->id,
                'method' => $order->payment_method,
                'gateway' => $gateway ?: ($order->payment_method === 'cod' ? 'cod' : 'razorpay'),
                'transaction_id' => $txn,
                'razorpay_order_id' => $payload['razorpay_order_id'] ?? null,
                'amount' => $order->total_amount,
                'currency' => 'INR',
                'status' => 'paid',
                'payload' => $payload,
                'paid_at' => now(),
            ]);
        }

        $order->update([
            'payment_status' => 'paid',
            'payment_reference' => $txn,
        ]);

        return $payment;
    }

    public function markFailed(Order $order, string $reason = 'Payment failed', array $meta = []): void
    {
        $payment = $order->payments()->latest()->first();
        if ($payment) {
            $payment->update([
                'status' => 'failed',
                'payload' => array_merge($payment->payload ?? [], ['reason' => $reason], $meta),
            ]);
        }

        $order->update(['payment_status' => 'failed']);
    }
}
