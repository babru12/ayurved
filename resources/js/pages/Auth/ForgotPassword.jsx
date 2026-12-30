import InputError from '@/components/InputError';
import Seo from '@/components/common/Seo';
import AuthLayout from '@/layouts/frontend/AuthLayout';
import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Mail } from 'lucide-react';

const inputClassName = 'mt-2 w-full rounded-xl border border-[#E2E5DD] bg-[#FCFCFA] px-4 py-3 text-sm text-[#243B2D] outline-none transition placeholder:text-[#9AA197] focus:border-[#55745C] focus:bg-white focus:ring-4 focus:ring-[#254C38]/[0.08]';

export default function ForgotPassword({ status }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit = (event) => {
        event.preventDefault();
        post(route('password.email'));
    };

    return (
        <AuthLayout>
            <Seo title="Forgot Password" description="Request a password reset link for your tijocity45 account." robots="noindex,nofollow" />

            <section className="rounded-3xl border border-white/80 bg-white/95 p-6 shadow-xl shadow-[#243B2D]/[0.08] sm:p-8">
                <div className="mb-6 text-center">
                    <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0EFE5] text-[#254C38]">
                        <Mail size={22} />
                    </span>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A47C45]">Account recovery</p>
                    <h1 className="mt-2 font-lora text-3xl font-medium tracking-tight text-[#254C38]">Forgot your password?</h1>
                    <p className="mt-2 text-sm leading-6 text-[#778076]">
                        Enter the email address linked to your account and we&apos;ll send you a secure link to reset your password.
                    </p>
                </div>

                {status && (
                    <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-[#EDF4EA] px-4 py-3 text-sm text-[#31543A]">
                        {status}
                    </p>
                )}

                <form onSubmit={submit} className="space-y-5">
                    <div>
                        <label htmlFor="email" className="text-sm font-semibold text-[#344238]">Email address</label>
                        <input
                            id="email"
                            type="email"
                            name="email"
                            value={data.email}
                            onChange={(event) => setData('email', event.target.value)}
                            autoComplete="email"
                            autoFocus
                            required
                            placeholder="you@example.com"
                            aria-invalid={Boolean(errors.email)}
                            aria-describedby={errors.email ? 'email-error' : undefined}
                            className={inputClassName}
                        />
                        <InputError id="email-error" message={errors.email} className="mt-2" />
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full rounded-xl bg-[#254C38] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#193827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254C38] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {processing ? 'Sending reset link…' : 'Email Password Reset Link'}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-[#778076]">
                    <Link href={route('login')} className="inline-flex items-center gap-1.5 font-semibold text-[#254C38] hover:underline">
                        <ArrowLeft size={15} /> Back to sign in
                    </Link>
                </p>
            </section>
        </AuthLayout>
    );
}
