import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Droplets, HeartHandshake, Leaf, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import Breadcrumb from '@/components/common/Breadcrumb';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';

const pillars = [
    {
        icon: Leaf,
        eyebrow: '01 · Pure Sourcing',
        title: 'Rooted in Honest Botanicals',
        description:
            'We partner directly with small-scale growers who cultivate amla, turmeric, brahmi, and sandalwood in harmony with seasonal cycles.',
    },
    {
        icon: Droplets,
        eyebrow: '02 · Slow Preparation',
        title: 'Traditional Cold Infusions',
        description:
            'Our oils and powders are prepared in measured batches to preserve delicate phytonutrients, natural aroma, and potency without harsh shortcuts.',
    },
    {
        icon: ShieldCheck,
        eyebrow: '03 · Clean Standards',
        title: 'Zero Synthetic Fillers',
        description:
            'Every jar and bottle is free from parabens, mineral oils, and artificial dyes—crafted for gentle, consistent everyday care.',
    },
];

const journey = [
    {
        step: 'Harvest',
        title: 'Hand-picked at peak maturity',
        detail: 'Botanicals are gathered at the right season so active compounds remain naturally concentrated.',
    },
    {
        step: 'Craft',
        title: 'Time-honored Ayurvedic ratios',
        detail: 'Classic texts guide our blends, balanced thoughtfully for modern skin, hair, and daily nutrition.',
    },
    {
        step: 'Verify',
        title: 'Tested for purity and consistency',
        detail: 'Each batch undergoes quality checks before sealing in protective packaging.',
    },
    {
        step: 'Ritual',
        title: 'Made for unhurried daily care',
        detail: 'Simple, grounding formulas that fit naturally into your morning and evening routines.',
    },
];

