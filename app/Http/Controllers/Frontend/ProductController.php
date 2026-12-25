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
                'stock' => (int) $product->stock,
                'tag' => $product->tag,
                'image' => $this->imageUrl($product->image),
                'images' => $product->images
                    ->sortByDesc('is_primary')
                    ->map(fn ($image) => [
                        'id' => $image->id,
                        'path' => $this->imageUrl($image->path),
                        'is_primary' => $image->is_primary,
                    ])
                    ->values(),
            ]);

        return Inertia::render('frontend/products/ProductList', [
            'products' => $products,
            'categories' => ['All Products', ...$categories],
        ]);
    }

    public function show(Product $product): Response
    {
        abort_unless($product->is_active, 404);

        $product->load(['category', 'images']);

        $images = $product->images
            ->sortByDesc('is_primary')
            ->map(fn ($image) => [
                'id' => $image->id,
                'path' => $this->imageUrl($image->path),
                'is_primary' => $image->is_primary,
            ])
            ->values();

        if ($images->isEmpty() && filled($product->image)) {
            $images = collect([[
                'id' => 'primary',
                'path' => $this->imageUrl($product->image),
                'is_primary' => true,
            ]]);
        }

        return Inertia::render('frontend/products/ProductDetails', [
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'subtitle' => $product->subtitle,
                'description' => $product->description,
                'ingredients' => $product->ingredients,
                'benefits' => $product->benefits,
                'how_to_use' => $product->how_to_use,
                'category' => $product->category?->name ?? 'Herbal Wellness',
                'price' => (float) $product->price,
                'oldPrice' => $product->compare_at_price ? (float) $product->compare_at_price : null,
                'netQuantity' => $product->net_quantity ? (float) $product->net_quantity : null,
                'unit' => $product->unit,
                'stock' => (int) $product->stock,
                'tag' => $product->tag,
                'image' => $this->imageUrl($product->image),
                'images' => $images,
            ],
        ]);
    }

    private function imageUrl(?string $path): ?string
    {
        if (! filled($path)) {
            return null;
        }

        $host = parse_url($path, PHP_URL_HOST);
        $urlPath = parse_url($path, PHP_URL_PATH) ?: $path;
        if ($host && ! in_array($host, ['localhost', '127.0.0.1', '::1'], true)) {
            return $path;
        }

        if (str_starts_with($urlPath, '/storage/')) {
            return $urlPath;
        }

        return $host ? $path : '/storage/'.ltrim($urlPath, '/');
    }
}
