<?php

namespace App\Services;

use App\Models\CartItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Request;

class CartService
{
    public function add(User $user, Product $product, int $quantity = 1): bool
    {
        $stock = max(0, (int) $product->stock);
        if ($stock === 0) {
            return false;
        }

        $cart = $user->cart()->firstOrCreate([]);
        $item = $cart->items()->firstOrNew(['product_id' => $product->id]);
        $currentQuantity = $item->exists ? $item->quantity : 0;
        $item->quantity = min($stock, 99, $currentQuantity + $quantity);
        $item->save();

        return true;
    }

    public function addPendingItem(Request $request, User $user): void
    {
        $pending = $request->session()->pull('pending_cart_add');
        if (! is_array($pending)) {
            return;
        }

        $product = Product::query()
            ->where('is_active', true)
            ->find($pending['product_id'] ?? null);

        if (! $product || ! $this->add($user, $product, max(1, (int) ($pending['quantity'] ?? 1)))) {
            $request->session()->flash('error', 'That product is no longer available.');
            return;
        }

        $request->session()->flash('success', 'Product added to your cart.');
    }
}
