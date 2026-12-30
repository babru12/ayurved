import { Heart, Star } from 'lucide-react';
import { Link } from '@inertiajs/react';
import CartQuantityControl from '@/components/frontend/CartQuantityControl';
import { formatCurrency } from '@/utils/currency';

export default function ProductCard({ product, onAdd, quantity = 0, onQuantityChange, onToggleWishlist, isWishlisted = false }) {
    if (!product) return null;

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E8E5D9] bg-white transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#243B2D]/5">
            <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-[#F6F5EF]">
                <Link href={route('products.show', product.slug)} aria-label={`View ${product.name}`} className="absolute inset-0 block">
                    {product.image ? (
                        <img src={product.image} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                    ) : (
                        <div className="h-full w-full" role="img" aria-label={`${product.name} image unavailable`} />
                    )}
                </Link>
                {product.tag && <span className="absolute left-2.5 top-2.5 max-w-[calc(100%-3.5rem)] truncate rounded-full bg-white/95 px-2.5 py-1 text-[9px] font-semibold tracking-[0.12em] text-[#254C38] shadow-sm">{product.tag}</span>}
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
            <div className="flex flex-1 flex-col p-3 sm:p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9B7847]">{product.category}</p>
                {product.rating && <p className="mt-2 flex items-center gap-1 text-xs text-[#B58A51]"><Star size={12} fill="currentColor" />{product.rating}</p>}
                <h2 className="mt-1 line-clamp-2 min-h-[2.75rem] font-semibold leading-snug text-[#254C38]">
                    <Link href={route('products.show', product.slug)} className="hover:underline">{product.name}</Link>
                    {product.netQuantity && (
                        <span className="ml-1.5 text-xs font-normal text-[#697467]">
                            ({product.netQuantity} {product.unit})
                        </span>
                    )}
                </h2>
                <p className="mt-1 hidden min-h-10 line-clamp-2 text-xs leading-5 text-gray-500 sm:block">{product.subtitle}</p>
                <div className="mt-auto pt-3">
                    <div className="flex items-center gap-2">
                        <span className="font-bold text-[#243B2D]">{formatCurrency(product.price)}</span>
                        {product.oldPrice && <span className="text-xs text-gray-400 line-through">{formatCurrency(product.oldPrice)}</span>}
                    </div>
                    <CartQuantityControl
                        productName={product.name}
                        quantity={quantity}
                        stock={product.stock}
                        onAdd={() => onAdd?.(product)}
                        onChange={(nextQuantity) => onQuantityChange?.(product.id, nextQuantity)}
                    />
                </div>
            </div>
        </article>
    );
}
