import { Link, usePage } from '@inertiajs/react';
import { Heart, LogOut, Menu, Search, Shield, ShoppingBag, UserRound } from 'lucide-react';
import Logo from '@/components/common/Logo';
import useCart from '@/hooks/useCart';
import useWishlist from '@/hooks/useWishlist';

const links = [
    ['Home', '/'],
    ['Shop All', '/products'],
    ['Categories', '/categories'],
    ['Our Story', '/about'],
    ['Contact', '/contact'],
];

export default function Navbar() {
    const { auth } = usePage().props;
    const user = auth?.user;
    const { count: cartCount } = useCart();
    const { count: wishlistCount } = useWishlist();

    return (
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 lg:px-8">
            <button type="button" aria-label="Open menu" className="lg:hidden"><Menu size={23} /></button>
            <Logo compact className="text-[#254C38]" />
            <nav aria-label="Main navigation" className="hidden items-center gap-8 text-sm font-medium lg:flex">
                {links.map(([label, href]) => <Link key={label} href={href} className="transition hover:text-[#B58A51]">{label}</Link>)}
            </nav>
            <div className="flex items-center gap-3 sm:gap-4">
                <button type="button" aria-label="Search" className="hidden sm:block"><Search size={20} /></button>
                {user ? (
                    <div className="flex items-center gap-2 sm:gap-3">
                        {user.role === 'admin' && (
                            <Link
                                href="/admin"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#254C38] px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-[#193827] sm:px-3 sm:text-sm"
                            >
                                <Shield size={15} />
                                <span>Admin</span>
                            </Link>
                        )}
                        <Link
                            href={route('account.index')}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#254C38] transition hover:text-[#A47C45]"
                        >
                            <UserRound size={18} />
                            <span className="hidden lg:inline">{user.name}</span>
                            <span className="lg:hidden">Account</span>
                        </Link>
                        <Link
                            href={route('logout')}
                            method="post"
                            as="button"
                            aria-label="Sign out"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#697467] transition hover:text-[#254C38]"
                        >
                            <LogOut size={16} />
                        </Link>
                    </div>
                ) : (
                    <>
                        <Link href="/login" aria-label="Sign in" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#254C38] transition hover:text-[#A47C45]">
                            <UserRound size={20} />
                            <span className="hidden md:inline">Sign in</span>
                        </Link>
                        <Link href="/register" className="inline-flex items-center rounded-lg bg-[#254C38] px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-[#193827] sm:px-3 sm:text-sm">
                            <span className="sm:hidden">Join</span>
                            <span className="hidden sm:inline">Create account</span>
                        </Link>
                    </>
                )}
                <Link href={route('account.wishlist')} aria-label="Wishlist" className="relative p-1 transition hover:text-[#B58A51]">
                    <Heart size={20} />
                    {wishlistCount > 0 && (
                        <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#A47C45] px-1 text-[10px] font-bold text-white">
                            {wishlistCount}
                        </span>
                    )}
                </Link>
                <Link href="/cart" aria-label="Shopping bag" className="relative p-1 transition hover:text-[#B58A51]">
                    <ShoppingBag size={21} />
                    {cartCount > 0 && (
                        <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#254C38] px-1 text-[10px] font-bold text-white">
                            {cartCount}
                        </span>
                    )}
                </Link>
            </div>
        </div>
    );
}
