<?php

use App\Models\User;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;

function mockGoogleSocialiteUser(string $id, string $email, string $name = 'Google User'): void
{
    $socialiteUser = Mockery::mock(SocialiteUser::class);
    $socialiteUser->shouldReceive('getId')->andReturn($id);
    $socialiteUser->shouldReceive('getEmail')->andReturn($email);
    $socialiteUser->shouldReceive('getName')->andReturn($name);
    $socialiteUser->shouldReceive('getAvatar')->andReturn('https://example.com/avatar.png');

    $provider = Mockery::mock();
    $provider->shouldReceive('user')->andReturn($socialiteUser);
    Socialite::shouldReceive('driver')->with('google')->andReturn($provider);
}

test('cancelling google sign-in as guest redirects to login with clear error and never dashboard', function () {
    $this->get('/auth/google/callback?error=access_denied&error_description=User+cancelled')
        ->assertRedirect(route('login'))
        ->assertSessionHasErrors('email');
});

test('cancelling google sign-in while already logged in does not redirect to dashboard', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $this->actingAs($customer)
        ->get('/auth/google/callback?error=access_denied')
        ->assertRedirect(route('home'))
        ->assertSessionHas('error');

    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)
        ->get('/auth/google/callback?error=access_denied')
        ->assertRedirect(route('admin.dashboard'))
        ->assertSessionHas('error');
});

test('visiting login while authenticated redirects to home or admin dashboard instead of /dashboard', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $this->actingAs($customer)
        ->get('/login')
        ->assertRedirect(route('home'));

    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)
        ->get('/login')
        ->assertRedirect(route('admin.dashboard'));
});

test('google callback without code or error while authenticated redirects home instead of /dashboard', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $this->actingAs($customer)
        ->get('/auth/google/callback')
        ->assertRedirect(route('home'));
});

test('successful google sign-in creates customer and redirects to home', function () {
    mockGoogleSocialiteUser('google-cust-123', 'gcustomer@example.com', 'Google Customer');

    $this->get('/auth/google/callback?code=valid-code&state=abc')
        ->assertRedirect(route('home'));

    $this->assertAuthenticated();
    expect(auth()->user()->email)->toBe('gcustomer@example.com')
        ->and(auth()->user()->role)->toBe('customer');
});

test('successful google sign-in for existing admin redirects to admin dashboard', function () {
    User::factory()->create(['email' => 'gadmin@example.com', 'role' => 'admin']);
    mockGoogleSocialiteUser('google-admin-123', 'gadmin@example.com', 'Google Admin');

    $this->get('/auth/google/callback?code=valid-code&state=xyz')
        ->assertRedirect(route('admin.dashboard'));
});

test('google callback exception redirects to login for guests and home for authenticated users', function () {
    $provider = Mockery::mock();
    $provider->shouldReceive('user')->andThrow(new \RuntimeException('Invalid OAuth state'));
    Socialite::shouldReceive('driver')->with('google')->andReturn($provider);

    $this->get('/auth/google/callback?code=bad-code')
        ->assertRedirect(route('login'))
        ->assertSessionHasErrors('email');

    $customer = User::factory()->create(['role' => 'customer']);
    $this->actingAs($customer)
        ->get('/auth/google/callback?code=bad-code')
        ->assertRedirect(route('home'))
        ->assertSessionHas('error');
});

test('google sign-in redirects back to protected intended url instead of home', function () {
    mockGoogleSocialiteUser('google-ret-1', 'return1@example.com', 'Return User');

    $this->get('/checkout')->assertRedirect(route('login'));
    $this->get('/auth/google/callback?code=valid-code&state=s1')
        ->assertRedirect(url('/checkout'));
});

test('google sign-in captures referring public page on login screen and returns there after login', function () {
    mockGoogleSocialiteUser('google-ret-2', 'return2@example.com', 'Return User');

    $this->withHeader('Referer', url('/products/amla-zing-blast'))
        ->get('/login')
        ->assertOk();

    // Navigating to /auth/google from /login must not overwrite the saved product URL
    $this->withHeader('Referer', url('/login'))
        ->get('/auth/google/callback?code=valid-code&state=s2')
        ->assertRedirect(url('/products/amla-zing-blast'));
});

test('google sign-in ignores external, cross-port, and auth referers to prevent open redirects', function () {
    mockGoogleSocialiteUser('google-ret-3', 'return3@example.com', 'Return User');

    $this->withHeader('Referer', 'https://evil.example.com/phish')
        ->get('/login')
        ->assertOk();

    expect(session()->has('url.intended'))->toBeFalse();

    $this->withHeader('Referer', 'http://localhost:9999/products/fake')
        ->get('/register')
        ->assertOk();

    expect(session()->has('url.intended'))->toBeFalse();

    $this->withHeader('Referer', url('/login'))
        ->get('/register')
        ->assertOk();

    expect(session()->has('url.intended'))->toBeFalse();

    $this->get('/auth/google/callback?code=valid-code&state=s3')
        ->assertRedirect(route('home'));
});

test('google cancel preserves intended url for retry and redirects logged-in users back to originating page', function () {
    $this->get('/checkout')->assertRedirect(route('login'));

    $this->get('/auth/google/callback?error=access_denied')
        ->assertRedirect(route('login'))
        ->assertSessionHasErrors('email');

    expect(session('url.intended'))->toBe(url('/checkout'));

    $customer = User::factory()->create(['role' => 'customer']);
    $this->actingAs($customer)
        ->withSession(['url.intended' => url('/products/amla-zing-blast')])
        ->get('/auth/google/callback?error=access_denied')
        ->assertRedirect(url('/products/amla-zing-blast'))
        ->assertSessionHas('error');
});
