import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, MapPin, PackageCheck, ShoppingBag, UserRound } from 'lucide-react';
import AccountLayout from '@/layouts/frontend/AccountLayout';

export default function Overview({ addressCount = 0 }) {
    const { auth, cart } = usePage().props;
    const user = auth?.user;
    const shortcuts = [
        { title: 'Profile details', description: 'Review and update your contact information.', href: 'account.profile', icon: UserRound },
        { title: 'Saved addresses', description: `${addressCount} ${addressCount === 1 ? 'address' : 'addresses'} saved to your account.`, href: 'account.addresses.index', icon: MapPin },
        { title: 'Your orders', description: 'Check the status of your purchases.', href: 'account.orders', icon: PackageCheck },
        { title: 'Shopping cart', description: `${cart?.count || 0} items in your cart.`, href: 'cart.index', icon: ShoppingBag },
    ];

    return (
        <AccountLayout active="overview" title="Welcome back" description={`Hello ${user?.name || 'there'}, here is your account at a glance.`}>
            <Head title="My Account" />

            <div className="grid gap-4 sm:grid-cols-2">
                {shortcuts.map(({ title, description, href, icon: Icon }) => (
                    <Link key={title} href={route(href)} className="group rounded-2xl border border-[#E8E5D9] bg-white p-5 transition hover:border-[#B7C4B4] hover:shadow-md">
                        <div className="flex items-start justify-between gap-4">
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0EFE5] text-[#254C38]"><Icon size={20} /></span>
                            <ArrowUpRight size={17} className="text-[#9B7847] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </div>
                        <h2 className="mt-5 font-semibold text-[#254C38]">{title}</h2>
                        <p className="mt-1 text-sm leading-6 text-[#697467]">{description}</p>
                    </Link>
                ))}
            </div>

            <div className="mt-5 rounded-2xl border border-[#E8E5D9] bg-white p-5 sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9B7847]">Account information</p>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="min-w-0"><dt className="text-xs text-[#697467]">Name</dt><dd className="mt-1 break-words text-sm font-medium text-[#254C38]">{user?.name}</dd></div>
                    <div className="min-w-0"><dt className="text-xs text-[#697467]">Email</dt><dd className="mt-1 break-all text-sm font-medium text-[#254C38]">{user?.email}</dd></div>
                </dl>
            </div>
        </AccountLayout>
    );
}
