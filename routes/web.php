<?php

use App\Http\Controllers\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Admin\ContactMessageController as AdminContactMessageController;
use App\Http\Controllers\Admin\CouponController as AdminCouponController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\DeliveryPartnerController as AdminDeliveryPartnerController;
use App\Http\Controllers\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Frontend\AccountController;
use App\Http\Controllers\Frontend\CartController;
use App\Http\Controllers\Frontend\CategoryController;
use App\Http\Controllers\Frontend\CheckoutController;
use App\Http\Controllers\Frontend\ContactController;
use App\Http\Controllers\Frontend\HomeController;
use App\Http\Controllers\Frontend\OrderController;
use App\Http\Controllers\Frontend\ProductController;
use App\Http\Controllers\Frontend\RazorpayController;
use App\Http\Controllers\Frontend\ShippingController;
use App\Http\Controllers\Frontend\TrackingController;
use App\Http\Controllers\NewPageController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SitemapController;
use App\Http\Controllers\Webhooks\EkartWebhookController;
use App\Http\Controllers\Webhooks\RazorpayWebhookController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/sitemap.xml', [SitemapController::class, 'index'])->name('sitemap');

Route::get('/new-page', [NewPageController::class, 'index'])->name('new-page');

Route::get('/home', [HomeController::class, 'index']);
Route::get('/products', [ProductController::class, 'index'])->name('products.index');
Route::get('/products/{product:slug}', [ProductController::class, 'show'])->name('products.show');
Route::post('/cart/items', [CartController::class, 'store'])->name('cart.items.store');
Route::post('/shipping/check-pincode', [ShippingController::class, 'checkPincode'])->name('shipping.check-pincode');
Route::get('/track-order', [TrackingController::class, 'show'])->name('track-order');
Route::post('/webhooks/ekart', [EkartWebhookController::class, 'handle'])->name('webhooks.ekart');
Route::post('/webhooks/razorpay', [RazorpayWebhookController::class, 'handle'])->name('webhooks.razorpay');

Route::middleware('auth')->group(function () {
    Route::get('/cart', [CartController::class, 'index'])->name('cart.index');
    Route::patch('/cart/items/{cartItem}', [CartController::class, 'update'])->name('cart.items.update');
    Route::delete('/cart/items/{cartItem}', [CartController::class, 'destroy'])->name('cart.items.destroy');
    Route::delete('/cart/items', [CartController::class, 'clear'])->name('cart.clear');
    Route::post('/cart/coupon', [CartController::class, 'applyCoupon'])->name('cart.coupon.apply');
    Route::delete('/cart/coupon', [CartController::class, 'removeCoupon'])->name('cart.coupon.remove');

    Route::get('/checkout', [CheckoutController::class, 'index'])->name('checkout.index');
    Route::post('/checkout', [CheckoutController::class, 'store'])->name('checkout.store');
    Route::get('/checkout/payment/{order}', [CheckoutController::class, 'payment'])->name('checkout.payment');
    Route::post('/checkout/payment/{order}', [CheckoutController::class, 'confirmPayment'])->name('checkout.payment.confirm');
    Route::post('/api/create-order', [RazorpayController::class, 'createOrder'])->name('api.razorpay.create-order');
    Route::post('/api/verify-payment', [RazorpayController::class, 'verifyPayment'])->name('api.razorpay.verify-payment');
    Route::get('/api/payment-status/{order}', [RazorpayController::class, 'paymentStatus'])->name('api.razorpay.payment-status');
});

Route::get('/about', fn () => Inertia::render('frontend/about/OurStory')->withViewData([
    'seo' => [
        'title' => 'Our Story',
        'description' => 'Learn about tijocity45 and our Ayurvedic philosophy rooted in natural botanicals and everyday wellness.',
        'canonical' => route('about'),
    ],
]))->name('about');
Route::get('/categories', [CategoryController::class, 'index'])->name('categories.index');
Route::get('/contact', fn () => Inertia::render('frontend/contact/Contact')->withViewData([
    'seo' => [
        'title' => 'Contact Us',
        'description' => 'Contact tijocity45 customer support for help with orders, ingredients, or product guidance.',
        'canonical' => route('contact'),
    ],
]))->name('contact');
Route::post('/contact', [ContactController::class, 'store'])->middleware('throttle:5,1')->name('contact.store');
Route::get('/shipping', fn () => Inertia::render('frontend/policies/ShippingPolicy')->withViewData([
    'seo' => [
        'title' => 'Shipping, Returns & Refunds',
        'description' => 'Review shipping charges, delivery timelines, cancellation, return, and refund policies at tijocity45.',
        'canonical' => route('shipping'),
    ],
]))->name('shipping');
Route::get('/privacy', fn () => Inertia::render('frontend/policies/PrivacyPolicy')->withViewData([
    'seo' => [
        'title' => 'Privacy Policy',
        'description' => 'Read how tijocity45 collects, uses, and protects your personal information and order details.',
        'canonical' => route('privacy'),
    ],
]))->name('privacy');
Route::get('/terms', fn () => Inertia::render('frontend/policies/TermsAndConditions')->withViewData([
    'seo' => [
        'title' => 'Terms & Conditions',
        'description' => 'Read the terms and conditions for browsing and purchasing Ayurvedic essentials from tijocity45.',
        'canonical' => route('terms'),
    ],
]))->name('terms');

