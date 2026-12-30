import InputError from '@/components/InputError';
import PasswordInput from '@/components/common/PasswordInput';
import Seo from '@/components/common/Seo';
import AuthLayout from '@/layouts/frontend/AuthLayout';
import { useForm } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';

const inputClassName = 'w-full rounded-xl border border-[#E2E5DD] bg-[#FCFCFA] px-4 py-3 text-sm text-[#243B2D] outline-none transition placeholder:text-[#9AA197] focus:border-[#55745C] focus:bg-white focus:ring-4 focus:ring-[#254C38]/[0.08]';

export default function ConfirmPassword() {
    const { data, setData, post, processing, errors, reset } = useForm({
        password: '',
    });

    const submit = (event) => {
        event.preventDefault();
        post(route('password.confirm'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <AuthLayout>
            <Seo title="Confirm Password" description="Confirm your password to continue on tijocity45." robots="noindex,nofollow" />

            <section className="rounded-3xl border border-white/80 bg-white/95 p-6 shadow-xl shadow-[#243B2D]/[0.08] sm:p-8">
                <div className="mb-6 text-center">
                    <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0EFE5] text-[#254C38]">
                        <ShieldCheck size={22} />
                    </span>
                    <h1 className="font-lora text-3xl font-medium tracking-tight text-[#254C38]">Confirm password</h1>
                    <p className="mt-2 text-sm leading-6 text-[#778076]">
                        This is a secure area. Please confirm your password before continuing.
                    </p>
                </div>

                <form onSubmit={submit} className="space-y-5">
                    <div>
                        <label htmlFor="password" className="text-sm font-semibold text-[#344238]">Password</label>
                        <PasswordInput
                            id="password"
                            name="password"
                            value={data.password}
                            wrapperClassName="mt-2"
                            className={inputClassName}
                            isFocused={true}
                            autoComplete="current-password"
                            required
                            placeholder="Enter your password"
                            onChange={(event) => setData('password', event.target.value)}
                        />
                        <InputError message={errors.password} className="mt-2" />
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full rounded-xl bg-[#254C38] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#193827] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {processing ? 'Confirming…' : 'Confirm'}
                    </button>
                </form>
            </section>
        </AuthLayout>
    );
}
