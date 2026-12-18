import { usePage } from '@inertiajs/react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import AdminHeader from './AdminHeader';
import AdminSidebar from './AdminSidebar';

export default function AdminLayout({ children, title, description, actions }) {
    const { flash } = usePage().props;

    return (
        <div className="min-h-screen bg-background text-foreground md:flex">
            <AdminSidebar />
            <div className="flex min-w-0 flex-1 flex-col">
                <AdminHeader title={title} description={description} actions={actions} />
                <main className="flex-1 p-4 sm:p-6 lg:p-8">
                    {flash?.success && (
                        <div
                            role="status"
                            className="mb-6 flex items-center gap-2.5 rounded-xl border border-primary/20 bg-secondary px-4 py-3 text-sm font-medium text-primary"
                        >
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}
                    {flash?.error && (
                        <div
                            role="alert"
                            className="mb-6 flex items-center gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
                        >
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>{flash.error}</span>
                        </div>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}
