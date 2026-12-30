import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { router } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, CreditCard, Loader2, Lock, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import Seo from '@/components/common/Seo';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';
import { formatCurrency } from '@/utils/currency';

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

function classifyRazorpayError(err = {}) {
    const code = String(err.code || '').toUpperCase();
    const reason = String(err.reason || '').toLowerCase();
    const description = String(err.description || '').trim();
    const haystack = `${reason} ${description}`.toLowerCase();

    if (haystack.includes('insufficient')) {
        return 'Insufficient balance in your account or card. Please try another payment method.';
    }
    if (
        haystack.includes('cancelled')
        || haystack.includes('canceled')
        || haystack.includes('user_dropped')
        || haystack.includes('dropped')
        || haystack.includes('dismissed')
        || reason === 'payment_cancelled'
    ) {
        return 'Payment was cancelled before completion. No money was charged — click Pay to retry or cancel your order.';
    }
    if (
        haystack.includes('otp')
        || haystack.includes('authentication_failed')
        || haystack.includes('authentication')
        || haystack.includes('3d secure')
        || haystack.includes('pin')
    ) {
        return 'Bank authentication (OTP / 3D Secure / PIN) failed or timed out. Please retry payment.';
    }
    if (haystack.includes('upi') || haystack.includes('vpa') || haystack.includes('collect')) {
        return 'UPI payment was declined or timed out before approval. Please retry and approve the request in your UPI app.';
    }
    if (haystack.includes('expired') || haystack.includes('invalid card') || haystack.includes('cvv')) {
        return 'Your card details are invalid or the card has expired. Please check your details and try again.';
    }
    if (
        haystack.includes('declined')
        || haystack.includes('do not honor')
        || haystack.includes('risk')
        || haystack.includes('limit exceeded')
        || reason === 'payment_declined'
        || reason === 'card_declined'
    ) {
        return 'Your card or bank declined this transaction. Please check with your bank or try another payment method (e.g. UPI).';
    }
    if (haystack.includes('timed out') || haystack.includes('timeout') || reason === 'payment_timed_out') {
        return 'Payment timed out before confirmation. If money was debited, click "Check payment status" before retrying.';
    }
    if (code === 'GATEWAY_ERROR' || code === 'SERVER_ERROR' || haystack.includes('bank') || haystack.includes('network')) {
        return 'The bank or payment network is temporarily unavailable. Please wait a moment and try again.';
    }

    return description || 'Payment could not be completed. Please retry or choose another payment method.';
}

function loadRazorpayScript() {
    return new Promise((resolve, reject) => {
        if (window.Razorpay) {
            resolve();
            return;
        }

        const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_SRC}"]`);
        if (existing) {
            existing.addEventListener('load', () => resolve(), { once: true });
            existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay Checkout.')), { once: true });
            return;
        }

        const script = document.createElement('script');
        script.src = RAZORPAY_SCRIPT_SRC;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load Razorpay Checkout. Check your connection or ad blocker.'));
        document.body.appendChild(script);
    });
}

