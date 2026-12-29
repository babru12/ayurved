<?php

namespace App\Support;

final class PublicImageUrl
{
    public static function from(?string $path): ?string
    {
        if (! filled($path)) {
            return null;
        }

        $host = parse_url($path, PHP_URL_HOST);
        $urlPath = parse_url($path, PHP_URL_PATH) ?: $path;
        if ($host && ! in_array(strtolower($host), ['localhost', '127.0.0.1', '::1'], true)) {
            return $path;
        }

        $relative = ltrim($urlPath, '/');
        foreach (['public/storage/', 'storage/app/public/', 'storage/'] as $prefix) {
            if (str_starts_with($relative, $prefix)) {
                $relative = substr($relative, strlen($prefix));
                break;
            }
        }

        return '/storage/'.ltrim($relative, '/');
    }
}
