import { Head, Link } from '@inertiajs/react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import Breadcrumb from '@/components/common/Breadcrumb';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';

const sections = [
    {
        title: 'Information We Collect',
        body: 'When you create an account, place an order, or contact us, we collect only the details needed to fulfill your request—such as your name, email address, shipping address, and order history.',
    },
    {
        title: 'How We Use Your Information',
        body: 'Your details are used to process orders, send shipping updates, respond to inquiries, and improve our storefront experience. We never sell or rent personal information to third parties.',
    },
    {
        title: 'Cookies & Local Storage',
        body: 'We use essential session cookies for authentication and browser local storage to preserve your shopping bag and wishlist across visits.',
    },
    {
        title: 'Your Rights & Choices',
        body: 'You may request access to, correction of, or deletion of your personal data at any time by writing to support@example.com.',
    },
];

export default function PrivacyPolicy() {
    return (
        <FrontendLayout>
            <Head title="Privacy Policy" />

            <main className="mx-auto min-h-[60vh] max-w-4xl px-5 py-10 lg:px-8 lg:py-14">
                <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Privacy Policy' }]} />

                <header className="mt-8 border-b border-[#E8E5D9] pb-8">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                        Customer Care
                    </p>
                    <h1 className="font-lora text-4xl font-medium tracking-tight text-[#254C38] md:text-5xl">
                        Privacy Policy
                    </h1>
                    <p className="mt-3 text-sm leading-6 text-[#697467] md:text-base">
                        How we respect, protect, and handle your personal information.
                    </p>
                </header>

                <section className="mt-10 space-y-6">
                    {sections.map((section) => (
                        <article key={section.title} className="rounded-2xl border border-[#E8E5D9] bg-white p-6">
                            <div className="flex items-center gap-2.5 text-[#254C38]">
                                <ShieldCheck size={18} className="text-[#A47C45]" />
                                <h2 className="font-lora text-xl font-medium">{section.title}</h2>
                            </div>
                            <p className="mt-3 text-sm leading-7 text-[#536155]">{section.body}</p>
                        </article>
                    ))}
                </section>

                <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8E5D9] bg-[#F0EFE5] p-6">
                    <p className="text-sm text-[#536155]">
                        Questions about data privacy? Reach out to our team anytime.
                    </p>
                    <Link
                        href="/contact"
                        className="inline-flex items-center gap-2 rounded-full bg-[#254C38] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#193827]"
                    >
                        Contact Us <ArrowRight size={14} />
                    </Link>
                </div>
            </main>
        </FrontendLayout>
    );
}
