import { useEffect, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Check, CreditCard, MapPin, ShieldCheck } from 'lucide-react';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';
import useCart from '@/hooks/useCart';
import { formatCurrency } from '@/utils/currency';

export default function Checkout({ addresses = [], defaultAddressId = null, razorpayKeyConfigured = false, razorpayPayment = null }) {
    const { items, subtotal, discount } = useCart();
    const shipping = subtotal >= 499 ? 0 : 49;
    const total = Math.max(0, subtotal - discount + shipping);
    const { data, setData, post, processing, errors } = useForm({ address_id: defaultAddressId ? String(defaultAddressId) : '' });
    const [scriptReady, setScriptReady] = useState(typeof window !== 'undefined' && Boolean(window.Razorpay));
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (window.Razorpay) {
            setScriptReady(true);
            return;
        }
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        script.onload = () => setScriptReady(true);
        script.onerror = () => setMessage('Could not load Razorpay Checkout. Check your connection and try again.');
        document.body.appendChild(script);
        return () => { script.onload = null; script.onerror = null; };
    }, []);

    const openGateway = (payment) => {
        if (!payment || !window.Razorpay) {
            setMessage('Razorpay Checkout is not ready yet. Please try again.');
            return;
        }
        const gateway = new window.Razorpay({
            key: payment.key,
            amount: payment.amount,
            currency: payment.currency,
            name: payment.name,
            description: payment.description,
            order_id: payment.order_id,
            prefill: {
                name: payment.customer_name,
                email: payment.customer_email,
                contact: payment.customer_phone,
            },
            theme: { color: '#254C38' },
            handler: (response) => {
                setMessage('Verifying your payment…');
                router.post(route('checkout.payment.verify'), {
                    local_order_id: payment.local_order_id,
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                }, {
                    preserveScroll: true,
                    onError: (verificationErrors) => setMessage(verificationErrors.payment || 'We could not verify this payment. Please contact customer care.'),
                });
            },
            modal: { ondismiss: () => setMessage('Payment was not completed. Your cart is still saved; you can try again.') },
        });
        gateway.on('payment.failed', (event) => setMessage(event?.error?.description || 'Payment failed. Please try another payment method.'));
        gateway.open();
    };

    const submit = (event) => {
        event.preventDefault();
        setMessage('');
        post(route('checkout.payment.order'), {
            preserveScroll: true,
            onSuccess: (page) => openGateway(page.props.razorpayPayment),
            onError: (formErrors) => setMessage(formErrors.payment || formErrors.address_id || 'Please check the selected delivery address.'),
        });
    };

    return (
        <FrontendLayout>
            <Head title="Checkout" />
            <main className="mx-auto min-h-[60vh] max-w-6xl px-5 py-10 lg:px-8 lg:py-14">
                <Link href={route('cart.index')} className="inline-flex items-center gap-2 text-sm font-semibold text-[#254C38] hover:text-[#9B7847]"><ArrowLeft size={16} /> Back to cart</Link>
                <div className="mt-5 border-b border-[#E8E5D9] pb-7">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9B7847]">Secure checkout</p>
                    <h1 className="mt-2 font-lora text-4xl font-medium text-[#254C38]">Complete your order</h1>
                </div>

                <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
                    <form onSubmit={submit} className="space-y-6">
                        <section className="rounded-2xl border border-[#E8E5D9] bg-white p-5 sm:p-6">
                            <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EAECDD] text-[#254C38]"><MapPin size={18} /></span><div><h2 className="font-lora text-xl font-medium text-[#254C38]">Delivery address</h2><p className="text-xs text-[#697467]">Choose where you want your order delivered.</p></div></div>
                            {addresses.length ? <div className="mt-5 space-y-3">{addresses.map((address) => <label key={address.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${String(data.address_id) === String(address.id) ? 'border-[#254C38] bg-[#F7F7F1]' : 'border-[#E8E5D9] hover:border-[#A9B29E]'}`}>
                                <input type="radio" name="address_id" value={address.id} checked={String(data.address_id) === String(address.id)} onChange={(event) => setData('address_id', event.target.value)} className="mt-1 accent-[#254C38]" />
                                <span className="min-w-0 flex-1"><span className="flex items-center gap-2 font-semibold text-[#254C38]">{address.label}{address.is_default && <span className="rounded-full bg-[#EAECDD] px-2 py-0.5 text-[10px] uppercase tracking-wide">Default</span>}</span><span className="mt-1 block text-sm text-[#243B2D]">{address.recipient_name} · {address.phone}</span><span className="mt-1 block text-sm leading-5 text-[#697467]">{address.address_line_1}{address.address_line_2 ? `, ${address.address_line_2}` : ''}, {address.city}, {address.state} {address.postal_code}, {address.country}</span></span>
                                {String(data.address_id) === String(address.id) && <Check className="mt-1 h-4 w-4 shrink-0 text-[#254C38]" />}
                            </label>)}</div> : <div className="mt-5 rounded-xl border border-dashed border-[#D8D8C9] p-5 text-sm text-[#697467]">You need a saved delivery address before checkout. <Link href={route('account.addresses.index')} className="font-semibold text-[#254C38] underline">Add an address</Link></div>}
                            {errors.address_id && <p className="mt-2 text-sm text-red-700">{errors.address_id}</p>}
                        </section>

                        <section className="rounded-2xl border border-[#E8E5D9] bg-white p-5 sm:p-6">
                            <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EAECDD] text-[#254C38]"><CreditCard size={18} /></span><div><h2 className="font-lora text-xl font-medium text-[#254C38]">Payment</h2><p className="text-xs text-[#697467]">Pay securely with Razorpay.</p></div></div>
                            <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#E8E5D9] bg-[#FAF9F4] p-4"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#254C38]"><ShieldCheck size={19} /></span><div><p className="text-sm font-semibold text-[#254C38]">Cards, UPI, netbanking and more</p><p className="mt-0.5 text-xs text-[#697467]">Your card details are handled by Razorpay.</p></div></div>
                            {!razorpayKeyConfigured && <p className="mt-3 text-sm text-red-700">Razorpay is not configured yet. Add the payment keys in the server environment.</p>}
                        </section>
                        {(message || errors.payment) && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{message || errors.payment}</p>}
                        <button type="submit" disabled={processing || !scriptReady || !addresses.length || !razorpayKeyConfigured} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#254C38] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#193827] disabled:cursor-not-allowed disabled:opacity-50">
                            {processing ? 'Preparing secure payment…' : `Pay ${formatCurrency(total)} securely`}
                        </button>
                    </form>

                    <aside className="h-fit rounded-2xl border border-[#E8E5D9] bg-[#F0EFE5] p-6 lg:sticky lg:top-24">
                        <h2 className="font-lora text-2xl font-medium text-[#254C38]">Order summary</h2>
                        <div className="mt-5 space-y-4 border-b border-[#D8D8C9] pb-5">{items.map((item) => <div key={item.id} className="flex justify-between gap-4 text-sm"><span className="text-[#536155]">{item.name} <span className="text-xs">× {item.quantity}</span></span><span className="shrink-0 font-semibold text-[#243B2D]">{formatCurrency(item.price * item.quantity)}</span></div>)}</div>
                        <dl className="mt-5 space-y-3 text-sm"><SummaryRow label="Subtotal" value={formatCurrency(subtotal)} />{discount > 0 && <SummaryRow label="Coupon discount" value={`−${formatCurrency(discount)}`} />}{<SummaryRow label="Shipping" value={shipping ? formatCurrency(shipping) : 'Free'} />}</dl>
                        <div className="mt-5 flex items-center justify-between border-t border-[#D8D8C9] pt-5"><span className="font-lora text-lg font-medium text-[#254C38]">Total</span><span className="text-xl font-bold text-[#243B2D]">{formatCurrency(total)}</span></div>
                        <p className="mt-4 text-xs leading-5 text-[#697467]">Order and payment details are confirmed only after Razorpay verifies the payment.</p>
                    </aside>
                </div>
            </main>
        </FrontendLayout>
    );
}

function SummaryRow({ label, value }) {
    return <div className="flex items-center justify-between"><dt className="text-[#697467]">{label}</dt><dd className="font-semibold text-[#243B2D]">{value}</dd></div>;
}
