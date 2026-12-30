import { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import {
    ArrowRight,
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    Heart,
    Leaf,
    ShieldCheck,
    Truck,
} from 'lucide-react';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';
import CartQuantityControl from '@/components/frontend/CartQuantityControl';
import FloatingCheckoutBar from '@/components/frontend/FloatingCheckoutBar';
import Seo from '@/components/common/Seo';
import useCart from '@/hooks/useCart';
import useWishlist from '@/hooks/useWishlist';
import { formatCurrency } from '@/utils/currency';

const heroSlides = [
    {
        image: '/herobanner/haldi.webp',
        alt: 'Haldi Chandan Soap crafted with turmeric and sandalwood',
        label: 'Haldi Chandan Soap',
        caption: 'Turmeric & sandalwood daily bathing bar',
        href: '/products/haldi-chandan-soap',
    },
    {
        image: '/herobanner/banner.webp',
        alt: 'Traditional Ayurvedic herbs, roots, and botanical powders',
        label: 'Whole Botanicals',
        caption: 'Honest Ayurvedic formulas from Odisha',
        href: '/products',
    },
    {
        image: '/herobanner/amlazing.webp',
        alt: 'Amla Zing Blast digestion powder with Triphala and herbs',
        label: 'Amla Zing Blast',
        caption: 'Triphala, amla, ginger & ajwain blend',
        href: '/products/amla-zing-blast',
    },
];

const commitments = [
    {
        icon: Leaf,
        title: 'Readable ingredient labels',
        desc: 'Every herb and weight printed clearly on the pack.',
    },
    {
        icon: ShieldCheck,
        title: 'Licensed under 1283-ISM(HR)',
        desc: 'Batch-tracked formulas with 24-month labeled shelf life.',
    },
    {
        icon: Truck,
        title: 'Tracked India delivery',
        desc: 'Free standard delivery on orders above ₹499.',
    },
];

export default function Home({ categories = [], bestSellers: products = [] }) {
    const { flash, shipping } = usePage().props;
    const freeThreshold = Number(shipping?.free_shipping_threshold ?? 499);
    const { items: cartItems, addItem, quantityFor, setProductQuantity } = useCart();
    const { toggle: toggleWishlist, contains: isWishlisted } = useWishlist();
    const prefersReducedMotion = useReducedMotion();

    const [activeSlide, setActiveSlide] = useState(0);
    const [isCarouselPaused, setIsCarouselPaused] = useState(false);
    const [newsletterEmail, setNewsletterEmail] = useState('');
    const [newsletterNotice, setNewsletterNotice] = useState('');

    useEffect(() => {
        if (isCarouselPaused || prefersReducedMotion) {
            return undefined;
        }

        const timer = window.setInterval(() => {
            setActiveSlide((current) => (current + 1) % heroSlides.length);
        }, 5500);

        return () => window.clearInterval(timer);
    }, [isCarouselPaused, prefersReducedMotion]);

    const showPreviousSlide = () => {
        setActiveSlide((current) => (current - 1 + heroSlides.length) % heroSlides.length);
    };

    const showNextSlide = () => {
        setActiveSlide((current) => (current + 1) % heroSlides.length);
    };

    const slide = heroSlides[activeSlide];

    return (
        <MotionConfig reducedMotion="user">
            <FrontendLayout>
                <Seo
                    title="Ayurvedic Wellness & Herbal Personal Care"
                    description="Discover natural Ayurvedic hair care, skin care, oral care, and herbal wellness essentials crafted with traditional botanicals at tijocity45."
                    canonical="/"
                    jsonLd={{
                        '@context': 'https://schema.org',
                        '@graph': [
                            {
                                '@type': 'Organization',
                                name: 'tijocity45',
                                url: typeof window !== 'undefined' ? window.location.origin : '',
                                email: 'agp@tijocity45.net',
                            },
                            {
                                '@type': 'WebSite',
                                name: 'tijocity45',
                                url: typeof window !== 'undefined' ? window.location.origin : '',
                                potentialAction: {
                                    '@type': 'SearchAction',
                                    target: `${typeof window !== 'undefined' ? window.location.origin : ''}/products?q={search_term_string}`,
                                    'query-input': 'required name=search_term_string',
                                },
                            },
                        ],
                    }}
                />

                <main className={`overflow-x-clip bg-[#FAF9F4] font-lato text-[#243B2D] ${cartItems.length > 0 ? 'pb-24' : ''}`}>
                    {flash?.error && (
                        <div role="alert" className="mx-auto max-w-7xl px-5 pt-4 lg:px-8">
                            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                {flash.error}
                            </p>
                        </div>
                    )}

                    {/* Visual-First Editorial Split Hero (Photo leads on mobile; airy alabaster canvas) */}
                    <section
                        className="relative bg-[#FAF9F4]"
                        role="region"
                        aria-roledescription="carousel"
                        aria-label="Featured Ayurvedic essentials"
                        onMouseEnter={() => setIsCarouselPaused(true)}
                        onMouseLeave={() => setIsCarouselPaused(false)}
                        onFocus={() => setIsCarouselPaused(true)}
                        onBlur={(event) => {
                            if (!event.currentTarget.contains(event.relatedTarget)) {
                                setIsCarouselPaused(false);
                            }
                        }}
                    >
                        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 pb-10 pt-4 sm:gap-8 sm:px-5 sm:pb-14 sm:pt-8 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
                            {/* Photo Frame — FIRST on mobile for immediate visual impact, RIGHT on desktop */}
                            <div className="relative min-w-0 lg:order-2 lg:col-span-7">
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -bottom-3 -right-3 hidden h-full w-full rounded-[2.25rem] bg-[#E3E7D4] lg:block"
                                />
                                <div className="relative overflow-hidden rounded-3xl border border-[#E2E5D9] bg-[#EAECDD] shadow-lg shadow-[#243B2D]/[0.08] lg:rounded-[2rem]">
                                    <Link href={slide.href} className="relative block aspect-[4/3] w-full overflow-hidden sm:aspect-[16/11]">
                                        <AnimatePresence mode="wait" initial={false}>
                                            <motion.img
                                                key={slide.label}
                                                src={slide.image}
                                                alt={slide.alt}
                                                width="1200"
                                                height="675"
                                                loading={activeSlide === 0 ? 'eager' : 'lazy'}
                                                fetchPriority={activeSlide === 0 ? 'high' : 'auto'}
                                                decoding={activeSlide === 0 ? 'sync' : 'async'}
                                                initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.02 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                                                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                                                className="absolute inset-0 h-full w-full object-cover"
                                            />
                                        </AnimatePresence>
                                    </Link>

                                    <div className="flex items-center justify-between gap-3 border-t border-[#E8E5D9] bg-white px-4 py-3 sm:px-5 sm:py-3.5">
                                        <Link href={slide.href} className="min-w-0 group" aria-live="polite">
                                            <p className="truncate font-lora text-sm font-medium text-[#254C38] group-hover:underline sm:text-base">
                                                {slide.label}
                                            </p>
                                            <p className="truncate text-[11px] text-[#697467] sm:text-xs">{slide.caption}</p>
                                        </Link>

                                        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                                            <div className="flex items-center gap-1 pr-1">
                                                {heroSlides.map((s, idx) => (
                                                    <button
                                                        key={s.label}
                                                        type="button"
                                                        onClick={() => setActiveSlide(idx)}
                                                        aria-label={`Show slide ${idx + 1}: ${s.label}`}
                                                        aria-current={idx === activeSlide ? 'true' : undefined}
                                                        className={`relative h-1.5 overflow-hidden rounded-full bg-[#C9CEC4]/60 ${idx === activeSlide ? 'w-5' : 'w-2 hover:bg-[#899286]'}`}
                                                    >
                                                        <span
                                                            className={`absolute inset-0 origin-left rounded-full bg-[#254C38] transition-transform duration-300 ${idx === activeSlide ? 'scale-x-100' : 'scale-x-0'}`}
                                                        />
                                                    </button>
                                                ))}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={showPreviousSlide}
                                                aria-label="Previous slide"
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D8D8C9] text-[#254C38] transition hover:bg-[#254C38] hover:text-white sm:h-9 sm:w-9"
                                            >
                                                <ChevronLeft size={15} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={showNextSlide}
                                                aria-label="Next slide"
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D8D8C9] text-[#254C38] transition hover:bg-[#254C38] hover:text-white sm:h-9 sm:w-9"
                                            >
                                                <ChevronRight size={15} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Copy & CTAs — crisp dark-forest serif on warm alabaster */}
                            <motion.div
                                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                                className="min-w-0 lg:order-1 lg:col-span-5"
                            >
                                <p className="inline-flex items-center gap-2 rounded-full bg-[#EAECDD] px-3 py-1 text-[11px] font-semibold text-[#254C38]">
                                    <Leaf size={13} className="text-[#8B6838]" aria-hidden="true" />
                                    Ayurvedic essentials from Odisha
                                </p>

                                <h1 className="mt-4 font-lora text-3xl font-medium leading-[1.15] tracking-tight text-[#254C38] sm:text-5xl lg:text-[3.25rem]">
                                    Everyday wellness, rooted in whole herbs.
                                </h1>

                                <p className="mt-3 max-w-md text-sm leading-6 text-[#536155] sm:mt-4 sm:text-base sm:leading-7">
                                    Hair oils, herbal shampoos, bathing bars, oral care, and digestion blends—with every botanical listed plainly.
                                </p>

                                <div className="mt-6 flex flex-wrap items-center gap-3">
                                    <Link
                                        href="/products"
                                        className="inline-flex items-center gap-2 rounded-full bg-[#254C38] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#193827]"
                                    >
                                        Shop collection
                                        <ArrowRight size={16} />
                                    </Link>
                                    <Link
                                        href="/about"
                                        className="inline-flex items-center gap-1.5 rounded-full border border-[#254C38]/25 bg-white px-5 py-3 text-sm font-medium text-[#254C38] transition hover:border-[#254C38]"
                                    >
                                        Our story
                                    </Link>
                                </div>

                                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E8E5D9] pt-4 text-xs text-[#697467]">
                                    <span><strong className="font-semibold text-[#254C38]">{freeThreshold > 0 ? formatCurrency(freeThreshold) : '₹499'}+</strong> free delivery</span>
                                    <span><strong className="font-semibold text-[#254C38]">24 mo</strong> shelf life</span>
                                    <span><strong className="font-semibold text-[#254C38]">1283-ISM(HR)</strong></span>
                                </div>
                            </motion.div>
                        </div>
                    </section>

                    {/* Commitments Band */}
                    <section className="border-y border-[#E8E5D9] bg-white">
                        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 sm:grid-cols-3 lg:px-8">
                            {commitments.map(({ icon: Icon, title, desc }) => (
                                <div key={title} className="flex items-start gap-3.5">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0EFE5] text-[#254C38]">
                                        <Icon size={19} />
                                    </span>
                                    <div>
                                        <h2 className="text-sm font-semibold text-[#254C38]">{title}</h2>
                                        <p className="mt-0.5 text-xs leading-5 text-[#697467]">{desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Categories */}
                    <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8 lg:py-22">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                            <div>
                                <p className="text-xs font-semibold text-[#8B6838]">Collections</p>
                                <h2 className="mt-2 font-lora text-3xl font-medium tracking-tight text-[#254C38] sm:text-4xl">
                                    Shop by category
                                </h2>
                            </div>
                            <Link
                                href="/categories"
                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#254C38] transition hover:text-[#8B6838]"
                            >
                                View all categories <ArrowUpRight size={16} />
                            </Link>
                        </div>

                        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
                            {categories.map((category) => (
                                <Link
                                    href="/categories"
                                    key={category.name}
                                    className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8E5D9] bg-white p-3 transition hover:-translate-y-1 hover:border-[#254C38]/30 hover:shadow-lg hover:shadow-[#243B2D]/[0.06] sm:p-4"
                                >
                                    <div className="overflow-hidden rounded-xl bg-[#F0EFE5] p-2 sm:p-3">
                                        <img
                                            src={category.image}
                                            alt={category.name}
                                            width="768"
                                            height="512"
                                            loading="lazy"
                                            className="h-36 w-full object-contain transition duration-500 group-hover:scale-105 sm:h-48"
                                        />
                                    </div>
                                    <div className="mt-4 flex flex-1 flex-col">
                                        <div className="flex items-center justify-between gap-2">
                                            <h3 className="font-lora text-base font-medium text-[#254C38] sm:text-lg">
                                                {category.name}
                                            </h3>
                                            <ArrowUpRight size={15} className="shrink-0 text-[#8B6838] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                        </div>
                                        <p className="mt-1 hidden text-xs leading-5 text-[#697467] sm:block">
                                            {category.desc}
                                        </p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>

                    {/* Best Sellers */}
                    <section className="bg-[#F0EFE5] py-14 lg:py-22">
                        <div className="mx-auto max-w-7xl px-5 lg:px-8">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                                <div>
                                    <p className="text-xs font-semibold text-[#8B6838]">Popular picks</p>
                                    <h2 className="mt-2 font-lora text-3xl font-medium tracking-tight text-[#254C38] sm:text-4xl">
                                        Customer favorites
                                    </h2>
                                    <p className="mt-2 text-sm text-[#697467]">
                                        Formulated for consistent morning and evening care.
                                    </p>
                                </div>
                                <Link
                                    href="/products"
                                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#254C38] transition hover:text-[#8B6838]"
                                >
                                    Shop all products <ArrowUpRight size={16} />
                                </Link>
                            </div>

                            <div className="mt-8 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4 lg:gap-6">
                                {products.map((product) => {
                                    const wishlisted = isWishlisted(product.id);
                                    const hasDiscount = product.oldPrice && Number(product.oldPrice) > Number(product.price);
                                    const discountPct = hasDiscount
                                        ? Math.round(((Number(product.oldPrice) - Number(product.price)) / Number(product.oldPrice)) * 100)
                                        : 0;

                                    return (
                                        <article
                                            key={product.id || product.name}
                                            className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E8E5D9] bg-white transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#243B2D]/[0.07]"
                                        >
                                            <div className="relative overflow-hidden bg-[#FAF9F4] p-2 sm:p-4">
                                                <Link href={route('products.show', product.slug)} className="block">
                                                    <img
                                                        src={product.image}
                                                        alt={product.name}
                                                        width="600"
                                                        height="600"
                                                        loading="lazy"
                                                        className="h-40 w-full object-contain transition duration-500 group-hover:scale-105 sm:h-56"
                                                    />
                                                </Link>

                                                <div className="absolute left-2.5 top-2.5 flex max-w-[calc(100%-3.5rem)] flex-col items-start gap-1">
                                                    {discountPct > 0 ? (
                                                        <span className="rounded-full bg-[#254C38] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                                                            {discountPct}% off
                                                        </span>
                                                    ) : (
                                                        product.tag && (
                                                            <span className="truncate rounded-full bg-[#254C38] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                                                                {product.tag}
                                                            </span>
                                                        )
                                                    )}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => toggleWishlist(product)}
                                                    aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
                                                    aria-pressed={wishlisted}
                                                    className={`absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full shadow-sm transition ${wishlisted ? 'bg-[#254C38] text-white' : 'bg-white text-[#254C38] hover:bg-[#EAECDD]'}`}
                                                >
                                                    <Heart size={15} fill={wishlisted ? 'currentColor' : 'none'} />
                                                </button>
                                            </div>

                                            <div className="flex flex-1 flex-col p-3 sm:p-5">
                                                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B6838]">
                                                    {product.category}
                                                </p>

                                                <h3 className="mt-1.5 line-clamp-2 min-h-[2.6rem] font-lora text-sm font-medium leading-snug text-[#254C38] sm:min-h-[2.9rem] sm:text-base">
                                                    <Link href={route('products.show', product.slug)} className="hover:underline">
                                                        {product.name}
                                                    </Link>
                                                </h3>

                                                {product.netQuantity && (
                                                    <p className="mt-1 text-xs text-[#697467]">
                                                        {product.netQuantity} {product.unit}
                                                    </p>
                                                )}

                                                <div className="mt-auto pt-3">
                                                    <div className="flex items-baseline gap-2">
                                                        <span className="text-base font-bold text-[#243B2D]">
                                                            {formatCurrency(product.price)}
                                                        </span>
                                                        {hasDiscount && (
                                                            <span className="text-xs text-[#899286] line-through">
                                                                {formatCurrency(product.oldPrice)}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <CartQuantityControl
                                                        productName={product.name}
                                                        quantity={quantityFor(product.id)}
                                                        stock={product.stock}
                                                        onAdd={() => addItem(product)}
                                                        onChange={(nextQuantity) => setProductQuantity(product.id, nextQuantity)}
                                                        className="rounded-full"
                                                    />
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </div>
                    </section>

                    {/* Editorial Brand Feature */}
                    <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8 lg:py-22">
                        <div className="grid items-center gap-8 overflow-hidden rounded-[2rem] bg-[#254C38] p-6 text-white sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-12">
                            <div className="overflow-hidden rounded-2xl bg-[#EAECDD] lg:col-span-6">
                                <img
                                    src="/homepage/story_image.webp"
                                    alt="Traditional Ayurvedic herbs arranged with ingredient labels"
                                    width="900"
                                    height="900"
                                    loading="lazy"
                                    className="block aspect-square w-full object-cover"
                                />
                            </div>

                            <div className="lg:col-span-6">
                                <p className="text-xs font-medium text-[#D4B77F]">Behind the label</p>
                                <h2 className="mt-3 font-lora text-3xl font-medium leading-tight sm:text-4xl">
                                    Crafted in Odisha, measured in exact gram weights.
                                </h2>
                                <p className="mt-4 max-w-lg text-sm leading-7 text-white/75 sm:text-base sm:leading-8">
                                    Explore how we source whole herbs, maintain license 1283-ISM(HR), and disclose every botanical printed on our jars and bottles.
                                </p>
                                <div className="mt-7 flex flex-wrap gap-3">
                                    <Link
                                        href="/about"
                                        className="inline-flex items-center gap-2 rounded-full bg-[#D4B77F] px-7 py-3.5 text-sm font-semibold text-[#192E22] transition hover:bg-white"
                                    >
                                        Read our story <ArrowRight size={16} />
                                    </Link>
                                    <Link
                                        href="/track-order"
                                        className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 text-sm font-medium text-white transition hover:border-white hover:bg-white/10"
                                    >
                                        Track an order
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Newsletter */}
                    <section className="border-t border-[#E8E5D9] bg-[#F0EFE5] px-5 py-16 text-center">
                        <div className="mx-auto max-w-xl">
                            <Leaf className="mx-auto mb-3 text-[#8B6838]" size={26} />
                            <h2 className="font-lora text-3xl font-medium text-[#254C38] sm:text-4xl">
                                Stay in the loop
                            </h2>
                            <p className="mt-3 text-sm leading-7 text-[#697467]">
                                Updates on restocks, seasonal formulations, and store announcements.
                            </p>
                            <form
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    if (!newsletterEmail.trim()) {
                                        setNewsletterNotice('Please enter your email address.');
                                        return;
                                    }
                                    setNewsletterNotice("Email updates aren't open yet. Reach us anytime at agp@tijocity45.net.");
                                }}
                                className="mx-auto mt-7 flex max-w-md flex-col gap-3 sm:flex-row"
                            >
                                <label htmlFor="newsletter-email" className="sr-only">Email address</label>
                                <input
                                    id="newsletter-email"
                                    name="email"
                                    type="email"
                                    value={newsletterEmail}
                                    onChange={(event) => {
                                        setNewsletterEmail(event.target.value);
                                        if (newsletterNotice) setNewsletterNotice('');
                                    }}
                                    placeholder="Enter your email address"
                                    autoComplete="email"
                                    className="min-w-0 flex-1 rounded-full border border-[#D8D8C9] bg-white px-5 py-3.5 text-sm text-[#243B2D] outline-none placeholder:text-[#899286] focus:border-[#254C38]"
                                />
                                <button
                                    type="submit"
                                    className="shrink-0 rounded-full bg-[#254C38] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#193827]"
                                >
                                    Subscribe
                                </button>
                            </form>
                            {newsletterNotice && (
                                <p role="status" className="mx-auto mt-3 max-w-md text-xs text-[#536155]">
                                    {newsletterNotice}
                                </p>
                            )}
                        </div>
                    </section>
                </main>

                <FloatingCheckoutBar showItems showCartLink inputId="home-floating-promo" />
            </FrontendLayout>
        </MotionConfig>
    );
}
