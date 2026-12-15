import { Link } from '@inertiajs/react';

export default function Breadcrumb({ items = [] }) {
    return (
        <nav aria-label="Breadcrumb" className="text-sm text-gray-500">
            <ol className="flex flex-wrap items-center gap-2">
                {items.map((item, index) => (
                    <li key={`${item.label}-${index}`} className="flex items-center gap-2">
                        {index > 0 && <span aria-hidden="true">/</span>}
                        {item.href && index < items.length - 1 ? (
                            <Link href={item.href} className="hover:text-[#254C38]">{item.label}</Link>
                        ) : (
                            <span aria-current={index === items.length - 1 ? 'page' : undefined}>{item.label}</span>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    );
}
