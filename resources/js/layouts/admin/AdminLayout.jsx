import AdminHeader from './AdminHeader';
import AdminSidebar from './AdminSidebar';

export default function AdminLayout({ children, title }) {
    return <div className="min-h-screen bg-gray-50 md:flex"><AdminSidebar /><div className="min-w-0 flex-1"><AdminHeader title={title} /><main className="p-6">{children}</main></div></div>;
}
