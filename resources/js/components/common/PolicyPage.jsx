import { Link } from '@inertiajs/react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import Breadcrumb from '@/components/common/Breadcrumb';
import Seo from '@/components/common/Seo';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';

export default function PolicyPage({ title, summary, sections, closing = 'If you have a question about this policy, contact our customer-care team.' }) {
    return (
        <FrontendLayout>
            <Seo title={title} description={summary} />
            <main className="mx-auto min-h-[60vh] max-w-4xl px-5 py-10 font-lato lg:px-8 lg:py-14">
                <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: title }]} />
                <header className="mt-8 border-b border-[#E8E5D9] pb-8">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">Customer Care</p>
                    <h1 className="font-lora text-4xl font-medium tracking-tight text-[#254C38] md:text-5xl">{title}</h1>
                    <p className="mt-3 text-sm leading-7 text-[#697467] md:text-base">{summary}</p>
                </header>

                <section className="mt-8 space-y-4">
                    {sections.map(({ title: sectionTitle, body, bullets }) => (
                        <article key={sectionTitle} className="rounded-2xl border border-[#E8E5D9] bg-white p-5 sm:p-6">
                            <div className="flex items-center gap-2.5 text-[#254C38]">
                                <ShieldCheck size={18} className="shrink-0 text-[#A47C45]" />
                                <h2 className="font-lora text-xl font-medium">{sectionTitle}</h2>
                            </div>
                            {body && <p className="mt-3 text-sm leading-7 text-[#536155]">{body}</p>}
                            {bullets && <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-[#536155]">{bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}
                        </article>
                    ))}
                </section>

                <section className="mt-8 rounded-2xl border border-[#E8E5D9] bg-[#F0EFE5] p-5 sm:p-6">
                    <h2 className="font-lora text-lg font-medium text-[#254C38]">Business and grievance contact</h2>
                    <p className="mt-2 text-sm leading-7 text-[#536155]">
                        Legal business name: <strong>Tijocity</strong><br />
                        Business address: <strong>Krishna Tower, Nayapalli, Bhubaneswar, Odisha</strong><br />
                        Grievance Officer: <strong>AG Prasanna Mallik</strong><br />
                        Customer care: <a href="mailto:agp@tijocity45.net" className="font-semibold underline underline-offset-2">agp@tijocity45.net</a>
                    </p>
                    <p className="mt-3 text-sm leading-7 text-[#536155]">Please include your order number, if you have one. We will acknowledge consumer grievances within 48 hours and redress them within one month of receipt, as required by applicable consumer e-commerce rules.</p>
                    <Link href="/contact" className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#254C38] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#193827]">
                        Contact Us <ArrowRight size={14} />
                    </Link>
                    <p className="mt-4 text-xs leading-5 text-[#697467]">{closing}</p>
                </section>
                <p className="mt-6 text-xs text-[#899286]">Last updated: 26 December 2026</p>
            </main>
        </FrontendLayout>
    );
}
