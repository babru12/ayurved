import { Head, Link, router } from '@inertiajs/react';
import { Check, Mail, MessageSquareText } from 'lucide-react';
import AdminLayout from '@/layouts/admin/AdminLayout';

export default function ContactMessageList({ messages, unreadCount = 0 }) {
    const entries = messages?.data || [];

    return (
        <AdminLayout title="Contact Messages" description="Questions and requests sent from the store’s Contact Us page.">
            <Head title="Contact Messages" />

            <div className="mb-5 flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm">
                <MessageSquareText className="h-4 w-4 text-primary" />
                <span>{messages?.total || 0} total messages</span>
                <span className="ml-auto font-medium text-muted-foreground">{unreadCount} unread</span>
            </div>

            {entries.length ? (
                <div className="space-y-4">
                    {entries.map((entry) => (
                        <article key={entry.id} className={`rounded-xl border bg-card p-4 sm:p-5 ${entry.is_read ? 'border-border' : 'border-primary/40 shadow-sm'}`}>
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="font-semibold text-foreground">{entry.name}</h2>
                                        {!entry.is_read && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">New</span>}
                                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{entry.topic}</span>
                                    </div>
                                    <a href={`mailto:${entry.email}`} className="mt-1 inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
                                        <Mail className="h-3.5 w-3.5" /> {entry.email}
                                    </a>
                                    <p className="mt-1 text-xs text-muted-foreground">Received {new Date(entry.created_at).toLocaleString()}</p>
                                </div>
                                {!entry.is_read && (
                                    <button type="button" onClick={() => router.patch(route('admin.contact-messages.read', entry.id), {}, { preserveScroll: true })} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition hover:bg-muted">
                                        <Check className="h-3.5 w-3.5" /> Mark as read
                                    </button>
                                )}
                            </div>
                            <p className="mt-4 whitespace-pre-wrap break-words border-t border-border pt-4 text-sm leading-6 text-foreground/85">{entry.message}</p>
                        </article>
                    ))}

                    {messages.links?.length > 3 && (
                        <nav aria-label="Contact message pages" className="flex flex-wrap gap-2 pt-2">
                            {messages.links.map((page, index) => (
                                <Link key={`${page.label}-${index}`} href={page.url || '#'} preserveScroll dangerouslySetInnerHTML={{ __html: page.label }} className={`rounded-lg border px-3 py-2 text-xs ${page.active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground'} ${!page.url ? 'pointer-events-none opacity-40' : ''}`} />
                            ))}
                        </nav>
                    )}
                </div>
            ) : (
                <div className="rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
                    <MessageSquareText className="mx-auto h-8 w-8 text-muted-foreground/60" />
                    <h2 className="mt-3 font-medium text-foreground">No contact messages yet</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Messages submitted through the storefront will appear here.</p>
                </div>
            )}
        </AdminLayout>
    );
}
