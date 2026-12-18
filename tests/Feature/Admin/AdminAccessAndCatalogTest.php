<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('guests are redirected from admin routes', function () {
    $this->get('/admin')->assertRedirect(route('login'));
    $this->get('/admin/categories')->assertRedirect(route('login'));
    $this->get('/admin/products')->assertRedirect(route('login'));
});

test('non-admin users receive 403 on admin routes', function () {
    $customer = User::factory()->create(['role' => 'customer']);

    $this->actingAs($customer)
        ->get('/admin')
        ->assertForbidden();
});

test('admin users can access dashboard and manage categories and products', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->get('/admin')->assertOk();
    $this->actingAs($admin)->get('/admin/categories')->assertOk();
    $this->actingAs($admin)->get('/admin/products')->assertOk();

    $this->actingAs($admin)->post('/admin/categories', [
        'name' => 'Ayurvedic Teas',
        'description' => 'Soothing herbal infusions',
        'sort_order' => 5,
        'is_active' => true,
    ])->assertRedirect();

    $category = Category::where('slug', 'ayurvedic-teas')->first();
    expect($category)->not->toBeNull();

    $this->actingAs($admin)->post('/admin/products', [
        'category_id' => $category->id,
        'name' => 'Tulsi Green Tea',
        'subtitle' => 'Calming herbal blend',
        'net_quantity' => 100,
        'unit' => 'g',
        'weight_grams' => 140,
        'price' => 249,
        'stock' => 25,
        'low_stock_threshold' => 5,
        'manufactured_at' => '2026-12-01',
        'expires_at' => '2028-12-01',
        'shelf_life' => '24 months',
        'batch_number' => 'B-2026-01',
        'dosha_type' => 'Tridoshic',
        'origin' => 'India',
        'ingredients' => 'Rama Tulsi, Krishna Tulsi, Green Tea Leaves',
        'benefits' => 'Supports immunity and relaxation',
        'how_to_use' => 'Steep 1 tsp in hot water for 3 minutes.',
        'storage_instructions' => 'Store in an airtight container.',
        'is_active' => true,
        'is_featured' => true,
        'is_organic' => true,
        'is_vegan' => true,
        'is_cruelty_free' => true,
        'is_gmp_certified' => true,
    ])->assertRedirect(route('admin.products.index'));

    $product = Product::where('slug', 'tulsi-green-tea')->first();
    expect($product)->not->toBeNull()
        ->and((float) $product->net_quantity)->toBe(100.0)
        ->and($product->unit)->toBe('g')
        ->and($product->expires_at->format('Y-m-d'))->toBe('2028-12-01')
        ->and($product->batch_number)->toBe('B-2026-01');
});

test('admin can upload multiple product images and set cover', function () {
    Storage::fake('public');
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::create(['name' => 'Hair Care', 'slug' => 'hair-care']);

    $file1 = UploadedFile::fake()->image('front.jpg', 400, 400);
    $file2 = UploadedFile::fake()->image('back.png', 400, 400);

    $this->actingAs($admin)->post('/admin/products', [
        'category_id' => $category->id,
        'name' => 'Bhringraj Oil',
        'price' => 399,
        'stock' => 15,
        'uploaded_images' => [$file1, $file2],
        'primary_image_key' => 'file:1',
    ])->assertRedirect(route('admin.products.index'));

    $product = Product::with('images')->where('slug', 'bhringraj-oil')->first();
    expect($product->images)->toHaveCount(2)
        ->and($product->images->where('is_primary', true)->count())->toBe(1)
        ->and($product->image)->toBe($product->images[1]->path);
});

test('google auth redirect handles missing credentials gracefully', function () {
    config([
        'services.google.client_id' => null,
        'services.google.client_secret' => null,
    ]);

    $this->get(route('auth.google'))
        ->assertRedirect(route('login'))
        ->assertSessionHas('status');
});