Route::get('/dashboard', function (\Illuminate\Http\Request $request) {
    return $request->user()?->isAdmin()
        ? redirect()->route('admin.dashboard')
        : redirect()->route('home');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/account', [AccountController::class, 'index'])->name('account.index');
    Route::get('/account/profile', [ProfileController::class, 'edit'])->name('account.profile');
    Route::get('/account/addresses', [AccountController::class, 'addresses'])->name('account.addresses.index');
    Route::post('/account/addresses', [AccountController::class, 'storeAddress'])->name('account.addresses.store');
    Route::patch('/account/addresses/{address}', [AccountController::class, 'updateAddress'])->name('account.addresses.update');
    Route::patch('/account/addresses/{address}/default', [AccountController::class, 'setDefaultAddress'])->name('account.addresses.default');
    Route::delete('/account/addresses/{address}', [AccountController::class, 'destroyAddress'])->name('account.addresses.destroy');
    Route::get('/account/orders', [OrderController::class, 'index'])->name('account.orders');
    Route::get('/account/orders/{order}', [OrderController::class, 'show'])->name('account.orders.show');
    Route::post('/account/orders/{order}/cancel', [OrderController::class, 'cancel'])->name('account.orders.cancel');
    Route::get('/orders/{order}/confirmation', [OrderController::class, 'confirmation'])->name('orders.confirmation');
    Route::get('/account/wishlist', fn () => Inertia::render('frontend/account/Wishlist'))->name('account.wishlist');
    Route::get('/account/settings', fn () => Inertia::render('frontend/account/Settings'))->name('account.settings');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');
    Route::resource('categories', AdminCategoryController::class)->except(['create', 'show', 'edit']);
    Route::resource('products', AdminProductController::class)->except(['show']);
    Route::resource('coupons', AdminCouponController::class)->except(['create', 'show', 'edit']);
    Route::get('/contact-messages', [AdminContactMessageController::class, 'index'])->name('contact-messages.index');
    Route::patch('/contact-messages/{contactMessage}/read', [AdminContactMessageController::class, 'markRead'])->name('contact-messages.read');

    Route::get('/orders', [AdminOrderController::class, 'index'])->name('orders.index');
    Route::get('/orders/{order}', [AdminOrderController::class, 'show'])->name('orders.show');
    Route::post('/orders/{order}/shipment', [AdminOrderController::class, 'createShipment'])->name('orders.shipment.create');
    Route::post('/orders/{order}/sync-tracking', [AdminOrderController::class, 'syncTracking'])->name('orders.shipment.sync');
    Route::post('/orders/{order}/advance-sandbox', [AdminOrderController::class, 'advanceSandbox'])->name('orders.shipment.advance-sandbox');
    Route::post('/orders/{order}/cancel-shipment', [AdminOrderController::class, 'cancelShipment'])->name('orders.shipment.cancel');
    Route::get('/orders/{order}/shipping-label', [AdminOrderController::class, 'shippingLabel'])->name('orders.shipping-label');
    Route::patch('/orders/{order}/status', [AdminOrderController::class, 'updateStatus'])->name('orders.status.update');

    Route::get('/delivery-partners', [AdminDeliveryPartnerController::class, 'index'])->name('delivery-partners.index');
    Route::post('/delivery-partners', [AdminDeliveryPartnerController::class, 'store'])->name('delivery-partners.store');
    Route::put('/delivery-partners/{deliveryPartner}', [AdminDeliveryPartnerController::class, 'update'])->name('delivery-partners.update');
    Route::delete('/delivery-partners/{deliveryPartner}', [AdminDeliveryPartnerController::class, 'destroy'])->name('delivery-partners.destroy');
    Route::patch('/delivery-partners/{deliveryPartner}/default', [AdminDeliveryPartnerController::class, 'setDefault'])->name('delivery-partners.default');
    Route::patch('/delivery-partners/{deliveryPartner}/toggle', [AdminDeliveryPartnerController::class, 'toggleActive'])->name('delivery-partners.toggle');
    Route::post('/delivery-partners/{deliveryPartner}/fetch-addresses', [AdminDeliveryPartnerController::class, 'fetchPickupAddresses'])->name('delivery-partners.fetch-addresses');
    Route::post('/shipping-settings', [AdminDeliveryPartnerController::class, 'saveSettings'])->name('shipping-settings.save');
});

require __DIR__.'/auth.php';
