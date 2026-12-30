<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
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
            ->take(4)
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
                'images' => $product->images->map(fn ($image) => $this->imageUrl($image->path))->all(),
            ]);

        return Inertia::render('frontend/home/Home', [
            'categories' => $categories,
            'bestSellers' => $products,
        ])->withViewData([
            'seo' => [
                'title' => 'Ayurvedic Wellness & Herbal Personal Care',
                'description' => 'Discover natural Ayurvedic hair care, skin care, oral care, and herbal wellness essentials crafted with traditional botanicals at tijocity45.',
                'canonical' => url('/'),
                'type' => 'website',
                'jsonLd' => [
                    '@context' => 'https://schema.org',
                    '@graph' => [
                        [
                            '@type' => 'Organization',
                            'name' => 'tijocity45',
                            'url' => url('/'),
                            'email' => 'agp@tijocity45.net',
                            'logo' => asset('logo/logo3.webp'),
                        ],
                        [
                            '@type' => 'WebSite',
                            'name' => 'tijocity45',
                            'url' => url('/'),
                            'potentialAction' => [
                                '@type' => 'SearchAction',
                                'target' => url('/products').'?q={search_term_string}',
                                'query-input' => 'required name=search_term_string',
                            ],
                        ],
                    ],
                ],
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
