import { useEffect, useMemo, useState } from 'react';
import { Camera, Eye, Pencil, UserRound, X } from 'lucide-react';
import { Head, useForm, usePage } from '@inertiajs/react';
import AccountLayout from '@/layouts/frontend/AccountLayout';

export default function Profile({ user }) {
    const { flash } = usePage().props;
    const [isEditingPhoto, setIsEditingPhoto] = useState(!user?.avatar);
    const [isViewingPhoto, setIsViewingPhoto] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        name: user?.name || '',
        email: user?.email || '',
        avatar: null,
        _method: 'patch',
    });
    const localPreview = useMemo(() => data.avatar ? URL.createObjectURL(data.avatar) : null, [data.avatar]);
    const avatarSource = localPreview || user?.avatar;
    useEffect(() => () => {
        if (localPreview) URL.revokeObjectURL(localPreview);
    }, [localPreview]);

    const submit = (event) => {
        event.preventDefault();
        post(route('profile.update'), {
            preserveScroll: true,
            forceFormData: true,
            onSuccess: () => {
                setData('avatar', null);
                setIsEditingPhoto(false);
            },
        });
    };

    return (
        <AccountLayout active="profile" title="Profile details" description="Keep your name and email up to date for your account and orders.">
            <Head title="Profile details" />
            <div className="rounded-2xl border border-[#E8E5D9] bg-white p-5 sm:p-7">
                {flash?.success && <p role="status" className="mb-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{flash.success}</p>}
                <form onSubmit={submit} className="max-w-xl space-y-5">
                    <div>
                        <p className="text-sm font-medium text-[#254C38]">Profile photo</p>
                        <div className="mt-2 flex flex-wrap items-center gap-4">
                            <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#F0EFE5] text-[#254C38] ring-1 ring-inset ring-[#D8D8C9]">
                                {avatarSource ? (
                                    <img src={avatarSource} alt={`${user?.name || 'Your'} profile`} className="h-full w-full rounded-full object-cover" />
                                ) : (
                                    <UserRound size={30} />
                                )}
                                {avatarSource && (
                                    <button type="button" onClick={() => setIsViewingPhoto(true)} aria-label="View profile photo" className="absolute -right-1 -top-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#254C38] text-white shadow-sm transition hover:bg-[#193827]">
                                        <Eye size={15} />
                                    </button>
                                )}
                                {user?.avatar && !isEditingPhoto && (
                                    <button type="button" onClick={() => setIsEditingPhoto(true)} aria-label="Edit profile photo" className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#9B7847] text-white shadow-sm transition hover:bg-[#80623A]">
                                        <Pencil size={19} />
                                    </button>
                                )}
                            </div>
                            {isEditingPhoto && (
                                <div>
                                    <label htmlFor="account-avatar" className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#254C38] px-4 py-2.5 text-sm font-semibold text-[#254C38] transition hover:bg-[#F0EFE5]">
                                        <Camera size={16} /> {user?.avatar ? 'Choose new photo' : 'Choose photo'}
                                    </label>
                                    <input id="account-avatar" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setData('avatar', event.target.files?.[0] || null)} className="sr-only" />
                                    <div className="mt-2 flex items-center gap-3">
                                        <p className="text-xs text-[#697467]">JPG, PNG, or WEBP. Up to 4 MB.</p>
                                        {user?.avatar && <button type="button" onClick={() => { setData('avatar', null); setIsEditingPhoto(false); }} className="inline-flex items-center gap-1 text-xs font-medium text-[#697467] hover:text-[#254C38]"><X size={13} /> Cancel</button>}
                                    </div>
                                </div>
                            )}
                        </div>
                        {errors.avatar && <p className="mt-1 text-xs text-red-600">{errors.avatar}</p>}
                    </div>
                    <div>
                        <label htmlFor="account-name" className="text-sm font-medium text-[#254C38]">Full name</label>
                        <input id="account-name" autoComplete="name" value={data.name} onChange={(event) => setData('name', event.target.value)} className="mt-2 w-full rounded-xl border border-[#D8D8C9] bg-white px-4 py-3 text-sm text-[#243B2D] outline-none focus:border-[#254C38] focus:ring-2 focus:ring-[#254C38]/10" />
                        {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
                    </div>
                    <div>
                        <label htmlFor="account-email" className="text-sm font-medium text-[#254C38]">Email address</label>
                        <input id="account-email" type="email" autoComplete="email" value={data.email} onChange={(event) => setData('email', event.target.value)} className="mt-2 w-full rounded-xl border border-[#D8D8C9] bg-white px-4 py-3 text-sm text-[#243B2D] outline-none focus:border-[#254C38] focus:ring-2 focus:ring-[#254C38]/10" />
                        {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                    </div>
                    <button type="submit" disabled={processing} className="rounded-full bg-[#254C38] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#193827] disabled:opacity-50">
                        {processing ? 'Saving…' : 'Save profile'}
                    </button>
                </form>
            </div>
            {isViewingPhoto && avatarSource && (
                <div role="presentation" onClick={() => setIsViewingPhoto(false)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5">
                    <div role="dialog" aria-modal="true" aria-label="Profile photo preview" onClick={(event) => event.stopPropagation()} className="relative max-h-[90vh] max-w-[90vw] rounded-2xl bg-white p-3 shadow-2xl">
                        <button type="button" onClick={() => setIsViewingPhoto(false)} aria-label="Close photo preview" className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#254C38] shadow-lg"><X size={18} /></button>
                        <img src={avatarSource} alt={`${user?.name || 'Your'} profile photo enlarged`} className="max-h-[82vh] max-w-[85vw] rounded-xl object-contain" />
                    </div>
                </div>
            )}
        </AccountLayout>
    );
}
