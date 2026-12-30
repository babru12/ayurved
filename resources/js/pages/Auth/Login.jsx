import InputError from '@/components/InputError';
import GoogleAuthButton from '@/components/common/GoogleAuthButton';
import PasswordInput from '@/components/common/PasswordInput';
import AuthLayout from '@/layouts/frontend/AuthLayout';
import { Link, useForm, usePage } from '@inertiajs/react';
import Seo from '@/components/common/Seo';

const inputClassName = 'mt-2 w-full rounded-xl border border-[#E2E5DD] bg-[#FCFCFA] px-4 py-3 text-sm text-[#243B2D] outline-none transition placeholder:text-[#9AA197] focus:border-[#55745C] focus:bg-white focus:ring-4 focus:ring-[#254C38]/[0.08]';

export default function Login({ status, canResetPassword }) {
    const { errors: pageErrors, flash } = usePage().props;
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });
    const redirectError = flash?.error || (!errors.email ? pageErrors?.email : null);

    const submit = (event) => {
        event.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    return (
        <AuthLayout>
            <Seo title="Log in" description="Sign in to your tijocity45 account." robots="noindex,nofollow" />
            <section className="rounded-3xl border border-white/80 bg-white/95 p-6 shadow-xl shadow-[#243B2D]/[0.08] sm:p-8">
                <div className="mb-7 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A47C45]">Welcome back</p>
                    <h1 className="mt-2 font-lora text-3xl font-medium tracking-tight text-[#254C38]">Sign in to your account</h1>
                    <p className="mt-2 text-sm leading-6 text-[#778076]">Continue your everyday wellness journey.</p>
                </div>

                {status && <p role="status" className="mb-5 rounded-xl bg-[#EDF4EA] px-4 py-3 text-sm text-[#31543A]">{status}</p>}
                {redirectError && (
                    <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {redirectError}
                    </p>
                )}

                <GoogleAuthButton label="Continue with Google" />

                <div className="my-6 flex items-center gap-4 text-xs text-[#9AA197]">
                    <span className="h-px flex-1 bg-[#E9EBE5]" />
                    <span>or sign in with email</span>
                    <span className="h-px flex-1 bg-[#E9EBE5]" />
                </div>

                <form onSubmit={submit} className="space-y-5">
                    <div>
                        <label htmlFor="email" className="text-sm font-semibold text-[#344238]">Email address</label>
                        <input
                            id="email"
                            type="email"
                            name="email"
                            value={data.email}
                            onChange={(event) => setData('email', event.target.value)}
                            autoComplete="username"
                            autoFocus
                            required
                            placeholder="you@example.com"
                            aria-invalid={Boolean(errors.email)}
                            aria-describedby={errors.email ? 'email-error' : undefined}
                            className={inputClassName}
                        />
                        <InputError id="email-error" message={errors.email} className="mt-2" />
                    </div>

                    <div>
                        <div className="flex items-center justify-between gap-3">
                            <label htmlFor="password" className="text-sm font-semibold text-[#344238]">Password</label>
                            {canResetPassword && <Link href={route('password.request')} className="text-xs font-semibold text-[#55745C] hover:text-[#254C38]">Forgot password?</Link>}
                        </div>
                        <PasswordInput
                            id="password"
                            name="password"
                            value={data.password}
                            onChange={(event) => setData('password', event.target.value)}
                            autoComplete="current-password"
                            required
                            placeholder="Enter your password"
                            aria-invalid={Boolean(errors.password)}
                            aria-describedby={errors.password ? 'password-error' : undefined}
                            wrapperClassName="mt-2"
                            className={inputClassName.replace('mt-2 ', '')}
                        />
                        <InputError id="password-error" message={errors.password} className="mt-2" />
                    </div>

                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#657067]">
                        <input
                            type="checkbox"
                            name="remember"
                            checked={data.remember}
                            onChange={(event) => setData('remember', event.target.checked)}
                            className="h-4 w-4 rounded border-[#C9CEC4] text-[#254C38] focus:ring-[#254C38]"
                        />
                        Remember me
                    </label>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full rounded-xl bg-[#254C38] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#193827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254C38] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {processing ? 'Signing in…' : 'Sign in'}
                    </button>
                </form>

                <p className="mt-7 text-center text-sm text-[#778076]">
                    New to tijocity45? <Link href={route('register')} className="font-semibold text-[#254C38] hover:underline">Create an account</Link>
                </p>
            </section>
        </AuthLayout>
    );
}
