import { Head, usePage } from '@inertiajs/react';

const DEFAULT_DESCRIPTION = 'Shop authentic Ayurvedic hair care, skin care, oral care, and herbal wellness essentials online at tijocity45.';
const DEFAULT_IMAGE = '/herobanner/banner.webp';

function absoluteUrl(pathOrUrl, baseUrl) {
    if (!pathOrUrl) {
        return '';
    }
    if (/^https?:\/\//i.test(pathOrUrl)) {
        return pathOrUrl;
    }
    const base = String(baseUrl || '').replace(/\/+$/, '');
    const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
    return base ? `${base}${path}` : path;
}

export default function Seo({
    title,
    description = DEFAULT_DESCRIPTION,
    canonical,
    image = DEFAULT_IMAGE,
    type = 'website',
    robots = 'index,follow',
    jsonLd = null,
}) {
    const { props, url: pageUrl } = usePage();
    const siteName = props?.app?.name || import.meta.env.VITE_APP_NAME || 'tijocity45';
    const baseUrl = props?.app?.url || (typeof window !== 'undefined' ? window.location.origin : '');
    const fullTitle = title && title.toLowerCase() !== siteName.toLowerCase()
        ? `${title} | ${siteName}`
        : siteName;

    const cleanPath = String(pageUrl || '/').split('#')[0].split('?')[0] || '/';
    const canonicalUrl = canonical
        ? absoluteUrl(canonical, baseUrl)
        : absoluteUrl(cleanPath, baseUrl);
    const ogImage = absoluteUrl(image || DEFAULT_IMAGE, baseUrl);

    return (
        <Head title={title || siteName}>
            <meta name="description" content={description} head-key="description" />
            <meta name="robots" content={robots} head-key="robots" />
            {canonicalUrl && <link rel="canonical" href={canonicalUrl} head-key="canonical" />}

            <meta property="og:site_name" content={siteName} head-key="og:site_name" />
            <meta property="og:locale" content="en_IN" head-key="og:locale" />
            <meta property="og:type" content={type} head-key="og:type" />
            <meta property="og:title" content={fullTitle} head-key="og:title" />
            <meta property="og:description" content={description} head-key="og:description" />
            {canonicalUrl && <meta property="og:url" content={canonicalUrl} head-key="og:url" />}
            {ogImage && <meta property="og:image" content={ogImage} head-key="og:image" />}

            <meta name="twitter:card" content={ogImage ? 'summary_large_image' : 'summary'} head-key="twitter:card" />
            <meta name="twitter:title" content={fullTitle} head-key="twitter:title" />
            <meta name="twitter:description" content={description} head-key="twitter:description" />
            {ogImage && <meta name="twitter:image" content={ogImage} head-key="twitter:image" />}

            {jsonLd && (
                <script type="application/ld+json" head-key="json-ld">
                    {JSON.stringify(jsonLd)}
                </script>
            )}
        </Head>
    );
}
