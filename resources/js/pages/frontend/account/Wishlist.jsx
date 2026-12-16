import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Heart, ShoppingBag, Star, Trash2 } from 'lucide-react';
import Breadcrumb from '@/components/common/Breadcrumb';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';
import useCart from '@/hooks/useCart';
import useWishlist from '@/hooks/useWishlist';
import { formatCurrency } from '@/utils/currency';

export default function Wishlist() {
    const { items, removeItem, clearWishlist, count } = useWishlist();
    const { addItem } = useCart();

    const handleMoveToCart = (product) => {
        addItem(product, 1);
        removeItem(product.id);
    };

    const handleMoveAllToCart = () => {
        items.forEach((product) => addItem(product, 1));
        clearWishlist();
    };

    return (
        <FrontendLayout>
            <Head title="Wishlist" />

            <main className="mx-auto min-h-[60vh] max-w-7xl px-5 py-10 lg:px-8 lg:py-14">
                <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Wishlist' }]} />

                <div className="mt-8 flex flex-col justify-between gap-6 border-b border-[#E8E5D9] pb-8 md:flex-row md:items-end">
                    <div>
                        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                            Saved rituals
                        </p>
                        <h1 className="font-lora text-4xl font-medium tracking-tight text-[#254C38] md:text-5xl">
                            Your wishlist
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-[#697467] md:text-base">
                            Keep track of the herbal essentials you love and move them to your bag whenever you are ready.
                        </p>
                    </div>

                    {items.length > 0 && (
                        <div className="flex flex-wrap items-center gap-4 text-sm">
                            <span className="text-[#697467]">
                                {count} {count === 1 ? 'saved item' : 'saved items'}
                            </span>
                            <button
                                type="button"
                                onClick={handleMoveAllToCart}
                                className="inline-flex items-center gap-2 rounded-full bg-[#254C38] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#193827]"
                            >
                                <ShoppingBag size={14} /> Move all to bag
                            </button>
                            <button
                                type="button"
                                onClick={clearWishlist}
                                className="font-semibold text-[#254C38] underline underline-offset-4 transition hover:text-[#A47C45]"
                            >
                                Clear all
                            </button>
                        </div>
                    )}
                </div>

                {items.length === 0 ? (
                    <div className="my-14 rounded-2xl border border-dashed border-[#D8D8C9] bg-white px-6 py-16 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F6F5EF] text-[#254C38]">
                            <Heart size={24} />
                        </div>
                        <h2 className="mt-5 font-lora text-2xl font-medium text-[#254C38]">
                            Your wishlist is empty
                        </h2>
                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#697467]">
                            Tap the heart icon on any product in our shop to save it here for later.
                        </p>
                        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                            <Link
                                href="/products"
                                className="inline-flex items-center gap-2 rounded-full bg-[#254C38] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#193827]"
                            >
                                Discover Products <ArrowRight size={16} />
                            </Link>
                            <Link
                                href="/cart"
                                className="inline-flex items-center gap-2 rounded-full border border-[#254C38] px-6 py-3.5 text-sm font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white"
                            >
                                Go to Bag
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="mt-8 grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                        {items.map((product) => (
                            <article
                                key={product.id}
                                className="group overflow-hidden rounded-2xl border border-[#E8E5D9] bg-white transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#243B2D]/5"
                            >
                                <div className="relative aspect-[4/3] overflow-hidden bg-[#F6F5EF]">
                                    {product.image ? (
                                        <img
                                            src={product.image}
                                            alt={product.name}
                                            loading="lazy"
                                            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                                        />
                                    ) : (
                                        <div className="h-full w-full" role="img" aria-label={`${product.name} image unavailable`} />
                                    )}

                                    {product.tag && (
                                        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[9px] font-semibold tracking-[0.12em] text-[#254C38] shadow-sm">
                                            {product.tag}
                                        </span>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => removeItem(product.id)}
                                        aria-label={`Remove ${product.name} from wishlist`}
                                        className="absolute right-3 top-3 rounded-full bg-white/95 p-2 text-[#254C38] shadow-sm transition hover:bg-red-50 hover:text-red-700"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>

                                <div className="p-3 sm:p-4">
                                    {product.category && (
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9B7847]">
                                            {product.category}
                                        </p>
                                    )}
                                    {product.rating && (
                                        <p className="mt-2 flex items-center gap-1 text-xs text-[#B58A51]">
                                            <Star size={12} fill="currentColor" />
                                            {product.rating}
                                        </p>
                                    )}
                                    <h2 className="mt-1 font-semibold leading-snug text-[#254C38]">
                                        {product.name}
                                    </h2>
                                    {product.subtitle && (
                                        <p className="mt-1 hidden min-h-10 text-xs leading-5 text-gray-500 sm:block">
                                            {product.subtitle}
                                        </p>
                                    )}
                                    <div className="mt-3 flex items-center gap-2">
                                        <span className="font-bold text-[#243B2D]">{formatCurrency(product.price)}</span>
                                        {product.oldPrice && (
                                            <span className="text-xs text-gray-400 line-through">
                                                {formatCurrency(product.oldPrice)}
                                            </span>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => handleMoveToCart(product)}
                                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#254C38] py-2.5 text-xs font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254C38]"
                                    >
                                        <ShoppingBag size={15} /> Move to Cart
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </main>
        </FrontendLayout>
    );
}
