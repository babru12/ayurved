import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    ExternalLink,
    FastForward,
    FileDown,
    Package,
    Printer,
    RefreshCw,
    Truck,
    XCircle,
} from 'lucide-react';
import AdminLayout from '@/layouts/admin/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency } from '@/utils/currency';

export default function OrderDetails({ order, activePartners = [], shippingConfig = {} }) {
    const shipment = order?.shipment;
    const defaultPartner = activePartners.find((p) => p.is_default) || activePartners[0];

    const [partnerCode, setPartnerCode] = useState(defaultPartner?.code || 'ekart');
    const [serviceType, setServiceType] = useState(
        defaultPartner?.default_service_type || shippingConfig.default_service_type || 'SURFACE'
    );
    const [orderStatus, setOrderStatus] = useState(order.order_status);
    const [paymentStatus, setPaymentStatus] = useState(order.payment_status);

    useEffect(() => {
        setOrderStatus(order.order_status);
        setPaymentStatus(order.payment_status);
    }, [order.order_status, order.payment_status]);

    const dispatchShipment = (e) => {
        e.preventDefault();
        router.post(
            route('admin.orders.shipment.create', order.id),
            { partner_code: partnerCode, service_type: serviceType },
            { preserveScroll: true }
        );
    };

    const syncTracking = () => {
        router.post(route('admin.orders.shipment.sync', order.id), {}, { preserveScroll: true });
    };

    const advanceSandbox = () => {
        router.post(route('admin.orders.shipment.advance-sandbox', order.id), {}, { preserveScroll: true });
    };

    const cancelShipment = () => {
        if (window.confirm(`Cancel Ekart shipment ${shipment.tracking_number} and cancel this order?`)) {
            router.post(route('admin.orders.shipment.cancel', order.id), {}, { preserveScroll: true });
        }
    };

    const updateStatus = (e) => {
        e.preventDefault();
        router.patch(
            route('admin.orders.status.update', order.id),
            { order_status: orderStatus, payment_status: paymentStatus },
            { preserveScroll: true }
        );
    };

    return (
        <AdminLayout
            title={`Order ${order.order_number}`}
            description={`Placed on ${order.created_at}`}
            actions={
                <Button variant="outline" size="sm" nativeButton={false} render={<Link href={route('admin.orders.index')} />}>
                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back to Orders
                </Button>
            }
        >
            <Head title={`Order ${order.order_number}`} />

            <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-8">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Ordered Products</CardTitle>
                                <CardDescription>{order.items.length} line item(s)</CardDescription>
                            </div>
                            <Badge variant="secondary" className="capitalize">
                                {String(order.order_status).replaceAll('_', ' ')}
                            </Badge>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Product</TableHead>
                                        <TableHead className="text-center">Unit Price</TableHead>
                                        <TableHead className="text-center">Qty</TableHead>
                                        <TableHead className="text-right">Total</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {order.items.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell>
                                                <p className="font-medium">{item.product_name}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    SKU: {item.sku || '—'} · {item.weight_grams}g
                                                </p>
                                            </TableCell>
                                            <TableCell className="text-center">{formatCurrency(item.unit_price)}</TableCell>
                                            <TableCell className="text-center font-semibold">{item.quantity}</TableCell>
                                            <TableCell className="text-right font-semibold">{formatCurrency(item.total_price)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>

                            <dl className="mt-4 space-y-1.5 border-t pt-4 text-sm">
                                <div className="flex justify-between">
                                    <dt className="text-muted-foreground">Subtotal</dt>
                                    <dd className="font-medium">{formatCurrency(order.subtotal)}</dd>
                                </div>
                                {order.discount_amount > 0 && (
                                    <div className="flex justify-between text-primary">
                                        <dt>Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</dt>
                                        <dd className="font-medium">-{formatCurrency(order.discount_amount)}</dd>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <dt className="text-muted-foreground">Shipping Fee</dt>
                                    <dd className="font-medium">
                                        {order.shipping_charges === 0 ? 'Free' : formatCurrency(order.shipping_charges)}
                                    </dd>
                                </div>
                                <div className="flex justify-between border-t pt-2 text-base font-bold">
                                    <dt>Grand Total ({order.payment_method.toUpperCase()})</dt>
                                    <dd className="text-primary">{formatCurrency(order.total_amount)}</dd>
                                </div>
                            </dl>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Customer & Shipping Address</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-muted-foreground">Customer</p>
                                <p className="mt-1 font-semibold">{order.customer_name}</p>
                                <p className="text-xs text-muted-foreground">{order.customer_email || 'No email'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Contact & PIN Code</p>
                                <p className="mt-1 font-semibold">+91 {order.customer_phone}</p>
                                <Badge variant="outline" className="mt-1 font-mono">
                                    PIN {order.shipping_pincode}
                                </Badge>
                            </div>
                            <div className="sm:col-span-2">
                                <p className="text-xs text-muted-foreground">Delivery Address</p>
                                <p className="mt-1 leading-6">
                                    {order.shipping_address_line_1}
                                    {order.shipping_address_line_2 ? `, ${order.shipping_address_line_2}` : ''}
                                    <br />
                                    {order.shipping_city}, {order.shipping_state} - <strong>{order.shipping_pincode}</strong>
                                </p>
                                {order.shipping_landmark && (
                                    <p className="text-xs text-muted-foreground">Landmark: {order.shipping_landmark}</p>
                                )}
                                {order.order_notes && (
                                    <p className="mt-2 rounded-lg bg-muted p-2.5 text-xs">
                                        <strong>Notes:</strong> {order.order_notes}
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6 lg:col-span-4">
                    <Card className="border-t-4 border-t-primary">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Truck className="h-5 w-5 text-primary" />
                                <div>
                                    <CardTitle>Ekart & Courier</CardTitle>
                                    {shipment && (
                                        <CardDescription className="uppercase">{shipment.delivery_partner_code}</CardDescription>
                                    )}
                                </div>
                            </div>
                            {shipment && (
                                <Badge variant={shipment.status === 'failed' || shipment.status === 'cancelled' ? 'destructive' : 'default'} className="capitalize">
                                    {String(shipment.status).replaceAll('_', ' ')}
                                </Badge>
                            )}
                        </CardHeader>

                        <CardContent className="space-y-4">
                            {shipment?.last_error && (
                                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                    <div>
                                        <p className="font-semibold">Last Courier Error</p>
                                        <p>{shipment.last_error}</p>
                                    </div>
                                </div>
                            )}

                            {shipment?.tracking_number && shipment.status !== 'failed' ? (
                                <>
                                    <div className="rounded-xl bg-muted/60 p-3.5">
                                        <p className="text-xs text-muted-foreground">Air Waybill (AWB)</p>
                                        <p className="mt-0.5 font-mono text-base font-bold text-primary">
                                            {shipment.tracking_number}
                                        </p>
                                        {shipment.waybill && shipment.waybill !== shipment.tracking_number && (
                                            <p className="text-xs text-muted-foreground">WBN: {shipment.waybill}</p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div>
                                            <span className="text-muted-foreground">Service</span>
                                            <p className="font-semibold">{shipment.service_type}</p>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">Est. Delivery</span>
                                            <p className="font-semibold">{shipment.expected_delivery || '2-4 days'}</p>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">Pickup PIN</span>
                                            <p className="font-mono font-medium">{shipment.pickup_pincode}</p>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">Weight</span>
                                            <p className="font-medium">{shipment.package_weight_kg} kg</p>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <Button
                                            variant="outline"
                                            nativeButton={false}
                                            render={
                                                <a
                                                    href={route('admin.orders.shipping-label', order.id)}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                />
                                            }
                                        >
                                            <Printer className="mr-2 h-4 w-4" /> Print Thermal Shipping Label
                                        </Button>

                                        {!shipment.is_sandbox && (
                                            <Button
                                                variant="outline"
                                                nativeButton={false}
                                                render={
                                                    <a
                                                        href={route('admin.orders.shipping-label', { order: order.id, pdf: 1 })}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                    />
                                                }
                                            >
                                                <FileDown className="mr-2 h-4 w-4" /> Download Ekart Label PDF
                                            </Button>
                                        )}

                                        <Button type="button" variant="outline" onClick={syncTracking}>
                                            <RefreshCw className="mr-2 h-4 w-4" /> Sync Live Tracking
                                        </Button>

                                        {shipment.is_sandbox &&
                                            !['delivered', 'cancelled', 'rto_initiated', 'failed'].includes(shipment.status) && (
                                                <Button type="button" variant="secondary" onClick={advanceSandbox}>
                                                    <FastForward className="mr-2 h-4 w-4" /> Advance Sandbox Milestone
                                                </Button>
                                            )}

                                        <Button
                                            variant="ghost"
                                            nativeButton={false}
                                            render={
                                                <a
                                                    href={route('track-order', { tracking_number: shipment.tracking_number })}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                />
                                            }
                                        >
                                            <ExternalLink className="mr-2 h-4 w-4" /> Public Tracking Page
                                        </Button>

                                        {shipment.is_cancellable && (
                                            <Button type="button" variant="destructive" onClick={cancelShipment}>
                                                <XCircle className="mr-2 h-4 w-4" /> Cancel Shipment
                                            </Button>
                                        )}
                                    </div>

                                    {shipment.tracking_history?.length > 0 && (
                                        <div className="border-t pt-4">
                                            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                Scan History
                                            </p>
                                            <div className="space-y-3 border-l-2 border-primary/40 pl-3 text-xs">
                                                {shipment.tracking_history.map((hist, idx) => (
                                                    <div key={idx}>
                                                        <p className="font-semibold">{hist.status}</p>
                                                        <p className="text-muted-foreground">{hist.description}</p>
                                                        <p className="text-[11px] text-primary">{hist.time}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <form onSubmit={dispatchShipment} className="space-y-4">
                                    <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
                                        <Package className="mx-auto mb-1.5 h-6 w-6 opacity-60" />
                                        No active AWB booked yet. Dispatch via Ekart or active courier.
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label>Courier Partner</Label>
                                        <select
                                            value={partnerCode}
                                            onChange={(e) => setPartnerCode(e.target.value)}
                                            className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                        >
                                            {activePartners.map((partner) => (
                                                <option key={partner.id} value={partner.code}>
                                                    {partner.name} {partner.is_default ? '(Default)' : ''} {partner.is_sandbox ? '[Sandbox]' : '[Live]'}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label>Service Mode</Label>
                                        <select
                                            value={serviceType}
                                            onChange={(e) => setServiceType(e.target.value)}
                                            className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                        >
                                            <option value="SURFACE">Surface Cargo</option>
                                            <option value="EXPRESS">Express Air</option>
                                        </select>
                                    </div>

                                    <Button type="submit" className="w-full" disabled={order.order_status === 'cancelled'}>
                                        <Truck className="mr-2 h-4 w-4" /> Dispatch & Generate AWB
                                    </Button>
                                </form>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Update Status</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={updateStatus} className="space-y-3">
                                <div className="space-y-1.5">
                                    <Label>Order Status</Label>
                                    <select
                                        value={orderStatus}
                                        onChange={(e) => setOrderStatus(e.target.value)}
                                        className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="confirmed">Confirmed</option>
                                        <option value="processing">Processing</option>
                                        <option value="shipped">Shipped</option>
                                        <option value="in_transit">In Transit</option>
                                        <option value="out_for_delivery">Out for Delivery</option>
                                        <option value="delivered">Delivered</option>
                                        <option value="rto_initiated">RTO Initiated</option>
                                        <option value="cancelled">Cancelled</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Payment Status</Label>
                                    <select
                                        value={paymentStatus}
                                        onChange={(e) => setPaymentStatus(e.target.value)}
                                        className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="paid">Paid</option>
                                        <option value="failed">Failed</option>
                                        <option value="refunded">Refunded</option>
                                    </select>
                                </div>

                                <Button type="submit" variant="outline" className="w-full">
                                    Save Status
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
