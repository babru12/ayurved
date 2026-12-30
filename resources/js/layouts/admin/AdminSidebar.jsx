import { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import SignOutModal from '@/components/common/SignOutModal';
import {
    ExternalLink,
    FolderTree,
    LayoutDashboard,
    Leaf,
    LogOut,
    Mail,
    Package,
    ShoppingBag,
    TicketPercent,
    Truck,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

const navGroups = [
    {
        label: 'Overview',
        items: [
            { title: 'Dashboard', href: '/admin', icon: LayoutDashboard, exact: true },
        ],
    },
    {
        label: 'Catalog',
        items: [
            { title: 'Categories', href: '/admin/categories', icon: FolderTree },
            { title: 'Products', href: '/admin/products', icon: Package },
            { title: 'Coupons', href: '/admin/coupons', icon: TicketPercent },
        ],
    },
    {
        label: 'Fulfillment',
        items: [
            { title: 'Orders', href: '/admin/orders', icon: ShoppingBag },
            { title: 'Delivery & Ekart', href: '/admin/delivery-partners', icon: Truck },
        ],
    },
    {
        label: 'Support',
        items: [
            { title: 'Contact Messages', href: '/admin/contact-messages', icon: Mail },
        ],
    },
];

export function AdminSidebarContent({ onNavigate }) {
    const { url, props } = usePage();
    const user = props?.auth?.user;
    const [confirmSignOut, setConfirmSignOut] = useState(false);
    const [signingOut, setSigningOut] = useState(false);

    const handleSignOut = () => {
        setSigningOut(true);
        router.post(route('logout'), {}, {
            onFinish: () => {
                setSigningOut(false);
                setConfirmSignOut(false);
            },
        });
    };

    const isActive = (href, exact = false) => {
        const cleanUrl = url.split('?')[0];
        return exact ? cleanUrl === href : cleanUrl === href || cleanUrl.startsWith(`${href}/`);
    };

    const initials = (user?.name || 'Admin')
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    return (
        <div className="flex h-full flex-col bg-card text-card-foreground">
            <div className="flex h-16 items-center gap-3 px-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Leaf className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                    <p className="truncate font-lora text-base font-semibold text-primary">tijocity45</p>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Admin Console
                    </p>
                </div>
            </div>

            <Separator />

            <nav aria-label="Admin navigation" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
                {navGroups.map((group) => (
                    <div key={group.label}>
                        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {group.label}
                        </p>
                        <div className="space-y-1">
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const active = isActive(item.href, item.exact);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={onNavigate}
                                        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                                            active
                                                ? 'bg-primary text-primary-foreground shadow-xs'
                                                : 'text-foreground/80 hover:bg-secondary hover:text-secondary-foreground'
                                        }`}
                                    >
                                        <Icon className="h-4 w-4 shrink-0" />
                                        <span>{item.title}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}

                <div>
                    <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Storefront
                    </p>
                    <Link
                        href="/"
                        onClick={onNavigate}
                        className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/80 transition-colors hover:bg-secondary hover:text-secondary-foreground"
                    >
                        <span className="flex items-center gap-3">
                            <ExternalLink className="h-4 w-4 shrink-0" />
                            View Store
                        </span>
                    </Link>
                </div>
            </nav>

            <Separator />

            <div className="p-3">
                <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-2.5">
                    <Avatar className="h-9 w-9 border border-border">
                        {user?.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
                        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                            {initials}
                        </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-foreground">{user?.name || 'Admin'}</p>
                            <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                Admin
                            </Badge>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setConfirmSignOut(true)}
                    className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                </button>
            </div>

            <SignOutModal
                show={confirmSignOut}
                onClose={() => setConfirmSignOut(false)}
                onConfirm={handleSignOut}
                processing={signingOut}
            />
        </div>
    );
}

export default function AdminSidebar() {
    return (
        <aside className="hidden w-64 shrink-0 border-r border-border bg-card md:sticky md:top-0 md:block md:h-screen">
            <AdminSidebarContent />
        </aside>
    );
}
