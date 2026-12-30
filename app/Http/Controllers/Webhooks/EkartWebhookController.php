<?php

namespace App\Http\Controllers\Webhooks;

use App\Http\Controllers\Controller;
use App\Models\DeliveryPartner;
use App\Models\Order;
use App\Models\Shipment;
use App\Services\Delivery\EkartDeliveryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EkartWebhookController extends Controller
{
    public function handle(Request $request): JsonResponse
    {
        $partner = DeliveryPartner::query()->where('code', 'ekart')->first();
        $expectedSecret = $partner?->webhook_secret ?: config('services.ekart.webhook_secret');

        if (filled($expectedSecret)) {
            $providedSecret = $request->header('X-Webhook-Secret')
                ?? $request->header('X-Ekart-Signature')
                ?? $request->bearerToken()
                ?? $request->input('secret');

            if (! is_string($providedSecret) || ! hash_equals((string) $expectedSecret, $providedSecret)) {
                return response()->json(['status' => 'error', 'message' => 'Invalid webhook secret.'], 401);
            }
        }

        $payload = $request->all();
        $trackingNumber = trim((string) ($payload['tracking_id']
            ?? $payload['tracking_number']
            ?? $payload['wbn']
            ?? ''));
        $orderNumber = trim((string) ($payload['order_number'] ?? ''));

        $shipment = null;
        if ($trackingNumber !== '') {
            $shipment = Shipment::with('order')
                ->where('tracking_number', $trackingNumber)
                ->orWhere('waybill', $trackingNumber)
                ->first();
        }
        if (! $shipment && $orderNumber !== '') {
            $order = Order::with('shipment')->where('order_number', $orderNumber)->first();
            $shipment = $order?->shipment;
        }

        if (! $shipment) {
            return response()->json(['status' => 'error', 'message' => 'Shipment not found.'], 404);
        }

        $servicePartner = $partner ?: DeliveryPartner::getDefaultPartner() ?: new DeliveryPartner(['code' => 'ekart', 'is_sandbox' => true]);
        $updated = (new EkartDeliveryService($servicePartner))->applyWebhookPayload($shipment, $payload);

        return response()->json([
            'status' => 'success',
            'tracking_number' => $updated->tracking_number,
            'shipment_status' => $updated->status,
            'order_status' => $updated->order?->order_status,
        ]);
    }
}
