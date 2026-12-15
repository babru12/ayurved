import { Link } from '@inertiajs/react';
import { ShoppingBag, Star } from 'lucide-react';
import { formatCurrency } from '@/utils/currency';

export default function ProductCard({ product }) {
    if (!product) return null;

    return (
        <article className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <Link href={`/products/${product.slug ?? product.id}`} className="block bg-[#F6F5EF]">
                {product.image ? <img src={product.image} alt={product.name} className="h-56 w-full object-cover" /> : <div className="h-56" aria-label="Product image unavailable" />}
            </Link>
            <div className="p-4">
                {product.rating && <p className="mb-2 flex items-center gap-1 text-xs text-[#B58A51]"><Star size={12} fill="currentColor" />{product.rating}</p>}
                <Link href={`/products/${product.slug ?? product.id}`} className="font-semibold text-[#254C38]">{product.name}</Link>
                <p className="mt-2 font-bold">{formatCurrency(product.price)}</p>
                <button type="button" className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-[#254C38] py-2.5 text-xs font-semibold text-[#254C38] hover:bg-[#254C38] hover:text-white"><ShoppingBag size={15} />Add to Cart</button>
            </div>
        </article>
    );
}
