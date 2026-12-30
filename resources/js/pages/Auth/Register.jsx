import InputError from '@/components/InputError';
import GoogleAuthButton from '@/components/common/GoogleAuthButton';
import PasswordInput from '@/components/common/PasswordInput';
import AuthLayout from '@/layouts/frontend/AuthLayout';
import { Link, useForm } from '@inertiajs/react';
import Seo from '@/components/common/Seo';

const inputClassName = 'mt-2 w-full rounded-xl border border-[#E2E5DD] bg-[#FCFCFA] px-4 py-3 text-sm text-[#243B2D] outline-none transition placeholder:text-[#9AA197] focus:border-[#55745C] focus:bg-white focus:ring-4 focus:ring-[#254C38]/[0.08]';

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (event) => {
        event.preventDefault();
        post(route('register'), { onFinish: () => reset('password', 'password_confirmation') });
    };

    return (
        <AuthLayout>
            <Seo title="Create account" description="Create your tijocity45 customer account." robots="noindex,nofollow" />
            <section className="rounded-3xl border border-white/80 bg-white/95 p-6 shadow-xl shadow-[#243B2D]/[0.08] sm:p-8">
                <div className="mb-6 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A47C45]">Join our community</p>
                    <h1 className="mt-2 font-lora text-3xl font-medium tracking-tight text-[#254C38]">Create your account</h1>
                    <p className="mt-2 text-sm leading-6 text-[#778076]">Save your favorites and make checkout easier.</p>
                </div>

                <GoogleAuthButton label="Sign up with Google" />

                <div className="my-5 flex items-center gap-4 text-xs text-[#9AA197]">
                    <span className="h-px flex-1 bg-[#E9EBE5]" />
                    <span>or create an account with email</span>
                    <span className="h-px flex-1 bg-[#E9EBE5]" />
                </div>

                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label htmlFor="name" className="text-sm font-semibold text-[#344238]">Full name</label>
                        <input
                            id="name"
                            name="name"
                            value={data.name}
                            onChange={(event) => setData('name', event.target.value)}
                            autoComplete="name"
                            autoFocus
                            required
                            placeholder="Your name"
                            aria-invalid={Boolean(errors.name)}
                            aria-describedby={errors.name ? 'name-error' : undefined}
                            className={inputClassName}
                        />
                        <InputError id="name-error" message={errors.name} className="mt-2" />
                    </div>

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
                            className={inputClassName}
                        />
                        <InputError id="email-error" message={errors.email} className="mt-2" />
                    </div>

                    <div>
                        <label htmlFor="password" className="text-sm font-semibold text-[#344238]">Password</label>
                        <PasswordInput
                            id="password"
                            name="password"
                            value={data.password}
                            onChange={(event) => setData('password', event.target.value)}
                            autoComplete="new-password"
                            required
                            placeholder="Create a password"
                            aria-invalid={Boolean(errors.password)}
                            aria-describedby={errors.password ? 'password-error' : undefined}
                            wrapperClassName="mt-2"
                            className={inputClassName.replace('mt-2 ', '')}
                        />
                        <InputError id="password-error" message={errors.password} className="mt-2" />
                    </div>

                    <div>
                        <label htmlFor="password_confirmation" className="text-sm font-semibold text-[#344238]">Confirm password</label>
                        <PasswordInput
                            id="password_confirmation"
                            name="password_confirmation"
                            value={data.password_confirmation}
                            onChange={(event) => setData('password_confirmation', event.target.value)}
                            autoComplete="new-password"
                            required
                            placeholder="Enter your password again"
                            aria-invalid={Boolean(errors.password_confirmation)}
                            aria-describedby={errors.password_confirmation ? 'password-confirmation-error' : undefined}
                            wrapperClassName="mt-2"
                            className={inputClassName.replace('mt-2 ', '')}
                        />
                        <InputError id="password-confirmation-error" message={errors.password_confirmation} className="mt-2" />
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="mt-2 w-full rounded-xl bg-[#254C38] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#193827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254C38] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {processing ? 'Creating account…' : 'Create account'}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-[#778076]">
                    Already have an account? <Link href={route('login')} className="font-semibold text-[#254C38] hover:underline">Sign in</Link>
                </p>
            </section>
        </AuthLayout>
    );
}
