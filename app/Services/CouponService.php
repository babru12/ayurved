<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\Coupon;
use App\Models\Order;
use Illuminate\Validation\ValidationException;

class CouponService
{
    public function apply(Cart $cart, string $code): Coupon
    {
        $coupon = Coupon::query()->whereRaw('UPPER(code) = ?', [strtoupper(trim($code))])->first();
        if (! $coupon) {
            throw ValidationException::withMessages(['code' => 'This coupon code is not valid.']);
        }

        $error = $this->validationErrorForCart($coupon, $cart);
        if ($error !== null) {
            throw ValidationException::withMessages(['code' => $error]);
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
        if (! $coupon) {
            return 0;
        }

        if ($this->validationErrorForCart($coupon, $cart) !== null) {
            return 0;
        }

        $subtotal = $this->subtotal($cart);
        $discount = $coupon->type === 'percentage'
            ? $subtotal * ((float) $coupon->value / 100)
            : (float) $coupon->value;
        if ($coupon->type === 'percentage' && $coupon->maximum_discount !== null) {
            $discount = min($discount, (float) $coupon->maximum_discount);
        }

        return round(min($subtotal, $discount), 2);
    }

    public function validationErrorForCart(Coupon $coupon, Cart $cart): ?string
    {
        if (! $coupon->is_active) {
            return 'This coupon code is not valid.';
        }

        $now = now();
        if (($coupon->starts_at && $now->lt($coupon->starts_at)) || ($coupon->ends_at && $now->gt($coupon->ends_at))) {
            return 'This coupon is not available at this time.';
        }
        if ($coupon->usage_limit !== null && $coupon->usage_count >= $coupon->usage_limit) {
            return 'This coupon has reached its usage limit.';
        }
        if ($cart->user_id && $coupon->per_user_limit !== null) {
            $userUses = Order::query()
                ->where('user_id', $cart->user_id)
                ->where('coupon_id', $coupon->id)
                ->where('order_status', '!=', 'cancelled')
                ->count();
            if ($userUses >= (int) $coupon->per_user_limit) {
                return 'You have already reached the usage limit for this coupon.';
            }
        }

        $subtotal = $this->subtotal($cart);
        if ($subtotal <= 0) {
            return 'Add an available product before applying a coupon.';
        }
        if ($coupon->minimum_amount !== null && $subtotal < (float) $coupon->minimum_amount) {
            return 'Your cart does not meet the minimum spend for this coupon.';
        }

        return null;
    }
}
