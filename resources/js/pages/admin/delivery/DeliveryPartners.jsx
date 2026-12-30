import { useState } from 'react';
import axios from 'axios';
import { Head, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Loader2,
    MapPin,
    Pencil,
    Plus,
    RefreshCw,
    Save,
    Search,
    Star,
    Trash2,
    Truck,
    Webhook,
    XCircle,
} from 'lucide-react';
import AdminLayout from '@/layouts/admin/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import PasswordInput from '@/components/common/PasswordInput';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';

const blankPartner = {
    name: '',
    code: '',
    client_id: '',
    api_key: '',
    api_secret: '',
    bearer_token: '',
    api_base_url: 'https://app.elite.ekartlogistics.in',
    tracking_url_template: 'https://app.elite.ekartlogistics.in/track/{tracking_id}',
    webhook_secret: '',
    pickup_alias: 'Bhubaneswar',
    pickup_name: 'AyurVeda Central Dispatch',
    pickup_pincode: '751012',
    pickup_address: '',
    pickup_city: 'Bhubaneshwar',
    pickup_state: 'Orissa',
    pickup_phone: '',
    seller_gst_tin: '',
    default_service_type: 'SURFACE',
    is_sandbox: true,
    is_default: false,
    is_active: true,
};

export default function DeliveryPartners({ partners = [], shippingConfig = {}, webhookUrl = '' }) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [fetchingAddresses, setFetchingAddresses] = useState(false);
    const [remoteAddresses, setRemoteAddresses] = useState([]);
    const [addressFetchError, setAddressFetchError] = useState('');

    const partnerForm = useForm(blankPartner);
    const settingsForm = useForm({
        shipping_charge: String(shippingConfig.shipping_charge ?? '49.00'),
        free_shipping_threshold: String(shippingConfig.free_shipping_threshold ?? '499.00'),
        auto_create_shipment: Boolean(shippingConfig.auto_create_shipment ?? true),
        default_service_type: shippingConfig.default_service_type || 'SURFACE',
    });

    const [testPin, setTestPin] = useState('751001');
    const [testCod, setTestCod] = useState(true);
    const [testingPin, setTestingPin] = useState(false);
    const [pinResult, setPinResult] = useState(null);

    const openCreate = () => {
        setEditing(null);
        setRemoteAddresses([]);
        setAddressFetchError('');
        partnerForm.clearErrors();
        partnerForm.setData(blankPartner);
        setOpen(true);
    };

    const openEdit = (partner) => {
        setEditing(partner);
        setRemoteAddresses([]);
        setAddressFetchError('');
        partnerForm.clearErrors();
        partnerForm.setData({
            ...blankPartner,
            ...partner,
            api_secret: '',
            bearer_token: '',
            webhook_secret: '',
        });
        setOpen(true);
    };

    const submitPartner = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: () => setOpen(false) };
        if (editing) {
            partnerForm.put(route('admin.delivery-partners.update', editing.id), opts);
        } else {
            partnerForm.post(route('admin.delivery-partners.store'), opts);
        }
    };

    const fetchRegisteredWarehouses = async () => {
        if (!editing) return;
        setFetchingAddresses(true);
        setAddressFetchError('');
        try {
            const { data } = await axios.post(route('admin.delivery-partners.fetch-addresses', editing.id));
            setRemoteAddresses(data.addresses || []);
        } catch (err) {
            setAddressFetchError(err?.response?.data?.message || 'Unable to fetch Ekart addresses.');
        } finally {
            setFetchingAddresses(false);
        }
    };

    const applyRemoteAddress = (addr) => {
        partnerForm.setData((prev) => ({
            ...prev,
            pickup_alias: addr.alias || prev.pickup_alias,
            pickup_pincode: String(addr.pincode || prev.pickup_pincode),
            pickup_address: addr.address_line1 || prev.pickup_address,
            pickup_city: addr.city || prev.pickup_city,
            pickup_state: addr.state || prev.pickup_state,
            pickup_phone: String(addr.phone || prev.pickup_phone),
            seller_gst_tin: addr.gstNumber || prev.seller_gst_tin,
        }));
    };

    const testPincode = async (e) => {
        e.preventDefault();
        setTestingPin(true);
        try {
            const { data } = await axios.post(route('shipping.check-pincode'), {
                pincode: testPin.trim(),
                is_cod: testCod,
                invoice_amount: 500,
                weight_grams: 500,
            });
            setPinResult(data);
        } catch (err) {
            setPinResult({
                serviceable: false,
                message: err?.response?.data?.message || 'Failed to check serviceability.',
            });
        } finally {
            setTestingPin(false);
        }
    };

    return (
        <AdminLayout
            title="Delivery Partners & Ekart"
            description="Configure Ekart Elite API credentials, pickup warehouse, shipping fees, and serviceability"
            actions={
                <Button size="sm" onClick={openCreate}>
                    <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Partner
                </Button>
            }
        >
            <Head title="Delivery Partners & Ekart" />

            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Configured Courier Partners</CardTitle>
                        <CardDescription>
                            Checkout pincode checks and automatic shipment creation use the active default partner.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Partner</TableHead>
                                    <TableHead>Environment</TableHead>
                                    <TableHead>Pickup Warehouse</TableHead>
                                    <TableHead>Service</TableHead>
                                    <TableHead>Default</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {partners.map((partner) => (
                                    <TableRow key={partner.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-2.5">
                                                <Truck className="h-4 w-4 text-primary" />
                                                <div>
                                                    <p className="font-semibold">{partner.name}</p>
                                                    <p className="font-mono text-xs text-muted-foreground">
                                                        {partner.code} {partner.client_id ? `· ${partner.client_id}` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={partner.is_sandbox ? 'secondary' : 'default'}>
                                                {partner.is_sandbox ? 'Sandbox' : 'Live API'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-xs">
                                            <p className="font-medium">{partner.pickup_alias || partner.pickup_name}</p>
                                            <p className="font-mono text-muted-foreground">PIN {partner.pickup_pincode}</p>
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">{partner.default_service_type}</TableCell>
                                        <TableCell>
                                            {partner.is_default ? (
                                                <Badge>Default</Badge>
                                            ) : (
                                                <Button
                                                    type="button"
                                                    size="xs"
                                                    variant="outline"
                                                    onClick={() => router.patch(route('admin.delivery-partners.default', partner.id), {}, { preserveScroll: true })}
                                                >
                                                    <Star className="mr-1 h-3 w-3" /> Set Default
                                                </Button>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <button
                                                type="button"
                                                onClick={() => router.patch(route('admin.delivery-partners.toggle', partner.id), {}, { preserveScroll: true })}
                                            >
                                                <Badge variant={partner.is_active ? 'default' : 'outline'}>
                                                    {partner.is_active ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </button>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="inline-flex gap-1">
                                                <Button variant="ghost" size="icon" onClick={() => openEdit(partner)} aria-label={`Edit ${partner.name}`}>
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                {!partner.is_default && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="text-destructive"
                                                        aria-label={`Delete ${partner.name}`}
                                                        onClick={() => {
                                                            if (window.confirm(`Delete ${partner.name}?`)) {
                                                                router.delete(route('admin.delivery-partners.destroy', partner.id), { preserveScroll: true });
                                                            }
                                                        }}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <div className="grid gap-6 lg:grid-cols-12">
                    <Card className="lg:col-span-7">
                        <CardHeader>
                            <CardTitle>Shipping Fees & Ekart Automation</CardTitle>
                            <CardDescription>Applied across storefront cart, checkout, and order confirmation.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    settingsForm.post(route('admin.shipping-settings.save'), { preserveScroll: true });
                                }}
                                className="space-y-4"
                            >
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label>Standard Delivery Fee (₹)</Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={settingsForm.data.shipping_charge}
                                            onChange={(e) => settingsForm.setData('shipping_charge', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Free Shipping Threshold (₹)</Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={settingsForm.data.free_shipping_threshold}
                                            onChange={(e) => settingsForm.setData('free_shipping_threshold', e.target.value)}
                                        />
                                        <p className="text-[11px] text-muted-foreground">Set 0 to charge delivery on all orders.</p>
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label>Default Ekart Service Type</Label>
                                        <select
                                            value={settingsForm.data.default_service_type}
                                            onChange={(e) => settingsForm.setData('default_service_type', e.target.value)}
                                            className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                        >
                                            <option value="SURFACE">SURFACE</option>
                                            <option value="EXPRESS">EXPRESS</option>
                                        </select>
                                    </div>

                                    <div className="flex items-center justify-between rounded-lg border p-3">
                                        <div>
                                            <Label>Auto-create Ekart AWB</Label>
                                            <p className="text-xs text-muted-foreground">Manifest shipment when order confirms</p>
                                        </div>
                                        <Switch
                                            checked={settingsForm.data.auto_create_shipment}
                                            onCheckedChange={(checked) => settingsForm.setData('auto_create_shipment', checked)}
                                        />
                                    </div>
                                </div>

                                <div className="rounded-lg bg-muted/60 p-3 text-xs">
                                    <p className="flex items-center gap-1.5 font-semibold">
                                        <Webhook className="h-3.5 w-3.5 text-primary" /> Ekart Tracking Webhook Endpoint
                                    </p>
                                    <code className="mt-1 block break-all text-muted-foreground">{webhookUrl}</code>
                                </div>

                                <Button type="submit" disabled={settingsForm.processing}>
                                    <Save className="mr-2 h-4 w-4" /> Save Shipping Settings
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-5">
                        <CardHeader>
                            <CardTitle>Pincode Serviceability Tester</CardTitle>
                            <CardDescription>Verify active courier delivery SLA, freight, and COD availability.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={testPincode} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label>Destination PIN Code</Label>
                                    <Input
                                        maxLength={6}
                                        value={testPin}
                                        onChange={(e) => setTestPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        placeholder="751001"
                                    />
                                </div>
                                <div className="flex items-center justify-between rounded-lg border p-3">
                                    <Label>Check COD availability</Label>
                                    <Switch checked={testCod} onCheckedChange={setTestCod} />
                                </div>
                                <Button type="submit" variant="outline" className="w-full" disabled={testingPin}>
                                    {testingPin ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                                    Test Serviceability
                                </Button>
                            </form>

                            {pinResult && (
                                <div
                                    className={`mt-4 rounded-xl border p-3.5 text-xs ${
                                        pinResult.serviceable
                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                                            : 'border-red-200 bg-red-50 text-red-900'
                                    }`}
                                >
                                    <div className="flex items-center gap-1.5 font-semibold">
                                        {pinResult.serviceable ? (
                                            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                                        ) : (
                                            <XCircle className="h-4 w-4 text-red-600" />
                                        )}
                                        <span>{pinResult.serviceable ? 'Serviceable' : 'Not serviceable'}</span>
                                    </div>
                                    <p className="mt-1">{pinResult.message}</p>
                                    {pinResult.serviceable && (
                                        <div className="mt-2 space-y-0.5 border-t border-emerald-200 pt-2">
                                            <p>Carrier: {pinResult.carrier} ({pinResult.service_type})</p>
                                            <p>ETA: {pinResult.expected_delivery} ({pinResult.tat_min || 1}-{pinResult.tat_max || pinResult.sla_days} days)</p>
                                            {pinResult.estimated_freight != null && (
                                                <p>Est. Freight: ₹{pinResult.estimated_freight}</p>
                                            )}
                                            <p>COD: {pinResult.cod_available ? `Available (Max ₹${pinResult.max_cod_amount})` : 'Unavailable'}</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{editing ? `Edit ${editing.name}` : 'Add Delivery Partner'}</DialogTitle>
                        <DialogDescription>
                            Configure API credentials, warehouse pickup details, and sandbox/live mode. Leave secret fields blank when editing to keep existing values.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitPartner} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Partner name" error={partnerForm.errors.name}>
                                <Input value={partnerForm.data.name} onChange={(e) => partnerForm.setData('name', e.target.value)} required />
                            </Field>
                            <Field label="Partner code" error={partnerForm.errors.code}>
                                <Input value={partnerForm.data.code} onChange={(e) => partnerForm.setData('code', e.target.value.toLowerCase())} placeholder="ekart" required />
                            </Field>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Client ID" error={partnerForm.errors.client_id}>
                                <Input value={partnerForm.data.client_id || ''} onChange={(e) => partnerForm.setData('client_id', e.target.value)} />
                            </Field>
                            <Field label="API Key / Username" error={partnerForm.errors.api_key}>
                                <Input value={partnerForm.data.api_key || ''} onChange={(e) => partnerForm.setData('api_key', e.target.value)} />
                            </Field>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label={editing?.has_api_secret ? 'API Secret / Password (saved — leave blank to keep)' : 'API Secret / Password'} error={partnerForm.errors.api_secret}>
                                <PasswordInput
                                    value={partnerForm.data.api_secret}
                                    onChange={(e) => partnerForm.setData('api_secret', e.target.value)}
                                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                            </Field>
                            <Field label={editing?.has_webhook_secret ? 'Webhook Secret (saved — leave blank to keep)' : 'Webhook Secret'} error={partnerForm.errors.webhook_secret}>
                                <PasswordInput
                                    value={partnerForm.data.webhook_secret}
                                    onChange={(e) => partnerForm.setData('webhook_secret', e.target.value)}
                                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                            </Field>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="API Base URL" error={partnerForm.errors.api_base_url}>
                                <Input value={partnerForm.data.api_base_url} onChange={(e) => partnerForm.setData('api_base_url', e.target.value)} required />
                            </Field>
                            <Field label="Default Service Type" error={partnerForm.errors.default_service_type}>
                                <select
                                    value={partnerForm.data.default_service_type}
                                    onChange={(e) => partnerForm.setData('default_service_type', e.target.value)}
                                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                >
                                    <option value="SURFACE">SURFACE</option>
                                    <option value="EXPRESS">EXPRESS</option>
                                </select>
                            </Field>
                        </div>

                        {editing && (
                            <div className="rounded-xl border bg-muted/40 p-3 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                                        <MapPin className="h-3.5 w-3.5 text-primary" /> Sync Registered Ekart Warehouses
                                    </span>
                                    <Button type="button" size="xs" variant="outline" onClick={fetchRegisteredWarehouses} disabled={fetchingAddresses}>
                                        {fetchingAddresses ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <RefreshCw className="mr-1 h-3 w-3" />}
                                        Fetch from Ekart
                                    </Button>
                                </div>
                                {addressFetchError && <p className="text-xs text-destructive">{addressFetchError}</p>}
                                {remoteAddresses.map((addr, idx) => (
                                    <div key={idx} className="flex items-center justify-between gap-2 rounded-lg border bg-background p-2 text-xs">
                                        <div>
                                            <strong>{addr.alias}</strong> · {addr.address_line1}, {addr.city} ({addr.pincode})
                                        </div>
                                        <Button type="button" size="xs" onClick={() => applyRemoteAddress(addr)}>
                                            Apply
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="grid gap-4 sm:grid-cols-3">
                            <Field label="Pickup Alias" error={partnerForm.errors.pickup_alias}>
                                <Input value={partnerForm.data.pickup_alias || ''} onChange={(e) => partnerForm.setData('pickup_alias', e.target.value)} />
                            </Field>
                            <Field label="Pickup PIN Code" error={partnerForm.errors.pickup_pincode}>
                                <Input maxLength={6} value={partnerForm.data.pickup_pincode || ''} onChange={(e) => partnerForm.setData('pickup_pincode', e.target.value)} required />
                            </Field>
                            <Field label="Pickup Phone" error={partnerForm.errors.pickup_phone}>
                                <Input value={partnerForm.data.pickup_phone || ''} onChange={(e) => partnerForm.setData('pickup_phone', e.target.value)} />
                            </Field>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <Field label="Pickup City" error={partnerForm.errors.pickup_city}>
                                <Input value={partnerForm.data.pickup_city || ''} onChange={(e) => partnerForm.setData('pickup_city', e.target.value)} />
                            </Field>
                            <Field label="Pickup State" error={partnerForm.errors.pickup_state}>
                                <Input value={partnerForm.data.pickup_state || ''} onChange={(e) => partnerForm.setData('pickup_state', e.target.value)} />
                            </Field>
                            <Field label="Seller GSTIN" error={partnerForm.errors.seller_gst_tin}>
                                <Input value={partnerForm.data.seller_gst_tin || ''} onChange={(e) => partnerForm.setData('seller_gst_tin', e.target.value)} />
                            </Field>
                        </div>

                        <Field label="Pickup Address" error={partnerForm.errors.pickup_address}>
                            <Textarea rows={2} value={partnerForm.data.pickup_address || ''} onChange={(e) => partnerForm.setData('pickup_address', e.target.value)} />
                        </Field>

                        <div className="grid gap-3 sm:grid-cols-3">
                            <div className="flex items-center justify-between rounded-lg border p-3">
                                <Label className="text-xs">Sandbox Mode</Label>
                                <Switch checked={partnerForm.data.is_sandbox} onCheckedChange={(v) => partnerForm.setData('is_sandbox', v)} />
                            </div>
                            <div className="flex items-center justify-between rounded-lg border p-3">
                                <Label className="text-xs">Default Partner</Label>
                                <Switch checked={partnerForm.data.is_default} onCheckedChange={(v) => partnerForm.setData('is_default', v)} />
                            </div>
                            <div className="flex items-center justify-between rounded-lg border p-3">
                                <Label className="text-xs">Active</Label>
                                <Switch checked={partnerForm.data.is_active} onCheckedChange={(v) => partnerForm.setData('is_active', v)} />
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={partnerForm.processing}>
                                {editing ? 'Save Changes' : 'Add Partner'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
}

function Field({ label, error, children }) {
    return (
        <div className="space-y-1.5">
            <Label className="text-xs">
                <span>{label}</span>
                <div className="mt-1.5">{children}</div>
            </Label>
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
