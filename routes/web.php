<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\NewPageController;
use App\Http\Controllers\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Frontend\CategoryController;
use App\Http\Controllers\Frontend\HomeController;
use App\Http\Controllers\Frontend\ProductController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', [HomeController::class, 'index'])->name('home');

Route::get('/new-page', [NewPageController::class, 'index'])->name('new-page');

Route::get('/home', [HomeController::class, 'index']);
Route::get('/products', [ProductController::class, 'index'])->name('products.index');
Route::get('/cart', fn () => Inertia::render('frontend/cart/Cart'))->name('cart.index');
Route::get('/account/wishlist', fn () => Inertia::render('frontend/account/Wishlist'))->name('wishlist.index');
Route::get('/about', fn () => Inertia::render('frontend/about/OurStory'))->name('about');
Route::get('/categories', [CategoryController::class, 'index'])->name('categories.index');
Route::get('/contact', fn () => Inertia::render('frontend/contact/Contact'))->name('contact');
Route::get('/shipping', fn () => Inertia::render('frontend/policies/ShippingPolicy'))->name('shipping');
Route::get('/privacy', fn () => Inertia::render('frontend/policies/PrivacyPolicy'))->name('privacy');


Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');
    Route::resource('categories', AdminCategoryController::class)->except(['create', 'show', 'edit']);
    Route::resource('products', AdminProductController::class)->except(['show']);
});

require __DIR__.'/auth.php';
