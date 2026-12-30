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
                'weight_grams' => $product->weight_grams ?: 250,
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
        ])->withViewData([
            'seo' => [
                'title' => 'Shop Ayurvedic Products',
                'description' => 'Browse all natural Ayurvedic hair oils, herbal shampoos, soaps, scrubs, oral care, and digestion powders at tijocity45.',
                'canonical' => route('products.index'),
                'type' => 'website',
            ],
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

        $canonical = route('products.show', $product->slug);
        $rawDescription = trim(strip_tags((string) ($product->description ?: $product->subtitle)));
        $seoDescription = mb_strimwidth($rawDescription ?: "Buy {$product->name} online at tijocity45.", 0, 158, '...');
        $seoImage = $this->imageUrl($product->image);
        $seoImageMeta = [
            'image' => $seoImage ? url($seoImage) : asset('og-default.jpg'),
            'image_alt' => "{$product->name} — tijocity45",
        ];
        if ($seoImage && str_starts_with($seoImage, '/storage/')) {
            $diskPath = public_path(ltrim($seoImage, '/'));
            $info = is_file($diskPath) ? @getimagesize($diskPath) : false;
            if (is_array($info)) {
                $seoImageMeta['image_width'] = (int) $info[0];
                $seoImageMeta['image_height'] = (int) $info[1];
                $seoImageMeta['image_type'] = $info['mime'] ?? null;
            }
        } elseif (! $seoImage) {
            $seoImageMeta['image_width'] = 1200;
            $seoImageMeta['image_height'] = 630;
            $seoImageMeta['image_type'] = 'image/jpeg';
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
                'weight_grams' => $product->weight_grams ?: 250,
                'stock' => (int) $product->stock,
                'tag' => $product->tag,
                'image' => $seoImage,
                'images' => $images,
            ],
        ])->withViewData([
            'seo' => [
                'title' => $product->name,
                'description' => $seoDescription,
                'canonical' => $canonical,
                'type' => 'product',
                ...$seoImageMeta,
                'jsonLd' => [
                    '@context' => 'https://schema.org',
                    '@graph' => [
                        [
                            '@type' => 'Product',
                            'name' => $product->name,
                            'description' => $seoDescription,
                            'sku' => $product->sku,
                            'image' => $seoImage ? [url($seoImage)] : [],
                            'brand' => ['@type' => 'Brand', 'name' => 'tijocity45'],
                            'category' => $product->category?->name ?? 'Herbal Wellness',
                            'offers' => [
                                '@type' => 'Offer',
                                'url' => $canonical,
                                'priceCurrency' => 'INR',
                                'price' => number_format((float) $product->price, 2, '.', ''),
                                'availability' => $product->stock > 0
                                    ? 'https://schema.org/InStock'
                                    : 'https://schema.org/OutOfStock',
                            ],
                        ],
                        [
                            '@type' => 'BreadcrumbList',
                            'itemListElement' => [
                                ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => url('/')],
                                ['@type' => 'ListItem', 'position' => 2, 'name' => 'Products', 'item' => route('products.index')],
                                ['@type' => 'ListItem', 'position' => 3, 'name' => $product->name, 'item' => $canonical],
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
