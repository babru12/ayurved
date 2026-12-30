<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use App\Models\StoreSetting;
use App\Services\CouponService;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'app' => [
                'name' => config('app.name', 'tijocity45'),
                'url' => rtrim(url('/'), '/'),
                'twitter_handle' => config('services.social.twitter_handle'),
            ],
            'auth' => [
                'user' => $request->user(),
            ],
            'cart' => fn () => $this->cartData($request),
            'shipping' => fn () => StoreSetting::shippingConfig(),
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }

    private function cartData(Request $request): array
    {
        $user = $request->user();
        $cart = $user?->cart()->with('items.product.category', 'coupon')->first();
        $items = $cart?->items
            ->filter(fn ($item) => $item->product && $item->product->is_active)
            ->map(fn ($item) => [
                'id' => $item->id,
                'product_id' => $item->product->id,
                'name' => $item->product->name,
                'slug' => $item->product->slug,
                'subtitle' => $item->product->subtitle,
                'category' => $item->product->category?->name,
                'price' => (float) $item->product->price,
                'oldPrice' => $item->product->compare_at_price ? (float) $item->product->compare_at_price : null,
                'stock' => (int) $item->product->stock,
                'image' => $this->imageUrl($item->product->image),
                'quantity' => $item->quantity,
            ])
            ->values() ?? collect();

        $subtotal = (float) $items->sum(fn ($item) => $item['price'] * $item['quantity']);
        $discount = $cart ? app(CouponService::class)->discount($cart) : 0;
        $coupon = $cart?->coupon;

        return [
            'items' => $items,
            'count' => $items->sum('quantity'),
            'subtotal' => $subtotal,
            'discount' => $discount,
            'coupon' => $coupon && $discount > 0 ? [
                'code' => $coupon->code,
                'name' => $coupon->name,
            ] : null,
        ];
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
