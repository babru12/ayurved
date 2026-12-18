import { Head, Link } from '@inertiajs/react';
import { ArrowRight, PackageCheck, RefreshCw, Truck } from 'lucide-react';
import Breadcrumb from '@/components/common/Breadcrumb';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';

const highlights = [
    {
        icon: Truck,
        title: 'Complimentary Shipping',
        body: 'Orders of ₹499 or more qualify for free standard delivery across India. Orders under ₹499 carry a flat ₹49 shipping fee.',
    },
    {
        icon: PackageCheck,
        title: 'Dispatch & Transit',
        body: 'Small-batch orders are packed in protective recyclable materials and dispatched within 1–2 business days. Delivery typically takes 3–6 business days.',
    },
    {
        icon: RefreshCw,
        title: 'Damaged or Incorrect Items',
        body: 'If an item arrives damaged or leaks in transit, contact support@example.com within 48 hours of delivery with a photo for a prompt replacement.',
    },
];

export default function ShippingPolicy() {
    return (
        <FrontendLayout>
            <Head title="Shipping Policy" />

            <main className="mx-auto min-h-[60vh] max-w-4xl px-5 py-10 lg:px-8 lg:py-14">
                <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Shipping Policy' }]} />

                <header className="mt-8 border-b border-[#E8E5D9] pb-8">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                        Customer Care
                    </p>
                    <h1 className="font-lora text-4xl font-medium tracking-tight text-[#254C38] md:text-5xl">
                        Shipping Policy
                    </h1>
                    <p className="mt-3 text-sm leading-6 text-[#697467] md:text-base">
                        Clear timelines and care standards for every parcel that leaves our studio.
                    </p>
                </header>

                <section className="mt-10 space-y-6">
                    {highlights.map(({ icon: Icon, title, body }) => (
                        <article key={title} className="rounded-2xl border border-[#E8E5D9] bg-white p-6">
                            <div className="flex items-center gap-3 text-[#254C38]">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F6F5EF]">
                                    <Icon size={18} className="text-[#A47C45]" />
                                </div>
                                <h2 className="font-lora text-xl font-medium">{title}</h2>
                            </div>
                            <p className="mt-3 text-sm leading-7 text-[#536155]">{body}</p>
                        </article>
                    ))}
                </section>

                <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8E5D9] bg-[#F0EFE5] p-6">
                    <p className="text-sm text-[#536155]">
                        Need help tracking an order? Our support team is happy to assist.
                    </p>
                    <Link
                        href="/contact"
                        className="inline-flex items-center gap-2 rounded-full bg-[#254C38] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#193827]"
                    >
                        Contact Support <ArrowRight size={14} />
                    </Link>
                </div>
            </main>
        </FrontendLayout>
    );
}
