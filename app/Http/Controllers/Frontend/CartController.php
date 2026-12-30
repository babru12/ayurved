<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\CartItem;
use App\Models\Product;
use App\Services\CouponService;
use App\Services\CartService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CartController extends Controller
{
    public function index(Request $request, CartService $cartService): Response
    {
        $user = $request->user();
        $cartService->addPendingItem($request, $user);

        $cart = $user->cart()->with('items.product:id,category_id')->first();
        $cartProductIds = $cart?->items->pluck('product_id')->all() ?? [];
        $cartCategoryIds = $cart?->items->pluck('product.category_id')->filter()->unique()->values()->all() ?? [];

        $relatedProducts = Product::query()
            ->with('category')
            ->where('is_active', true)
            ->where('stock', '>', 0)
            ->when($cartProductIds !== [], fn ($query) => $query->whereNotIn('id', $cartProductIds))
            ->orderByDesc('is_featured')
            ->latest()
            ->get()
            ->sortByDesc(fn (Product $product) => in_array($product->category_id, $cartCategoryIds, true) ? 1 : 0)
            ->take(4)
            ->values()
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
            ]);

        return Inertia::render('frontend/cart/Cart', [
            'relatedProducts' => $relatedProducts,
        ]);
    }

    public function store(Request $request, CartService $cartService): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['nullable', 'integer', 'between:1,99'],
        ]);
        $quantity = (int) ($validated['quantity'] ?? 1);
        $product = Product::query()->where('is_active', true)->find($validated['product_id']);

        if (! $product) {
            return back()->with('error', 'That product is no longer available.');
        }
        if ((int) $product->stock < 1) {
            return back()->with('error', 'This product is currently out of stock.');
        }

        if (! $request->user()) {
            $request->session()->put('pending_cart_add', [
                'product_id' => $product->id,
                'quantity' => $quantity,
            ]);
            $referer = $request->headers->get('referer');
            $refererHost = $referer ? parse_url($referer, PHP_URL_HOST) : null;
            $refererPath = $referer ? (parse_url($referer, PHP_URL_PATH) ?: '/') : '/';
            if (! $referer || $refererHost !== $request->getHost() || in_array($refererPath, ['/login', '/register', '/cart'], true)) {
                $refererPath = route('products.index', absolute: false);
            }
            $refererQuery = $referer ? parse_url($referer, PHP_URL_QUERY) : null;
            $request->session()->put('url.intended', $refererPath.($refererQuery ? '?'.$refererQuery : ''));

            return redirect()->route('login');
        }

        if (! $cartService->add($request->user(), $product, $quantity)) {
            return back()->with('error', 'This product is currently out of stock.');
        }

        return back()->with('success', 'Product added to your cart.');
    }

    public function update(Request $request, CartItem $cartItem): RedirectResponse
    {
        $this->authorizeCartItem($request, $cartItem);
        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'between:0,99'],
        ]);

        $cartItem->load('product');
        if ((int) $validated['quantity'] > (int) $cartItem->product->stock
            && (int) $validated['quantity'] > $cartItem->quantity) {
            return back()->with('error', 'The requested quantity is greater than the available stock.');
        }

        if ((int) $validated['quantity'] === 0) {
            $cartItem->delete();
        } else {
            $cartItem->update(['quantity' => (int) $validated['quantity']]);
        }

        return back();
    }

    public function destroy(Request $request, CartItem $cartItem): RedirectResponse
    {
        $this->authorizeCartItem($request, $cartItem);
        $cartItem->delete();

        return back();
    }

    public function clear(Request $request): RedirectResponse
    {
        $cart = $request->user()->cart()->first();
        if ($cart) {
            $cart->items()->delete();
            $cart->newQuery()->whereKey($cart->id)->update(['coupon_id' => null]);
        }

        return back();
    }

    public function applyCoupon(Request $request, CouponService $coupons): RedirectResponse
    {
        $validated = $request->validate(['code' => ['required', 'string', 'max:40']]);
        $cart = $request->user()->cart()->with('items.product', 'coupon')->first();
        if (! $cart || $cart->items->isEmpty()) {
            return back()->withErrors(['code' => 'Add a product to your cart before applying a coupon.']);
        }

        $coupons->apply($cart, $validated['code']);

        return back()->with('success', 'Coupon applied to your cart.');
    }

    public function removeCoupon(Request $request): RedirectResponse
    {
        $request->user()->cart()->update(['coupon_id' => null]);

        return back()->with('success', 'Coupon removed.');
    }

    private function authorizeCartItem(Request $request, CartItem $cartItem): void
    {
        abort_unless($cartItem->cart()->where('user_id', $request->user()->id)->exists(), 404);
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
