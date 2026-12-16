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
            <Logo className="text-[#254C38]" />
            <nav aria-label="Main navigation" className="hidden items-center gap-8 text-sm font-medium lg:flex">
                {links.map(([label, href]) => <Link key={label} href={href} className="transition hover:text-[#B58A51]">{label}</Link>)}
            </nav>
            <div className="flex items-center gap-4">
                <button type="button" aria-label="Search" className="hidden sm:block"><Search size={20} /></button>
                <Link href="/account" aria-label="Account" className="hidden sm:block"><UserRound size={20} /></Link>
                <Link href="/account/wishlist" aria-label="Wishlist"><Heart size={20} /></Link>
                <Link href="/cart" aria-label="Shopping bag"><ShoppingBag size={21} /></Link>
            </div>
        </div>
    );
}
