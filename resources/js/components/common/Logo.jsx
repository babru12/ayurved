import { Link } from '@inertiajs/react';

export default function Logo({ className = '' }) {
    return (
        <Link href="/" className={`inline-flex flex-col text-2xl font-bold tracking-tight text-[#254C38] ${className}`}>
            <span>Ayur<span className="font-light text-[#B58A51]">Veda.</span></span>
            <span className="text-[9px] font-normal tracking-[4px] text-[#8B8B78]">NATURE'S WISDOM</span>
        </Link>
    );
}
