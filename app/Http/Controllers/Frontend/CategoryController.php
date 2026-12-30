<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function index(): Response
    {
        $categories = Category::where('is_active', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Category $cat) => [
                'id' => $cat->id,
                'name' => $cat->name,
                'slug' => $cat->slug,
                'desc' => $cat->description,
                'image' => $cat->image,
            ]);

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
                'stock' => (int) $product->stock,
                'tag' => $product->tag,
                'image' => $product->image,
                'images' => $product->images->pluck('path')->all(),
            ]);

        return Inertia::render('frontend/categories/CategoryProducts', [
            'categories' => $categories,
            'products' => $products,
        ])->withViewData([
            'seo' => [
                'title' => 'Categories',
                'description' => 'Explore Ayurvedic hair care, skin care, oral care, and herbal wellness collections by category at tijocity45.',
                'canonical' => route('categories.index'),
                'type' => 'website',
            ],
        ]);
    }
}
