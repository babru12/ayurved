import { useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Search, TicketPercent, Trash2 } from 'lucide-react';
import AdminLayout from '@/layouts/admin/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency } from '@/utils/currency';

const blank = {
    code: '', name: '', type: 'percentage', value: '', minimum_amount: '', maximum_discount: '',
    usage_limit: '', per_user_limit: '1', starts_at: '', ends_at: '', is_active: true,
};

function localDateTime(value) {
    if (!value) return '';
    const date = new Date(value);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
}

export default function ManageCoupons({ coupons = [], filters = {} }) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [search, setSearch] = useState(filters.search || '');
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm(blank);

    useEffect(() => setSearch(filters.search || ''), [filters.search]);

    const createCoupon = () => {
        setEditing(null);
        clearErrors();
        reset();
        setOpen(true);
    };

    const editCoupon = (coupon) => {
        setEditing(coupon);
        clearErrors();
        setData({
            code: coupon.code,
            name: coupon.name,
            type: coupon.type,
            value: String(coupon.value),
            minimum_amount: coupon.minimum_amount ?? '',
            maximum_discount: coupon.maximum_discount ?? '',
            usage_limit: coupon.usage_limit ?? '',
            per_user_limit: String(coupon.per_user_limit ?? 1),
            starts_at: localDateTime(coupon.starts_at),
            ends_at: localDateTime(coupon.ends_at),
            is_active: coupon.is_active,
        });
        setOpen(true);
    };

    const submit = (event) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => { setOpen(false); reset(); } };
        if (editing) put(`/admin/coupons/${editing.id}`, options);
        else post('/admin/coupons', options);
    };

    const remove = (coupon) => {
        if (window.confirm(`Delete coupon ${coupon.code}?`)) {
            router.delete(`/admin/coupons/${coupon.id}`, { preserveScroll: true });
        }
    };

    return (
        <AdminLayout title="Coupon Management">
            <Head title="Coupons" />
            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Coupon management</h1>
                        <p className="mt-1 text-sm text-muted-foreground">Create and control discount codes used in the shopping cart.</p>
                    </div>
                    <Button onClick={createCoupon}><Plus className="mr-2 h-4 w-4" />New coupon</Button>
                </div>

                <Card>
                    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle>Coupons</CardTitle>
                            <CardDescription>{coupons.length} total coupons</CardDescription>
                        </div>
                        <form onSubmit={(event) => { event.preventDefault(); router.get('/admin/coupons', { search }, { preserveState: true, preserveScroll: true }); }} className="flex gap-2">
                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search codes..." className="pl-9" />
                            </div>
                            <Button type="submit" variant="outline">Search</Button>
                        </form>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader><TableRow>
                                <TableHead>Coupon</TableHead><TableHead>Offer</TableHead><TableHead>Validity</TableHead>
                                <TableHead>Usage</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
                            </TableRow></TableHeader>
                            <TableBody>
                                {coupons.length === 0 ? <TableRow><TableCell colSpan={6} className="py-12 text-center">
                                    <TicketPercent className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
                                    <p className="font-medium">No coupons found</p><p className="mt-1 text-xs text-muted-foreground">Create a coupon to offer a cart discount.</p>
                                </TableCell></TableRow> : coupons.map((coupon) => <TableRow key={coupon.id}>
                                    <TableCell><p className="font-semibold">{coupon.code}</p><p className="text-xs text-muted-foreground">{coupon.name}</p></TableCell>
                                    <TableCell>{coupon.type === 'percentage' ? `${Number(coupon.value)}% off` : `${formatCurrency(coupon.value)} off`}{coupon.minimum_amount ? <p className="text-xs text-muted-foreground">Min. {formatCurrency(coupon.minimum_amount)}</p> : null}</TableCell>
                                    <TableCell className="text-xs text-muted-foreground">{coupon.starts_at ? new Date(coupon.starts_at).toLocaleDateString() : 'Now'} – {coupon.ends_at ? new Date(coupon.ends_at).toLocaleDateString() : 'No end date'}</TableCell>
                                    <TableCell className="text-xs">{coupon.usage_count}{coupon.usage_limit ? ` / ${coupon.usage_limit}` : ' / Unlimited'}<p className="text-muted-foreground">{coupon.per_user_limit} per customer</p></TableCell>
                                    <TableCell><Badge variant={coupon.is_active ? 'default' : 'outline'}>{coupon.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                                    <TableCell className="text-right"><div className="inline-flex gap-1">
                                        <Button variant="ghost" size="icon" onClick={() => editCoupon(coupon)} aria-label={`Edit ${coupon.code}`}><Pencil className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" onClick={() => remove(coupon)} aria-label={`Delete ${coupon.code}`} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                    </div></TableCell>
                                </TableRow>)}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader><DialogTitle>{editing ? 'Edit coupon' : 'Create coupon'}</DialogTitle><DialogDescription>Set the offer, eligibility, and schedule. The code is checked on the server when a customer applies it.</DialogDescription></DialogHeader>
                    <form onSubmit={submit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Coupon code" error={errors.code}><Input value={data.code} onChange={(event) => setData('code', event.target.value.toUpperCase())} placeholder="WELCOME10" required /></Field>
                            <Field label="Internal name" error={errors.name}><Input value={data.name} onChange={(event) => setData('name', event.target.value)} placeholder="Welcome offer" required /></Field>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Discount type" error={errors.type}><select value={data.type} onChange={(event) => setData('type', event.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="percentage">Percentage</option><option value="fixed">Fixed amount</option></select></Field>
                            <Field label={data.type === 'percentage' ? 'Discount (%)' : 'Discount amount (₹)'} error={errors.value}><Input type="number" min="0.01" step="0.01" max={data.type === 'percentage' ? '100' : undefined} value={data.value} onChange={(event) => setData('value', event.target.value)} required /></Field>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Minimum cart spend (₹)" error={errors.minimum_amount}><Input type="number" min="0" step="0.01" value={data.minimum_amount} onChange={(event) => setData('minimum_amount', event.target.value)} placeholder="No minimum" /></Field>
                            <Field label="Maximum discount (₹)" error={errors.maximum_discount}><Input type="number" min="0.01" step="0.01" value={data.maximum_discount} onChange={(event) => setData('maximum_discount', event.target.value)} placeholder={data.type === 'percentage' ? 'Optional cap' : 'Not used for fixed'} disabled={data.type !== 'percentage'} /></Field>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Total uses allowed" error={errors.usage_limit}><Input type="number" min="1" step="1" value={data.usage_limit} onChange={(event) => setData('usage_limit', event.target.value)} placeholder="Unlimited" /></Field>
                            <Field label="Uses per customer" error={errors.per_user_limit}><Input type="number" min="1" max="100" step="1" value={data.per_user_limit} onChange={(event) => setData('per_user_limit', event.target.value)} required /></Field>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Starts at" error={errors.starts_at}><Input type="datetime-local" value={data.starts_at} onChange={(event) => setData('starts_at', event.target.value)} /></Field>
                            <Field label="Ends at" error={errors.ends_at}><Input type="datetime-local" value={data.ends_at} onChange={(event) => setData('ends_at', event.target.value)} /></Field>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border p-3"><div><Label>Coupon active</Label><p className="text-xs text-muted-foreground">Customers can apply this code during its validity period.</p></div><Switch checked={data.is_active} onCheckedChange={(checked) => setData('is_active', checked)} /></div>
                        <DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={processing}>{editing ? 'Save changes' : 'Create coupon'}</Button></DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
}

function Field({ label, error, children }) {
    return <div className="space-y-1.5"><Label>{label}</Label>{children}{error && <p className="text-xs text-destructive">{error}</p>}</div>;
}
