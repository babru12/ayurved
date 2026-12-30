import InputError from '@/components/InputError';
import PasswordInput from '@/components/common/PasswordInput';
import Seo from '@/components/common/Seo';
import AuthLayout from '@/layouts/frontend/AuthLayout';
import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, KeyRound } from 'lucide-react';

const inputClassName = 'w-full rounded-xl border border-[#E2E5DD] bg-[#FCFCFA] px-4 py-3 text-sm text-[#243B2D] outline-none transition placeholder:text-[#9AA197] focus:border-[#55745C] focus:bg-white focus:ring-4 focus:ring-[#254C38]/[0.08]';

export default function ResetPassword({ token, email }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token: token || '',
        email: email || '',
        password: '',
        password_confirmation: '',
    });

    const submit = (event) => {
        event.preventDefault();
        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <AuthLayout>
            <Seo title="Reset Password" description="Set a new password for your tijocity45 account." robots="noindex,nofollow" />

            <section className="rounded-3xl border border-white/80 bg-white/95 p-6 shadow-xl shadow-[#243B2D]/[0.08] sm:p-8">
                <div className="mb-6 text-center">
                    <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0EFE5] text-[#254C38]">
                        <KeyRound size={22} />
                    </span>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A47C45]">Account security</p>
                    <h1 className="mt-2 font-lora text-3xl font-medium tracking-tight text-[#254C38]">Reset your password</h1>
                    <p className="mt-2 text-sm leading-6 text-[#778076]">
                        Choose a strong new password for your account.
                    </p>
                </div>

                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label htmlFor="email" className="text-sm font-semibold text-[#344238]">Email address</label>
                        <input
                            id="email"
                            type="email"
                            name="email"
                            value={data.email}
                            onChange={(event) => setData('email', event.target.value)}
                            autoComplete="username"
                            required
                            placeholder="you@example.com"
                            aria-invalid={Boolean(errors.email)}
                            aria-describedby={errors.email ? 'email-error' : undefined}
                            className={`mt-2 ${inputClassName}`}
                        />
                        <InputError id="email-error" message={errors.email} className="mt-2" />
                    </div>

                    <div>
                        <label htmlFor="password" className="text-sm font-semibold text-[#344238]">New password</label>
                        <PasswordInput
                            id="password"
                            name="password"
                            value={data.password}
                            onChange={(event) => setData('password', event.target.value)}
                            wrapperClassName="mt-2"
                            className={inputClassName}
                            autoComplete="new-password"
                            isFocused={Boolean(email)}
                            required
                            placeholder="Create a new password"
                            aria-invalid={Boolean(errors.password)}
                            aria-describedby={errors.password ? 'password-error' : undefined}
                        />
                        <InputError id="password-error" message={errors.password} className="mt-2" />
                    </div>

                    <div>
                        <label htmlFor="password_confirmation" className="text-sm font-semibold text-[#344238]">Confirm new password</label>
                        <PasswordInput
                            id="password_confirmation"
                            name="password_confirmation"
                            value={data.password_confirmation}
                            onChange={(event) => setData('password_confirmation', event.target.value)}
                            wrapperClassName="mt-2"
                            className={inputClassName}
                            autoComplete="new-password"
                            required
                            placeholder="Re-enter your new password"
                            aria-invalid={Boolean(errors.password_confirmation)}
                            aria-describedby={errors.password_confirmation ? 'password-confirmation-error' : undefined}
                        />
                        <InputError id="password-confirmation-error" message={errors.password_confirmation} className="mt-2" />
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="mt-2 w-full rounded-xl bg-[#254C38] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#193827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254C38] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {processing ? 'Updating password…' : 'Reset Password'}
                    </button>
                </form>

                <p className="mt-6 flex flex-col items-center justify-center gap-2 text-center text-sm text-[#778076] sm:flex-row sm:gap-0">
                    <span>
                        Need a fresh link? <Link href={route('password.request')} className="font-semibold text-[#254C38] hover:underline">Forgot password</Link>
                    </span>
                    <span className="mx-2 hidden text-[#C9CEC4] sm:inline">·</span>
                    <Link href={route('login')} className="inline-flex items-center gap-1 font-semibold text-[#254C38] hover:underline">
                        <ArrowLeft size={14} /> Sign in
                    </Link>
                </p>
            </section>
        </AuthLayout>
    );
}
