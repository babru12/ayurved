import { useState } from 'react';
import PrimaryButton from '@/components/PrimaryButton';
import SignOutModal from '@/components/common/SignOutModal';
import GuestLayout from '@/layouts/GuestLayout';
import { Head, router, useForm } from '@inertiajs/react';

export default function VerifyEmail({ status }) {
    const { post, processing } = useForm({});
    const [confirmSignOut, setConfirmSignOut] = useState(false);
    const [signingOut, setSigningOut] = useState(false);

    const submit = (e) => {
        e.preventDefault();

        post(route('verification.send'));
    };

    const handleSignOut = () => {
        setSigningOut(true);
        router.post(route('logout'), {}, {
            onFinish: () => {
                setSigningOut(false);
                setConfirmSignOut(false);
            },
        });
    };

    return (
        <GuestLayout>
            <Head title="Email Verification" />

            <div className="mb-4 text-sm text-gray-600">
                Thanks for signing up! Before getting started, could you verify
                your email address by clicking on the link we just emailed to
                you? If you didn't receive the email, we will gladly send you
                another.
            </div>

            {status === 'verification-link-sent' && (
                <div className="mb-4 text-sm font-medium text-green-600">
                    A new verification link has been sent to the email address
                    you provided during registration.
                </div>
            )}

            <form onSubmit={submit}>
                <div className="mt-4 flex items-center justify-between">
                    <PrimaryButton disabled={processing}>
                        Resend Verification Email
                    </PrimaryButton>

                    <button
                        type="button"
                        onClick={() => setConfirmSignOut(true)}
                        className="rounded-md text-sm text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                    >
                        Log Out
                    </button>
                </div>
            </form>

            <SignOutModal
                show={confirmSignOut}
                onClose={() => setConfirmSignOut(false)}
                onConfirm={handleSignOut}
                processing={signingOut}
            />
        </GuestLayout>
    );
}
