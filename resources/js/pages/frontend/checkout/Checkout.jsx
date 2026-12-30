import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { Link, useForm, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    CreditCard,
    Loader2,
    Lock,
    MapPin,
    XCircle,
} from 'lucide-react';
import Breadcrumb from '@/components/common/Breadcrumb';
import Seo from '@/components/common/Seo';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';
import useCart from '@/hooks/useCart';
import { formatCurrency } from '@/utils/currency';

function generateIdempotencyKey() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `chk_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export default function Checkout({
    addresses = [],
    defaultAddress = null,
    summary,
    initialServiceability = null,
}) {
    const { auth, flash } = usePage().props;
    const user = auth?.user;
    const { items, coupon } = useCart();

    const initialAddress = defaultAddress || addresses[0] || null;

    const { data, setData, post, processing, errors } = useForm({
        idempotency_key: generateIdempotencyKey(),
        address_id: initialAddress?.id || '',
        save_address: !initialAddress,
        address_label: initialAddress?.label || 'Home',
        customer_name: initialAddress?.recipient_name || user?.name || '',
        customer_email: user?.email || '',
        customer_phone: initialAddress?.phone || '',
        shipping_address_line_1: initialAddress?.address_line_1 || '',
        shipping_address_line_2: initialAddress?.address_line_2 || '',
        shipping_city: initialAddress?.city || '',
        shipping_state: initialAddress?.state || '',
        shipping_pincode: initialAddress?.postal_code || '',
        shipping_country: initialAddress?.country || 'India',
        shipping_landmark: '',
        payment_method: 'online',
        order_notes: '',
    });

    const [serviceability, setServiceability] = useState(initialServiceability);
    const [checkingPin, setCheckingPin] = useState(false);
    const submitBtnRef = useRef(null);
    const [isSubmitVisible, setIsSubmitVisible] = useState(true);
    const [isBarExpanded, setIsBarExpanded] = useState(false);

    const itemCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const hasFormErrors = Object.keys(errors || {}).length > 0;

    const selectSavedAddress = (address) => {
        setData((prev) => ({
            ...prev,
            address_id: address.id,
            save_address: false,
            customer_name: address.recipient_name || prev.customer_name,
            customer_phone: address.phone || prev.customer_phone,
            shipping_address_line_1: address.address_line_1 || '',
            shipping_address_line_2: address.address_line_2 || '',
            shipping_city: address.city || '',
            shipping_state: address.state || '',
            shipping_pincode: address.postal_code || '',
            shipping_country: address.country || 'India',
        }));
        if (/^[1-9][0-9]{5}$/.test(String(address.postal_code || '').trim())) {
            verifyPincode(String(address.postal_code).trim());
        }
    };

    const useNewAddress = () => {
        setData((prev) => ({
            ...prev,
            address_id: '',
            save_address: true,
            shipping_address_line_1: '',
            shipping_address_line_2: '',
            shipping_city: '',
            shipping_state: '',
            shipping_pincode: '',
            shipping_landmark: '',
        }));
        setServiceability(null);
    };

    const verifyPincode = async (pinInput) => {
        const pin = String(pinInput ?? data.shipping_pincode ?? '').trim();
        if (!/^[1-9][0-9]{5}$/.test(pin)) {
            setServiceability({
                serviceable: false,
                pincode: pin,
                message: 'Please enter a valid 6-digit Indian PIN code.',
            });
            return;
        }

        setCheckingPin(true);
        try {
            const response = await axios.post(route('shipping.check-pincode'), {
                pincode: pin,
                is_cod: false,
                invoice_amount: summary?.total ?? 499,
                weight_grams: summary?.weight_grams ?? 500,
            });
            setServiceability(response.data);
            if (response.data?.serviceable) {
                setData((prev) => ({
                    ...prev,
                    shipping_city: prev.shipping_city || response.data.city || '',
                    shipping_state: prev.shipping_state || response.data.state || '',
                }));
            }
        } catch (err) {
            setServiceability({
                serviceable: false,
                pincode: pin,
                message: err?.response?.data?.message || 'Unable to verify PIN code.',
            });
        } finally {
            setCheckingPin(false);
        }
    };

    // Regenerate key when restored from browser back/forward cache so edited retries are treated as new submissions.
    useEffect(() => {
        const onPageShow = (event) => {
            if (event.persisted) {
                setData('idempotency_key', generateIdempotencyKey());
            }
        };
        window.addEventListener('pageshow', onPageShow);
        return () => window.removeEventListener('pageshow', onPageShow);
    }, []);

    useEffect(() => {
        if (!submitBtnRef.current) {
            setIsSubmitVisible(true);
            return undefined;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                const visible = entry.isIntersecting;
                setIsSubmitVisible(visible);
                if (visible) {
                    setIsBarExpanded(false);
                }
            },
            { threshold: 0.1 },
        );
        observer.observe(submitBtnRef.current);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!isBarExpanded) {
            return undefined;
        }
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                setIsBarExpanded(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isBarExpanded]);

    const submit = (event) => {
        event.preventDefault();
        post(route('checkout.store'));
    };

    const pinBlocked = Boolean(serviceability && !serviceability.serviceable);

    return (
        <FrontendLayout>
            <Seo title="Checkout" description="Complete your order securely at tijocity45." robots="noindex,nofollow" />

            <main className="mx-auto max-w-7xl px-5 py-10 pb-28 lg:px-8 lg:py-14 lg:pb-14">
                <Breadcrumb
                    items={[
                        { label: 'Home', href: '/' },
                        { label: 'Cart', href: '/cart' },
                        { label: 'Checkout' },
                    ]}
                />

                <div className="mt-8 border-b border-[#E8E5D9] pb-7">
                    <h1 className="font-lora text-4xl font-medium tracking-tight text-[#254C38]">
                        Secure checkout
                    </h1>
                    <p className="mt-2 text-sm text-[#697467]">
                        Confirm your delivery address, verify PIN code serviceability, and place your order.
                    </p>
                </div>

                {flash?.error && (
                    <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                        {flash.error}
                    </div>
                )}

                <form id="checkout-form" onSubmit={submit} className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
                    <div className="min-w-0 space-y-6 lg:col-span-8">
                        {addresses.length > 0 && (
                            <section className="min-w-0 rounded-2xl border border-[#E8E5D9] bg-white p-4 sm:p-6">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h2 className="font-lora text-xl font-medium text-[#254C38]">Saved delivery addresses</h2>
                                    <button
                                        type="button"
                                        onClick={useNewAddress}
                                        className="text-xs font-semibold text-[#254C38] underline underline-offset-4 hover:text-[#A47C45]"
                                    >
                                        + Use a new address
                                    </button>
                                </div>
                                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                    {addresses.map((address) => {
                                        const selected = Number(data.address_id) === Number(address.id);
                                        return (
                                            <button
                                                key={address.id}
                                                type="button"
                                                onClick={() => selectSavedAddress(address)}
                                                className={`rounded-xl border p-4 text-left transition ${
                                                    selected
                                                        ? 'border-[#254C38] bg-[#F6F5EF] ring-1 ring-[#254C38]'
                                                        : 'border-[#E8E5D9] hover:border-[#AAB6A4]'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-bold uppercase tracking-wider text-[#9B7847]">
                                                        {address.label}
                                                    </span>
                                                    {address.is_default && (
                                                        <span className="rounded-full bg-[#EAECDD] px-2 py-0.5 text-[10px] font-semibold text-[#254C38]">
                                                            Default
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-1.5 text-sm font-semibold text-[#243B2D]">{address.recipient_name}</p>
                                                <p className="mt-1 text-xs leading-5 text-[#697467]">
                                                    {address.address_line_1}, {address.city}, {address.state} - {address.postal_code}
                                                </p>
                                                <p className="mt-1 text-xs text-[#536155]">Ph: {address.phone}</p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        <section className="rounded-2xl border border-[#E8E5D9] bg-white p-6">
                            <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0EFE5] text-[#254C38]">
                                    <MapPin size={19} />
                                </span>
                                <div>
                                    <h2 className="font-lora text-xl font-medium text-[#254C38]">Delivery address & contact</h2>
                                    <p className="text-xs text-[#697467]">Used for courier dispatch and SMS/AWB tracking.</p>
                                </div>
                            </div>

                            <div className="mt-6 grid gap-4 sm:grid-cols-2">
                                <InputField
                                    id="customer_name"
                                    label="Full name"
                                    required
                                    value={data.customer_name}
                                    onChange={(v) => setData('customer_name', v)}
                                    error={errors.customer_name}
                                />
                                <InputField
                                    id="customer_phone"
                                    label="10-digit mobile number"
                                    required
                                    maxLength={10}
                                    placeholder="9876543210"
                                    value={data.customer_phone}
                                    onChange={(v) => setData('customer_phone', v.replace(/\D/g, '').slice(0, 10))}
                                    error={errors.customer_phone}
                                />
                                <div className="sm:col-span-2">
                                    <InputField
                                        id="customer_email"
                                        type="email"
                                        label="Email address"
                                        value={data.customer_email}
                                        onChange={(v) => setData('customer_email', v)}
                                        error={errors.customer_email}
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <InputField
                                        id="shipping_address_line_1"
                                        label="Street address / House / Flat no."
                                        required
                                        value={data.shipping_address_line_1}
                                        onChange={(v) => setData('shipping_address_line_1', v)}
                                        error={errors.shipping_address_line_1}
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <InputField
                                        id="shipping_address_line_2"
                                        label="Apartment / Locality (optional)"
                                        value={data.shipping_address_line_2}
                                        onChange={(v) => setData('shipping_address_line_2', v)}
                                        error={errors.shipping_address_line_2}
                                    />
                                </div>

                                <div className="min-w-0">
                                    <label htmlFor="shipping_pincode" className="block text-xs font-semibold uppercase tracking-wider text-[#536155]">
                                        PIN code <span className="text-red-600">*</span>
                                    </label>
                                    <div className="mt-1.5 flex min-w-0 gap-2">
                                        <input
                                            id="shipping_pincode"
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={6}
                                            required
                                            placeholder="e.g. 751001"
                                            value={data.shipping_pincode}
                                            onChange={(e) => {
                                                const nextPin = e.target.value.replace(/\D/g, '').slice(0, 6);
                                                setData('shipping_pincode', nextPin);
                                                if (nextPin.length === 6) {
                                                    verifyPincode(nextPin);
                                                } else {
                                                    setServiceability(null);
                                                }
                                            }}
                                            onBlur={() => {
                                                if (data.shipping_pincode.length === 6) {
                                                    verifyPincode(data.shipping_pincode);
                                                }
                                            }}
                                            className="min-w-0 flex-1 rounded-xl border border-[#D8D8C9] bg-white px-3.5 py-2.5 text-sm text-[#243B2D] outline-none focus:border-[#254C38]"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => verifyPincode(data.shipping_pincode)}
                                            disabled={checkingPin}
                                            className="shrink-0 rounded-xl border border-[#254C38] px-3.5 py-2 text-xs font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white disabled:opacity-50"
                                        >
                                            {checkingPin ? <Loader2 size={14} className="animate-spin" /> : 'Verify'}
                                        </button>
                                    </div>
                                    {errors.shipping_pincode && (
                                        <p className="mt-1 text-xs text-red-600">{errors.shipping_pincode}</p>
                                    )}
                                </div>

                                <InputField
                                    id="shipping_city"
                                    label="City / District"
                                    required
                                    value={data.shipping_city}
                                    onChange={(v) => setData('shipping_city', v)}
                                    error={errors.shipping_city}
                                />
                                <InputField
                                    id="shipping_state"
                                    label="State"
                                    required
                                    value={data.shipping_state}
                                    onChange={(v) => setData('shipping_state', v)}
                                    error={errors.shipping_state}
                                />
                                <InputField
                                    id="shipping_landmark"
                                    label="Landmark (optional)"
                                    value={data.shipping_landmark}
                                    onChange={(v) => setData('shipping_landmark', v)}
                                    error={errors.shipping_landmark}
                                />
                            </div>

                            {serviceability && (
                                <div
                                    role="status"
                                    className={`mt-5 flex items-start gap-2.5 rounded-xl px-4 py-3 text-xs leading-5 ${
                                        serviceability.serviceable
                                            ? 'border border-emerald-200 bg-emerald-50 text-emerald-900'
                                            : 'border border-red-200 bg-red-50 text-red-800'
                                    }`}
                                >
                                    {serviceability.serviceable ? (
                                        <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-700" />
                                    ) : (
                                        <XCircle size={17} className="mt-0.5 shrink-0 text-red-600" />
                                    )}
                                    <div>
                                        <p className="font-semibold">
                                            {serviceability.serviceable
                                                ? `Ekart Delivery Available (${serviceability.pincode})`
                                                : `Delivery Unavailable (${serviceability.pincode})`}
                                        </p>
                                        <p className="mt-0.5">{serviceability.message}</p>
                                    </div>
                                </div>
                            )}

                            {!data.address_id && (
                                <label className="mt-5 flex items-center gap-2 text-sm text-[#536155]">
                                    <input
                                        type="checkbox"
                                        checked={Boolean(data.save_address)}
                                        onChange={(e) => setData('save_address', e.target.checked)}
                                        className="rounded border-[#B7C4B4] text-[#254C38] focus:ring-[#254C38]"
                                    />
                                    Save this address to my address book
                                </label>
                            )}
                        </section>

                        <section className="min-w-0 rounded-2xl border border-[#E8E5D9] bg-white p-4 sm:p-6">
                            <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0EFE5] text-[#254C38]">
                                    <CreditCard size={19} />
                                </span>
                                <div>
                                    <h2 className="font-lora text-xl font-medium text-[#254C38]">Payment method</h2>
                                    <p className="text-xs text-[#697467]">Pay securely online using UPI, Cards, or NetBanking.</p>
                                </div>
                            </div>

                            <div className="mt-5 rounded-xl border border-[#254C38] bg-[#F6F5EF] p-4 ring-1 ring-[#254C38]">
                                <div className="flex items-center justify-between gap-4">
                                    <div>
                                        <p className="text-sm font-semibold text-[#254C38]">Online Payment (UPI / Card / NetBanking)</p>
                                        <p className="text-xs text-[#697467]">
                                            Encrypted checkout powered by Razorpay.
                                        </p>
                                    </div>
                                    <CreditCard size={20} className="shrink-0 text-[#254C38]" />
                                </div>
                            </div>
                            {errors.payment_method && (
                                <p className="mt-2 text-xs text-red-600">{errors.payment_method}</p>
                            )}

                            <div className="mt-5">
                                <label htmlFor="order_notes" className="block text-xs font-semibold uppercase tracking-wider text-[#536155]">
                                    Delivery instructions (optional)
                                </label>
                                <input
                                    id="order_notes"
                                    type="text"
                                    value={data.order_notes}
                                    onChange={(e) => setData('order_notes', e.target.value)}
                                    placeholder="e.g. Call before delivery or leave with security"
                                    className="mt-1.5 w-full rounded-xl border border-[#D8D8C9] bg-white px-3.5 py-2.5 text-sm text-[#243B2D] outline-none focus:border-[#254C38]"
                                />
                            </div>
                        </section>
                    </div>

                    <aside className="min-w-0 rounded-2xl border border-[#E8E5D9] bg-[#F0EFE5] p-5 sm:p-6 lg:col-span-4 lg:sticky lg:top-24">
                        <h2 className="font-lora text-2xl font-medium text-[#254C38]">Order summary</h2>
                        <div className="mt-5 max-h-72 space-y-3 overflow-y-auto border-b border-[#D8D8C9] pb-4">
                            {items.map((item) => (
                                <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                                    <div className="min-w-0">
                                        <p className="truncate font-medium text-[#243B2D]">{item.name}</p>
                                        <p className="text-xs text-[#697467]">
                                            Qty {item.quantity} × {formatCurrency(item.price)}
                                        </p>
                                    </div>
                                    <span className="shrink-0 font-semibold text-[#243B2D]">
                                        {formatCurrency(item.price * item.quantity)}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <dl className="mt-4 space-y-2.5 border-b border-[#D8D8C9] pb-4 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-[#697467]">Subtotal</dt>
                                <dd className="font-semibold text-[#243B2D]">{formatCurrency(summary?.subtotal ?? 0)}</dd>
                            </div>
                            {Number(summary?.discount ?? 0) > 0 && (
                                <div className="flex justify-between text-[#254C38]">
                                    <dt>Discount {coupon ? `(${coupon.code})` : ''}</dt>
                                    <dd className="font-semibold">-{formatCurrency(summary.discount)}</dd>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <dt className="text-[#697467]">Delivery fee</dt>
                                <dd className="font-semibold text-[#243B2D]">
                                    {Number(summary?.shipping ?? 0) === 0 ? 'Free' : formatCurrency(summary.shipping)}
                                </dd>
                            </div>
                        </dl>

                        <div className="mt-4 flex items-center justify-between">
                            <span className="font-lora text-lg font-medium text-[#254C38]">Total</span>
                            <span className="text-xl font-bold text-[#243B2D]">{formatCurrency(summary?.total ?? 0)}</span>
                        </div>

                        {errors.cart && <p className="mt-3 text-xs text-red-600">{errors.cart}</p>}

                        <button
                            ref={submitBtnRef}
                            type="submit"
                            disabled={processing || pinBlocked}
                            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#254C38] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#193827] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {processing ? <Loader2 size={16} className="animate-spin" /> : <Lock size={15} />}
                            {processing ? 'Placing order...' : 'Continue to Payment'}
                        </button>

                        <div className="mt-5 flex justify-end text-xs text-[#697467]">
                            <Link href={route('cart.index')} className="font-semibold text-[#254C38] underline">
                                Edit cart
                            </Link>
                        </div>
                    </aside>
                </form>
            </main>

            {!isSubmitVisible && typeof document !== 'undefined' && createPortal(
                <div
                    role="region"
                    aria-label="Quick payment bar"
                    className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8E5D9] bg-[#FAF9F4]/95 shadow-[0_-8px_24px_rgba(36,59,45,0.12)] backdrop-blur-md"
                >
                    {isBarExpanded && (
                        <div className="mx-auto max-h-[60vh] max-w-7xl space-y-4 overflow-y-auto border-b border-[#E8E5D9] px-4 py-4 text-sm sm:px-5 lg:px-8">
                            <div className="rounded-xl border border-[#E8E5D9] bg-white px-3.5 py-2.5 text-xs">
                                <p className="flex items-center gap-1.5 font-semibold text-[#254C38]">
                                    <MapPin size={13} className="shrink-0 text-[#9B7847]" />
                                    Delivering to
                                </p>
                                {data.shipping_address_line_1 || data.shipping_pincode ? (
                                    <p className="mt-1 leading-5 text-[#536155]">
                                        {[
                                            data.customer_name,
                                            data.shipping_address_line_1,
                                            [data.shipping_city, data.shipping_state].filter(Boolean).join(', '),
                                            data.shipping_pincode,
                                        ].filter(Boolean).join(' · ')}
                                    </p>
                                ) : (
                                    <p className="mt-1 text-[#697467]">Complete your delivery address above before continuing.</p>
                                )}
                                {serviceability && (
                                    <p className={`mt-1.5 font-medium ${serviceability.serviceable ? 'text-emerald-700' : 'text-red-700'}`}>
                                        {serviceability.serviceable
                                            ? `Delivery available (${serviceability.pincode})`
                                            : serviceability.message}
                                    </p>
                                )}
                            </div>

                            {items.length > 0 && (
                                <ul className="max-h-36 divide-y divide-[#E8E5D9] overflow-y-auto rounded-xl border border-[#E8E5D9] bg-white px-3.5">
                                    {items.map((item) => (
                                        <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                                            <div className="min-w-0">
                                                <p className="truncate font-semibold text-[#254C38]">{item.name}</p>
                                                <p className="text-[#697467]">Qty {item.quantity} × {formatCurrency(item.price)}</p>
                                            </div>
                                            <span className="shrink-0 font-semibold text-[#243B2D]">
                                                {formatCurrency(item.price * item.quantity)}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}

                            <dl className="space-y-2">
                                <div className="flex justify-between">
                                    <dt className="text-[#697467]">Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})</dt>
                                    <dd className="font-semibold text-[#243B2D]">{formatCurrency(summary?.subtotal ?? 0)}</dd>
                                </div>
                                {Number(summary?.discount ?? 0) > 0 && (
                                    <div className="flex justify-between text-[#254C38]">
                                        <dt>Discount {coupon ? `(${coupon.code})` : ''}</dt>
                                        <dd className="font-semibold">-{formatCurrency(summary.discount)}</dd>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <dt className="text-[#697467]">Delivery fee</dt>
                                    <dd className="font-semibold text-[#243B2D]">
                                        {Number(summary?.shipping ?? 0) === 0 ? 'Free' : formatCurrency(summary.shipping)}
                                    </dd>
                                </div>
                                <div className="flex justify-between border-t border-[#E8E5D9] pt-2 text-base font-bold text-[#254C38]">
                                    <dt>Total</dt>
                                    <dd>{formatCurrency(summary?.total ?? 0)}</dd>
                                </div>
                            </dl>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#697467]">
                                <span className="inline-flex items-center gap-1.5">
                                    <CreditCard size={13} className="text-[#254C38]" /> Online payment (UPI / Card / NetBanking)
                                </span>
                                <Link href={route('cart.index')} className="font-semibold text-[#254C38] underline underline-offset-4">
                                    Edit cart
                                </Link>
                            </div>
                        </div>
                    )}

                    <div className="mx-auto max-w-7xl px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5 lg:px-8">
                        {hasFormErrors && (
                            <p role="alert" className="mb-2 text-xs font-medium text-red-700">
                                Please check the highlighted fields above.
                            </p>
                        )}
                        <div className="flex items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={() => setIsBarExpanded((open) => !open)}
                                aria-expanded={isBarExpanded}
                                className="min-w-0 text-left"
                            >
                                <span className="flex items-baseline gap-1.5">
                                    <span className="text-base font-bold leading-tight text-[#243B2D]">
                                        {formatCurrency(summary?.total ?? 0)}
                                    </span>
                                    <span className="text-[11px] text-[#697467]">
                                        {itemCount} {itemCount === 1 ? 'item' : 'items'}
                                    </span>
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#254C38]">
                                    {isBarExpanded ? 'Hide details' : 'View breakdown'}
                                    {isBarExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                                </span>
                            </button>

                            <button
                                type="submit"
                                form="checkout-form"
                                disabled={processing || pinBlocked}
                                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#254C38] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#193827] disabled:cursor-not-allowed disabled:opacity-50 sm:px-6 sm:text-sm"
                            >
                                {processing ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
                                {processing ? 'Placing order...' : 'Continue to Payment'}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body,
            )}
        </FrontendLayout>
    );
}

function InputField({ id, label, type = 'text', required = false, value, onChange, error, ...rest }) {
    return (
        <div>
            <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-[#536155]">
                {label} {required && <span className="text-red-600">*</span>}
            </label>
            <input
                id={id}
                type={type}
                required={required}
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D8D8C9] bg-white px-3.5 py-2.5 text-sm text-[#243B2D] outline-none transition focus:border-[#254C38]"
                {...rest}
            />
            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
    );
}
