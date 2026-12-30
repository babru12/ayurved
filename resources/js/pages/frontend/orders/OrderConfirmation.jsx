import { Link } from '@inertiajs/react';
import Seo from '@/components/common/Seo';
import { AlertCircle, ArrowRight, CheckCircle2, MapPin, PackageCheck, Truck } from 'lucide-react';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';
import { formatCurrency } from '@/utils/currency';

export default function OrderConfirmation({ order }) {
    const shipment = order?.shipment;
    const paymentState = order?.payment_state;
    const needsReview = Boolean(paymentState?.captured_after_cancel);
    const isRefunded = order.payment_status === 'refunded';

    return (
        <FrontendLayout>
            <Seo title={`Order ${order.order_number}`} description="Order confirmation details on tijocity45." robots="noindex,nofollow" />

            <main className="mx-auto max-w-4xl px-5 py-12 lg:px-8">
                <div className="rounded-3xl border border-[#E8E5D9] bg-white p-7 text-center shadow-sm sm:p-10">
                    <div
                        className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
                            needsReview
                                ? 'bg-amber-50 text-amber-700'
                                : isRefunded
                                    ? 'bg-sky-50 text-sky-700'
                                    : 'bg-emerald-50 text-emerald-700'
                        }`}
                    >
                        {needsReview || isRefunded ? <AlertCircle size={36} /> : <CheckCircle2 size={36} />}
                    </div>
                    <p className="mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                        {needsReview ? 'Payment Under Review' : isRefunded ? 'Payment Refunded' : 'Order Confirmed'}
                    </p>
                    <h1 className="mt-2 font-lora text-3xl font-medium text-[#254C38] sm:text-4xl">
                        {needsReview
                            ? 'We received your payment'
                            : isRefunded
                                ? 'Your refund has been processed'
                                : 'Thank you for your order'}
                    </h1>
                    <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#697467]">
                        {needsReview || isRefunded ? (
                            paymentState?.message
                        ) : (
                            <>
                                Order <strong className="font-mono text-[#243B2D]">{order.order_number}</strong> has been received and queued for Ekart Logistics dispatch.
                            </>
                        )}
                    </p>

                    <div className="mt-7 grid gap-4 rounded-2xl bg-[#F6F5EF] p-5 text-left text-sm sm:grid-cols-4">
                        <div>
                            <p className="text-xs text-[#697467]">Order Reference</p>
                            <p className="mt-1 font-mono font-semibold text-[#243B2D]">{order.order_number}</p>
                        </div>
                        <div>
                            <p className="text-xs text-[#697467]">Placed On</p>
                            <p className="mt-1 font-medium text-[#243B2D]">{order.created_at}</p>
                        </div>
                        <div>
                            <p className="text-xs text-[#697467]">Payment</p>
                            <p className="mt-1 font-medium uppercase text-[#243B2D]">
                                {order.payment_method} · {order.payment_status}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-[#697467]">Total Amount</p>
                            <p className="mt-1 font-bold text-[#254C38]">{formatCurrency(order.total_amount)}</p>
                        </div>
                    </div>
                </div>

                <div className="mt-6 rounded-3xl border border-[#E8E5D9] bg-white p-6 sm:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E5D9] pb-4">
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0EFE5] text-[#254C38]">
                                <Truck size={20} />
                            </span>
                            <div>
                                <h2 className="font-lora text-xl font-medium text-[#254C38]">Shipment & Delivery</h2>
                                <p className="text-xs text-[#697467]">
                                    {shipment ? `${shipment.carrier_name} (${shipment.service_type})` : 'Preparing for carrier pickup'}
                                </p>
                            </div>
                        </div>

                        {shipment?.tracking_number && (
                            <Link
                                href={route('track-order', { tracking_number: shipment.tracking_number })}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#254C38] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#193827]"
                            >
                                Live Tracking <ArrowRight size={14} />
                            </Link>
                        )}
                    </div>

                    <div className="mt-5 grid gap-4 rounded-2xl bg-[#F6F5EF] p-4 text-sm sm:grid-cols-2">
                        <div>
                            <p className="text-xs text-[#697467]">Ekart AWB / Tracking Number</p>
                            {shipment?.tracking_number ? (
                                <p className="mt-1 font-mono text-base font-bold text-[#254C38]">{shipment.tracking_number}</p>
                            ) : (
                                <p className="mt-1 text-xs italic text-[#697467]">
                                    AWB assignment pending admin dispatch
                                </p>
                            )}
                        </div>
                        <div>
                            <p className="text-xs text-[#697467]">Estimated Delivery</p>
                            <p className="mt-1 font-semibold text-[#243B2D]">
                                {shipment?.expected_delivery || '2-4 business days'}
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 flex items-start gap-2.5 text-sm text-[#536155]">
                        <MapPin size={17} className="mt-0.5 shrink-0 text-[#9B7847]" />
                        <div>
                            <p className="font-semibold text-[#243B2D]">
                                {order.customer_name} · {order.customer_phone}
                            </p>
                            <p className="mt-0.5">
                                {order.shipping_address_line_1}
                                {order.shipping_address_line_2 ? `, ${order.shipping_address_line_2}` : ''}, {order.shipping_city},{' '}
                                {order.shipping_state} - <strong>{order.shipping_pincode}</strong>
                            </p>
                        </div>
                    </div>
                </div>

                <div className="mt-6 rounded-3xl border border-[#E8E5D9] bg-white p-6 sm:p-8">
                    <h2 className="font-lora text-xl font-medium text-[#254C38]">Ordered items</h2>
                    <div className="mt-4 divide-y divide-[#E8E5D9]">
                        {order.items.map((item) => (
                            <div key={item.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                                <div>
                                    <p className="font-medium text-[#243B2D]">{item.product_name}</p>
                                    <p className="text-xs text-[#697467]">
                                        Qty {item.quantity} × {formatCurrency(item.unit_price)}
                                    </p>
                                </div>
                                <span className="font-semibold text-[#243B2D]">{formatCurrency(item.total_price)}</span>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E5D9] pt-5">
                        <Link
                            href={route('account.orders.show', order.id)}
                            className="inline-flex items-center gap-2 rounded-full border border-[#254C38] px-5 py-2.5 text-sm font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white"
                        >
                            <PackageCheck size={16} /> View Order Details
                        </Link>
                        <Link
                            href={route('products.index')}
                            className="inline-flex items-center gap-2 rounded-full bg-[#254C38] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193827]"
                        >
                            Continue Shopping <ArrowRight size={16} />
                        </Link>
                    </div>
                </div>
            </main>
        </FrontendLayout>
    );
}