export default function Payment({ order, razorpayKeyId, paymentState = null }) {
    const initialError = paymentState?.status === 'failed' ? paymentState.message : '';
    const initialNotice = paymentState?.status === 'authorized' ? paymentState.message : '';

    const [loading, setLoading] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [checkingStatus, setCheckingStatus] = useState(false);
    const [isAuthorized, setIsAuthorized] = useState(paymentState?.status === 'authorized');
    const [error, setError] = useState(initialError);
    const [notice, setNotice] = useState(initialNotice);
    const paymentFailedRef = useRef(false);
    const paymentSucceededRef = useRef(false);

    const checkPaymentStatus = useCallback(async ({ silent = false } = {}) => {
        if (!silent) {
            setCheckingStatus(true);
        }

        try {
            const { data } = await axios.get(route('api.razorpay.payment-status', order.id));
            if (data?.payment_status === 'paid' && data?.redirect_url) {
                router.visit(data.redirect_url);
                return true;
            }

            if (data?.state?.status === 'authorized') {
                setIsAuthorized(true);
                setError('');
                setNotice(data.state.message);
                return false;
            }

            if (data?.state?.status === 'failed') {
                setIsAuthorized(false);
                if (!silent || !paymentFailedRef.current) {
                    setNotice('');
                    setError(data.state.message);
                }
                return false;
            }

            if (!silent && data?.state?.message) {
                setNotice(data.state.message);
            }
        } catch {
            if (!silent) {
                setError('Unable to check payment status right now. Please try again in a moment.');
            }
        } finally {
            if (!silent) {
                setCheckingStatus(false);
            }
        }

        return false;
    }, [order.id]);

    useEffect(() => {
        loadRazorpayScript().catch(() => {});
    }, []);

    // Poll briefly when payment is authorized or awaiting webhook capture.
    useEffect(() => {
        if (!isAuthorized) {
            return undefined;
        }

        let attempts = 0;
        const timer = window.setInterval(async () => {
            attempts += 1;
            const resolved = await checkPaymentStatus({ silent: true });
            if (resolved || attempts >= 10) {
                window.clearInterval(timer);
            }
        }, 4000);

        return () => window.clearInterval(timer);
    }, [isAuthorized, checkPaymentStatus]);

    const handlePayNow = async () => {
        setError('');
        setNotice('');

        if (!razorpayKeyId) {
            setError('Online payment is temporarily unavailable. Please try again later or contact support.');
            return;
        }

        setLoading(true);
        paymentFailedRef.current = false;
        paymentSucceededRef.current = false;

        try {
            await loadRazorpayScript();
            if (!window.Razorpay) {
                throw new Error('Razorpay Checkout failed to initialize.');
            }

            const { data } = await axios.post(route('api.razorpay.create-order'), {
                order_id: order.id,
            });

            const options = {
                key: razorpayKeyId,
                amount: data.amount,
                currency: data.currency,
                name: import.meta.env.VITE_APP_NAME || 'tijocity45',
                description: `Order ${order.order_number}`,
                order_id: data.order_id,
                prefill: {
                    name: order.customer_name || '',
                    email: order.customer_email || '',
                    contact: order.customer_phone || '',
                },
                notes: {
                    order_number: order.order_number,
                },
                theme: {
                    color: '#254C38',
                },
                handler: async (response) => {
                    paymentSucceededRef.current = true;
                    setVerifying(true);
                    setError('');
                    setNotice('');

                    try {
                        const verifyRes = await axios.post(route('api.razorpay.verify-payment'), {
                            order_id: order.id,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                        });

                        if (verifyRes.data?.verified && verifyRes.data?.redirect_url) {
                            router.visit(verifyRes.data.redirect_url);
                            return;
                        }

                        setError(verifyRes.data?.message || 'Payment verification failed. Please contact support.');
                    } catch (err) {
                        const recovered = await checkPaymentStatus({ silent: true });
                        if (!recovered) {
                            setError(
                                err?.response?.data?.message
                                    || 'Could not verify your payment signature. If money was debited, click "Check payment status" or contact support.'
                            );
                        }
                    } finally {
                        setVerifying(false);
                        setLoading(false);
                    }
                },
                modal: {
                    ondismiss: () => {
                        if (paymentSucceededRef.current) {
                            return;
                        }

                        setLoading(false);
                        if (!paymentFailedRef.current) {
                            setNotice(
                                'Payment was cancelled before completion. No money was charged — click Pay to retry or cancel your order.'
                            );
                        }
                        // Sync in case the webhook captured payment just as the user dropped off.
                        checkPaymentStatus({ silent: true });
                    },
                },
            };

            const rzp = new window.Razorpay(options);
            rzp.on('payment.failed', (response) => {
                paymentFailedRef.current = true;
                setLoading(false);
                setNotice('');
                setError(classifyRazorpayError(response?.error));
            });
            rzp.open();
        } catch (err) {
            setLoading(false);
            setError(
                err?.response?.data?.message
                    || err?.message
                    || 'Unable to initiate payment. Please try again.'
            );
        }
    };

    const handleCancelOrder = () => {
        setCancelling(true);
        setError('');
        setNotice('');
        router.post(
            route('checkout.payment.confirm', order.id),
            { action: 'fail' },
            {
                onFinish: () => setCancelling(false),
            }
        );
    };

    const busy = loading || verifying || cancelling || checkingStatus;

    return (
        <FrontendLayout>
            <Seo title={`Payment - ${order.order_number}`} description="Complete your payment securely on tijocity45." robots="noindex,nofollow" />

            <main className="mx-auto max-w-xl px-5 py-14 lg:px-8">
                <div className="rounded-3xl border border-[#E8E5D9] bg-white p-7 shadow-sm sm:p-9">
                    <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0EFE5] text-[#254C38]">
                            <CreditCard size={22} />
                        </span>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A47C45]">
                                Razorpay Checkout
                            </p>
                            <h1 className="font-lora text-2xl font-medium text-[#254C38]">
                                Complete your payment
                            </h1>
                        </div>
                    </div>

                    <dl className="mt-6 space-y-2.5 rounded-2xl bg-[#F6F5EF] p-5 text-sm">
                        <div className="flex justify-between">
                            <dt className="text-[#697467]">Order Number</dt>
                            <dd className="font-mono font-semibold text-[#243B2D]">{order.order_number}</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-[#697467]">Recipient</dt>
                            <dd className="font-medium text-[#243B2D]">{order.customer_name}</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-[#697467]">Delivery PIN</dt>
                            <dd className="font-mono text-[#243B2D]">{order.shipping_pincode}</dd>
                        </div>
                        <div className="flex justify-between border-t border-[#E8E5D9] pt-2.5 text-base">
                            <dt className="font-semibold text-[#254C38]">Amount Payable</dt>
                            <dd className="font-bold text-[#254C38]">{formatCurrency(order.total_amount)}</dd>
                        </div>
                    </dl>

                    {error && (
                        <div
                            role="alert"
                            className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-800"
                        >
                            <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-600" />
                            <span>{error}</span>
                        </div>
                    )}

                    {notice && !error && (
                        <div
                            role="status"
                            className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"
                        >
                            <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-600" />
                            <span>{notice}</span>
                        </div>
                    )}

                    <div className="mt-6 space-y-3">
                        <button
                            type="button"
                            disabled={busy}
                            onClick={handlePayNow}
                            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#254C38] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#193827] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading || verifying ? (
                                <Loader2 size={17} className="animate-spin" />
                            ) : (
                                <CheckCircle2 size={17} />
                            )}
                            {verifying
                                ? 'Verifying Payment...'
                                : loading
                                    ? 'Opening Razorpay...'
                                    : error
                                        ? `Retry Payment (${formatCurrency(order.total_amount)})`
                                        : `Pay ${formatCurrency(order.total_amount)} with Razorpay`}
                        </button>
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => checkPaymentStatus({ silent: false })}
                            className="flex w-full items-center justify-center gap-2 rounded-full border border-[#D8D8C9] bg-[#F6F5EF] px-6 py-2.5 text-xs font-semibold text-[#254C38] transition hover:bg-[#ECEAE0] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <RefreshCw size={14} className={checkingStatus ? 'animate-spin' : ''} />
                            {checkingStatus ? 'Checking status...' : 'Already paid? Check payment status'}
                        </button>
                        <button
                            type="button"
                            disabled={busy}
                            onClick={handleCancelOrder}
                            className="flex w-full items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50 px-6 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {cancelling ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                            {cancelling ? 'Cancelling...' : 'Cancel Order'}
                        </button>
                    </div>

                    <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-[#697467]">
                        <Lock size={13} className="text-[#A47C45]" />
                        <ShieldCheck size={14} className="text-[#A47C45]" />
                        Payments are encrypted and securely processed by Razorpay.
                    </p>
                </div>
            </main>
        </FrontendLayout>
    );
}
