import { Link } from '@inertiajs/react';

export default function Pagination({ links = [] }) {
    if (links.length < 2) return null;

    return (
        <nav aria-label="Pagination" className="mt-6 flex flex-wrap gap-2">
            {links.map((link, index) => (
                <Link
                    key={`${link.label}-${index}`}
                    href={link.url ?? '#'}
                    preserveScroll
                    aria-current={link.active ? 'page' : undefined}
                    aria-disabled={!link.url}
                    className={`rounded-md border px-3 py-2 text-sm ${link.active ? 'border-[#254C38] bg-[#254C38] text-white' : 'border-gray-200 text-gray-700'} ${!link.url ? 'pointer-events-none opacity-50' : 'hover:bg-gray-50'}`}
                >
                    {link.label.replace(/&laquo;|&raquo;/g, '')}
                </Link>
            ))}
        </nav>
    );
}
