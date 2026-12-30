import { Link } from '@inertiajs/react';
import { ArrowRight, Compass, Leaf, Search, ShoppingBag } from 'lucide-react';
import Breadcrumb from '@/components/common/Breadcrumb';
import Seo from '@/components/common/Seo';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';

const quickLinks = [
    { label: 'Shop All Products', href: '/products', desc: 'Explore our full Ayurvedic collection' },
    { label: 'Categories', href: '/categories', desc: 'Browse hair, skin, and daily nutrition' },
    { label: 'Our Story', href: '/about', desc: 'Learn about our botanical philosophy' },
    { label: 'Contact Us', href: '/contact', desc: 'Reach our support team for guidance' },
];

export default function NotFound() {
    return (
        <FrontendLayout>
            <Seo
                title="Page Not Found"
                description="The requested page could not be found on tijocity45."
                robots="noindex,nofollow"
            />

            <main className="mx-auto min-h-[65vh] max-w-7xl px-5 py-10 lg:px-8 lg:py-16">
                <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: '404 Not Found' }]} />

                <section className="mt-10 rounded-3xl border border-[#E8E5D9] bg-white px-6 py-14 text-center md:px-12 md:py-20">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F6F5EF] text-[#254C38]">
                        <Compass size={28} />
                    </div>

                    <p className="mt-6 text-xs font-semibold uppercase tracking-[0.24em] text-[#A47C45]">
                        Error 404
                    </p>
                    <h1 className="mt-3 font-lora text-4xl font-medium tracking-tight text-[#254C38] md:text-5xl">
                        This path leads nowhere.
                        <span className="mt-1 block font-serif italic text-[#A47C45]">
                            Let&apos;s bring you back to balance.
                        </span>
                    </h1>
                    <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-[#697467] md:text-base">
                        The page you are looking for may have moved, been renamed, or no longer exists.
                        Explore our Ayurvedic essentials below.
                    </p>

                    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2 rounded-full bg-[#254C38] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#193827]"
                        >
                            Return Home <ArrowRight size={16} />
                        </Link>
                        <Link
                            href="/products"
                            className="inline-flex items-center gap-2 rounded-full border border-[#254C38] px-6 py-3.5 text-sm font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white"
                        >
                            <ShoppingBag size={16} /> Browse Shop
                        </Link>
                    </div>
                </section>

                <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {quickLinks.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="group rounded-2xl border border-[#E8E5D9] bg-[#F0EFE5]/70 p-5 transition hover:-translate-y-0.5 hover:border-[#254C38]/30 hover:bg-white"
                        >
                            <div className="flex items-center justify-between text-[#254C38]">
                                <Leaf size={18} className="text-[#A47C45]" />
                                <ArrowRight size={15} className="transition group-hover:translate-x-1" />
                            </div>
                            <h2 className="mt-4 font-lora text-lg font-medium text-[#254C38]">
                                {item.label}
                            </h2>
                            <p className="mt-1 text-xs leading-5 text-[#697467]">
                                {item.desc}
                            </p>
                        </Link>
                    ))}
                </section>
            </main>
        </FrontendLayout>
    );
}
