<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Services\OrderService;
use App\Services\RazorpayService;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Razorpay\Api\Errors\Error as RazorpayError;

class RazorpayController extends Controller
{
    public function createOrder(
        Request $request,
        RazorpayService $razorpayService
    ): JsonResponse {
        $validator = Validator::make($request->all(), [
            'order_id' => ['required', 'integer'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'A valid order_id is required.',
                'errors' => $validator->errors(),
            ], 400);
        }

        $order = Order::query()->with('latestPayment')->find((int) $validator->validated()['order_id']);
        if (! $order || (int) $order->user_id !== (int) $request->user()->id) {
            return response()->json([
                'message' => 'Order not found.',
            ], 404);
        }

        if ($order->payment_status === 'paid') {
            return response()->json([
                'message' => 'This order is already paid.',
            ], 409);
        }

        if ($order->order_status === 'cancelled') {
            return response()->json([
                'message' => 'This order has been cancelled.',
            ], 400);
        }

        if ($order->payment_method !== 'online') {
            return response()->json([
                'message' => 'This order is not set up for online payment.',
            ], 400);
        }

        // Amount is always derived server-side from the persisted order total to prevent tampering.
        $amountInPaise = (int) round((float) $order->total_amount * 100);
        $currency = 'INR';

        if ($amountInPaise < 100) {
            return response()->json([
                'message' => 'Minimum order amount is 100 paise.',
            ], 400);
        }

        if (! $razorpayService->isConfigured()) {
            Log::error('Razorpay order creation aborted: missing credentials.', ['order_id' => $order->id]);

            return response()->json([
                'message' => 'Razorpay authentication is not configured.',
            ], 401);
        }

        try {
            return Cache::lock("razorpay:create-order:{$order->id}", 15)->block(10, function () use ($order, $razorpayService, $amountInPaise, $currency) {
                $lockedOrder = Order::query()->with('latestPayment')->find($order->id);
                if (! $lockedOrder) {
                    return response()->json(['message' => 'Order not found.'], 404);
                }

                if ($lockedOrder->payment_status === 'paid') {
                    return response()->json(['message' => 'This order is already paid.'], 409);
                }

                if ($lockedOrder->order_status === 'cancelled') {
                    return response()->json(['message' => 'This order has been cancelled.'], 400);
                }

                $existingPayment = $lockedOrder->latestPayment;
                $existingPayload = $existingPayment?->payload ?? [];
                $existingRazorpayOrderId = $existingPayment?->razorpay_order_id ?? ($existingPayload['razorpay_order_id'] ?? null);

                if (
                    $existingPayment
                    && in_array($existingPayment->status, ['pending', 'failed'], true)
                    && $existingPayment->gateway === 'razorpay'
                    && filled($existingRazorpayOrderId)
                    && (int) ($existingPayload['amount'] ?? 0) === $amountInPaise
                    && ($existingPayload['currency'] ?? null) === $currency
                ) {
                    return response()->json([
                        'order_id' => (string) $existingRazorpayOrderId,
                        'amount' => $amountInPaise,
                        'currency' => $currency,
                    ]);
                }

                try {
                    $razorpayOrder = $razorpayService->createOrder(
                        $amountInPaise,
                        $currency,
                        $lockedOrder->order_number,
                        [
                            'local_order_id' => (string) $lockedOrder->id,
                            'order_number' => $lockedOrder->order_number,
                        ]
                    );
                } catch (\InvalidArgumentException $e) {
                    return response()->json([
                        'message' => $e->getMessage(),
                    ], 400);
                } catch (RazorpayError $e) {
                    $statusCode = (int) $e->getHttpStatusCode();
                    Log::error('Razorpay API order creation failed.', [
                        'order_id' => $lockedOrder->id,
                        'status_code' => $statusCode,
                        'error' => $e->getMessage(),
                    ]);

                    if ($statusCode === 401) {
                        return response()->json([
                            'message' => 'Razorpay authentication failed.',
                        ], 401);
                    }

                    return response()->json([
                        'message' => 'Unable to create payment order right now. Please try again.',
                    ], 500);
                } catch (\Throwable $e) {
                    Log::error('Unexpected Razorpay order creation failure.', [
                        'order_id' => $lockedOrder->id,
                        'error' => $e->getMessage(),
                    ]);

                    return response()->json([
                        'message' => 'Unable to create payment order right now. Please try again.',
                    ], 500);
                }

                DB::transaction(function () use ($lockedOrder, $razorpayOrder) {
                    $payment = $lockedOrder->payments()->latest()->lockForUpdate()->first();
                    $paymentPayload = [
                        'razorpay_order_id' => $razorpayOrder['order_id'],
                        'amount' => $razorpayOrder['amount'],
                        'currency' => $razorpayOrder['currency'],
                    ];

                    if ($payment && in_array($payment->status, ['pending', 'failed'], true)) {
                        $payment->update([
                            'gateway' => 'razorpay',
                            'razorpay_order_id' => $razorpayOrder['order_id'],
                            'currency' => $razorpayOrder['currency'],
                            'payload' => array_merge($payment->payload ?? [], $paymentPayload),
                        ]);
                    } else {
                        Payment::query()->create([
                            'order_id' => $lockedOrder->id,
                            'method' => 'online',
                            'gateway' => 'razorpay',
                            'razorpay_order_id' => $razorpayOrder['order_id'],
                            'amount' => $lockedOrder->total_amount,
                            'currency' => $razorpayOrder['currency'],
                            'status' => 'pending',
                            'payload' => $paymentPayload,
                        ]);
                    }
                });

                return response()->json($razorpayOrder);
            });
        } catch (LockTimeoutException) {
            return response()->json([
                'message' => 'Payment order creation is already in progress. Please wait a moment and try again.',
            ], 409);
        }
    }

