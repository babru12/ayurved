<?php

test('registration screen can be rendered', function () {
    $response = $this->get('/register');

    $response->assertStatus(200);
});

test('new users can register', function () {
    $response = $this->post('/register', [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('home', absolute: false));
});

test('registration redirects back to intended url when coming from protected or public page', function () {
    $this->get('/checkout')->assertRedirect(route('login'));

    $this->post('/register', [
        'name' => 'Checkout User',
        'email' => 'checkout-reg@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ])->assertRedirect(url('/checkout'));

    auth()->logout();

    $this->withHeader('Referer', url('/products/amla-zing-blast'))
        ->get('/register')
        ->assertOk();

    $this->post('/register', [
        'name' => 'Product User',
        'email' => 'product-reg@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ])->assertRedirect(url('/products/amla-zing-blast'));
});
