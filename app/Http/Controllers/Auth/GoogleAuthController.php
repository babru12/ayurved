<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\CartService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

class GoogleAuthController extends Controller
{
    public function redirect(Request $request): RedirectResponse
    {
        if (blank(config('services.google.client_id')) || blank(config('services.google.client_secret'))) {
            return redirect()->route('login')->with('status', 'Google login is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.');
        }

        self::rememberIntendedFromReferer($request);

        return Socialite::driver('google')->redirect();
    }

    public function callback(Request $request, CartService $cartService): RedirectResponse
    {
        if ($request->filled('error')) {
            $message = $request->query('error') === 'access_denied'
                ? 'Google sign-in was cancelled. Please try again or sign in with email.'
                : 'Unable to sign in with Google. Please try again.';

            if (Auth::check()) {
                return redirect()->to($this->safeFallbackUrl($request, $request->user()))->with('error', $message);
            }

            return redirect()->route('login')->withErrors(['email' => $message]);
        }

        if (! $request->filled('code') && Auth::check()) {
            return redirect()->to($this->safeFallbackUrl($request, $request->user()));
        }

        try {
            $googleUser = Socialite::driver('google')->user();
        } catch (Throwable) {
            if (Auth::check()) {
                return redirect()->to($this->safeFallbackUrl($request, $request->user()))->with('error', 'Unable to sign in with Google. Please try again.');
            }

            return redirect()->route('login')->withErrors([
                'email' => 'Unable to sign in with Google. Please try again.',
            ]);
        }

        $email = $googleUser->getEmail();
        if (blank($email)) {
            return redirect()->route('login')->withErrors([
                'email' => 'Your Google account did not share an email address.',
            ]);
        }

        $user = User::query()
            ->where('google_id', $googleUser->getId())
            ->orWhere('email', $email)
            ->first();

        if ($user) {
            $user->forceFill([
                'google_id' => $user->google_id ?: $googleUser->getId(),
                'avatar' => $googleUser->getAvatar() ?: $user->avatar,
                'email_verified_at' => $user->email_verified_at ?: now(),
            ])->save();
        } else {
            $user = User::create([
                'name' => $googleUser->getName() ?: Str::before($email, '@'),
                'email' => $email,
                'google_id' => $googleUser->getId(),
                'avatar' => $googleUser->getAvatar(),
                'role' => 'customer',
                'email_verified_at' => now(),
                'password' => Str::random(32),
            ]);
        }

        Auth::login($user, remember: true);
        $request->session()->regenerate();
        $cartService->addPendingItem($request, $user);

        return redirect()->intended($this->homeRouteFor($user));
    }

    public static function rememberIntendedFromReferer(Request $request): void
    {
        if ($request->session()->has('url.intended')) {
            return;
        }

        $referer = (string) $request->headers->get('referer', '');
        if ($referer !== '' && self::isSafeReturnUrl($referer, $request)) {
            $request->session()->put('url.intended', $referer);
        }
    }

    public static function isSafeReturnUrl(string $url, Request $request): bool
    {
        $parts = parse_url($url);
        if (! is_array($parts)) {
            return false;
        }

        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower((string) ($parts['host'] ?? ''));
        if (! in_array($scheme, ['http', 'https'], true) || $host === '') {
            return false;
        }

        if ($host !== strtolower($request->getHost())) {
            return false;
        }

        $defaultPort = $scheme === 'https' ? 443 : 80;
        $urlPort = (int) ($parts['port'] ?? $defaultPort);
        if ($urlPort !== (int) $request->getPort()) {
            return false;
        }

        $path = '/'.ltrim((string) ($parts['path'] ?? '/'), '/');
        foreach (['/login', '/register', '/logout', '/forgot-password', '/reset-password', '/confirm-password', '/verify-email', '/auth/google', '/api/', '/webhooks/'] as $blocked) {
            if ($path === rtrim($blocked, '/') || str_starts_with($path, $blocked)) {
                return false;
            }
        }

        return true;
    }

    private function safeFallbackUrl(Request $request, ?User $user): string
    {
        $intended = (string) $request->session()->pull('url.intended', '');
        if ($intended !== '' && self::isSafeReturnUrl($intended, $request)) {
            return $intended;
        }

        return $this->homeRouteFor($user);
    }

    private function homeRouteFor(?User $user): string
    {
        return $user?->isAdmin()
            ? route('admin.dashboard')
            : route('home');
    }
}
