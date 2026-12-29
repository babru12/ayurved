<?php

namespace App\Services;

use App\Models\Cart;

class OrderService
{
    public const FREE_SHIPPING_THRESHOLD = 499;
    public const SHIPPING_FEE = 49;

    public function totals(Cart $cart): array
    {
        $subtotal = round((float) $cart->items
            ->filter(fn ($item) => $item->product && $item->product->is_active)
            ->sum(fn ($item) => (float) $item->product->price * $item->quantity), 2);
        $discount = app(CouponService::class)->discount($cart);
        $shipping = $subtotal >= self::FREE_SHIPPING_THRESHOLD ? 0 : self::SHIPPING_FEE;

        return [
            'subtotal' => $subtotal,
            'discount' => $discount,
            'shipping' => (float) $shipping,
            'total' => round(max(0, $subtotal - $discount + $shipping), 2),
        ];
    }
}
