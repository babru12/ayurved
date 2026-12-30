import { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Box,
    CheckCircle2,
    FileCheck2,
    Home,
    MapPin,
    Search,
    Truck,
    XCircle,
} from 'lucide-react';
import Seo from '@/components/common/Seo';
import Breadcrumb from '@/components/common/Breadcrumb';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';
import { formatCurrency } from '@/utils/currency';

const STEPS = [
    { key: 'manifested', label: 'Manifested', icon: FileCheck2 },
    { key: 'picked_up', label: 'Picked Up', icon: Box },
    { key: 'in_transit', label: 'In Transit', icon: Truck },
    { key: 'out_for_delivery', label: 'Out for Delivery', icon: MapPin },
    { key: 'delivered', label: 'Delivered', icon: Home },
];

const STEP_INDEX = {
    manifested: 0,
    picked_up: 1,
    in_transit: 2,
    out_for_delivery: 3,
    delivered: 4,
};

export default function TrackOrder({ query = '', tracking = null, pendingInfo = null, error = null }) {
    const [searchInput, setSearchInput] = useState(query || '');

    useEffect(() => {
        setSearchInput(query || '');
    }, [query]);

    const submit = (event) => {
        event.preventDefault();
        if (!searchInput.trim()) return;
        router.get(route('track-order'), { tracking_number: searchInput.trim() }, { preserveState: true });
    };

    const status = String(tracking?.shipment_status || '').toLowerCase();
    const isCancelledOrRto = status === 'cancelled' || status === 'rto_initiated' || status === 'failed';
    const currentStep = STEP_INDEX[status] ?? 0;

    return (
        <FrontendLayout>
            <Seo
                title="Track Order"
                description="Track your tijocity45 order and live shipment delivery status using your order number or tracking ID."
                canonical="/track-order"
                robots={query ? 'noindex,nofollow' : 'index,follow'}
            />

            <main className="mx-auto min-h-[65vh] max-w-4xl px-5 py-10 lg:px-8 lg:py-14">
                <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Track Order' }]} />

                <section className="mt-8 rounded-3xl border border-[#E8E5D9] bg-white p-7 text-center shadow-sm sm:p-10">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F0EFE5] text-[#254C38]">
                        <Truck size={26} />
                    </div>
                    <p className="mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                        Ekart Logistics Live Tracking
                    </p>
                    <h1 className="mt-2 font-lora text-3xl font-medium text-[#254C38] sm:text-4xl">
                        Track your shipment
                    </h1>
                    <p className="mx-auto mt-2 max-w-lg text-sm text-[#697467]">
                        Enter your Ekart Air Waybill (AWB) tracking number or your order number (e.g. AYUR...).
                    </p>

                    <form onSubmit={submit} className="mx-auto mt-6 flex max-w-lg flex-col gap-2 sm:flex-row">
                        <div className="relative flex-1">
                            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#899286]" />
                            <input
                                type="text"
                                required
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="AWB or order number"
                                aria-label="Tracking number or order number"
                                className="w-full rounded-full border border-[#D8D8C9] bg-[#FAF9F4] py-3 pl-10 pr-4 text-sm text-[#243B2D] outline-none focus:border-[#254C38]"
                            />
                        </div>
                        <button
                            type="submit"
                            className="rounded-full bg-[#254C38] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#193827]"
                        >
                            Track
                        </button>
                    </form>
                </section>

                {pendingInfo && (
                    <div role="status" className="mt-6 flex items-start gap-3 rounded-2xl border border-[#D8D8C9] bg-[#F6F5EF] p-5 text-sm text-[#243B2D]">
                        <Truck size={20} className="mt-0.5 shrink-0 text-[#254C38]" />
                        <div>
                            <p className="font-semibold text-[#254C38]">Awaiting Ekart Dispatch</p>
                            <p className="mt-0.5 text-[#536155]">{pendingInfo.message}</p>
                        </div>
                    </div>
                )}

                {error && (
                    <div role="alert" className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                        <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-700" />
                        <div>
                            <p className="font-semibold">Shipment lookup failed</p>
                            <p className="mt-0.5">{error}</p>
                        </div>
                    </div>
                )}

                {tracking && (
                    <section className="mt-6 space-y-6 rounded-3xl border border-[#E8E5D9] bg-white p-6 shadow-sm sm:p-8">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E8E5D9] pb-5">
                            <div>
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAECDD] px-3 py-1 text-xs font-semibold text-[#254C38]">
                                    {tracking.carrier_name} · {tracking.service_type}
                                </span>
                                <h2 className="mt-2 font-mono text-2xl font-bold text-[#243B2D]">
                                    {tracking.tracking_number}
                                </h2>
                                {tracking.order_number && (
                                    <p className="mt-1 text-xs text-[#697467]">
                                        Order Reference: <strong className="font-mono text-[#243B2D]">{tracking.order_number}</strong>
                                        {tracking.customer_city ? ` · ${tracking.customer_city}, ${tracking.customer_state || ''}` : ''}
                                    </p>
                                )}
                            </div>
                            <div className="text-left sm:text-right">
                                <p className="text-xs text-[#697467]">Estimated Delivery</p>
                                <p className="mt-1 text-base font-bold text-[#254C38]">{tracking.expected_delivery}</p>
                                <p className="mt-1 text-xs text-[#697467]">
                                    {tracking.is_cod ? `COD: ${formatCurrency(tracking.cod_amount)}` : 'Prepaid'}
                                    {' · '}PIN {tracking.destination_pincode}
                                </p>
                            </div>
                        </div>

                        {isCancelledOrRto ? (
                            <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                                <XCircle size={20} className="shrink-0" />
                                <div>
                                    <p className="font-semibold capitalize">
                                        Shipment Status: {status.replaceAll('_', ' ')}
                                    </p>
                                    <p className="text-xs">Please check scan history below for details.</p>
                                </div>
                            </div>
                        ) : (
                            <div className="py-3">
                                <div className="grid grid-cols-5 gap-2">
                                    {STEPS.map((step, idx) => {
                                        const Icon = step.icon;
                                        const completed = idx <= currentStep;
                                        return (
                                            <div key={step.key} className="flex flex-col items-center text-center">
                                                <div
                                                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                                                        completed
                                                            ? 'border-[#254C38] bg-[#254C38] text-white'
                                                            : 'border-[#D8D8C9] bg-[#FAF9F4] text-[#899286]'
                                                    }`}
                                                >
                                                    <Icon size={17} />
                                                </div>
                                                <span
                                                    className={`mt-2 text-[11px] font-semibold ${
                                                        completed ? 'text-[#254C38]' : 'text-[#899286]'
                                                    }`}
                                                >
                                                    {step.label}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div>
                            <h3 className="font-lora text-lg font-medium text-[#254C38]">Scan history & milestones</h3>
                            {tracking.history?.length ? (
                                <div className="mt-4 space-y-4 border-l-2 border-[#254C38]/30 pl-5">
                                    {tracking.history.map((event, idx) => (
                                        <div key={idx} className="relative">
                                            <span className="absolute -left-[25px] top-1 flex h-3 w-3 items-center justify-center rounded-full bg-[#254C38]" />
                                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                                <p className="text-sm font-semibold text-[#243B2D]">{event.status}</p>
                                                <span className="text-xs text-[#697467]">{event.time}</span>
                                            </div>
                                            <p className="mt-0.5 text-xs text-[#536155]">{event.description}</p>
                                            {event.location && (
                                                <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#254C38]">
                                                    <CheckCircle2 size={12} /> {event.location}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="mt-3 text-xs text-[#697467]">No scan events recorded yet.</p>
                            )}
                        </div>
                    </section>
                )}
            </main>
        </FrontendLayout>
    );
}
