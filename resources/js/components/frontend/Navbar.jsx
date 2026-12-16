import { Link } from '@inertiajs/react';
import { Heart, Menu, Search, ShoppingBag, UserRound } from 'lucide-react';
import Logo from '@/components/common/Logo';

const links = [
    ['Home', '/'],
    ['Shop All', '/products'],
    ['Categories', '/categories'],
    ['Our Story', '/about'],
    ['Contact', '/contact'],
];

export default function Navbar() {
    return (
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 lg:px-8">
            <button type="button" aria-label="Open menu" className="lg:hidden"><Menu size={23} /></button>
            <Logo compact className="text-[#254C38]" />
            <nav aria-label="Main navigation" className="hidden items-center gap-8 text-sm font-medium lg:flex">
                {links.map(([label, href]) => <Link key={label} href={href} className="transition hover:text-[#B58A51]">{label}</Link>)}
            </nav>
            <div className="flex items-center gap-3 sm:gap-4">
                <button type="button" aria-label="Search" className="hidden sm:block"><Search size={20} /></button>
                <Link href="/login" aria-label="Sign in" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#254C38] transition hover:text-[#A47C45]">
                    <UserRound size={20} />
                    <span className="hidden md:inline">Sign in</span>
                </Link>
                <Link href="/register" className="inline-flex items-center rounded-lg bg-[#254C38] px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-[#193827] sm:px-3 sm:text-sm">
                    <span className="sm:hidden">Join</span>
                    <span className="hidden sm:inline">Create account</span>
                </Link>
                <Link href="/account/wishlist" aria-label="Wishlist"><Heart size={20} /></Link>
                <Link href="/cart" aria-label="Shopping bag"><ShoppingBag size={21} /></Link>
            </div>
        </div>
    );
}
