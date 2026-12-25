import { Head, Link } from '@inertiajs/react';
import { ArrowRight, PackageCheck } from 'lucide-react';
import AccountLayout from '@/layouts/frontend/AccountLayout';

export default function OrderList({ orders = [] }) {
    return (
        <AccountLayout active="orders" title="Your orders" description="View your purchases and follow their delivery here.">
            <Head title="Your orders" />
            {orders.length ? (
                <div className="space-y-3">
                    {orders.map((order) => (
                        <article key={order.id} className="rounded-2xl border border-[#E8E5D9] bg-white p-5">
                            <h2 className="font-semibold text-[#254C38]">Order {order.number}</h2>
                            <p className="mt-1 text-sm text-[#697467]">{order.status} · {order.created_at}</p>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="rounded-2xl border border-dashed border-[#D8D8C9] bg-white px-5 py-14 text-center">
                    <PackageCheck className="mx-auto text-[#9B7847]" size={30} />
                    <h2 className="mt-4 font-lora text-2xl font-medium text-[#254C38]">No orders yet</h2>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#697467]">Once you place an order, its items and delivery updates will appear here.</p>
                    <Link href={route('products.index')} className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#254C38] px-6 py-3 text-sm font-semibold text-white hover:bg-[#193827]">
                        Explore products <ArrowRight size={16} />
                    </Link>
                </div>
            )}
        </AccountLayout>
    );
}
