import { Link } from '@inertiajs/react';

export default function AdminHeader({ title = 'Dashboard' }) {
    return <header className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4"><h1 className="text-lg font-semibold text-gray-900">{title}</h1><Link href="/" className="text-sm text-[#254C38] hover:underline">View store</Link></header>;
}
