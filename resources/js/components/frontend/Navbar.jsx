import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, router, usePage } from '@inertiajs/react';
import {
    BookOpen,
    ChevronDown,
    Heart,
    House,
    LayoutGrid,
    LogOut,
    Mail,
    MapPin,
    Menu,
    PackageCheck,
    Search,
    Settings,
    Shield,
    ShoppingBag,
    Store,
    Truck,
    UserRound,
    X,
} from 'lucide-react';
import Logo from '@/components/common/Logo';
import SignOutModal from '@/components/common/SignOutModal';
import useCart from '@/hooks/useCart';
import useWishlist from '@/hooks/useWishlist';

const storeLinks = [
    { label: 'Home', href: '/', icon: House },
    { label: 'Shop All', href: '/products', icon: Store },
    { label: 'Categories', href: '/categories', icon: LayoutGrid },
    { label: 'Track Order', href: '/track-order', icon: Truck },
    { label: 'Our Story', href: '/about', icon: BookOpen },
    { label: 'Contact', href: '/contact', icon: Mail },
];

const accountLinks = [
    { label: 'Account overview', routeName: 'account.index', icon: House },
    { label: 'Profile details', routeName: 'account.profile', icon: UserRound },
    { label: 'Saved addresses', routeName: 'account.addresses.index', icon: MapPin },
    { label: 'My orders', routeName: 'account.orders', icon: PackageCheck },
    { label: 'Wishlist', routeName: 'account.wishlist', icon: Heart },
    { label: 'Settings', routeName: 'account.settings', icon: Settings },
];

function userInitials(name = '') {
    return String(name)
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'U';
}

function firstName(name = '') {
    return String(name).trim().split(/\s+/)[0] || 'Account';
}

