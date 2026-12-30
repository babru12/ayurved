<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Product;
use Illuminate\Validation\ValidationException;

class InventoryService
{
    public function deductForOrder(Order $order): void
    {
        $order->loadMissing('items');

        foreach ($order->items as $item) {
            if (! $item->product_id) {
                continue;
            }

            $product = Product::query()->lockForUpdate()->find($item->product_id);
            if (! $product || ! $product->is_active) {
                throw ValidationException::withMessages([
                    'cart' => "{$item->product_name} is no longer available.",
                ]);
            }

            if ((int) $product->stock < (int) $item->quantity) {
                throw ValidationException::withMessages([
                    'cart' => "Insufficient stock for {$product->name}. Available: {$product->stock}.",
                ]);
            }

            $product->decrement('stock', (int) $item->quantity);
        }
    }

    public function restoreForOrder(Order $order): void
    {
        $order->loadMissing('items');

        foreach ($order->items as $item) {
            if (! $item->product_id) {
                continue;
            }

            Product::query()
                ->where('id', $item->product_id)
                ->increment('stock', (int) $item->quantity);
        }
    }
}