export default function OurStory() {
    return (
        <FrontendLayout>
            <Head title="Our Story" />

            <main>
                <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-16">
                    <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Our Story' }]} />

                    <div className="mt-10 grid items-center gap-10 md:grid-cols-2 lg:gap-16">
                        <div>
                            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                                Our Philosophy
                            </p>
                            <h1 className="font-lora text-4xl font-medium leading-tight tracking-tight text-[#254C38] md:text-5xl">
                                Inspired by Nature.
                                <span className="block font-serif italic text-[#A47C45]">
                                    Rooted in Ayurveda.
                                </span>
                            </h1>
                            <p className="mt-6 text-sm leading-8 text-[#536155] md:text-base">
                                Ayurveda carries a timeless tradition of understanding nature, balance, and everyday
                                wellness. We began with a quiet conviction: ancestral botanical wisdom belongs in
                                modern homes without compromise, clutter, or synthetic shortcuts.
                            </p>
                            <p className="mt-4 text-sm leading-8 text-[#536155] md:text-base">
                                From cold-infused herbal hair oils to pure turmeric powders and daily nutrition blends,
                                every formulation is crafted to turn routine care into a grounding ritual.
                            </p>
                            <div className="mt-8 flex flex-wrap items-center gap-4">
                                <Link
                                    href="/products"
                                    className="inline-flex items-center gap-3 rounded-full bg-[#254C38] px-8 py-4 text-sm font-medium text-white transition hover:bg-[#193827]"
                                >
                                    Explore Our Collection <ArrowRight size={17} />
                                </Link>
                                <Link
                                    href="/account/wishlist"
                                    className="inline-flex items-center gap-2 rounded-full border border-[#254C38] px-6 py-4 text-sm font-medium text-[#254C38] transition hover:bg-[#254C38] hover:text-white"
                                >
                                    Saved Rituals
                                </Link>
                            </div>
                        </div>

                        <div className="overflow-hidden rounded-[30px] border border-[#E8E5D9] bg-[#EAECDD]">
                            <img
                                src="https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1000"
                                alt="Fresh Ayurvedic herbs and natural botanical ingredients"
                                className="h-[360px] w-full object-cover md:h-[500px]"
                            />
                        </div>
                    </div>
                </section>

                <section className="bg-[#F0EFE5] py-20">
                    <div className="mx-auto max-w-7xl px-5 lg:px-8">
                        <div className="max-w-2xl">
                            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                                What Guides Us
                            </p>
                            <h2 className="font-lora text-3xl font-medium text-[#254C38] md:text-4xl">
                                Three pillars of every formulation
                            </h2>
                        </div>

                        <div className="mt-10 grid gap-6 md:grid-cols-3">
                            {pillars.map(({ icon: Icon, eyebrow, title, description }) => (
                                <article
                                    key={title}
                                    className="rounded-2xl border border-[#E8E5D9] bg-white p-7 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#243B2D]/5"
                                >
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F6F5EF] text-[#254C38]">
                                        <Icon size={22} />
                                    </div>
                                    <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9B7847]">
                                        {eyebrow}
                                    </p>
                                    <h3 className="mt-2 font-lora text-xl font-medium text-[#254C38]">
                                        {title}
                                    </h3>
                                    <p className="mt-3 text-sm leading-7 text-[#697467]">
                                        {description}
                                    </p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
                    <div className="flex flex-col justify-between gap-6 border-b border-[#E8E5D9] pb-8 md:flex-row md:items-end">
                        <div>
                            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                                Seed to Shelf
                            </p>
                            <h2 className="font-lora text-3xl font-medium text-[#254C38] md:text-4xl">
                                How every bottle is made
                            </h2>
                        </div>
                        <p className="max-w-md text-sm leading-6 text-[#697467]">
                            Thoughtful preparation takes patience. Each stage respects the natural potency of the herb.
                        </p>
                    </div>

                    <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {journey.map((item, index) => (
                            <div
                                key={item.step}
                                className="rounded-2xl border border-[#E8E5D9] bg-white p-6"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A47C45]">
                                        {item.step}
                                    </span>
                                    <span className="font-lora text-sm text-[#9B7847]">
                                        0{index + 1}
                                    </span>
                                </div>
                                <h3 className="mt-4 font-lora text-lg font-medium text-[#254C38]">
                                    {item.title}
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-[#697467]">
                                    {item.detail}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="mt-12 grid gap-6 rounded-3xl border border-[#E8E5D9] bg-[#F6F5EF] p-8 md:grid-cols-3 md:p-10">
                        <div className="flex items-start gap-4">
                            <Sun size={22} className="mt-1 shrink-0 text-[#A47C45]" />
                            <div>
                                <h3 className="font-semibold text-[#254C38]">Seasonal Harvesting</h3>
                                <p className="mt-1 text-xs leading-5 text-[#697467]">
                                    Ingredients sourced at optimal maturity for authentic aroma and strength.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <Sparkles size={22} className="mt-1 shrink-0 text-[#A47C45]" />
                            <div>
                                <h3 className="font-semibold text-[#254C38]">Small-Batch Craft</h3>
                                <p className="mt-1 text-xs leading-5 text-[#697467]">
                                    Freshly prepared in controlled quantities to avoid long shelf storage.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <HeartHandshake size={22} className="mt-1 shrink-0 text-[#A47C45]" />
                            <div>
                                <h3 className="font-semibold text-[#254C38]">Grower Partnerships</h3>
                                <p className="mt-1 text-xs leading-5 text-[#697467]">
                                    Fair, direct relationships with farming communities across India.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="bg-[#254C38] px-5 py-16 text-center text-white">
                    <Leaf className="mx-auto mb-4 text-[#D4B77F]" size={30} />
                    <h2 className="font-lora text-3xl font-medium md:text-4xl">
                        Bring Quiet Balance to Your Everyday
                    </h2>
                    <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-white/75">
                        Discover our curated range of Ayurvedic hair care, skin care, and daily nutrition essentials.
                    </p>
                    <Link
                        href="/products"
                        className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#D4B77F] px-8 py-4 text-sm font-semibold text-[#254C38] transition hover:bg-white"
                    >
                        Shop All Products <ArrowRight size={16} />
                    </Link>
                </section>
            </main>
        </FrontendLayout>
    );
}
