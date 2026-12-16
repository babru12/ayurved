<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\NewPageController;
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


Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
