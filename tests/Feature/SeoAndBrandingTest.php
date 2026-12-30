<?php

use App\Models\Product;
use App\Models\User;

test('app name defaults to tijocity45 and public pages render full server-side SEO meta tags', function () {
    $active = Product::create([
        'name' => 'Amla Zing Blast',
        'slug' => 'amla-zing-blast-seo',
        'sku' => 'SEO-001',
        'description' => 'Traditional Ayurvedic digestion powder with Triphala and Amla.',
        'price' => 299.00,
        'stock' => 10,
        'image' => '/storage/products/amla.webp',
        'is_active' => true,
    ]);

    $publicUrls = [
        '/',
        '/products',
        '/products/'.$active->slug,
        '/categories',
        '/about',
        '/contact',
        '/track-order',
        '/shipping',
        '/privacy',
        '/terms',
    ];

    foreach ($publicUrls as $url) {
        $html = $this->get($url)->assertOk()->getContent();
        expect($html)->toContain('tijocity45')
            ->and($html)->toContain('rel="icon"')
            ->and($html)->toContain('favicon-32x32.png')
            ->and($html)->toContain('apple-touch-icon.png')
            ->and($html)->toContain('site.webmanifest')
            ->and($html)->toContain('meta name="description"')
            ->and($html)->toContain('meta name="robots" content="index,follow"')
            ->and($html)->toContain('rel="canonical"')
            ->and($html)->toContain('property="og:title"')
            ->and($html)->toContain('property="og:description"')
            ->and($html)->toContain('property="og:image"')
            ->and($html)->toContain('property="og:image:alt"')
            ->and($html)->toContain('name="twitter:card"')
            ->and($html)->not->toContain('fonts.bunny.net');
    }

    // Default OG image uses 1200x630 dimensions
    expect($this->get('/')->getContent())
        ->toContain('og-default.jpg')
        ->toContain('property="og:image:width" content="1200"')
        ->toContain('property="og:image:height" content="630"')
        ->toContain('herobanner/haldi.webp');

    // Structured data on home and product detail
    expect($this->get('/')->getContent())->toContain('application/ld+json')->toContain('WebSite');
    expect($this->get('/products/'.$active->slug)->getContent())
        ->toContain('application/ld+json')
        ->toContain('"@type":"Product"')
        ->toContain('"priceCurrency":"INR"');

    // Query-based tracking lookup and 404 are noindex
    expect($this->get('/track-order?tracking_number=EKT123')->assertOk()->getContent())
        ->toContain('content="noindex,nofollow"');
    expect($this->get('/does-not-exist-seo')->assertNotFound()->getContent())
        ->toContain('content="noindex,nofollow"');
});

test('sitemap.xml includes public pages and active products only', function () {
    $active = Product::create([
        'name' => 'Active Oil',
        'slug' => 'active-oil-seo',
        'sku' => 'SEO-ACT',
        'price' => 299.00,
        'stock' => 5,
        'is_active' => true,
    ]);
    $inactive = Product::create([
        'name' => 'Inactive Oil',
        'slug' => 'inactive-oil-seo',
        'sku' => 'SEO-INA',
        'price' => 299.00,
        'stock' => 5,
        'is_active' => false,
    ]);

    $response = $this->get('/sitemap.xml')->assertOk();
    expect($response->headers->get('Content-Type'))->toContain('application/xml');
    $xml = $response->getContent();
    expect($xml)->toContain('<urlset')
        ->toContain('/products/'.$active->slug)
        ->toContain('/about')
        ->toContain('/shipping')
        ->not->toContain('/products/'.$inactive->slug);
});

test('checkout cancellation message omits internal stock wording and COD is rejected', function () {
    $this->seed(\Database\Seeders\DeliveryPartnerSeeder::class);
    $customer = User::factory()->create(['role' => 'customer']);
    $product = Product::create([
        'name' => 'Herbal Bar',
        'slug' => 'herbal-bar-msg',
        'sku' => 'MSG-001',
        'price' => 299.00,
        'stock' => 5,
        'is_active' => true,
    ]);

    $this->actingAs($customer)->post('/cart/items', ['product_id' => $product->id, 'quantity' => 1]);
    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Test Buyer',
        'customer_phone' => '9876543210',
        'shipping_address_line_1' => '12 Main Rd',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751001',
        'payment_method' => 'cod',
    ])->assertSessionHasErrors('payment_method');

    $this->actingAs($customer)->post('/checkout', [
        'customer_name' => 'Test Buyer',
        'customer_phone' => '9876543210',
        'shipping_address_line_1' => '12 Main Rd',
        'shipping_city' => 'Bhubaneswar',
        'shipping_state' => 'Odisha',
        'shipping_pincode' => '751001',
        'payment_method' => 'online',
    ]);

    $order = \App\Models\Order::latest('id')->firstOrFail();
    $this->actingAs($customer)->post(route('checkout.payment.confirm', $order), ['action' => 'fail'])
        ->assertRedirect(route('checkout.index'))
        ->assertSessionHas('error', 'Payment was cancelled. Your items are still in your cart.');
});
