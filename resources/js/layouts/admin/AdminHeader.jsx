import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { ExternalLink, Menu, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { AdminSidebarContent } from './AdminSidebar';

export default function AdminHeader({ title = 'Dashboard', description, actions }) {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-6">
            <div className="flex items-center gap-3">
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                    <SheetTrigger
                        render={
                            <Button variant="outline" size="icon" className="md:hidden" aria-label="Open admin menu" />
                        }
                    >
                        <Menu className="h-4 w-4" />
                    </SheetTrigger>
                    <SheetContent side="left" className="w-64 p-0">
                        <AdminSidebarContent onNavigate={() => setMobileOpen(false)} />
                    </SheetContent>
                </Sheet>

                <div>
                    <h1 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                        {title}
                    </h1>
                    {description && (
                        <p className="hidden text-xs text-muted-foreground sm:block">{description}</p>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2">
                {actions}
                <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/" />}>
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Storefront</span>
                </Button>
                <Button size="sm" nativeButton={false} render={<Link href={route('admin.products.create')} />}>
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Add Product</span>
                </Button>
            </div>
        </header>
    );
}
