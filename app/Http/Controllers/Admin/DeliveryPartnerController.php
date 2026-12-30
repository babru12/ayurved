<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DeliveryPartner;
use App\Models\StoreSetting;
use App\Services\Delivery\DeliveryManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DeliveryPartnerController extends Controller
{
    public function index(): Response
    {
        $partners = DeliveryPartner::query()
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->get()
            ->map(fn (DeliveryPartner $partner) => [
                'id' => $partner->id,
                'name' => $partner->name,
                'code' => $partner->code,
                'client_id' => $partner->client_id,
                'api_key' => $partner->api_key,
                'has_api_secret' => filled($partner->api_secret),
                'has_bearer_token' => filled($partner->bearer_token),
                'has_webhook_secret' => filled($partner->webhook_secret),
                'api_base_url' => $partner->api_base_url,
                'tracking_url_template' => $partner->tracking_url_template,
                'pickup_alias' => $partner->pickup_alias,
                'pickup_name' => $partner->pickup_name,
                'pickup_pincode' => $partner->pickup_pincode,
                'pickup_address' => $partner->pickup_address,
                'pickup_city' => $partner->pickup_city,
                'pickup_state' => $partner->pickup_state,
                'pickup_phone' => $partner->pickup_phone,
                'seller_gst_tin' => $partner->seller_gst_tin,
                'default_service_type' => $partner->default_service_type,
                'is_sandbox' => $partner->is_sandbox,
                'is_default' => $partner->is_default,
                'is_active' => $partner->is_active,
            ]);

        return Inertia::render('admin/delivery/DeliveryPartners', [
            'partners' => $partners,
            'shippingConfig' => StoreSetting::shippingConfig(),
            'webhookUrl' => url('/webhooks/ekart'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validatePartner($request);

        if ($data['is_default']) {
            DeliveryPartner::query()->update(['is_default' => false]);
        }

        DeliveryPartner::query()->create($data);

        return back()->with('success', 'Delivery partner added.');
    }

    public function update(Request $request, DeliveryPartner $deliveryPartner): RedirectResponse
    {
        $data = $this->validatePartner($request, $deliveryPartner);

        foreach (['api_secret', 'bearer_token', 'webhook_secret'] as $secretField) {
            if (! filled($data[$secretField] ?? null)) {
                unset($data[$secretField]);
            }
        }

        if ($data['is_default']) {
            DeliveryPartner::query()->where('id', '!=', $deliveryPartner->id)->update(['is_default' => false]);
        }

        $deliveryPartner->update($data);

        return back()->with('success', "{$deliveryPartner->name} updated.");
    }

    public function destroy(DeliveryPartner $deliveryPartner): RedirectResponse
    {
        if ($deliveryPartner->is_default) {
            return back()->with('error', 'Cannot delete the active default delivery partner.');
        }

        $deliveryPartner->delete();

        return back()->with('success', 'Delivery partner removed.');
    }

    public function setDefault(DeliveryPartner $deliveryPartner): RedirectResponse
    {
        DeliveryPartner::query()->update(['is_default' => false]);
        $deliveryPartner->update([
            'is_default' => true,
            'is_active' => true,
        ]);

        return back()->with('success', "{$deliveryPartner->name} set as default carrier.");
    }

    public function toggleActive(DeliveryPartner $deliveryPartner): RedirectResponse
    {
        if ($deliveryPartner->is_default && $deliveryPartner->is_active) {
            return back()->with('error', 'Set another partner as default before deactivating this one.');
        }

        $deliveryPartner->update(['is_active' => ! $deliveryPartner->is_active]);

        return back()->with('success', "{$deliveryPartner->name} status updated.");
    }

    public function saveSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'shipping_charge' => ['required', 'numeric', 'min:0', 'max:10000'],
            'free_shipping_threshold' => ['required', 'numeric', 'min:0', 'max:100000'],
            'auto_create_shipment' => ['required', 'boolean'],
            'default_service_type' => ['required', 'in:SURFACE,EXPRESS'],
        ]);

        StoreSetting::setValue('shipping_charge', number_format((float) $validated['shipping_charge'], 2, '.', ''), 'Standard Delivery Fee (₹)');
        StoreSetting::setValue('free_shipping_threshold', number_format((float) $validated['free_shipping_threshold'], 2, '.', ''), 'Free Shipping Threshold (₹)');
        StoreSetting::setValue('ekart_auto_create_shipment', $validated['auto_create_shipment'] ? '1' : '0', 'Auto-Create Shipment on Order Confirmation');
        StoreSetting::setValue('default_service_type', $validated['default_service_type'], 'Default Courier Service Type');

        return back()->with('success', 'Shipping & Ekart automation settings saved.');
    }

    public function fetchPickupAddresses(DeliveryPartner $deliveryPartner): JsonResponse
    {
        try {
            $addresses = DeliveryManager::getService($deliveryPartner)->fetchPickupAddresses();

            return response()->json([
                'status' => 'success',
                'addresses' => $addresses,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    private function validatePartner(Request $request, ?DeliveryPartner $partner = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'code' => ['required', 'string', 'max:60', 'alpha_dash', 'unique:delivery_partners,code'.($partner ? ','.$partner->id : '')],
            'client_id' => ['nullable', 'string', 'max:160'],
            'api_key' => ['nullable', 'string', 'max:255'],
            'api_secret' => ['nullable', 'string', 'max:255'],
            'bearer_token' => ['nullable', 'string'],
            'api_base_url' => ['required', 'string', 'max:255'],
            'tracking_url_template' => ['nullable', 'string', 'max:255'],
            'webhook_secret' => ['nullable', 'string', 'max:255'],
            'pickup_alias' => ['nullable', 'string', 'max:120'],
            'pickup_name' => ['nullable', 'string', 'max:160'],
            'pickup_pincode' => ['required', 'string', 'regex:/^[1-9][0-9]{5}$/'],
            'pickup_address' => ['nullable', 'string', 'max:500'],
            'pickup_city' => ['nullable', 'string', 'max:100'],
            'pickup_state' => ['nullable', 'string', 'max:100'],
            'pickup_phone' => ['nullable', 'string', 'max:20'],
            'seller_gst_tin' => ['nullable', 'string', 'max:30'],
            'default_service_type' => ['required', 'in:SURFACE,EXPRESS'],
            'is_sandbox' => ['required', 'boolean'],
            'is_default' => ['required', 'boolean'],
            'is_active' => ['required', 'boolean'],
        ]);

        $data['code'] = strtolower(trim($data['code']));

        return $data;
    }
}
