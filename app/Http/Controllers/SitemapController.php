<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Response;

class SitemapController extends Controller
{
    public function index(): Response
    {
        $staticRoutes = [
            ['loc' => url('/'), 'changefreq' => 'daily', 'priority' => '1.0'],
            ['loc' => url('/products'), 'changefreq' => 'daily', 'priority' => '0.9'],
            ['loc' => url('/categories'), 'changefreq' => 'weekly', 'priority' => '0.8'],
            ['loc' => url('/about'), 'changefreq' => 'monthly', 'priority' => '0.6'],
            ['loc' => url('/contact'), 'changefreq' => 'monthly', 'priority' => '0.6'],
            ['loc' => url('/track-order'), 'changefreq' => 'weekly', 'priority' => '0.5'],
            ['loc' => url('/shipping'), 'changefreq' => 'monthly', 'priority' => '0.4'],
            ['loc' => url('/privacy'), 'changefreq' => 'monthly', 'priority' => '0.4'],
            ['loc' => url('/terms'), 'changefreq' => 'monthly', 'priority' => '0.4'],
        ];

        $urls = [];
        foreach ($staticRoutes as $entry) {
            $urls[] = $this->urlNode($entry['loc'], null, $entry['changefreq'], $entry['priority']);
        }

        Product::query()
            ->where('is_active', true)
            ->select(['slug', 'updated_at'])
            ->orderByDesc('updated_at')
            ->get()
            ->each(function (Product $product) use (&$urls) {
                $urls[] = $this->urlNode(
                    route('products.show', $product->slug),
                    $product->updated_at?->toAtomString(),
                    'weekly',
                    '0.8'
                );
            });

        $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
            ."<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n"
            .implode("\n", $urls)."\n"
            ."</urlset>\n";

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
        ]);
    }

    private function urlNode(string $loc, ?string $lastmod, string $changefreq, string $priority): string
    {
        $escapedLoc = htmlspecialchars($loc, ENT_XML1 | ENT_QUOTES, 'UTF-8');
        $lastmodTag = $lastmod ? "        <lastmod>{$lastmod}</lastmod>\n" : '';

        return "    <url>\n"
            ."        <loc>{$escapedLoc}</loc>\n"
            .$lastmodTag
            ."        <changefreq>{$changefreq}</changefreq>\n"
            ."        <priority>{$priority}</priority>\n"
            ."    </url>";
    }
}
