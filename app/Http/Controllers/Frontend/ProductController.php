<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(): Response
    {
        $categories = Category::where('is_active', true)
            ->orderBy('sort_order')
            ->pluck('name')
            ->all();

        $products = Product::with(['category', 'images'])
            ->where('is_active', true)
            ->orderByDesc('is_featured')
            ->latest()
            ->get()
            ->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'subtitle' => $product->subtitle,
                'category' => $product->category?->name ?? 'Herbal Wellness',
                'price' => (float) $product->price,
                'oldPrice' => $product->compare_at_price ? (float) $product->compare_at_price : null,
                'netQuantity' => $product->net_quantity ? (float) $product->net_quantity : null,
                'unit' => $product->unit,
                'tag' => $product->tag,
                'image' => $product->image,
                'images' => $product->images->pluck('path')->all(),
            ]);

        return Inertia::render('frontend/products/ProductList', [
            'products' => $products,
            'categories' => ['All Products', ...$categories],
        ]);
    }
}
