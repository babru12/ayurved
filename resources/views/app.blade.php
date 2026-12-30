@php
    $siteName = config('app.name', 'tijocity45');
    $seo = $seo ?? [];
    $pageTitle = $seo['title'] ?? null;
    $fullTitle = $pageTitle && strtolower($pageTitle) !== strtolower($siteName)
        ? "{$pageTitle} | {$siteName}"
        : $siteName;
    $description = $seo['description'] ?? 'Shop authentic Ayurvedic hair care, skin care, oral care, and herbal wellness essentials online at tijocity45.';
    $canonical = $seo['canonical'] ?? url()->current();
    $robots = $seo['robots'] ?? 'index,follow';
    $ogType = $seo['type'] ?? 'website';
    $usingDefaultImage = empty($seo['image']);
    $image = $seo['image'] ?? asset('og-default.jpg');
    if ($image && ! str_starts_with($image, 'http')) {
        $image = url($image);
    }
    $imageWidth = $seo['image_width'] ?? ($usingDefaultImage ? 1200 : null);
    $imageHeight = $seo['image_height'] ?? ($usingDefaultImage ? 630 : null);
    $imageType = $seo['image_type'] ?? ($usingDefaultImage ? 'image/jpeg' : null);
    $imageAlt = $seo['image_alt'] ?? "{$fullTitle} — Authentic Ayurvedic personal care and herbal wellness";
    $twitterHandle = trim((string) config('services.social.twitter_handle', ''));
    if ($twitterHandle !== '' && ! str_starts_with($twitterHandle, '@')) {
        $twitterHandle = '@'.$twitterHandle;
    }
    $jsonLd = $seo['jsonLd'] ?? null;
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="theme-color" content="#254C38">

        <!-- Favicons -->
        <link rel="icon" href="{{ asset('favicon.ico') }}" sizes="48x48">
        <link rel="icon" type="image/png" sizes="16x16" href="{{ asset('favicon-16x16.png') }}">
        <link rel="icon" type="image/png" sizes="32x32" href="{{ asset('favicon-32x32.png') }}">
        <link rel="icon" type="image/png" sizes="48x48" href="{{ asset('favicon-48x48.png') }}">
        <link rel="icon" type="image/png" sizes="96x96" href="{{ asset('favicon-96x96.png') }}">
        <link rel="apple-touch-icon" sizes="180x180" href="{{ asset('apple-touch-icon.png') }}">
        <link rel="manifest" href="{{ asset('site.webmanifest') }}">

        @if (request()->routeIs('home'))
            <link rel="preload" as="image" href="{{ asset('herobanner/haldi.webp') }}" type="image/webp" fetchpriority="high">
        @endif

        <title inertia>{{ $fullTitle }}</title>
        <meta name="description" content="{{ $description }}" head-key="description">
        <meta name="robots" content="{{ $robots }}" head-key="robots">
        <link rel="canonical" href="{{ $canonical }}" head-key="canonical">

        <!-- Open Graph -->
        <meta property="og:site_name" content="{{ $siteName }}" head-key="og:site_name">
        <meta property="og:locale" content="en_IN" head-key="og:locale">
        <meta property="og:type" content="{{ $ogType }}" head-key="og:type">
        <meta property="og:title" content="{{ $fullTitle }}" head-key="og:title">
        <meta property="og:description" content="{{ $description }}" head-key="og:description">
        <meta property="og:url" content="{{ $canonical }}" head-key="og:url">
        <meta property="og:image" content="{{ $image }}" head-key="og:image">
        @if ($imageWidth && $imageHeight)
            <meta property="og:image:width" content="{{ $imageWidth }}" head-key="og:image:width">
            <meta property="og:image:height" content="{{ $imageHeight }}" head-key="og:image:height">
        @endif
        @if ($imageType)
            <meta property="og:image:type" content="{{ $imageType }}" head-key="og:image:type">
        @endif
        <meta property="og:image:alt" content="{{ $imageAlt }}" head-key="og:image:alt">

        <!-- Twitter Card -->
        <meta name="twitter:card" content="summary_large_image" head-key="twitter:card">
        @if ($twitterHandle !== '')
            <meta name="twitter:site" content="{{ $twitterHandle }}" head-key="twitter:site">
        @endif
        <meta name="twitter:title" content="{{ $fullTitle }}" head-key="twitter:title">
        <meta name="twitter:description" content="{{ $description }}" head-key="twitter:description">
        <meta name="twitter:image" content="{{ $image }}" head-key="twitter:image">
        <meta name="twitter:image:alt" content="{{ $imageAlt }}" head-key="twitter:image:alt">

        @if ($jsonLd)
            <script type="application/ld+json" head-key="json-ld">{!! json_encode($jsonLd, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
        @endif

        <!-- Fonts -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Lato:wght@400;500;600;700&family=Lora:ital,wght@0,400;0,500;0,600;1,400;1,500&display=swap" onload="this.onload=null;this.rel='stylesheet'">
        <noscript><link href="https://fonts.googleapis.com/css2?family=Lato:wght@400;500;600;700&family=Lora:ital,wght@0,400;0,500;0,600;1,400;1,500&display=swap" rel="stylesheet"></noscript>

        <!-- Scripts -->
        @routes
        @viteReactRefresh
        @vite('resources/js/app.jsx')
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
