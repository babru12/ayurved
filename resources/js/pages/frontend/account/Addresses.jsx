import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import AccountLayout from '@/layouts/frontend/AccountLayout';

const emptyAddress = {
    label: 'Home',
    recipient_name: '',
    phone: '',
    address_line_1: '',
    address_line_2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
    is_default: false,
};

const fields = [
    ['recipient_name', 'Recipient name', 'text', true],
    ['phone', 'Phone number', 'tel', true],
    ['address_line_1', 'Address line 1', 'text', true],
    ['address_line_2', 'Address line 2 (optional)', 'text', false],
    ['city', 'City', 'text', true],
    ['state', 'State', 'text', true],
    ['postal_code', 'Postal code', 'text', true],
    ['country', 'Country', 'text', true],
];

export default function Addresses({ addresses = [] }) {
    const [editingId, setEditingId] = useState(null);
    const { flash } = usePage().props;
    const { data, setData, post, patch, processing, errors, reset } = useForm(emptyAddress);

    const startEdit = (address) => {
        setEditingId(address.id);
        setData({ ...emptyAddress, ...address });
    };

    const cancelEdit = () => {
        setEditingId(null);
        reset();
        setData(emptyAddress);
    };

    const submit = (event) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: cancelEdit };
        if (editingId) {
            patch(route('account.addresses.update', editingId), options);
        } else {
            post(route('account.addresses.store'), options);
        }
    };

    const removeAddress = (address) => {
        if (window.confirm(`Remove the ${address.label.toLowerCase()} address?`)) {
            router.delete(route('account.addresses.destroy', address.id), { preserveScroll: true });
        }
    };

    return (
        <AccountLayout active="addresses" title="Saved addresses" description="Manage the delivery addresses you use for your orders.">
            <Head title="Saved addresses" />
            {flash?.success && <p role="status" className="mb-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{flash.success}</p>}

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
                <section className="space-y-3" aria-label="Your saved addresses">
                    {addresses.length ? addresses.map((address) => (
                        <article key={address.id} className="rounded-2xl border border-[#E8E5D9] bg-white p-5">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3">
                                    <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0EFE5] text-[#254C38]"><MapPin size={17} /></span>
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="font-semibold text-[#254C38]">{address.label}</h2>
                                            {address.is_default && <span className="rounded-full bg-[#EAECDD] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#254C38]">Default</span>}
                                        </div>
                                        <p className="mt-2 text-sm font-medium text-[#243B2D]">{address.recipient_name}</p>
                                        <p className="mt-1 text-sm leading-6 text-[#697467]">
                                            {address.address_line_1}{address.address_line_2 ? `, ${address.address_line_2}` : ''}<br />
                                            {address.city}, {address.state} {address.postal_code}<br />
                                            {address.country} · {address.phone}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    <button type="button" onClick={() => startEdit(address)} aria-label={`Edit ${address.label} address`} className="rounded-lg p-2 text-[#697467] hover:bg-[#F0EFE5] hover:text-[#254C38]"><Pencil size={15} /></button>
                                    <button type="button" onClick={() => removeAddress(address)} aria-label={`Remove ${address.label} address`} className="rounded-lg p-2 text-[#697467] hover:bg-red-50 hover:text-red-700"><Trash2 size={15} /></button>
                                </div>
                            </div>
                            {!address.is_default && (
                                <button type="button" onClick={() => router.patch(route('account.addresses.default', address.id), {}, { preserveScroll: true })} className="ml-12 mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#254C38] hover:underline">
                                    <Star size={13} /> Make default
                                </button>
                            )}
                        </article>
                    )) : (
                        <div className="rounded-2xl border border-dashed border-[#D8D8C9] bg-white px-5 py-12 text-center">
                            <MapPin className="mx-auto text-[#9B7847]" size={25} />
                            <h2 className="mt-3 font-medium text-[#254C38]">No saved addresses yet</h2>
                            <p className="mt-1 text-sm text-[#697467]">Add an address to make checkout quicker.</p>
                        </div>
                    )}
                </section>

                <section className="h-fit rounded-2xl border border-[#E8E5D9] bg-white p-5 sm:p-6">
                    <div className="flex items-center gap-2">
                        {editingId ? <Pencil size={17} className="text-[#9B7847]" /> : <Plus size={18} className="text-[#9B7847]" />}
                        <h2 className="font-semibold text-[#254C38]">{editingId ? 'Edit address' : 'Add an address'}</h2>
                    </div>
                    <form onSubmit={submit} className="mt-5 space-y-3.5">
                        <div>
                            <label htmlFor="address-label" className="text-xs font-medium text-[#536155]">Address label</label>
                            <select id="address-label" value={data.label} onChange={(event) => setData('label', event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#D8D8C9] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#254C38]">
                                <option>Home</option><option>Work</option><option>Other</option>
                            </select>
                            {errors.label && <p className="mt-1 text-xs text-red-600">{errors.label}</p>}
                        </div>
                        {fields.map(([key, label, type, required]) => (
                            <div key={key}>
                                <label htmlFor={`address-${key}`} className="text-xs font-medium text-[#536155]">{label}</label>
                                <input id={`address-${key}`} type={type} required={required} value={data[key] || ''} onChange={(event) => setData(key, event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#D8D8C9] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#254C38]" />
                                {errors[key] && <p className="mt-1 text-xs text-red-600">{errors[key]}</p>}
                            </div>
                        ))}
                        <label className="flex items-center gap-2 pt-1 text-sm text-[#536155]">
                            <input type="checkbox" checked={Boolean(data.is_default)} onChange={(event) => setData('is_default', event.target.checked)} className="rounded border-[#B7C4B4] text-[#254C38] focus:ring-[#254C38]" />
                            Set as default address
                        </label>
                        <div className="flex gap-2 pt-2">
                            <button type="submit" disabled={processing} className="rounded-full bg-[#254C38] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#193827] disabled:opacity-50">{processing ? 'Saving…' : editingId ? 'Save changes' : 'Save address'}</button>
                            {editingId && <button type="button" onClick={cancelEdit} className="rounded-full border border-[#D8D8C9] px-5 py-2.5 text-sm font-medium text-[#536155] hover:bg-[#F7F6F0]">Cancel</button>}
                        </div>
                    </form>
                </section>
            </div>
        </AccountLayout>
    );
}
