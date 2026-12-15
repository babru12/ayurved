import { Link } from '@inertiajs/react';

const links = [['Dashboard', '/admin'], ['Products', '/admin/products'], ['Categories', '/admin/categories'], ['Orders', '/admin/orders'], ['Customers', '/admin/customers'], ['Coupons', '/admin/coupons']];

export default function AdminSidebar() {
    return <aside className="w-full shrink-0 border-b border-gray-200 bg-white p-4 md:min-h-screen md:w-60 md:border-b-0 md:border-r"><h2 className="mb-5 text-lg font-semibold text-[#254C38]">Store Admin</h2><nav aria-label="Admin navigation" className="flex gap-2 overflow-x-auto md:flex-col">{links.map(([label, href]) => <Link key={label} href={href} className="rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-[#EAECDD]">{label}</Link>)}</nav></aside>;
}
