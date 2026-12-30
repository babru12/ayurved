import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Eye, Printer, Search, ShoppingBag, Truck } from 'lucide-react';
import AdminLayout from '@/layouts/admin/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency } from '@/utils/currency';

const statusTabs = [
    ['all', 'All'],
    ['pending', 'Pending'],
    ['confirmed', 'Confirmed'],
    ['shipped', 'Shipped'],
    ['in_transit', 'In Transit'],
    ['out_for_delivery', 'Out for Delivery'],
    ['delivered', 'Delivered'],
    ['cancelled', 'Cancelled'],
];

export default function ManageOrders({ orders = [], counts = {}, filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const activeStatus = filters.status || 'all';

    useEffect(() => {
        setSearch(filters.search || '');
    }, [filters.search]);

    const applyFilters = (nextStatus = activeStatus, nextSearch = search) => {
        router.get(
            route('admin.orders.index'),
            {
                status: nextStatus === 'all' ? '' : nextStatus,
                search: nextSearch.trim(),
            },
            { preserveState: true, replace: true }
        );
    };

    return (
        <AdminLayout
            title="Order Management"
            description="Review customer orders, dispatch Ekart shipments, and track deliveries"
            actions={
                <Button variant="outline" size="sm" nativeButton={false} render={<Link href={route('admin.delivery-partners.index')} />}>
                    <Truck className="mr-1.5 h-3.5 w-3.5" /> Delivery & Ekart Settings
                </Button>
            }
        >
            <Head title="Admin Orders" />

            <div className="space-y-6">
                <div className="flex flex-wrap gap-2">
                    {statusTabs.map(([key, label]) => {
                        const isSelected = activeStatus === key;
                        return (
                            <Button
                                key={key}
                                type="button"
                                size="sm"
                                variant={isSelected ? 'default' : 'outline'}
                                onClick={() => applyFilters(key, search)}
                            >
                                {label}
                                <span className="ml-1.5 opacity-75">({counts[key] ?? 0})</span>
                            </Button>
                        );
                    })}
                </div>

                <Card>
                    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle>Orders</CardTitle>
                            <CardDescription>{orders.length} orders matching filter</CardDescription>
                        </div>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilters(activeStatus, search);
                            }}
                            className="flex gap-2"
                        >
                            <div className="relative sm:w-72">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Order #, AWB, name, phone, PIN..."
                                    className="pl-9"
                                />
                            </div>
                            <Button type="submit" variant="outline">Search</Button>
                        </form>
                    </CardHeader>

                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Order</TableHead>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Destination</TableHead>
                                    <TableHead>Payment</TableHead>
                                    <TableHead>Ekart / Shipment</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {orders.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="py-12 text-center">
                                            <ShoppingBag className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
                                            <p className="font-medium">No orders found</p>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Customer orders and Ekart shipments will appear here.
                                            </p>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    orders.map((order) => (
                                        <TableRow key={order.id}>
                                            <TableCell>
                                                <Link
                                                    href={route('admin.orders.show', order.id)}
                                                    className="font-mono font-semibold text-primary hover:underline"
                                                >
                                                    {order.order_number}
                                                </Link>
                                                <p className="text-xs text-muted-foreground">{order.created_at}</p>
                                            </TableCell>
                                            <TableCell>
                                                <p className="font-medium">{order.customer_name}</p>
                                                <p className="text-xs text-muted-foreground">{order.customer_phone}</p>
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                <p>{order.shipping_city}, {order.shipping_state}</p>
                                                <p className="font-mono text-muted-foreground">PIN {order.shipping_pincode}</p>
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                <Badge variant="outline" className="uppercase">{order.payment_method}</Badge>
                                                <p className="mt-1 capitalize text-muted-foreground">{order.payment_status}</p>
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                {order.shipment?.tracking_number ? (
                                                    <div>
                                                        <p className="font-mono font-semibold text-primary">
                                                            {order.shipment.tracking_number}
                                                        </p>
                                                        <p className="capitalize text-muted-foreground">
                                                            {order.shipment.delivery_partner_code} · {String(order.shipment.status).replaceAll('_', ' ')}
                                                        </p>
                                                    </div>
                                                ) : order.shipment?.last_error ? (
                                                    <Badge variant="destructive">Dispatch error</Badge>
                                                ) : (
                                                    <span className="text-muted-foreground">Not dispatched</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={order.order_status === 'cancelled' ? 'destructive' : 'secondary'} className="capitalize">
                                                    {String(order.order_status).replaceAll('_', ' ')}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right font-semibold">
                                                {formatCurrency(order.total_amount)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="inline-flex gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label={`Inspect order ${order.order_number}`}
                                                        nativeButton={false}
                                                        render={<Link href={route('admin.orders.show', order.id)} />}
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Button>
                                                    {order.shipment?.tracking_number && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            aria-label={`Print label for ${order.order_number}`}
                                                            nativeButton={false}
                                                            render={
                                                                <a
                                                                    href={route('admin.orders.shipping-label', order.id)}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                />
                                                            }
                                                        >
                                                            <Printer className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AdminLayout>
    );
}
