import { Minus, Plus, ShoppingBag } from 'lucide-react';

export default function CartQuantityControl({
    productName,
    quantity = 0,
    stock,
    onAdd,
    onChange,
    className = '',
}) {
    if (quantity > 0) {
        return (
            <div className={`mt-3.5 flex h-10 w-full items-center justify-between rounded-xl border border-[#254C38] bg-white ${className}`}>
                <button
                    type="button"
                    onClick={() => onChange?.(quantity - 1)}
                    aria-label={`Decrease ${productName} quantity`}
                    className="flex h-full items-center justify-center rounded-l-xl px-2.5 text-[#254C38] transition hover:bg-[#EAECDD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254C38]"
                >
                    <Minus size={15} />
                </button>
                <span aria-live="polite" aria-label={`${quantity} in cart`} className="min-w-8 text-center text-sm font-semibold text-[#243B2D]">
                    {quantity}
                </span>
                <button
                    type="button"
                    onClick={() => onChange?.(quantity + 1)}
                    disabled={Number.isFinite(Number(stock)) && quantity >= Number(stock)}
                    aria-label={`Increase ${productName} quantity`}
                    className="flex h-full items-center justify-center rounded-r-xl px-2.5 text-[#254C38] transition hover:bg-[#EAECDD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254C38] disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <Plus size={15} />
                </button>
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={onAdd}
            disabled={Number.isFinite(Number(stock)) && Number(stock) <= 0}
            className={`mt-3.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#254C38] text-xs font-semibold text-[#254C38] transition hover:bg-[#254C38] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254C38] disabled:cursor-not-allowed disabled:border-gray-300 disabled:bg-gray-100 disabled:text-gray-500 ${className}`}
        >
            <ShoppingBag size={15} /> {Number(stock) === 0 ? 'Out of Stock' : 'Add to Cart'}
        </button>
    );
}
