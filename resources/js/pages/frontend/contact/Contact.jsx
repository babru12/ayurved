import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { CheckCircle2, Clock, Mail, MapPin, Send, UserRound } from 'lucide-react';
import InputError from '@/components/InputError';
import Seo from '@/components/common/Seo';
import Breadcrumb from '@/components/common/Breadcrumb';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';

const contactDetails = [
    {
        icon: Mail,
        label: 'Email Us',
        value: 'agp@tijocity45.net',
        detail: 'Customer care and order support.',
    },
    {
        icon: UserRound,
        label: 'Grievance Officer',
        value: 'AG Prasanna Mallik',
        detail: 'Consumer grievance contact.',
    },
    {
        icon: MapPin,
        label: 'Business Address',
        value: 'Krishna Tower, Nayapalli, Bhubaneswar, Odisha',
        detail: 'Tijocity',
    },
];

export default function Contact() {
    const { data, setData, post, processing, errors, reset } = useForm({ name: '', email: '', topic: 'Product Guidance', message: '' });
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (event) => {
        event.preventDefault();
        post(route('contact.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setSubmitted(true);
                reset();
            },
        });
    };

    return (
        <FrontendLayout>
            <Seo
                title="Contact Us"
                description="Contact tijocity45 customer support for help with orders, ingredients, or product guidance."
                canonical="/contact"
            />

            <main className="mx-auto min-h-[60vh] max-w-7xl px-5 py-10 lg:px-8 lg:py-14">
                <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Contact' }]} />

                <div className="mt-8 border-b border-[#E8E5D9] pb-8">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                        Get in Touch
                    </p>
                    <h1 className="font-lora text-4xl font-medium tracking-tight text-[#254C38] md:text-5xl">
                        We&apos;re here to help
                    </h1>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-[#697467] md:text-base">
                        Questions about ingredients, daily routines, or an existing order? Reach out to our team.
                    </p>
                </div>

                <div className="mt-10 grid gap-8 lg:grid-cols-12">
                    <section className="space-y-4 lg:col-span-5">
                        {contactDetails.map(({ icon: Icon, label, value, detail }) => (
                            <div
                                key={label}
                                className="flex items-start gap-4 rounded-2xl border border-[#E8E5D9] bg-white p-5"
                            >
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F6F5EF] text-[#254C38]">
                                    <Icon size={20} />
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9B7847]">
                                        {label}
                                    </p>
                                    <p className="mt-1 font-lora text-lg font-medium text-[#254C38]">
                                        {value}
                                    </p>
                                    <p className="mt-1 text-xs text-[#697467]">{detail}</p>
                                </div>
                            </div>
                        ))}

                        <div className="rounded-2xl border border-[#E8E5D9] bg-[#F0EFE5] p-6">
                            <div className="flex items-center gap-2 text-[#254C38]">
                                <Clock size={17} className="text-[#A47C45]" />
                                <h2 className="font-lora text-lg font-medium">Consultation Hours</h2>
                            </div>
                            <p className="mt-2 text-sm leading-6 text-[#536155]">
                                Our wellness specialists are available Monday through Saturday to help you choose
                                products tailored to your hair, skin, and daily routine.
                            </p>
                        </div>
                    </section>

                    <section className="rounded-2xl border border-[#E8E5D9] bg-white p-6 sm:p-8 lg:col-span-7">
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                            Send a Message
                        </p>
                        <h2 className="mt-2 font-lora text-2xl font-medium text-[#254C38]">
                            Write to our team
                        </h2>

                        {submitted ? (
                            <div className="mt-6 rounded-2xl border border-[#E8E5D9] bg-[#F6F5EF] p-6 text-center">
                                <CheckCircle2 size={30} className="mx-auto text-[#254C38]" />
                                <h3 className="mt-3 font-lora text-xl font-medium text-[#254C38]">
                                    Message received
                                </h3>
                                <p className="mt-2 text-sm text-[#697467]">
                                    Thank you for reaching out. Your message has been received by our team.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setSubmitted(false)}
                                    className="mt-5 rounded-full border border-[#254C38] px-6 py-2.5 text-xs font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white"
                                >
                                    Send another message
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <label className="block">
                                        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#536155]">
                                            Your Name
                                        </span>
                                        <input
                                            type="text"
                                            required
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            placeholder="Aarav Sharma"
                                            className="mt-2 w-full rounded-xl border border-[#E8E5D9] bg-[#FAF9F4] px-4 py-3 text-sm outline-none transition focus:border-[#254C38] focus:bg-white"
                                        />
                                        <InputError message={errors.name} className="mt-2" />
                                    </label>
                                    <label className="block">
                                        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#536155]">
                                            Email Address
                                        </span>
                                        <input
                                            type="email"
                                            required
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            placeholder="you@example.com"
                                            className="mt-2 w-full rounded-xl border border-[#E8E5D9] bg-[#FAF9F4] px-4 py-3 text-sm outline-none transition focus:border-[#254C38] focus:bg-white"
                                        />
                                        <InputError message={errors.email} className="mt-2" />
                                    </label>
                                </div>

                                <label className="block">
                                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#536155]">
                                        Topic
                                    </span>
                                    <select
                                        value={data.topic}
                                        onChange={(e) => setData('topic', e.target.value)}
                                        className="mt-2 w-full rounded-xl border border-[#E8E5D9] bg-[#FAF9F4] px-4 py-3 text-sm outline-none transition focus:border-[#254C38] focus:bg-white"
                                    >
                                        <option>Product Guidance</option>
                                        <option>Order &amp; Shipping</option>
                                        <option>Wholesale &amp; Partnerships</option>
                                        <option>General Feedback</option>
                                    </select>
                                    <InputError message={errors.topic} className="mt-2" />
                                </label>

                                <label className="block">
                                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#536155]">
                                        Message
                                    </span>
                                    <textarea
                                        rows={5}
                                        required
                                        value={data.message}
                                        onChange={(e) => setData('message', e.target.value)}
                                        placeholder="Tell us how we can assist you..."
                                        className="mt-2 w-full rounded-xl border border-[#E8E5D9] bg-[#FAF9F4] px-4 py-3 text-sm outline-none transition focus:border-[#254C38] focus:bg-white"
                                    />
                                    <InputError message={errors.message} className="mt-2" />
                                </label>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center gap-2 rounded-full bg-[#254C38] px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-[#193827] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <Send size={15} /> {processing ? 'Sending…' : 'Send Message'}
                                </button>
                            </form>
                        )}
                    </section>
                </div>
            </main>
        </FrontendLayout>
    );
}
