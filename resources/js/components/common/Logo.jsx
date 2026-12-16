import { Link } from '@inertiajs/react';

export default function Logo({ className = '', compact = false }) {
    return (
        <Link href="/" aria-label="Tijo City 45 home" className={`inline-flex shrink-0 items-center gap-2 ${className}`}>
            <img src="/logo/logo3.webp" alt="" className={`${compact ? 'h-22 w-22' : 'h-21 w-21 md:h-22 md:w-22'} object-contain`} />
            <span className="flex flex-col leading-tight">
                <span className="text-sm font-semibold tracking-wide text-current">Tijo City 45</span>
                <span className="mt-1 text-[8px] tracking-[0.12em] text-current/70">AYURVEDA · HEALTH · HAPPINESS</span>
            </span>
        </Link>
    );
}
