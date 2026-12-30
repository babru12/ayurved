import Seo from '@/components/common/Seo';
import AccountLayout from '@/layouts/frontend/AccountLayout';
import UpdatePasswordForm from '@/pages/Profile/Partials/UpdatePasswordForm';
import DeleteUserForm from '@/pages/Profile/Partials/DeleteUserForm';

export default function Settings() {
    return (
        <AccountLayout active="settings" title="Account settings" description="Manage your password and account security.">
            <Seo title="Account settings" description="Manage your tijocity45 password and account security." robots="noindex,nofollow" />
            <div className="space-y-5">
                <section className="rounded-2xl border border-[#E8E5D9] bg-white p-5 sm:p-7">
                    <UpdatePasswordForm />
                </section>
                <section className="rounded-2xl border border-red-100 bg-white p-5 sm:p-7">
                    <DeleteUserForm />
                </section>
            </div>
        </AccountLayout>
    );
}
