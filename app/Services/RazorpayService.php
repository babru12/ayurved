<?php

namespace App\Services;

use App\Models\Order;
use Razorpay\Api\Api;
use Razorpay\Api\Errors\SignatureVerificationError;
use Razorpay\Api\Utility;

class RazorpayService
{
    private ?Api $client = null;

    public function isConfigured(): bool
    {
        return filled(config('services.razorpay.key_id'))
            && filled(config('services.razorpay.key_secret'));
    }

    public function isWebhookConfigured(): bool
    {
        return filled(config('services.razorpay.webhook_secret'));
    }

    public function keyId(): ?string
    {
        $keyId = config('services.razorpay.key_id');

        return filled($keyId) ? (string) $keyId : null;
    }

    /**
     * @return array{order_id: string, amount: int, currency: string}
     */
    public function createOrder(int $amountInPaise, string $currency, string $receipt, array $notes = []): array
    {
        if ($amountInPaise < 100) {
            throw new \InvalidArgumentException('Minimum order amount is 100 paise.');
        }

        $payload = [
            'amount' => $amountInPaise,
            'currency' => strtoupper($currency),
            'receipt' => $receipt,
        ];

        if ($notes !== []) {
            $payload['notes'] = $notes;
        }

        $order = $this->api()->order->create($payload);

        return [
            'order_id' => (string) $order['id'],
            'amount' => (int) $order['amount'],
            'currency' => (string) $order['currency'],
        ];
    }

    public function verifyPaymentSignature(string $orderId, string $paymentId, string $signature): bool
    {
        try {
            $this->api()->utility->verifyPaymentSignature([
                'razorpay_order_id' => $orderId,
                'razorpay_payment_id' => $paymentId,
                'razorpay_signature' => $signature,
            ]);

            return true;
        } catch (SignatureVerificationError) {
            return false;
        }
    }

    public function verifyWebhookSignature(string $rawPayload, string $signature): bool
    {
        $secret = config('services.razorpay.webhook_secret');
        if (! filled($secret)) {
            throw new \RuntimeException('Razorpay webhook secret is not configured.');
        }

        if ($signature === '') {
            return false;
        }

        try {
            (new Utility)->verifyWebhookSignature($rawPayload, $signature, (string) $secret);

            return true;
        } catch (SignatureVerificationError) {
            return false;
        }
    }

    /**
     * Map Razorpay error metadata into a stable category and customer-facing message.
     *
     * @return array{category: string, message: string}
     */
    public static function classifyFailure(array $error): array
    {
        $code = strtoupper(trim((string) ($error['code'] ?? $error['error_code'] ?? '')));
        $reason = strtolower(trim((string) ($error['reason'] ?? $error['error_reason'] ?? '')));
        $description = trim((string) ($error['description'] ?? $error['error_description'] ?? ''));
        $haystack = strtolower($reason.' '.$description);

        if (str_contains($haystack, 'insufficient')) {
            return [
                'category' => 'insufficient_funds',
                'message' => 'Insufficient balance in your account or card. Please try another payment method.',
            ];
        }

        if (
            str_contains($haystack, 'cancelled')
            || str_contains($haystack, 'canceled')
            || str_contains($haystack, 'user_dropped')
            || str_contains($haystack, 'dropped')
            || str_contains($haystack, 'dismissed')
            || $reason === 'payment_cancelled'
        ) {
            return [
                'category' => 'user_dropped',
                'message' => 'Payment was cancelled before completion. No money was charged — click Pay to retry or cancel to release your order.',
            ];
        }

        if (
            str_contains($haystack, 'otp')
            || str_contains($haystack, 'authentication_failed')
            || str_contains($haystack, 'authentication')
            || str_contains($haystack, '3d secure')
            || str_contains($haystack, 'pin')
        ) {
            return [
                'category' => 'authentication_failed',
                'message' => 'Bank authentication (OTP / 3D Secure / PIN) failed or timed out. Please retry payment.',
            ];
        }

        if (str_contains($haystack, 'upi') || str_contains($haystack, 'vpa') || str_contains($haystack, 'collect')) {
            return [
                'category' => 'upi_failed',
                'message' => 'UPI payment was declined or timed out before approval. Please retry and approve the request in your UPI app.',
            ];
        }

        if (str_contains($haystack, 'expired') || str_contains($haystack, 'invalid card') || str_contains($haystack, 'cvv')) {
            return [
                'category' => 'invalid_card',
                'message' => 'Your card details are invalid or the card has expired. Please check your details and try again.',
            ];
        }

        if (
            str_contains($haystack, 'declined')
            || str_contains($haystack, 'do not honor')
            || str_contains($haystack, 'risk')
            || str_contains($haystack, 'limit exceeded')
            || $reason === 'payment_declined'
            || $reason === 'card_declined'
        ) {
            return [
                'category' => 'card_declined',
                'message' => 'Your card or bank declined this transaction. Please check with your bank or try another payment method (e.g. UPI).',
            ];
        }

        if (str_contains($haystack, 'timed out') || str_contains($haystack, 'timeout') || $reason === 'payment_timed_out') {
            return [
                'category' => 'timeout',
                'message' => 'Payment timed out before confirmation. If money was debited, wait a moment for automatic confirmation before retrying.',
            ];
        }

        if (in_array($code, ['GATEWAY_ERROR', 'SERVER_ERROR'], true) || str_contains($haystack, 'bank') || str_contains($haystack, 'network')) {
            return [
                'category' => 'gateway_error',
                'message' => 'The bank or payment network is temporarily unavailable. Please wait a moment and try again.',
            ];
        }

        return [
            'category' => 'payment_failed',
            'message' => $description !== ''
                ? $description
                : 'Payment could not be completed. Please retry or choose another payment method.',
        ];
    }

