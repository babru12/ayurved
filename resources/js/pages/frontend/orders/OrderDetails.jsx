import { Link, router, usePage } from '@inertiajs/react';
import Seo from '@/components/common/Seo';
import { AlertCircle, ArrowLeft, ArrowRight, CreditCard, MapPin, Truck, XCircle } from 'lucide-react';
import AccountLayout from '@/layouts/frontend/AccountLayout';
import { formatCurrency } from '@/utils/currency';

export default function OrderDetails({ order }) {
    const { flash } = usePage().props;
    const shipment = order?.shipment;
    const paymentState = order?.payment_state;

    const cancelOrder = () => {
        if (window.confirm(`Cancel order ${order.order_number}?`)) {
            router.post(route('account.orders.cancel', order.id), {}, { preserveScroll: true });
        }
    };

    return (
        <AccountLayout
            active="orders"
            title={`Order ${order.order_number}`}
            description={`Placed on ${order.created_at}`}
        >
            <Seo title={`Order ${order.order_number}`} description="Order details on tijocity45." robots="noindex,nofollow" />

            {flash?.success && (
                <p role="status" className="mb-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    {flash.success}
                </p>
            )}
            {flash?.error && (
                <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                    {flash.error}
                </p>
            )}

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <Link
                    href={route('account.orders')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#536155] hover:text-[#254C38]"
                >
                    <ArrowLeft size={15} /> Back to orders
                </Link>

                {order.can_cancel && (
                    <button
                        type="button"
                        onClick={cancelOrder}
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                    >
                        <XCircle size={14} /> Cancel Order
                    </button>
                )}
            </div>

            <div className="space-y-5">
                {order.payment_method === 'online'
                    && paymentState?.message
                    && (paymentState.status === 'failed'
                        || paymentState.status === 'authorized'
                        || paymentState.status === 'pending'
                        || paymentState.status === 'refunded'
                        || paymentState.captured_after_cancel) && (
                    <section
                        role={paymentState.status === 'failed' ? 'alert' : 'status'}
                        className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-sm ${
                            paymentState.status === 'failed'
                                ? 'border-red-200 bg-red-50 text-red-800'
                                : paymentState.status === 'refunded'
                                    ? 'border-sky-200 bg-sky-50 text-sky-900'
                                    : 'border-amber-200 bg-amber-50 text-amber-900'
                        }`}
                    >
                        <div className="flex items-start gap-2.5">
                            <AlertCircle size={17} className="mt-0.5 shrink-0" />
                            <span>{paymentState.message}</span>
                        </div>
                        {paymentState.can_retry && (
                            <Link
                                href={route('checkout.payment', order.id)}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#254C38] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#193827]"
                            >
                                <CreditCard size={14} /> Retry Payment
                            </Link>
                        )}
                    </section>
                )}

                {shipment?.tracking_number && (
                    <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#254C38] text-white">
                                    <Truck size={19} />
                                </span>
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
                                        {shipment.carrier_name} ({shipment.service_type})
                                    </p>
                                    <p className="mt-0.5 text-sm text-[#243B2D]">
                                        AWB: <strong className="font-mono">{shipment.tracking_number}</strong> · Status:{' '}
                                        <strong className="capitalize">{String(shipment.status).replaceAll('_', ' ')}</strong>
                                    </p>
                                </div>
                            </div>

                            <Link
                                href={route('track-order', { tracking_number: shipment.tracking_number })}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#254C38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#193827]"
                            >
                                Live Tracking <ArrowRight size={14} />
                            </Link>
                        </div>

                        {shipment.tracking_history?.length > 0 && (
                            <div className="mt-4 space-y-2.5 border-l-2 border-[#254C38]/30 pl-4">
                                {shipment.tracking_history.slice(0, 4).map((event, idx) => (
                                    <div key={idx} className="text-xs">
                                        <p className="font-semibold text-[#243B2D]">
                                            {event.status} <span className="font-normal text-[#697467]">· {event.time}</span>
                                        </p>
                                        <p className="text-[#536155]">{event.description}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                <section className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#E8E5D9] bg-white p-5">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9B7847]">
                            <MapPin size={14} />
                            <span>Shipping Address</span>
                        </div>
                        <p className="mt-3 text-sm font-semibold text-[#243B2D]">{order.customer_name}</p>
                        <p className="mt-1 text-sm leading-6 text-[#697467]">
                            {order.shipping_address_line_1}
                            {order.shipping_address_line_2 ? `, ${order.shipping_address_line_2}` : ''}
                            <br />
                            {order.shipping_city}, {order.shipping_state} - <strong>{order.shipping_pincode}</strong>
                            <br />
                            Phone: {order.customer_phone}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E8E5D9] bg-white p-5 text-sm">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#9B7847]">Order & Payment</p>
                        <dl className="mt-3 space-y-2">
                            <div className="flex justify-between">
                                <dt className="text-[#697467]">Order Status</dt>
                                <dd className="font-semibold capitalize text-[#254C38]">
                                    {String(order.order_status).replaceAll('_', ' ')}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-[#697467]">Payment Method</dt>
                                <dd className="font-medium uppercase text-[#243B2D]">{order.payment_method}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-[#697467]">Payment Status</dt>
                                <dd className="font-medium capitalize text-[#243B2D]">{order.payment_status}</dd>
                            </div>
                            {order.payment_reference && (
                                <div className="flex justify-between">
                                    <dt className="text-[#697467]">Reference</dt>
                                    <dd className="font-mono text-xs text-[#243B2D]">{order.payment_reference}</dd>
                                </div>
                            )}
                        </dl>
                    </div>
                </section>

                <section className="rounded-2xl border border-[#E8E5D9] bg-white p-5">
                    <h2 className="font-lora text-lg font-medium text-[#254C38]">Items in this order</h2>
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

                    <dl className="mt-4 space-y-2 border-t border-[#E8E5D9] pt-4 text-sm">
                        <div className="flex justify-between">
                            <dt className="text-[#697467]">Subtotal</dt>
                            <dd className="font-medium text-[#243B2D]">{formatCurrency(order.subtotal)}</dd>
                        </div>
                        {order.discount_amount > 0 && (
                            <div className="flex justify-between text-[#254C38]">
                                <dt>Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</dt>
                                <dd className="font-medium">-{formatCurrency(order.discount_amount)}</dd>
                            </div>
                        )}
                        <div className="flex justify-between">
                            <dt className="text-[#697467]">Delivery Fee</dt>
                            <dd className="font-medium text-[#243B2D]">
                                {order.shipping_charges === 0 ? 'Free' : formatCurrency(order.shipping_charges)}
                            </dd>
                        </div>
                        <div className="flex justify-between border-t border-[#E8E5D9] pt-2 text-base font-bold text-[#254C38]">
                            <dt>Total</dt>
                            <dd>{formatCurrency(order.total_amount)}</dd>
                        </div>
                    </dl>
                </section>
            </div>
        </AccountLayout>
    );
}
