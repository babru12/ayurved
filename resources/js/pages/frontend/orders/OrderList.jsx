import { Head, Link } from '@inertiajs/react';
import { ArrowRight, PackageCheck, Truck } from 'lucide-react';
import AccountLayout from '@/layouts/frontend/AccountLayout';
import { formatCurrency } from '@/utils/currency';

const statusStyles = {
    pending: 'bg-amber-50 text-amber-800 border-amber-200',
    confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
    processing: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    shipped: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    in_transit: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    out_for_delivery: 'bg-teal-50 text-teal-800 border-teal-200',
    delivered: 'bg-green-100 text-green-900 border-green-300',
    rto_initiated: 'bg-orange-50 text-orange-800 border-orange-200',
    cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export default function OrderList({ orders = [] }) {
    return (
        <AccountLayout active="orders" title="Your orders" description="View your purchases and follow their Ekart delivery progress.">
            <Head title="Your orders" />
            {orders.length ? (
                <div className="space-y-4">
                    {orders.map((order) => (
                        <article key={order.id} className="rounded-2xl border border-[#E8E5D9] bg-white p-5 transition hover:border-[#B7C4B4]">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <h2 className="font-mono text-base font-bold text-[#254C38]">
                                            {order.order_number}
                                        </h2>
                                        <span
                                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                                                statusStyles[order.status] || 'bg-stone-100 text-stone-700 border-stone-200'
                                            }`}
                                        >
                                            {String(order.status || 'pending').replaceAll('_', ' ')}
                                        </span>
                                    </div>
                                    <p className="mt-1.5 text-xs text-[#697467]">
                                        Placed {order.created_at} · {order.items_count} {order.items_count === 1 ? 'item' : 'items'} ·{' '}
                                        <span className="uppercase">{order.payment_method}</span> ({order.payment_status})
                                    </p>
                                    {order.tracking_number && (
                                        <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#F6F5EF] px-2.5 py-1 text-xs font-medium text-[#254C38]">
                                            <Truck size={13} />
                                            <span>{order.carrier_name || 'Ekart Logistics'} · AWB:</span>
                                            <span className="font-mono font-bold">{order.tracking_number}</span>
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-col items-end gap-2">
                                    <p className="text-lg font-bold text-[#243B2D]">{formatCurrency(order.total_amount)}</p>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {order.tracking_number && (
                                            <Link
                                                href={route('track-order', { tracking_number: order.tracking_number })}
                                                className="inline-flex items-center gap-1 rounded-full border border-[#254C38] px-3.5 py-1.5 text-xs font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white"
                                            >
                                                Track parcel
                                            </Link>
                                        )}
                                        <Link
                                            href={route('account.orders.show', order.id)}
                                            className="inline-flex items-center gap-1 rounded-full bg-[#254C38] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#193827]"
                                        >
                                            Details <ArrowRight size={13} />
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="rounded-2xl border border-dashed border-[#D8D8C9] bg-white px-5 py-14 text-center">
                    <PackageCheck className="mx-auto text-[#9B7847]" size={30} />
                    <h2 className="mt-4 font-lora text-2xl font-medium text-[#254C38]">No orders yet</h2>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#697467]">
                        Once you place an order, its items and Ekart delivery updates will appear here.
                    </p>
                    <Link
                        href={route('products.index')}
                        className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#254C38] px-6 py-3 text-sm font-semibold text-white hover:bg-[#193827]"
                    >
                        Explore products <ArrowRight size={16} />
                    </Link>
                </div>
            )}
        </AccountLayout>
    );
}