    /**
     * @return array{
     *   status: string,
     *   category: string,
     *   message: string,
     *   last_event: string|null,
     *   captured_after_cancel: bool,
     *   recovered_via_webhook: bool,
     *   can_retry: bool
     * }
     */
    public static function describeOrderPayment(Order $order): array
    {
        $payment = $order->relationLoaded('latestPayment')
            ? $order->latestPayment
            : $order->payments()->latest()->first();
        $payload = $payment?->payload ?? [];
        $lastEvent = isset($payload['last_event']) ? (string) $payload['last_event'] : null;
        $capturedAfterCancel = (bool) ($payload['captured_after_cancel'] ?? false);
        $recoveredViaWebhook = (bool) ($payload['recovered_via_webhook'] ?? false);
        $canRetry = $order->payment_method === 'online'
            && $order->order_status === 'pending'
            && $order->payment_status !== 'paid';

        if ($order->payment_status === 'refunded') {
            return [
                'status' => 'refunded',
                'category' => 'refunded',
                'message' => 'Your payment has been refunded. Depending on your bank, refunds typically settle within 5-7 business days.',
                'last_event' => $lastEvent,
                'captured_after_cancel' => $capturedAfterCancel,
                'recovered_via_webhook' => $recoveredViaWebhook,
                'can_retry' => false,
            ];
        }

        if ($order->payment_status === 'paid') {
            if ($capturedAfterCancel) {
                return [
                    'status' => 'paid',
                    'category' => 'captured_after_cancel',
                    'message' => 'Payment was received after this order was cancelled. Our team will verify stock or issue a refund shortly.',
                    'last_event' => $lastEvent,
                    'captured_after_cancel' => true,
                    'recovered_via_webhook' => $recoveredViaWebhook,
                    'can_retry' => false,
                ];
            }

            return [
                'status' => 'paid',
                'category' => 'success',
                'message' => 'Payment confirmed. Your order is confirmed and queued for dispatch.',
                'last_event' => $lastEvent,
                'captured_after_cancel' => false,
                'recovered_via_webhook' => $recoveredViaWebhook,
                'can_retry' => false,
            ];
        }

        if ($lastEvent === 'payment.authorized' && $order->payment_status === 'pending') {
            return [
                'status' => 'authorized',
                'category' => 'authorized',
                'message' => 'Payment authorized by your bank and awaiting final confirmation. This page updates automatically once captured.',
                'last_event' => $lastEvent,
                'captured_after_cancel' => false,
                'recovered_via_webhook' => false,
                'can_retry' => false,
            ];
        }

        if ($order->payment_status === 'failed') {
            $category = (string) ($payload['failure_category'] ?? 'payment_failed');
            $message = (string) ($payload['failure_message'] ?? $payload['reason'] ?? 'Payment could not be completed. Please retry or choose another payment method.');

            return [
                'status' => 'failed',
                'category' => $category,
                'message' => $message,
                'last_event' => $lastEvent,
                'captured_after_cancel' => false,
                'recovered_via_webhook' => false,
                'can_retry' => $canRetry,
            ];
        }

        if ($order->payment_method === 'online' && $order->order_status === 'pending') {
            return [
                'status' => 'pending',
                'category' => 'pending',
                'message' => 'Awaiting payment confirmation. If money was already debited, status updates automatically once Razorpay confirms it.',
                'last_event' => $lastEvent,
                'captured_after_cancel' => false,
                'recovered_via_webhook' => false,
                'can_retry' => $canRetry,
            ];
        }

        return [
            'status' => (string) $order->payment_status,
            'category' => (string) $order->payment_status,
            'message' => '',
            'last_event' => $lastEvent,
            'captured_after_cancel' => false,
            'recovered_via_webhook' => false,
            'can_retry' => false,
        ];
    }

    private function api(): Api
    {
        if ($this->client === null) {
            $keyId = config('services.razorpay.key_id');
            $keySecret = config('services.razorpay.key_secret');

            if (! filled($keyId) || ! filled($keySecret)) {
                throw new \RuntimeException('Razorpay credentials are not configured.');
            }

            $this->client = new Api((string) $keyId, (string) $keySecret);
        }

        return $this->client;
    }
}
