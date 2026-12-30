import { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { ArrowRight, Heart, Leaf, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, Truck } from 'lucide-react';
import Breadcrumb from '@/components/common/Breadcrumb';
import ConfirmModal from '@/components/common/ConfirmModal';
import Seo from '@/components/common/Seo';
import FloatingCheckoutBar from '@/components/frontend/FloatingCheckoutBar';
import ProductCard from '@/components/frontend/ProductCard';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';
import useCart from '@/hooks/useCart';
import useWishlist from '@/hooks/useWishlist';
import { formatCurrency } from '@/utils/currency';

export default function Cart({ relatedProducts = [] }) {
    const { shipping: shippingConfig } = usePage().props;
    const freeShippingThreshold = Number(shippingConfig?.free_shipping_threshold ?? 499);
    const shippingFee = Number(shippingConfig?.shipping_charge ?? 49);

    const { items, addItem, updateQuantity, removeItem, clearCart, quantityFor, setProductQuantity, count, subtotal, discount, coupon } = useCart();
    const { toggle: toggleWishlist, contains: inWishlist } = useWishlist();
    const [promoCode, setPromoCode] = useState('');
    const [promoMessage, setPromoMessage] = useState('');
    const [pendingRemove, setPendingRemove] = useState(null);
    const [confirmClear, setConfirmClear] = useState(false);

    const checkoutBtnRef = useRef(null);
    const [isCheckoutVisible, setIsCheckoutVisible] = useState(true);

    useEffect(() => {
        if (items.length === 0 || !checkoutBtnRef.current) {
            setIsCheckoutVisible(true);
            return undefined;
        }

        const observer = new IntersectionObserver(
            ([entry]) => setIsCheckoutVisible(entry.isIntersecting),
            { threshold: 0.1 },
        );
        observer.observe(checkoutBtnRef.current);
        return () => observer.disconnect();
    }, [items.length]);

    const shipping = items.length === 0 || (freeShippingThreshold > 0 && subtotal >= freeShippingThreshold) ? 0 : shippingFee;
    const total = Math.max(0, subtotal - discount + shipping);
    const remainingForFreeShipping = freeShippingThreshold > 0 ? Math.max(0, freeShippingThreshold - subtotal) : 0;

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

    const handleMoveToWishlist = (item) => {
        const product = { ...item, id: item.product_id };
        if (!inWishlist(product.id)) {
            toggleWishlist(product);
        }
        removeItem(item.id);
    };

    const confirmRemoveItem = () => {
        if (!pendingRemove) return;
        removeItem(pendingRemove.id);
        setPendingRemove(null);
    };

    const confirmClearCart = () => {
        clearCart();
        setConfirmClear(false);
    };

    return (
        <FrontendLayout>
            <Seo title="Your Cart" description="Review items in your shopping cart at tijocity45." robots="noindex,nofollow" />

            <main className={`mx-auto min-h-[60vh] max-w-7xl px-5 py-10 lg:px-8 lg:py-14 ${items.length > 0 ? 'pb-28 lg:pb-14' : ''}`}>
                <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Your Cart' }]} />

                <div className="mt-8 flex flex-col justify-between gap-6 border-b border-[#E8E5D9] pb-8 md:flex-row md:items-end">
                    <div>
                        <h1 className="font-lora text-4xl font-medium tracking-tight text-[#254C38] md:text-5xl">
                            Shopping cart
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-[#697467] md:text-base">
                            Review your chosen Ayurvedic essentials before proceeding to checkout.
                        </p>
                    </div>

                    {items.length > 0 && (
                        <div className="flex items-center gap-4 text-sm">
                            <span className="text-[#697467]">
                                {count} {count === 1 ? 'item' : 'items'}
                            </span>
                            <button
                                type="button"
                                onClick={() => setConfirmClear(true)}
                                className="font-semibold text-[#254C38] underline underline-offset-4 transition hover:text-red-700"
                            >
                                Clear cart
                            </button>
                        </div>
                    )}
                </div>

                {items.length === 0 ? (
                    <div className="my-14 rounded-2xl border border-dashed border-[#D8D8C9] bg-white px-6 py-16 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F6F5EF] text-[#254C38]">
                            <ShoppingBag size={24} />
                        </div>
                        <h2 className="mt-5 font-lora text-2xl font-medium text-[#254C38]">
                            Your cart is empty
                        </h2>
                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#697467]">
                            Explore our collection of herbal oils, botanical skincare, and daily nutrition rituals.
                        </p>
                        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                            <Link
                                href="/products"
                                className="inline-flex items-center gap-2 rounded-full bg-[#254C38] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#193827]"
                            >
                                Explore Products <ArrowRight size={16} />
                            </Link>
                            <Link
                                href="/account/wishlist"
                                className="inline-flex items-center gap-2 rounded-full border border-[#254C38] px-6 py-3.5 text-sm font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white"
                            >
                                View Wishlist
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
                        <section aria-label="Cart items" className="space-y-4 lg:col-span-8">
                            {items.map((item) => (
                                <article
                                    key={item.id}
                                    className="flex flex-col gap-4 rounded-2xl border border-[#E8E5D9] bg-white p-4 transition hover:shadow-md hover:shadow-[#243B2D]/5 sm:p-5"
                                >
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                                        <div className="h-28 w-full shrink-0 overflow-hidden rounded-xl bg-[#F6F5EF] sm:h-28 sm:w-28">
                                            {item.image ? (
                                                <img
                                                    src={item.image}
                                                    alt={item.name}
                                                    className="h-full w-full object-contain p-1.5"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center text-[#9B7847]">
                                                    <Leaf size={22} />
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                            <div className="min-w-0">
                                                {item.category && (
                                                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9B7847]">
                                                        {item.category}
                                                    </p>
                                                )}
                                                <h2 className="mt-1 font-lora text-lg font-medium text-[#254C38]">
                                                    {item.name}
                                                </h2>
                                                {item.subtitle && (
                                                    <p className="mt-0.5 text-xs text-[#697467]">{item.subtitle}</p>
                                                )}
                                                <div className="mt-2 flex items-center gap-2">
                                                    <span className="text-sm font-bold text-[#243B2D]">
                                                        {formatCurrency(item.price)}
                                                    </span>
                                                    {item.oldPrice && (
                                                        <span className="text-xs text-gray-400 line-through">
                                                            {formatCurrency(item.oldPrice)}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-4 sm:flex-col sm:items-end">
                                                <div className="flex items-center rounded-xl border border-[#E8E5D9] bg-[#FAF9F4]">
                                                    <button
                                                        type="button"
                                                        onClick={() => (
                                                            item.quantity <= 1
                                                                ? setPendingRemove(item)
                                                                : updateQuantity(item.id, item.quantity - 1)
                                                        )}
                                                        aria-label={`Decrease quantity of ${item.name}`}
                                                        className="rounded-l-xl p-2.5 text-[#254C38] transition hover:bg-[#EAECDD]"
                                                    >
                                                        <Minus size={14} />
                                                    </button>
                                                    <span className="min-w-[2.25rem] text-center text-sm font-semibold text-[#243B2D]">
                                                        {item.quantity}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                                        aria-label={`Increase quantity of ${item.name}`}
                                                        className="rounded-r-xl p-2.5 text-[#254C38] transition hover:bg-[#EAECDD]"
                                                    >
                                                        <Plus size={14} />
                                                    </button>
                                                </div>

                                                <p className="text-base font-bold text-[#243B2D]">
                                                    {formatCurrency(item.price * item.quantity)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-5 border-t border-[#E8E5D9] pt-3 text-xs font-medium text-[#697467]">
                                        <button
                                            type="button"
                                            onClick={() => handleMoveToWishlist(item)}
                                            className="inline-flex items-center gap-1.5 transition hover:text-[#254C38]"
                                        >
                                            <Heart size={14} /> Save to wishlist
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPendingRemove(item)}
                                            className="inline-flex items-center gap-1.5 transition hover:text-red-700"
                                        >
                                            <Trash2 size={14} /> Remove
                                        </button>
                                    </div>
                                </article>
                            ))}

                            <div className="hidden flex-wrap items-center justify-between gap-4 pt-2 sm:flex">
                                <Link
                                    href="/products"
                                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#254C38] transition hover:text-[#A47C45]"
                                >
                                    Continue shopping <ArrowRight size={15} />
                                </Link>
                                <p className="text-xs text-[#697467]">Have a coupon? Apply it to see your updated total.</p>
                            </div>
                        </section>

                        <aside aria-label="Order summary" className="rounded-2xl border border-[#E8E5D9] bg-[#F0EFE5] p-6 lg:col-span-4 lg:sticky lg:top-24">
                            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                                Order summary
                            </p>
                            <h2 className="mt-2 font-lora text-2xl font-medium text-[#254C38]">
                                Cart totals
                            </h2>

                            {freeShippingThreshold > 0 && (
                                <div className="mt-5 rounded-xl border border-[#E8E5D9] bg-white/80 px-4 py-3 text-xs leading-5 text-[#536155]">
                                    {remainingForFreeShipping === 0 ? (
                                        <span className="font-medium text-[#254C38]">
                                            You have unlocked complimentary delivery.
                                        </span>
                                    ) : (
                                        <span>
                                            Add <strong className="text-[#254C38]">{formatCurrency(remainingForFreeShipping)}</strong> more for complimentary delivery.
                                        </span>
                                    )}
                                </div>
                            )}

                            <dl className="mt-6 space-y-3 border-b border-[#D8D8C9] pb-5 text-sm">
                                <div className="flex items-center justify-between">
                                    <dt className="text-[#697467]">Subtotal</dt>
                                    <dd className="font-semibold text-[#243B2D]">{formatCurrency(subtotal)}</dd>
                                </div>
                                {coupon && discount > 0 && (
                                    <div className="flex items-center justify-between text-[#254C38]">
                                        <dt>Discount ({coupon.code})</dt>
                                        <dd className="font-semibold">-{formatCurrency(discount)}</dd>
                                    </div>
                                )}
                                <div className="flex items-center justify-between">
                                    <dt className="text-[#697467]">Shipping</dt>
                                    <dd className="font-semibold text-[#243B2D]">
                                        {shipping === 0 ? 'Free' : formatCurrency(shipping)}
                                    </dd>
                                </div>
                            </dl>

                            <div className="mt-5 flex items-center justify-between">
                                <span className="font-lora text-lg font-medium text-[#254C38]">Estimated total</span>
                                <span className="text-xl font-bold text-[#243B2D]">{formatCurrency(total)}</span>
                            </div>

                            <form onSubmit={handleApplyPromo} className="mt-6">
                                <label htmlFor="promo-code" className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#697467]">
                                    Promo code
                                </label>
                                <div className="mt-2 flex gap-2">
                                    <input
                                        id="promo-code"
                                        type="text"
                                        value={promoCode}
                                        onChange={(event) => setPromoCode(event.target.value)}
                                        placeholder="Enter coupon code"
                                        className="min-w-0 flex-1 rounded-xl border border-[#D8D8C9] bg-white px-3.5 py-2.5 text-sm text-[#243B2D] outline-none transition focus:border-[#254C38]"
                                    />
                                    {coupon ? (
                                        <button
                                            type="button"
                                            onClick={() => { setPromoMessage(''); router.delete('/cart/coupon', { preserveScroll: true }); }}
                                            className="rounded-xl border border-[#254C38] px-4 py-2.5 text-xs font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white"
                                        >
                                            Remove
                                        </button>
                                    ) : (
                                        <button
                                            type="submit"
                                            className="rounded-xl border border-[#254C38] px-4 py-2.5 text-xs font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white"
                                        >
                                            Apply
                                        </button>
                                    )}
                                </div>
                                {promoMessage && (
                                    <p className="mt-2 text-xs text-[#536155]">{promoMessage}</p>
                                )}
                            </form>

                            <Link
                                ref={checkoutBtnRef}
                                href={route('checkout.index')}
                                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#254C38] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#193827]"
                            >
                                Proceed to Checkout <ArrowRight size={16} />
                            </Link>

                            <ul className="mt-6 space-y-2.5 border-t border-[#D8D8C9] pt-5 text-xs text-[#697467]">
                                <li className="flex items-center gap-2.5">
                                    <Leaf size={15} className="shrink-0 text-[#A47C45]" />
                                    Small-batch botanical formulations
                                </li>
                                <li className="flex items-center gap-2.5">
                                    <ShieldCheck size={15} className="shrink-0 text-[#A47C45]" />
                                    Authentic Ayurvedic ingredients
                                </li>
                                <li className="flex items-center gap-2.5">
                                    <Truck size={15} className="shrink-0 text-[#A47C45]" />
                                    {freeShippingThreshold > 0
                                        ? `Free delivery on orders above ${formatCurrency(freeShippingThreshold)}`
                                        : `Flat ${formatCurrency(shippingFee)} standard delivery`}
                                </li>
                            </ul>
                        </aside>
                    </div>
                )}

                {relatedProducts.length > 0 && (
                    <section aria-labelledby="related-products-heading" className="mt-14 border-t border-[#E8E5D9] pt-10">
                        <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                            <div>
                                {items.length === 0 && (
                                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#A47C45]">
                                        Popular picks
                                    </p>
                                )}
                                <h2 id="related-products-heading" className="font-lora text-2xl font-medium text-[#254C38] sm:text-3xl">
                                    {items.length > 0 ? 'Related products' : 'Explore our essentials'}
                                </h2>
                            </div>
                            <Link href={route('products.index')} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#254C38] transition hover:text-[#A47C45]">
                                View all <ArrowRight size={15} />
                            </Link>
                        </div>

                        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4 lg:gap-6">
                            {relatedProducts.map((product) => (
                                <ProductCard
                                    key={product.id}
                                    product={product}
                                    onAdd={addItem}
                                    quantity={quantityFor(product.id)}
                                    onQuantityChange={setProductQuantity}
                                    onToggleWishlist={toggleWishlist}
                                    isWishlisted={inWishlist(product.id)}
                                />
                            ))}
                        </div>
                    </section>
                )}
            </main>

            <FloatingCheckoutBar visible={!isCheckoutVisible} inputId="cart-floating-promo" />

            <ConfirmModal
                show={Boolean(pendingRemove)}
                title="Remove item from cart?"
                description={pendingRemove ? `Remove "${pendingRemove.name}" from your shopping cart?` : ''}
                confirmLabel="Remove item"
                cancelLabel="Keep item"
                onClose={() => setPendingRemove(null)}
                onConfirm={confirmRemoveItem}
            />

            <ConfirmModal
                show={confirmClear}
                title="Clear your cart?"
                description={`Remove all ${count} ${count === 1 ? 'item' : 'items'} from your shopping cart?`}
                confirmLabel="Clear cart"
                cancelLabel="Keep items"
                onClose={() => setConfirmClear(false)}
                onConfirm={confirmClearCart}
            />
        </FrontendLayout>
    );
}
