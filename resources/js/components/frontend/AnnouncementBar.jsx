import { usePage } from '@inertiajs/react';
import { formatCurrency } from '@/utils/currency';

export default function AnnouncementBar({ children }) {
    const shipping = usePage().props?.shipping;
    const threshold = Number(shipping?.free_shipping_threshold ?? 499);
    const fee = Number(shipping?.shipping_charge ?? 49);

    const text = children || (
        threshold > 0
            ? `FREE DELIVERY ON ORDERS ABOVE ${formatCurrency(threshold)}`
            : `STANDARD DELIVERY AT ${formatCurrency(fee)} ACROSS INDIA`
    );

    return (
        <div className="bg-[#254C38] px-3 py-2 text-center text-[11px] leading-snug tracking-wider text-white sm:px-4 sm:text-xs">
            {text}
        </div>
    );
}
