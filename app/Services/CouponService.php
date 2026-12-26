<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\Coupon;
use Illuminate\Validation\ValidationException;

class CouponService
{
    public function apply(Cart $cart, string $code): Coupon
    {
        $coupon = Coupon::query()->whereRaw('UPPER(code) = ?', [strtoupper(trim($code))])->first();
        if (! $coupon || ! $coupon->is_active) {
            throw ValidationException::withMessages(['code' => 'This coupon code is not valid.']);
        }

        $now = now();
        if (($coupon->starts_at && $now->lt($coupon->starts_at)) || ($coupon->ends_at && $now->gt($coupon->ends_at))) {
            throw ValidationException::withMessages(['code' => 'This coupon is not available at this time.']);
        }
        if ($coupon->usage_limit !== null && $coupon->usage_count >= $coupon->usage_limit) {
            throw ValidationException::withMessages(['code' => 'This coupon has reached its usage limit.']);
        }

        $subtotal = $this->subtotal($cart);
        if ($subtotal <= 0) {
            throw ValidationException::withMessages(['code' => 'Add an available product before applying a coupon.']);
        }
        if ($coupon->minimum_amount !== null && $subtotal < (float) $coupon->minimum_amount) {
            throw ValidationException::withMessages(['code' => 'Your cart does not meet the minimum spend for this coupon.']);
        }

        $cart->coupon()->associate($coupon)->save();

        return $coupon;
    }

    public function subtotal(Cart $cart): float
    {
        return (float) $cart->items
            ->filter(fn ($item) => $item->product && $item->product->is_active)
            ->sum(fn ($item) => (float) $item->product->price * $item->quantity);
    }

    public function discount(Cart $cart): float
    {
        $coupon = $cart->coupon;
        if (! $coupon || ! $coupon->is_active) {
            return 0;
        }
        $subtotal = $this->subtotal($cart);
        if (($coupon->starts_at && now()->lt($coupon->starts_at))
            || ($coupon->ends_at && now()->gt($coupon->ends_at))
            || ($coupon->minimum_amount !== null && $subtotal < (float) $coupon->minimum_amount)) {
            return 0;
        }

        $discount = $coupon->type === 'percentage'
            ? $subtotal * ((float) $coupon->value / 100)
            : (float) $coupon->value;
        if ($coupon->type === 'percentage' && $coupon->maximum_discount !== null) {
            $discount = min($discount, (float) $coupon->maximum_discount);
        }

        return round(min($subtotal, $discount), 2);
    }
}
