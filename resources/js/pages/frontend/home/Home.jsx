
import { useEffect, useState } from "react";
import {
    Search,
    ShoppingBag,
    Heart,
    UserRound,
    Menu,
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    Leaf,
    ShieldCheck,
    Truck,
    Star,
    MoveRight,
} from "lucide-react";

const categories = [
    {
        name: "Hair Care",
        desc: "Nourish naturally",
        image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600",
    },
    {
        name: "Skin Care",
        desc: "Nature's beauty secrets",
        image: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=600",
    },
    {
        name: "Herbal Wellness",
        desc: "Wellness from herbs",
        image: "https://images.unsplash.com/photo-1615485500704-8e990f9900f5?w=600",
    },
    {
        name: "Daily Nutrition",
        desc: "Feel good every day",
        image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=600",
    },
];

const products = [
    {
        name: "Amla Herbal Juice",
        subtitle: "Natural herbal wellness",
        price: 399,
        oldPrice: 499,
        rating: "4.8",
        image: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=600",
        tag: "BESTSELLER",
    },
    {
        name: "Pure Herbal Hair Oil",
        subtitle: "Traditional herbal care",
        price: 299,
        oldPrice: 399,
        rating: "4.7",
        image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600",
        tag: "POPULAR",
    },
    {
        name: "Turmeric Herbal Powder",
        subtitle: "Pure botanical ingredients",
        price: 249,
        oldPrice: 299,
        rating: "4.9",
        image: "https://images.unsplash.com/photo-1615485500704-8e990f9900f5?w=600",
        tag: "NATURAL",
    },
    {
        name: "Herbal Skin Cream",
        subtitle: "Everyday skincare",
        price: 349,
        oldPrice: 449,
        rating: "4.8",
        image: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=600",
        tag: "NEW",
    },
];

const heroSlides = [
    {
        image: "/herobanner/haldi.png",
        alt: "Tijo City 45 Haldi Chandan soap with turmeric and sandalwood",
        title: "Haldi Chandan Soap",
        description: "A gentle ritual inspired by nature",
    },
    {
        image: "/herobanner/banner.webp",
        alt: "Natural Ayurvedic herbs, roots, and ingredients",
        title: "Rooted in Ayurveda",
        description: "Traditional ingredients for modern living",
    },
    {
        image: "/herobanner/amlazing.png",
        alt: "Tijo City 45 Amla Zing Blast digestion powder with amla and herbs",
        title: "Amla Zing Blast",
        description: "Bring a little more nature into your day",
    },
];

