import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, router, usePage } from '@inertiajs/react';
import { ArrowRight, ChevronDown, ChevronUp, ShoppingBag } from 'lucide-react';
import useCart from '@/hooks/useCart';
import { formatCurrency } from '@/utils/currency';

export default function FloatingCheckoutBar({
    visible = true,
    showItems = false,
    showCartLink = false,
    inputId = 'floating-promo-code',
}) {
    const { shipping: shippingConfig } = usePage().props;
    const freeShippingThreshold = Number(shippingConfig?.free_shipping_threshold ?? 499);
    const shippingFee = Number(shippingConfig?.shipping_charge ?? 49);

    const { items, count, subtotal, discount, coupon } = useCart();
    const [expanded, setExpanded] = useState(false);
    const [promoCode, setPromoCode] = useState('');
    const [promoMessage, setPromoMessage] = useState('');

    const shipping = items.length === 0 || (freeShippingThreshold > 0 && subtotal >= freeShippingThreshold) ? 0 : shippingFee;
    const total = Math.max(0, subtotal - discount + shipping);
    const remainingForFreeShipping = freeShippingThreshold > 0 ? Math.max(0, freeShippingThreshold - subtotal) : 0;

    useEffect(() => {
        if (!visible || items.length === 0) {
            setExpanded(false);
        }
    }, [visible, items.length]);

    useEffect(() => {
        if (!expanded) {
            return undefined;
        }
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                setExpanded(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [expanded]);

    const handleApplyPromo = (event) => {
        event.preventDefault();
        if (!promoCode.trim()) return;
        setPromoMessage('');
        router.post('/cart/coupon', { code: promoCode }, {
            preserveScroll: true,
            onSuccess: () => setPromoMessage('Coupon applied to your cart.'),
            onError: (errors) => setPromoMessage(errors.code || 'We could not apply that coupon.'),
        });
    };

    if (!visible || items.length === 0 || typeof document === 'undefined') {
        return null;
    }

    return createPortal(
        <div
            role="region"
            aria-label="Quick checkout bar"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8E5D9] bg-[#FAF9F4]/95 shadow-[0_-8px_24px_rgba(36,59,45,0.12)] backdrop-blur-md"
        >
            {expanded && (
                <div className="mx-auto max-h-[60vh] max-w-7xl space-y-4 overflow-y-auto border-b border-[#E8E5D9] px-4 py-4 text-sm sm:px-5 lg:px-8">
                    {freeShippingThreshold > 0 && (
                        <p className="rounded-xl border border-[#E8E5D9] bg-white px-3.5 py-2 text-xs text-[#536155]">
                            {remainingForFreeShipping === 0
                                ? 'You have unlocked complimentary delivery.'
                                : `Add ${formatCurrency(remainingForFreeShipping)} more for complimentary delivery.`}
                        </p>
                    )}

                    {showItems && (
                        <ul className="max-h-36 divide-y divide-[#E8E5D9] overflow-y-auto rounded-xl border border-[#E8E5D9] bg-white px-3.5">
                            {items.map((item) => (
                                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                                    <div className="flex min-w-0 items-center gap-2.5">
                                        {item.image && (
                                            <img
                                                src={item.image}
                                                alt=""
                                                className="h-9 w-9 shrink-0 rounded-lg bg-[#F6F5EF] object-contain p-0.5"
                                            />
                                        )}
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold text-[#254C38]">{item.name}</p>
                                            <p className="text-[#697467]">Qty {item.quantity}</p>
                                        </div>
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
                            <dt className="text-[#697467]">Subtotal ({count} {count === 1 ? 'item' : 'items'})</dt>
                            <dd className="font-semibold text-[#243B2D]">{formatCurrency(subtotal)}</dd>
                        </div>
                        {coupon && discount > 0 && (
                            <div className="flex justify-between text-[#254C38]">
                                <dt>Discount ({coupon.code})</dt>
                                <dd className="font-semibold">-{formatCurrency(discount)}</dd>
                            </div>
                        )}
                        <div className="flex justify-between">
                            <dt className="text-[#697467]">Shipping</dt>
                            <dd className="font-semibold text-[#243B2D]">
                                {shipping === 0 ? 'Free' : formatCurrency(shipping)}
                            </dd>
                        </div>
                        <div className="flex justify-between border-t border-[#E8E5D9] pt-2 text-base font-bold text-[#254C38]">
                            <dt>Total</dt>
                            <dd>{formatCurrency(total)}</dd>
                        </div>
                    </dl>

                    <form onSubmit={handleApplyPromo} className="flex min-w-0 gap-2">
                        <label htmlFor={inputId} className="sr-only">Promo code</label>
                        <input
                            id={inputId}
                            type="text"
                            value={promoCode}
                            onChange={(event) => setPromoCode(event.target.value)}
                            placeholder="Enter coupon code"
                            className="min-w-0 flex-1 rounded-xl border border-[#D8D8C9] bg-white px-3.5 py-2 text-sm text-[#243B2D] outline-none focus:border-[#254C38]"
                        />
                        {coupon ? (
                            <button
                                type="button"
                                onClick={() => { setPromoMessage(''); router.delete('/cart/coupon', { preserveScroll: true }); }}
                                className="shrink-0 rounded-xl border border-[#254C38] px-3.5 py-2 text-xs font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white"
                            >
                                Remove
                            </button>
                        ) : (
                            <button
                                type="submit"
                                className="shrink-0 rounded-xl border border-[#254C38] px-3.5 py-2 text-xs font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white"
                            >
                                Apply
                            </button>
                        )}
                    </form>
                    {promoMessage && <p className="text-xs text-[#536155]">{promoMessage}</p>}

                    {showCartLink && (
                        <Link
                            href={route('cart.index')}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#254C38] underline underline-offset-4 hover:text-[#8B6838]"
                        >
                            <ShoppingBag size={13} /> View full cart
                        </Link>
                    )}
                </div>
            )}

            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5 lg:px-8">
                <button
                    type="button"
                    onClick={() => setExpanded((open) => !open)}
                    aria-expanded={expanded}
                    className="min-w-0 text-left"
                >
                    <span className="flex items-baseline gap-2">
                        <span className="text-base font-bold leading-tight text-[#243B2D]">
                            {formatCurrency(total)}
                        </span>
                        <span className="text-xs text-[#697467]">
                            {count} {count === 1 ? 'item' : 'items'}
                        </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#254C38]">
                        {expanded ? 'Hide details' : 'View breakdown'}
                        {expanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                </button>

                <Link
                    href={route('checkout.index')}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#254C38] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#193827]"
                >
                    Checkout <ArrowRight size={15} />
                </Link>
            </div>
        </div>,
        document.body,
    );
}
