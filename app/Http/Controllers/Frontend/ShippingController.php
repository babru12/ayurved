<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Services\EkartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ShippingController extends Controller
{
    public function checkPincode(Request $request, EkartService $ekartService): JsonResponse
    {
        $validated = $request->validate([
            'pincode' => ['required', 'string', 'max:12'],
            'is_cod' => ['nullable', 'boolean'],
            'invoice_amount' => ['nullable', 'numeric', 'min:0'],
            'weight_grams' => ['nullable', 'integer', 'min:100'],
            'service_type' => ['nullable', 'in:SURFACE,EXPRESS,surface,express'],
        ]);

        $result = $ekartService->checkPincodeServiceability(
            $validated['pincode'],
            (bool) ($validated['is_cod'] ?? false),
            [
                'invoice_amount' => $validated['invoice_amount'] ?? 499,
                'weight_grams' => $validated['weight_grams'] ?? 500,
                'service_type' => $validated['service_type'] ?? null,
            ]
        );

        return response()->json($result);
    }
}