export default function Home() {
    const [activeSlide, setActiveSlide] = useState(0);
    const [isCarouselPaused, setIsCarouselPaused] = useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

    useEffect(() => {
        const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);

        updatePreference();
        mediaQuery.addEventListener("change", updatePreference);

        return () => mediaQuery.removeEventListener("change", updatePreference);
    }, []);

    useEffect(() => {
        if (isCarouselPaused || prefersReducedMotion) return undefined;

        const timer = window.setInterval(() => {
            setActiveSlide((current) => (current + 1) % heroSlides.length);
        }, 5000);

        return () => window.clearInterval(timer);
    }, [isCarouselPaused, prefersReducedMotion]);

    const showPreviousSlide = () => {
        setActiveSlide((current) => (current - 1 + heroSlides.length) % heroSlides.length);
    };

    const showNextSlide = () => {
        setActiveSlide((current) => (current + 1) % heroSlides.length);
    };

    return (
        <div className="min-h-screen bg-[#FAF9F4] text-[#243B2D]">

            {/* Announcement Bar */}
            <div className="bg-[#254C38] px-4 py-2 text-center text-xs tracking-wider text-white">
                FREE SHIPPING ON ORDERS ABOVE ₹499
            </div>

            {/* Header */}
            <header className="sticky top-0 z-50 border-b border-[#E8E5D9] bg-[#FAF9F4]/95 backdrop-blur-md">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">

                    <button className="lg:hidden">
                        <Menu size={23} />
                    </button>

                    <a href="/" className="text-2xl font-bold tracking-tight text-[#254C38]">
                        Ayur<span className="font-light text-[#B58A51]">Veda.</span>
                        <span className="block text-[9px] font-normal tracking-[4px] text-[#8B8B78]">
                            NATURE'S WISDOM
                        </span>
                    </a>

                    <nav className="hidden items-center gap-8 text-sm font-medium lg:flex">
                        <a href="/" className="text-[#254C38]">Home</a>
                        <a href="/products" className="transition hover:text-[#B58A51]">Shop All</a>
                        <a href="/categories" className="transition hover:text-[#B58A51]">Categories</a>
                        <a href="/about" className="transition hover:text-[#B58A51]">Our Story</a>
                        <a href="/contact" className="transition hover:text-[#B58A51]">Contact</a>
                    </nav>

                    <div className="flex items-center gap-4">
                        <button className="hidden sm:block">
                            <Search size={20} />
                        </button>
                        <button className="hidden sm:block">
                            <UserRound size={20} />
                        </button>
                        <button className="relative">
                            <Heart size={20} />
                        </button>
                        <button className="relative">
                            <ShoppingBag size={21} />
                            <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#B58A51] text-[10px] text-white">
                                0
                            </span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section className="relative isolate min-h-[680px] overflow-hidden bg-[#EAECDD] font-lato md:min-h-[640px]">
                <div
                    className="absolute inset-0 z-0"
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="Ayurvedic wellness highlights"
                    onMouseEnter={() => setIsCarouselPaused(true)}
                    onMouseLeave={() => setIsCarouselPaused(false)}
                    onFocus={() => setIsCarouselPaused(true)}
                    onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) {
                            setIsCarouselPaused(false);
                        }
                    }}
                >
                    {heroSlides.map((slide, index) => (
                        <div
                            key={slide.title}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${index + 1} of ${heroSlides.length}: ${slide.title}`}
                            aria-hidden={index !== activeSlide}
                            className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${index === activeSlide ? "opacity-100" : "pointer-events-none opacity-0"}`}
                        >
                            <img
                                src={slide.image}
                                alt={slide.alt}
                                className="h-full w-full object-cover object-[72%_center] md:object-center"
                                loading={index === 0 ? "eager" : "lazy"}
                            />
                        </div>
                    ))}
                    <div className="hero-banner-overlay absolute inset-0" />
                    <div className="absolute right-5 top-5 z-20 flex items-center gap-1.5 rounded-full bg-[#193827]/25 px-3 py-2 backdrop-blur-sm md:right-10 md:top-8" aria-label="Choose banner slide">
                        {heroSlides.map((slide, index) => (
                            <button
                                key={slide.title}
                                type="button"
                                onClick={() => setActiveSlide(index)}
                                aria-label={`Show slide ${index + 1}: ${slide.title}`}
                                aria-current={index === activeSlide ? "true" : undefined}
                                className={`h-2 rounded-full transition-all ${index === activeSlide ? "w-6 bg-white" : "w-2 bg-white/65 hover:bg-white"}`}
                            />
                        ))}
                    </div>
                    <div className="absolute bottom-5 right-5 z-20 flex items-center gap-3 rounded-2xl bg-[#193827]/85 p-2.5 text-white shadow-lg backdrop-blur-sm md:bottom-8 md:right-10 md:p-3">
                        <div className="hidden text-right drop-shadow-sm sm:block" aria-live="polite" aria-atomic="true">
                            <p className="text-sm font-semibold">{heroSlides[activeSlide].title}</p>
                            <p className="mt-1 text-xs text-white/90">{heroSlides[activeSlide].description}</p>
                        </div>
                        <button
                            type="button"
                            onClick={showPreviousSlide}
                            aria-label="Previous banner slide"
                                className="rounded-full bg-white p-2.5 text-[#254C38] shadow transition hover:bg-[#EAECDD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <button
                            type="button"
                            onClick={showNextSlide}
                            aria-label="Next banner slide"
                                className="rounded-full bg-white p-2.5 text-[#254C38] shadow transition hover:bg-[#EAECDD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>

                <div className="relative z-10 mx-auto flex min-h-[680px] max-w-7xl items-center px-5 py-16 md:min-h-[640px] lg:px-8">
                    <div className="max-w-2xl font-lato">
                        <div className="mb-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#9B7847]">
                            <span className="h-px w-8 bg-[#B58A51]" aria-hidden="true" />
                            Tijo City 45 · Ayurvedic Wellness
                        </div>

                        <h1 className="max-w-2xl font-lora text-5xl font-medium leading-[1.12] tracking-[-0.035em] text-[#254C38] md:text-6xl lg:text-7xl">
                            Everyday wellness,
                            <span className="mt-1 block text-[#A47C45]">
                                rooted in nature.
                            </span>
                        </h1>

                        <p className="mt-6 max-w-lg text-base leading-7 text-[#59675B] md:text-lg md:leading-8">
                            Discover thoughtfully chosen Ayurvedic essentials for your daily rituals.
                        </p>

                        <div className="mt-8 flex flex-wrap items-center gap-5">
                            <a
                                href="/products"
                                className="flex items-center gap-3 rounded-xl bg-[#254C38] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#193827]"
                            >
                                Shop the collection <ArrowRight size={17} />
                            </a>

                            <a
                                href="/about"
                                className="flex items-center gap-2 text-sm font-semibold text-[#254C38] underline decoration-[#B58A51]/60 underline-offset-4 transition hover:text-[#A47C45]"
                            >
                                Our Story
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            {/* Benefits */}
            <section className="border-b border-[#E8E5D9] bg-white">
                <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 py-8 md:grid-cols-4 lg:px-8">
                    {[
                        { icon: Leaf, title: "Herbal Ingredients", desc: "Thoughtfully selected" },
                        { icon: ShieldCheck, title: "Quality Assured", desc: "Quality you can trust" },
                        { icon: Truck, title: "Easy Delivery", desc: "Across India" },
                        { icon: ShoppingBag, title: "Secure Shopping", desc: "Safe checkout" },
                    ].map((item) => (
                        <div key={item.title} className="flex items-center gap-3">
                            <item.icon className="shrink-0 text-[#9A8052]" size={25} />
                            <div>
                                <h3 className="text-xs font-semibold md:text-sm">{item.title}</h3>
                                <p className="mt-1 text-[10px] text-gray-500 md:text-xs">{item.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Categories */}
            <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
                <div className="mb-10 flex items-end justify-between">
                    <div>
                        <p className="mb-3 text-xs font-semibold uppercase tracking-[3px] text-[#A47C45]">
                            Explore Our Collection
                        </p>
                        <h2 className="text-3xl font-medium tracking-tight md:text-4xl">
                            Shop by Category
                        </h2>
                        <p className="mt-3 text-sm text-gray-500">
                            Discover products for your everyday wellness.
                        </p>
                    </div>
                    <a href="/categories" className="hidden items-center gap-2 text-sm font-semibold text-[#254C38] sm:flex">
                        View All <MoveRight size={17} />
                    </a>
                </div>

                <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
                    {categories.map((category) => (
                        <a href="/products" key={category.name} className="group">
                            <div className="overflow-hidden rounded-2xl bg-[#EAECDD]">
                                <img
                                    src={category.image}
                                    alt={category.name}
                                    className="h-44 w-full object-cover transition duration-700 group-hover:scale-110 md:h-64"
                                />
                            </div>
                            <h3 className="mt-4 text-base font-semibold text-[#254C38] md:text-lg">
                                {category.name}
                            </h3>
                            <p className="mt-1 text-xs text-gray-500">{category.desc}</p>
                        </a>
                    ))}
                </div>
            </section>

            {/* Best Sellers */}
            <section className="bg-[#F0EFE5] py-20">
                <div className="mx-auto max-w-7xl px-5 lg:px-8">
                    <div className="mb-10 flex items-end justify-between">
                        <div>
                            <p className="mb-3 text-xs font-semibold uppercase tracking-[3px] text-[#A47C45]">
                                Customer Favorites
                            </p>
                            <h2 className="text-3xl font-medium md:text-4xl">
                                Our Best Sellers
                            </h2>
                            <p className="mt-3 text-sm text-gray-500">
                                Explore our popular herbal collections.
                            </p>
                        </div>
                        <a href="/products" className="hidden items-center gap-2 text-sm font-semibold text-[#254C38] sm:flex">
                            Shop All <MoveRight size={17} />
                        </a>
                    </div>

                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
                        {products.map((product) => (
                            <div key={product.name} className="group overflow-hidden rounded-2xl bg-white">
                                <div className="relative overflow-hidden bg-[#F6F5EF]">
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        className="h-48 w-full object-cover transition duration-500 group-hover:scale-105 md:h-72"
                                    />
                                    <span className="absolute left-3 top-3 rounded-full bg-[#254C38] px-3 py-1 text-[9px] font-semibold tracking-wider text-white">
                                        {product.tag}
                                    </span>
                                    <button className="absolute right-3 top-3 rounded-full bg-white p-2 shadow-sm">
                                        <Heart size={16} />
                                    </button>
                                </div>

                                <div className="p-3 md:p-5">
                                    <div className="mb-2 flex items-center gap-1 text-xs text-[#B58A51]">
                                        <Star size={12} fill="currentColor" />
                                        {product.rating}
                                    </div>

                                    <h3 className="font-semibold text-[#254C38]">
                                        {product.name}
                                    </h3>
                                    <p className="mt-1 text-xs text-gray-500">{product.subtitle}</p>

                                    <div className="mt-3 flex items-center gap-2">
                                        <span className="font-bold">₹{product.price}</span>
                                        <span className="text-xs text-gray-400 line-through">
                                            ₹{product.oldPrice}
                                        </span>
                                    </div>

                                    <button className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-[#254C38] py-2.5 text-xs font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white">
                                        <ShoppingBag size={15} /> Add to Cart
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Brand Story */}
            <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 md:grid-cols-2 lg:px-8 lg:py-24">
                <div className="overflow-hidden rounded-[30px]">
                    <img
                        src="https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1000"
                        alt="Natural herbs and ingredients"
                        className="h-[350px] w-full object-cover md:h-[480px]"
                    />
                </div>

                <div className="md:pl-10">
                    <p className="mb-4 text-xs font-semibold uppercase tracking-[3px] text-[#A47C45]">
                        Our Philosophy
                    </p>
                    <h2 className="text-4xl font-medium leading-tight text-[#254C38] md:text-5xl">
                        Inspired by Nature.
                        <span className="block font-serif italic text-[#A47C45]">
                            Rooted in Ayurveda.
                        </span>
                    </h2>
                    <p className="mt-6 text-sm leading-8 text-gray-600">
                        Ayurveda carries a beautiful tradition of understanding
                        nature and everyday wellness. We bring this inspiration
                        into thoughtfully selected products made for modern living.
                    </p>
                    <a href="/about" className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#254C38] px-8 py-4 text-sm font-medium text-white transition hover:bg-[#193827]">
                        Discover Our Story <ArrowRight size={17} />
                    </a>
                </div>
            </section>

            {/* Newsletter */}
            <section className="bg-[#254C38] px-5 py-16 text-center text-white">
                <Leaf className="mx-auto mb-4 text-[#D4B77F]" size={30} />
                <h2 className="text-3xl font-medium md:text-4xl">
                    A Little More Nature in Your Life
                </h2>
                <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-white/70">
                    Subscribe to receive updates about our latest products,
                    collections and special offers.
                </p>
                <form className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row">
                    <input
                        type="email"
                        placeholder="Enter your email address"
                        className="min-w-0 flex-1 rounded-full border border-white/20 bg-white/10 px-6 py-4 text-sm text-white outline-none placeholder:text-white/50"
                    />
                    <button type="button" className="rounded-full bg-[#D4B77F] px-7 py-4 text-sm font-semibold text-[#254C38] hover:bg-white">
                        Subscribe
                    </button>
                </form>
            </section>

            {/* Footer */}
            <footer className="bg-[#192E22] px-5 py-12 text-white lg:px-8">
                <div className="mx-auto grid max-w-7xl gap-10 sm:grid-cols-2 md:grid-cols-4">
                    <div>
                        <h2 className="text-2xl font-bold">
                            Ayur<span className="font-light text-[#D4B77F]">Veda.</span>
                        </h2>
                        <p className="mt-4 max-w-xs text-sm leading-7 text-white/60">
                            Bringing the inspiration of traditional Ayurveda
                            into modern everyday living.
                        </p>
                    </div>

                    <div>
                        <h3 className="mb-5 font-semibold">Quick Links</h3>
                        {["Home", "Shop All", "Categories", "About Us"].map((item) => (
                            <a key={item} href="#" className="mb-3 block text-sm text-white/60 hover:text-white">
                                {item}
                            </a>
                        ))}
                    </div>

                    <div>
                        <h3 className="mb-5 font-semibold">Customer Care</h3>
                        {["Contact Us", "Shipping Policy", "Return Policy", "Privacy Policy"].map((item) => (
                            <a key={item} href="#" className="mb-3 block text-sm text-white/60 hover:text-white">
                                {item}
                            </a>
                        ))}
                    </div>

                    <div>
                        <h3 className="mb-5 font-semibold">Get in Touch</h3>
                        <p className="text-sm leading-7 text-white/60">
                            Email: support@example.com
                            <br />
                            Phone: +91 00000 00000
                        </p>
                    </div>
                </div>

                <div className="mx-auto mt-12 max-w-7xl border-t border-white/10 pt-6 text-center text-xs text-white/50">
                    © {new Date().getFullYear()} AyurVeda. All rights reserved.
                </div>
            </footer>

        </div>
    );
}
