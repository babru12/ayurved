import { useEffect, useRef } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Heart, House, MapPin, PackageCheck, Settings, UserRound } from 'lucide-react';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';

const sections = [
    { key: 'overview', label: 'Account overview', href: 'account.index', icon: House },
    { key: 'profile', label: 'Profile details', href: 'account.profile', icon: UserRound },
    { key: 'addresses', label: 'Addresses', href: 'account.addresses.index', icon: MapPin },
    { key: 'orders', label: 'Orders', href: 'account.orders', icon: PackageCheck },
    { key: 'wishlist', label: 'Wishlist', href: 'account.wishlist', icon: Heart },
    { key: 'settings', label: 'Settings', href: 'account.settings', icon: Settings },
];

export default function AccountLayout({ active, title, description, children }) {
    const user = usePage().props.auth?.user;
    const navRef = useRef(null);

    useEffect(() => {
        const activeLink = navRef.current?.querySelector('[aria-current="page"]');
        if (activeLink && typeof activeLink.scrollIntoView === 'function') {
            activeLink.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
        }
    }, [active]);

    return (
        <FrontendLayout>
            <main className="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-12">
                <div className="text-sm text-[#697467]">
                    <Link href={route('home')} className="hover:text-[#254C38]">Home</Link>
                    <span className="mx-2">/</span>
                    <span className="text-[#254C38]">My account</span>
                </div>

                <header className="mt-7 border-b border-[#E8E5D9] pb-7">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9B7847]">My account</p>
                    <h1 className="mt-2 font-lora text-3xl font-medium text-[#254C38] sm:text-4xl">{title}</h1>
                    <p className="mt-2 text-sm text-[#697467]">{description || `Welcome back, ${user?.name || 'there'}. Manage your account in one place.`}</p>
                </header>

                <div className="mt-8 grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
                    <nav ref={navRef} aria-label="Account sections" className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:rounded-2xl lg:border lg:border-[#E8E5D9] lg:bg-white lg:p-3 lg:pb-3">
                        {sections.map(({ key, label, href, icon: Icon }) => (
                            <Link
                                key={key}
                                href={route(href)}
                                aria-current={active === key ? 'page' : undefined}
                                className={`inline-flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${active === key ? 'bg-[#254C38] text-white' : 'bg-white text-[#536155] hover:bg-[#F0EFE5] hover:text-[#254C38] lg:bg-transparent'}`}
                            >
                                <Icon size={17} />
                                {label}
                            </Link>
                        ))}
                    </nav>

                    <section className="min-w-0">{children}</section>
                </div>
            </main>
        </FrontendLayout>
    );
}
