import { useEffect, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    AnimatePresence,
    MotionConfig,
    motion,
    useMotionValueEvent,
    useReducedMotion,
    useScroll,
    useSpring,
    useTransform,
} from 'motion/react';
import { ArrowRight, ArrowUpRight, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import Breadcrumb from '@/components/common/Breadcrumb';
import Seo from '@/components/common/Seo';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';

const chapters = [
    {
        number: '01',
        label: 'Sourcing',
        title: 'Whole botanicals chosen for what is inside, not how they read on a brochure.',
        body: 'We start with familiar Ayurvedic herbs, roots, and minerals—amla, harad, baheda, red onion, bhringraj, neem, haldi, chandan, and multani mitti—selected for freshness and seasonal potency.',
        note: 'Origin: Khordha & Bhubaneswar, Odisha',
        image: '/homepage/story_image.webp',
        alt: 'Whole Ayurvedic herbs and roots arranged for formulation',
        fit: 'cover',
    },
    {
        number: '02',
        label: 'Formulation',
        title: 'Classical ratios balanced for daily modern routines.',
        body: 'Instead of chasing trends with synthetic fillers, each blend pairs complementary herbs in measured proportions—like Triphala with ginger and ajwain for digestion, or red onion with 10 herbs for scalp care.',
        note: 'Free from parabens, mineral oils, and sulphates across our hair and skin line',
        image: '/storage/products/onion-hair-oil-detail.webp',
        alt: 'Onion Hair Oil ingredient detail and preparation notes',
        fit: 'contain',
    },
    {
        number: '03',
        label: 'Verification',
        title: 'Batch-numbered, licensed, and sealed for a 24-month shelf life.',
        body: 'Every product carries an explicit batch number, manufacture and expiry dates, net quantity, full ingredient breakdown, and usage directions under manufacturing license 1283-ISM(HR).',
        note: 'Licensed under 1283-ISM(HR) with full label transparency',
        image: '/storage/products/amla-zing-blast-detail.webp',
        alt: 'Amla Zing Blast ingredient panel and batch details',
        fit: 'contain',
    },
    {
        number: '04',
        label: 'Daily ritual',
        title: 'Quiet, practical care made to stay on your shelf.',
        body: 'A tablespoon of powder after dinner, warm oil before a wash, a turmeric bathing bar in the morning, neem and clove at the sink—products designed to be used consistently every single day.',
        note: 'Packed and dispatched across India from Odisha',
        image: '/storage/products/haldi-chandan-soap-main.webp',
        alt: 'Haldi Chandan Soap ready for daily skin care',
        fit: 'contain',
    },
];

const botanicalLedger = [
    {
        id: 'amla',
        herb: 'Amla & Triphala',
        role: 'Digestion & Hair Roots',
        origin: 'Amla, Harad, Baheda, Haldi, Adrak, Ajwain',
        description:
            'Triphala paired with ginger, black pepper, curry leaf, and rock salt forms the base of our evening digestion powder—prepared cleanly without synthetic additives.',
        productName: 'Amla Zing Blast Digestion Powder',
        productMeta: '200 g · Herbal Wellness',
        productHref: '/products/amla-zing-blast',
        image: '/storage/products/amla-zing-blast-main.webp',
    },
    {
        id: 'onion',
        herb: 'Red Onion & Bhringraj',
        role: 'Scalp & Follicle Care',
        origin: 'Red Onion Extract, Kalonji, Bhringraj, Brahmi, Hibiscus, Sesame Oil',
        description:
            'A nourishing scalp oil uniting red onion extract with 10 traditional herbs in sesame oil to support stronger roots and smoother hair texture without mineral oil or silicones.',
        productName: 'Onion Hair Oil',
        productMeta: '200 ml · Hair Care',
        productHref: '/products/onion-hair-oil',
        image: '/storage/products/onion-hair-oil-main.webp',
    },
    {
        id: 'haldi',
        herb: 'Haldi & Chandan',
        role: 'Gentle Cleansing',
        origin: 'Turmeric Extract, Sandalwood Powder, Botanical Glycerin Base',
        description:
            'A straightforward bathing bar shaped with turmeric and sandalwood to cleanse and brighten everyday skin without harsh synthetic dyes.',
        productName: 'Haldi Chandan Soap',
        productMeta: '100 g · Skin Care',
        productHref: '/products/haldi-chandan-soap',
        image: '/storage/products/haldi-chandan-soap-main.webp',
    },
    {
        id: 'multani',
        herb: 'Multani Mitti & Neem',
        role: 'Clarifying Scrub',
        origin: "Fuller's Earth, Aloe Vera Extract, Neem Leaf Extract",
        description:
            'Mineral-rich fuller’s earth balanced with soothing aloe vera and purifying neem to lift excess oil and surface buildup cleanly.',
        productName: 'Multani Mitti Scrub',
        productMeta: '100 g · Skin Care',
        productHref: '/products/multani-mitti-scrub',
        image: '/storage/products/multani-mitti-scrub-main.webp',
    },
    {
        id: 'oral',
        herb: 'Neem, Clove & Babool',
        role: 'Oral & Gum Care',
        origin: 'Neem, Pomegranate, Clove, Amla, Akarkara, Babool Bark, Lemon',
        description:
            'Traditional astringent and botanical extracts brought together for enamel support, gum care, and fresh breath every morning and night.',
        productName: 'Vital 9X Shine Herbal Toothpaste',
        productMeta: '100 g · Oral Care',
        productHref: '/products/vital-9x-shine',
        image: '/storage/products/vital-9x-shine-main.webp',
    },
    {
        id: 'jadibuti',
        herb: 'Jamun, Karela & Gudmar',
        role: 'Daily Metabolic Support',
        origin: 'Jamun, Bel Patra, Methi, Karela, Kutki, Giloy, Vijaysar, Tulsi, Gudmar',
        description:
            'A classic 15-herb Ayurvedic proprietary blend milled into fine granules for simple twice-daily use with lukewarm water.',
        productName: 'Diabetic Jadibuti Granules',
        productMeta: '200 g · Herbal Wellness',
        productHref: '/products/diabetic-jadibuti',
        image: '/storage/products/diabetic-jadibuti-main.webp',
    },
];

const marqueeHerbs = [
    'Amla',
    'Triphala',
    'Haldi',
    'Chandan',
    'Bhringraj',
    'Brahmi',
    'Red Onion',
    'Kalonji',
    'Hibiscus',
    'Neem',
    'Clove',
    'Babool Bark',
    'Multani Mitti',
    'Aloe Vera',
    'Jamun',
    'Gudmar',
    'Giloy',
    'Vijaysar',
];

const facts = [
    { value: '7', label: 'Daily formulations across hair, skin, oral care, and wellness' },
    { value: '1283-ISM(HR)', label: 'Manufacturing license printed on every product label' },
    { value: '24 months', label: 'Labeled shelf life with batch and manufacture tracking' },
    { value: 'Odisha, India', label: 'Headquartered in Nayapalli, Bhubaneswar; crafted in Khordha' },
];

export default function OurStory() {
    const prefersReducedMotion = useReducedMotion();
    const [activeChapter, setActiveChapter] = useState(0);
    const [activeHerbId, setActiveHerbId] = useState(botanicalLedger[0].id);

    const heroRef = useRef(null);
    const chaptersContainerRef = useRef(null);
    const chapterRefs = useRef([]);
    const marqueeRef = useRef(null);

    const { scrollYProgress: pageProgress } = useScroll();
    const smoothProgress = useSpring(pageProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

    const { scrollYProgress: heroScroll } = useScroll({
        target: heroRef,
        offset: ['start start', 'end start'],
    });
    const heroImageY = useTransform(heroScroll, [0, 1], [-10, 18]);
    const heroImageScale = useTransform(heroScroll, [0, 1], [1.06, 1.13]);

    const { scrollYProgress: chaptersScroll } = useScroll({
        target: chaptersContainerRef,
        offset: ['start 70%', 'end 65%'],
    });
    const railScaleY = useSpring(chaptersScroll, { stiffness: 160, damping: 30, restDelta: 0.001 });

    const { scrollYProgress: marqueeScroll } = useScroll({
        target: marqueeRef,
        offset: ['start end', 'end start'],
    });
    const marqueeXTop = useTransform(marqueeScroll, [0, 1], ['0%', '-16%']);
    const marqueeXBottom = useTransform(marqueeScroll, [0, 1], ['-16%', '0%']);

    const syncActiveChapter = () => {
        const nodes = chapterRefs.current.filter(Boolean);
        if (nodes.length === 0) {
            return;
        }
        const anchorY = window.innerHeight * 0.42;
        let current = 0;
        for (let i = 0; i < nodes.length; i += 1) {
            const rect = nodes[i].getBoundingClientRect();
            if (rect.top <= anchorY) {
                current = i;
            }
        }
        setActiveChapter((prev) => (prev === current ? prev : current));
    };

    useMotionValueEvent(pageProgress, 'change', syncActiveChapter);

    useEffect(() => {
        syncActiveChapter();
        window.addEventListener('resize', syncActiveChapter);
        return () => window.removeEventListener('resize', syncActiveChapter);
    }, []);

    const currentHerb = botanicalLedger.find((item) => item.id === activeHerbId) || botanicalLedger[0];
    const currentChapter = chapters[activeChapter] || chapters[0];

    return (
        <MotionConfig reducedMotion="user">
            <FrontendLayout>
                <Seo
                    title="Our Story"
                    description="How tijocity45 brings transparent Ayurvedic formulations from Odisha into everyday hair, skin, oral care, and wellness routines."
                    canonical="/about"
                />

                {!prefersReducedMotion && (
                    <motion.div
                        aria-hidden="true"
                        style={{ scaleX: smoothProgress }}
                        className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-[#A47C45]"
                    />
                )}

                <main className="overflow-x-clip bg-[#FAF9F4] font-lato text-[#243B2D]">
                    {/* Hero Section with Scroll-Linked Depth */}
                    <section ref={heroRef} className="mx-auto max-w-7xl px-5 pb-16 pt-8 sm:pt-10 lg:px-8 lg:pb-24 lg:pt-14">
                        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Our Story' }]} />

                        <div className="mt-8 grid items-center gap-10 lg:mt-12 lg:grid-cols-12 lg:gap-14">
                            <motion.div
                                className="min-w-0 lg:col-span-6"
                                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                            >
                                <p className="inline-flex items-center gap-2 text-xs font-medium text-[#8B6838]">
                                    <MapPin size={14} aria-hidden="true" />
                                    Bhubaneswar &amp; Khordha, Odisha
                                </p>

                                <h1 className="mt-4 font-lora text-4xl font-medium leading-[1.12] tracking-tight text-[#254C38] sm:text-5xl lg:text-[3.4rem]">
                                    Built on herbs you can actually read on the label.
                                </h1>

                                <p className="mt-6 max-w-xl text-base leading-8 text-[#536155]">
                                    tijocity45 began with a straightforward idea: everyday Ayurvedic care should
                                    list its exact botanicals, quantities, batch numbers, and directions plainly—without
                                    synthetic dyes, mineral oils, or vague wellness promises.
                                </p>
                                <p className="mt-4 max-w-xl text-sm leading-7 text-[#697467] sm:text-base sm:leading-8">
                                    From Triphala digestion powder and 15-herb granules to red onion hair oil, turmeric
                                    soap, and neem toothpaste, our catalog is kept deliberately focused on products
                                    meant to be used daily.
                                </p>

                                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                                    <Link
                                        href="/products"
                                        className="inline-flex items-center gap-2.5 rounded-full bg-[#254C38] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#193827]"
                                    >
                                        Shop the collection
                                        <ArrowRight size={16} />
                                    </Link>
                                    <a
                                        href="#how-we-make-it"
                                        className="inline-flex items-center gap-2 rounded-full border border-[#254C38]/30 px-6 py-3.5 text-sm font-medium text-[#254C38] transition hover:border-[#254C38] hover:bg-[#F0EFE5]"
                                    >
                                        Read the process
                                    </a>
                                </div>
                            </motion.div>

                            <motion.div
                                className="relative min-w-0 lg:col-span-6"
                                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                            >
                                <div className="relative overflow-hidden rounded-[2rem] border border-[#E8E5D9] bg-[#EAECDD] shadow-xl shadow-[#243B2D]/[0.06]">
                                    <motion.img
                                        src="/homepage/story_image.webp"
                                        alt="Traditional Ayurvedic herbs, roots, and botanical powders"
                                        style={prefersReducedMotion ? undefined : { y: heroImageY, scale: heroImageScale }}
                                        className="block aspect-[4/3] w-full object-cover will-change-transform sm:aspect-[5/4] lg:aspect-[4/4.2]"
                                    />
                                </div>

                                <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-[#E8E5D9] bg-white p-3.5 shadow-sm sm:max-w-sm">
                                    <img
                                        src="/storage/products/amla-zing-blast-main.webp"
                                        alt="Amla Zing Blast Digestion Powder"
                                        className="h-16 w-16 shrink-0 rounded-xl bg-[#F6F5EF] object-contain p-1"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-[#254C38]">Full ingredient disclosure</p>
                                        <p className="mt-0.5 text-xs leading-5 text-[#697467]">
                                            Exact herb weights and batch numbers on every pack.
                                        </p>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </section>

                    {/* Scroll-Reactive Botanical Strip */}
                    <section
                        ref={marqueeRef}
                        aria-label="Botanicals used across tijocity45"
                        className="border-y border-[#E8E5D9] bg-[#F0EFE5] py-7 sm:py-9"
                    >
                        <div className="space-y-3 overflow-hidden">
                            <motion.div
                                style={prefersReducedMotion ? undefined : { x: marqueeXTop }}
                                className="flex w-max items-center gap-8 whitespace-nowrap px-4 will-change-transform"
                            >
                                {[...marqueeHerbs, ...marqueeHerbs].map((herb, idx) => (
                                    <span
                                        key={`top-${herb}-${idx}`}
                                        className="font-lora text-xl text-[#254C38]/85 sm:text-2xl lg:text-3xl"
                                    >
                                        {herb}
                                    </span>
                                ))}
                            </motion.div>
                            <motion.div
                                style={prefersReducedMotion ? undefined : { x: marqueeXBottom }}
                                className="flex w-max items-center gap-8 whitespace-nowrap px-4 will-change-transform"
                            >
                                {[...marqueeHerbs.slice().reverse(), ...marqueeHerbs.slice().reverse()].map((herb, idx) => (
                                    <span
                                        key={`bot-${herb}-${idx}`}
                                        className="text-xs font-medium tracking-[0.16em] text-[#8B6838] sm:text-sm"
                                    >
                                        {herb}
                                    </span>
                                ))}
                            </motion.div>
                        </div>
                    </section>

                    {/* Sticky Scroll-Driven Chapter Narrative */}
                    <section
                        id="how-we-make-it"
                        ref={chaptersContainerRef}
                        className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28"
                    >
                        <div className="max-w-2xl">
                            <p className="text-xs font-semibold text-[#8B6838]">From herb to shelf</p>
                            <h2 className="mt-2 font-lora text-3xl font-medium tracking-tight text-[#254C38] sm:text-4xl">
                                Four steps behind every bottle and pack
                            </h2>
                        </div>

                        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
                            {/* Desktop sticky image viewer */}
                            <div className="hidden lg:sticky lg:top-28 lg:col-span-5 lg:block">
                                <div className="overflow-hidden rounded-[2rem] border border-[#E8E5D9] bg-[#F0EFE5]">
                                    <div className="relative aspect-[4/5] w-full">
                                        <AnimatePresence mode="wait">
                                            <motion.img
                                                key={currentChapter.number}
                                                src={currentChapter.image}
                                                alt={currentChapter.alt}
                                                initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.04 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98 }}
                                                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                                                className={`absolute inset-0 h-full w-full ${currentChapter.fit === 'cover' ? 'object-cover' : 'object-contain p-8'}`}
                                            />
                                        </AnimatePresence>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-[#E8E5D9] bg-white px-6 py-4">
                                        <span className="font-lora text-lg font-medium text-[#254C38]">
                                            {currentChapter.number} / {currentChapter.label}
                                        </span>
                                        <span className="text-xs text-[#697467]">
                                            {activeChapter + 1} of {chapters.length}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Sequential chapters with scroll-linked rail */}
                            <div className="relative min-w-0 pl-7 sm:pl-9 lg:col-span-7 lg:pl-12">
                                <div aria-hidden="true" className="absolute bottom-2 left-2 top-2 w-[2px] bg-[#E8E5D9] lg:left-3">
                                    <motion.div
                                        style={prefersReducedMotion ? { scaleY: 1 } : { scaleY: railScaleY }}
                                        className="h-full w-full origin-top bg-[#A47C45]"
                                    />
                                </div>

                                <div className="space-y-12 lg:space-y-24 lg:py-8">
                                    {chapters.map((chapter, index) => {
                                        const isActive = activeChapter === index;
                                        return (
                                            <motion.article
                                                key={chapter.number}
                                                ref={(el) => {
                                                    chapterRefs.current[index] = el;
                                                }}
                                                data-chapter-index={index}
                                                initial={prefersReducedMotion ? false : { opacity: 0.35 }}
                                                whileInView={{ opacity: 1 }}
                                                viewport={{ amount: 0.3, once: false }}
                                                transition={{ duration: 0.4 }}
                                                className="relative"
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className={`absolute -left-[25px] top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 transition-colors sm:-left-[33px] lg:-left-[43px] ${
                                                        isActive
                                                            ? 'border-[#254C38] bg-[#254C38]'
                                                            : 'border-[#A47C45] bg-[#FAF9F4]'
                                                    }`}
                                                />

                                                <div className="flex items-baseline gap-3">
                                                    <span className="font-lora text-sm font-semibold text-[#8B6838]">
                                                        {chapter.number}
                                                    </span>
                                                    <span className="text-sm font-semibold text-[#254C38]">
                                                        {chapter.label}
                                                    </span>
                                                </div>

                                                <h3 className="mt-3 max-w-xl font-lora text-2xl font-medium leading-snug text-[#254C38] sm:text-3xl">
                                                    {chapter.title}
                                                </h3>

                                                <p className="mt-4 max-w-xl text-sm leading-7 text-[#536155] sm:text-base sm:leading-8">
                                                    {chapter.body}
                                                </p>

                                                <p className="mt-4 inline-flex items-start gap-2 text-xs font-medium text-[#697467]">
                                                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#254C38]" />
                                                    <span>{chapter.note}</span>
                                                </p>

                                                {/* Mobile inline visual */}
                                                <div className="mt-5 overflow-hidden rounded-2xl border border-[#E8E5D9] bg-[#F0EFE5] lg:hidden">
                                                    <img
                                                        src={chapter.image}
                                                        alt={chapter.alt}
                                                        loading="lazy"
                                                        className={`h-56 w-full ${chapter.fit === 'cover' ? 'object-cover' : 'object-contain p-4'}`}
                                                    />
                                                </div>
                                            </motion.article>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Real Standards & Verifiable Facts */}
                    <section className="bg-[#254C38] py-20 text-white">
                        <div className="mx-auto max-w-7xl px-5 lg:px-8">
                            <div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-8 md:flex-row md:items-end">
                                <div className="max-w-xl">
                                    <p className="inline-flex items-center gap-2 text-xs font-medium text-[#D4B77F]">
                                        <ShieldCheck size={15} />
                                        Verifiable standards
                                    </p>
                                    <h2 className="mt-3 font-lora text-3xl font-medium leading-tight sm:text-4xl">
                                        What is printed on our packaging stands behind every order.
                                    </h2>
                                </div>
                                <p className="max-w-sm text-sm leading-7 text-white/75">
                                    No inflated ratings or generic badges—just the license, shelf life, origin, and
                                    catalog we actually maintain.
                                </p>
                            </div>

                            <dl className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                                {facts.map((fact) => (
                                    <div key={fact.value} className="border-t border-white/20 pt-5">
                                        <dt className="font-lora text-2xl font-medium text-[#F3E5C2] sm:text-3xl">
                                            {fact.value}
                                        </dt>
                                        <dd className="mt-2 text-sm leading-6 text-white/80">
                                            {fact.label}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    </section>

                    {/* Interactive Botanical Ledger */}
                    <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
                        <div className="max-w-2xl">
                            <p className="text-xs font-semibold text-[#8B6838]">Inside our formulations</p>
                            <h2 className="mt-2 font-lora text-3xl font-medium tracking-tight text-[#254C38] sm:text-4xl">
                                Explore the herbs we work with
                            </h2>
                            <p className="mt-3 text-sm leading-6 text-[#697467] sm:text-base">
                                Select an ingredient group to see its composition and the exact product built around it.
                            </p>
                        </div>

                        <div
                            role="tablist"
                            aria-label="Botanical ingredient groups"
                            className="mt-8 flex gap-2 overflow-x-auto border-b border-[#E8E5D9] pb-px"
                        >
                            {botanicalLedger.map((entry) => {
                                const selected = entry.id === activeHerbId;
                                return (
                                    <button
                                        key={entry.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={selected}
                                        aria-controls={`panel-${entry.id}`}
                                        onClick={() => setActiveHerbId(entry.id)}
                                        className={`relative shrink-0 px-4 py-3 text-sm font-medium transition ${
                                            selected ? 'text-[#254C38]' : 'text-[#697467] hover:text-[#254C38]'
                                        }`}
                                    >
                                        {entry.herb}
                                        {selected && (
                                            <motion.span
                                                layoutId="active-herb-underline"
                                                transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                                                className="absolute inset-x-0 bottom-0 h-[2px] bg-[#254C38]"
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="mt-8">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={currentHerb.id}
                                    id={`panel-${currentHerb.id}`}
                                    role="tabpanel"
                                    initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                                    className="grid items-center gap-8 rounded-[2rem] border border-[#E8E5D9] bg-white p-5 sm:p-8 lg:grid-cols-12 lg:p-10"
                                >
                                    <div className="overflow-hidden rounded-2xl bg-[#F6F5EF] p-5 lg:col-span-5">
                                        <img
                                            src={currentHerb.image}
                                            alt={currentHerb.productName}
                                            className="mx-auto h-64 w-full object-contain sm:h-72"
                                        />
                                    </div>

                                    <div className="min-w-0 lg:col-span-7">
                                        <p className="text-xs font-semibold text-[#8B6838]">{currentHerb.role}</p>
                                        <h3 className="mt-2 font-lora text-2xl font-medium text-[#254C38] sm:text-3xl">
                                            {currentHerb.herb}
                                        </h3>
                                        <p className="mt-4 max-w-xl text-sm leading-7 text-[#536155] sm:text-base sm:leading-8">
                                            {currentHerb.description}
                                        </p>

                                        <div className="mt-6 rounded-2xl border border-[#E8E5D9] bg-[#FAF9F4] p-4">
                                            <p className="text-xs font-semibold text-[#254C38]">Key ingredients on label</p>
                                            <p className="mt-1 text-sm leading-6 text-[#697467]">{currentHerb.origin}</p>
                                        </div>

                                        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E8E5D9] pt-5">
                                            <div>
                                                <p className="font-semibold text-[#254C38]">{currentHerb.productName}</p>
                                                <p className="text-xs text-[#697467]">{currentHerb.productMeta}</p>
                                            </div>
                                            <Link
                                                href={currentHerb.productHref}
                                                className="inline-flex items-center gap-1.5 rounded-full bg-[#254C38] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193827]"
                                            >
                                                View product <ArrowUpRight size={16} />
                                            </Link>
                                        </div>
                                    </div>
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    </section>

                    {/* Closing CTA */}
                    <section className="bg-[#192E22] px-5 py-20 text-center text-white">
                        <div className="mx-auto max-w-2xl">
                            <h2 className="font-lora text-3xl font-medium leading-tight sm:text-4xl">
                                Start with one honest daily essential.
                            </h2>
                            <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-white/75 sm:text-base">
                                Browse our full range of Ayurvedic hair, skin, oral care, and wellness blends, or
                                reach out with any question about ingredients and usage.
                            </p>
                            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                                <Link
                                    href="/products"
                                    className="inline-flex items-center gap-2 rounded-full bg-[#D4B77F] px-7 py-3.5 text-sm font-semibold text-[#254C38] transition hover:bg-white"
                                >
                                    Browse all products <ArrowRight size={16} />
                                </Link>
                                <Link
                                    href="/contact"
                                    className="inline-flex items-center gap-2 rounded-full border border-white/30 px-6 py-3.5 text-sm font-medium text-white transition hover:border-white hover:bg-white/10"
                                >
                                    Contact our team
                                </Link>
                            </div>
                        </div>
                    </section>
                </main>
            </FrontendLayout>
        </MotionConfig>
    );
}