    public function verifyPayment(
        Request $request,
        RazorpayService $razorpayService,
        OrderService $orderService
    ): JsonResponse {
        $validator = Validator::make($request->all(), [
            'order_id' => ['required', 'integer'],
            'razorpay_order_id' => ['required', 'string', 'max:120'],
            'razorpay_payment_id' => ['required', 'string', 'max:120'],
            'razorpay_signature' => ['required', 'string', 'max:255'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'verified' => false,
                'message' => 'Missing or invalid payment verification fields.',
                'errors' => $validator->errors(),
            ], 400);
        }

        $validated = $validator->validated();
        $razorpayOrderId = $validated['razorpay_order_id'];
        $razorpayPaymentId = $validated['razorpay_payment_id'];
        $razorpaySignature = $validated['razorpay_signature'];

        $order = Order::query()->with('latestPayment')->find((int) $validated['order_id']);
        if (! $order || (int) $order->user_id !== (int) $request->user()->id) {
            return response()->json([
                'verified' => false,
                'message' => 'Order not found.',
            ], 404);
        }

        if ($order->payment_status === 'paid') {
            if ($order->payment_reference === $razorpayPaymentId) {
                return response()->json([
                    'verified' => true,
                    'order_id' => $order->id,
                    'order_number' => $order->order_number,
                    'payment_id' => $razorpayPaymentId,
                    'redirect_url' => route('orders.confirmation', $order),
                ]);
            }

            return response()->json([
                'verified' => false,
                'message' => 'This order is already paid.',
            ], 409);
        }

        if ($order->order_status === 'cancelled') {
            return response()->json([
                'verified' => false,
                'message' => 'This order has been cancelled.',
            ], 400);
        }

        if ($order->payment_method !== 'online') {
            return response()->json([
                'verified' => false,
                'message' => 'This order is not set up for online payment.',
            ], 400);
        }

        // Bind verification to the exact Razorpay order created for this local order to prevent cross-order replay.
        $storedRazorpayOrderId = $order->latestPayment?->razorpay_order_id
            ?? ($order->latestPayment?->payload['razorpay_order_id'] ?? null);
        if (! filled($storedRazorpayOrderId) || ! hash_equals((string) $storedRazorpayOrderId, $razorpayOrderId)) {
            Log::warning('Razorpay order mismatch during verification.', [
                'order_id' => $order->id,
                'razorpay_order_id' => $razorpayOrderId,
            ]);

            return response()->json([
                'verified' => false,
                'message' => 'Payment order mismatch. Please retry payment.',
            ], 400);
        }

        if (! $razorpayService->isConfigured()) {
            Log::error('Razorpay payment verification aborted: missing credentials.', ['order_id' => $order->id]);

            return response()->json([
                'verified' => false,
                'message' => 'Razorpay authentication is not configured.',
            ], 401);
        }

        if (! $razorpayService->verifyPaymentSignature($razorpayOrderId, $razorpayPaymentId, $razorpaySignature)) {
            Log::warning('Razorpay payment signature verification failed.', [
                'order_id' => $order->id,
                'razorpay_order_id' => $razorpayOrderId,
                'razorpay_payment_id' => $razorpayPaymentId,
            ]);

            return response()->json([
                'verified' => false,
                'message' => 'Payment signature verification failed.',
            ], 400);
        }

        $orderService->completeOnlinePayment(
            $order,
            $razorpayPaymentId,
            [
                'razorpay_order_id' => $razorpayOrderId,
                'razorpay_payment_id' => $razorpayPaymentId,
                'last_event' => 'frontend.verify',
                'failure_category' => null,
                'failure_message' => null,
                'verified' => true,
            ],
            'razorpay'
        );

        return response()->json([
            'verified' => true,
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'payment_id' => $razorpayPaymentId,
            'redirect_url' => route('orders.confirmation', $order),
        ]);
    }

    public function paymentStatus(Request $request, Order $order): JsonResponse
    {
        if ((int) $order->user_id !== (int) $request->user()->id) {
            return response()->json([
                'message' => 'Order not found.',
            ], 404);
        }

        $order->loadMissing('latestPayment');
        $state = RazorpayService::describeOrderPayment($order);

        return response()->json([
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'order_status' => $order->order_status,
            'payment_status' => $order->payment_status,
            'payment_reference' => $order->payment_reference,
            'state' => $state,
            'redirect_url' => $order->payment_status === 'paid' && ! $state['captured_after_cancel']
                ? route('orders.confirmation', $order)
                : ($order->payment_status === 'paid' ? route('account.orders.show', $order) : null),
        ]);
    }
}
