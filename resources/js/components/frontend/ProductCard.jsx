import { Heart, ShoppingBag, Star } from 'lucide-react';
import { formatCurrency } from '@/utils/currency';

export default function ProductCard({ product, onAdd, onToggleWishlist, isWishlisted = false }) {
    if (!product) return null;

    return (
        <article className="group overflow-hidden rounded-2xl border border-[#E8E5D9] bg-white transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#243B2D]/5">
            <div className="relative aspect-[4/3] overflow-hidden bg-[#F6F5EF]">
                {product.image ? (
                    <img src={product.image} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                ) : (
                    <div className="h-full w-full" role="img" aria-label={`${product.name} image unavailable`} />
                )}
                {product.tag && <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[9px] font-semibold tracking-[0.12em] text-[#254C38] shadow-sm">{product.tag}</span>}
                {onToggleWishlist && (
                    <button
                        type="button"
                        onClick={() => onToggleWishlist(product)}
                        aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
                        aria-pressed={isWishlisted}
                        className={`absolute right-3 top-3 rounded-full p-2 shadow-sm transition ${isWishlisted ? 'bg-[#254C38] text-white' : 'bg-white/95 text-[#254C38] hover:bg-[#EAECDD]'}`}
                    >
                        <Heart size={15} fill={isWishlisted ? 'currentColor' : 'none'} />
                    </button>
                )}
            </div>
            <div className="p-3 sm:p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9B7847]">{product.category}</p>
                {product.rating && <p className="mt-2 flex items-center gap-1 text-xs text-[#B58A51]"><Star size={12} fill="currentColor" />{product.rating}</p>}
                <h2 className="mt-1 font-semibold leading-snug text-[#254C38]">
                    {product.name}
                    {product.netQuantity && (
                        <span className="ml-1.5 text-xs font-normal text-[#697467]">
                            ({product.netQuantity} {product.unit})
                        </span>
                    )}
                </h2>
                <p className="mt-1 hidden min-h-10 text-xs leading-5 text-gray-500 sm:block">{product.subtitle}</p>
                <div className="mt-3 flex items-center gap-2">
                    <span className="font-bold text-[#243B2D]">{formatCurrency(product.price)}</span>
                    {product.oldPrice && <span className="text-xs text-gray-400 line-through">{formatCurrency(product.oldPrice)}</span>}
                </div>
                <button
                    type="button"
                    onClick={() => onAdd?.(product)}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#254C38] py-2.5 text-xs font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254C38]"
                >
                    <ShoppingBag size={15} /> Add to Cart
                </button>
            </div>
        </article>
    );
}