export default function Navbar() {
    const { auth } = usePage().props;
    const { url } = usePage();
    const user = auth?.user;
    const { count: cartCount } = useCart();
    const { count: wishlistCount } = useWishlist();

    const [mobileOpen, setMobileOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [confirmSignOut, setConfirmSignOut] = useState(false);
    const [signingOut, setSigningOut] = useState(false);
    const dropdownRef = useRef(null);

    const requestSignOut = () => {
        setProfileOpen(false);
        setMobileOpen(false);
        setConfirmSignOut(true);
    };

    const handleSignOut = () => {
        setSigningOut(true);
        router.post(route('logout'), {}, {
            onFinish: () => {
                setSigningOut(false);
                setConfirmSignOut(false);
            },
        });
    };

    const currentPath = String(url || '/').split('?')[0].split('#')[0] || '/';

    useEffect(() => {
        setMobileOpen(false);
        setProfileOpen(false);
    }, [url]);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setMobileOpen(false);
                setProfileOpen(false);
            }
        };

        const handlePointerDown = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setProfileOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handlePointerDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handlePointerDown);
        };
    }, []);

    useEffect(() => {
        if (!mobileOpen) {
            return undefined;
        }
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prev;
        };
    }, [mobileOpen]);

    return (
        <>
            <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-5 sm:py-2.5 lg:px-8">
                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                    <button
                        type="button"
                        onClick={() => setMobileOpen(true)}
                        aria-label="Open menu"
                        aria-expanded={mobileOpen}
                        aria-controls="mobile-nav-drawer"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#254C38] transition hover:bg-[#ECEAE0] lg:hidden"
                    >
                        <Menu size={22} />
                    </button>
                    <Logo compact className="min-w-0 text-[#254C38]" />
                </div>

                <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm font-medium lg:flex">
                    {storeLinks.map(({ label, href }) => {
                        const isActive = href === '/' ? currentPath === '/' : currentPath.startsWith(href);
                        return (
                            <Link
                                key={label}
                                href={href}
                                aria-current={isActive ? 'page' : undefined}
                                className={`whitespace-nowrap transition hover:text-[#B58A51] ${isActive ? 'text-[#254C38] underline decoration-[#A47C45] decoration-2 underline-offset-8' : 'text-[#344238]'}`}
                            >
                                {label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
                    <Link
                        href={route('products.index')}
                        aria-label="Search products"
                        className="hidden h-10 w-10 items-center justify-center rounded-xl text-[#254C38] transition hover:bg-[#ECEAE0] sm:inline-flex"
                    >
                        <Search size={19} />
                    </Link>

                    {user ? (
                        <div ref={dropdownRef} className="sm:relative">
                            <button
                                type="button"
                                onClick={() => setProfileOpen((open) => !open)}
                                aria-haspopup="menu"
                                aria-expanded={profileOpen}
                                aria-label="Open profile menu"
                                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E2E5DD] bg-white px-1.5 text-sm font-medium text-[#254C38] transition hover:border-[#254C38]/40 hover:bg-[#F6F5EF] sm:gap-2 sm:pl-1.5 sm:pr-2.5"
                            >
                                {user.avatar ? (
                                    <img
                                        src={user.avatar}
                                        alt=""
                                        className="h-7 w-7 rounded-full object-cover"
                                    />
                                ) : (
                                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#254C38] text-[11px] font-semibold text-white">
                                        {userInitials(user.name)}
                                    </span>
                                )}
                                <span className="hidden max-w-[110px] truncate md:inline">
                                    {firstName(user.name)}
                                </span>
                                <ChevronDown size={14} className={`hidden text-[#697467] transition sm:block ${profileOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {profileOpen && (
                                <div
                                    role="menu"
                                    aria-label="Profile menu"
                                    className="absolute right-3 z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-[#E8E5D9] bg-white shadow-xl shadow-[#243B2D]/10 sm:right-0"
                                >
                                    <div className="border-b border-[#E8E5D9] bg-[#FAF9F4] px-4 py-3">
                                        <p className="truncate text-sm font-semibold text-[#254C38]">{user.name}</p>
                                        <p className="truncate text-xs text-[#697467]">{user.email}</p>
                                    </div>

                                    <div className="py-1.5">
                                        {user.role === 'admin' && (
                                            <Link
                                                href="/admin"
                                                role="menuitem"
                                                onClick={() => setProfileOpen(false)}
                                                className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-[#254C38] transition hover:bg-[#F0EFE5]"
                                            >
                                                <Shield size={16} className="text-[#A47C45]" />
                                                Admin console
                                            </Link>
                                        )}
                                        {accountLinks.map(({ label, routeName, icon: Icon }) => (
                                            <Link
                                                key={routeName}
                                                href={route(routeName)}
                                                role="menuitem"
                                                onClick={() => setProfileOpen(false)}
                                                className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#344238] transition hover:bg-[#F6F5EF] hover:text-[#254C38]"
                                            >
                                                <Icon size={16} className="text-[#697467]" />
                                                {label}
                                            </Link>
                                        ))}
                                    </div>

                                    <div className="border-t border-[#E8E5D9] py-1.5">
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={requestSignOut}
                                            className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-red-700 transition hover:bg-red-50"
                                        >
                                            <LogOut size={16} />
                                            Sign out
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            <Link
                                href="/login"
                                aria-label="Sign in"
                                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-[#254C38] transition hover:bg-[#ECEAE0]"
                            >
                                <UserRound size={20} />
                                <span className="hidden md:inline">Sign in</span>
                            </Link>
                            <Link
                                href="/register"
                                className="hidden items-center rounded-lg bg-[#254C38] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#193827] sm:inline-flex"
                            >
                                Create account
                            </Link>
                        </>
                    )}

                    <Link
                        href={route('account.wishlist')}
                        aria-label="Wishlist"
                        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#254C38] transition hover:bg-[#ECEAE0]"
                    >
                        <Heart size={20} />
                        {wishlistCount > 0 && (
                            <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#A47C45] px-1 text-[10px] font-bold text-white">
                                {wishlistCount}
                            </span>
                        )}
                    </Link>

                    <Link
                        href="/cart"
                        aria-label="Shopping cart"
                        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#254C38] transition hover:bg-[#ECEAE0]"
                    >
                        <ShoppingBag size={20} />
                        {cartCount > 0 && (
                            <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#254C38] px-1 text-[10px] font-bold text-white">
                                {cartCount}
                            </span>
                        )}
                    </Link>
                </div>
            </div>

            {/* Portal outside sticky backdrop-blur header so fixed positioning uses the viewport. */}
            {mobileOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile menu" id="mobile-nav-drawer">
                    <button
                        type="button"
                        aria-label="Close menu backdrop"
                        onClick={() => setMobileOpen(false)}
                        className="fixed inset-0 bg-black/45"
                    />
                    <aside className="fixed inset-y-0 left-0 flex w-[85vw] max-w-xs flex-col overflow-y-auto bg-[#FAF9F4] shadow-2xl">
                        <div className="flex items-center justify-between border-b border-[#E8E5D9] px-4 py-3">
                            <Logo compact className="text-[#254C38]" />
                            <button
                                type="button"
                                onClick={() => setMobileOpen(false)}
                                aria-label="Close menu"
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#254C38] transition hover:bg-[#ECEAE0]"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="border-b border-[#E8E5D9] p-4">
                            {user ? (
                                <div className="flex items-center gap-3">
                                    {user.avatar ? (
                                        <img src={user.avatar} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                                    ) : (
                                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#254C38] text-sm font-semibold text-white">
                                            {userInitials(user.name)}
                                        </span>
                                    )}
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-[#254C38]">{user.name}</p>
                                        <p className="truncate text-xs text-[#697467]">{user.email}</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    <Link
                                        href="/login"
                                        onClick={() => setMobileOpen(false)}
                                        className="flex items-center justify-center rounded-xl border border-[#254C38] px-3 py-2.5 text-sm font-semibold text-[#254C38]"
                                    >
                                        Sign in
                                    </Link>
                                    <Link
                                        href="/register"
                                        onClick={() => setMobileOpen(false)}
                                        className="flex items-center justify-center rounded-xl bg-[#254C38] px-3 py-2.5 text-sm font-semibold text-white"
                                    >
                                        Join
                                    </Link>
                                </div>
                            )}
                        </div>

                        <nav aria-label="Mobile navigation" className="px-3 py-3">
                            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B7847]">Explore</p>
                            {storeLinks.map(({ label, href, icon: Icon }) => {
                                const isActive = href === '/' ? currentPath === '/' : currentPath.startsWith(href);
                                return (
                                    <Link
                                        key={label}
                                        href={href}
                                        onClick={() => setMobileOpen(false)}
                                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-[#254C38] text-white' : 'text-[#243B2D] hover:bg-[#ECEAE0]'}`}
                                    >
                                        <Icon size={17} aria-hidden="true" className={isActive ? 'shrink-0 text-white' : 'shrink-0 text-[#697467]'} />
                                        <span>{label}</span>
                                    </Link>
                                );
                            })}
                        </nav>

                        {user && (
                            <nav aria-label="Mobile account navigation" className="border-t border-[#E8E5D9] px-3 py-3">
                                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B7847]">Account</p>
                                {user.role === 'admin' && (
                                    <Link
                                        href="/admin"
                                        onClick={() => setMobileOpen(false)}
                                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#254C38] hover:bg-[#ECEAE0]"
                                    >
                                        <Shield size={17} className="text-[#A47C45]" />
                                        Admin console
                                    </Link>
                                )}
                                {accountLinks.map(({ label, routeName, icon: Icon }) => (
                                    <Link
                                        key={routeName}
                                        href={route(routeName)}
                                        onClick={() => setMobileOpen(false)}
                                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#344238] hover:bg-[#ECEAE0]"
                                    >
                                        <Icon size={17} className="text-[#697467]" />
                                        {label}
                                    </Link>
                                ))}
                            </nav>
                        )}

                        {user && (
                            <div className="mt-auto border-t border-[#E8E5D9] p-3">
                                <button
                                    type="button"
                                    onClick={requestSignOut}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                                >
                                    <LogOut size={16} />
                                    Sign out
                                </button>
                            </div>
                        )}
                    </aside>
                </div>,
                document.body
            )}

            <SignOutModal
                show={confirmSignOut}
                onClose={() => setConfirmSignOut(false)}
                onConfirm={handleSignOut}
                processing={signingOut}
            />
        </>
    );
}
