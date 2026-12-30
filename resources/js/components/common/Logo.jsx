import { Link } from '@inertiajs/react';

export default function Logo({ className = '', compact = false }) {
    return (
        <Link href="/" aria-label="tijocity45 home" className={`inline-flex shrink-0 items-center gap-2 ${className}`}>
            <img
                src="/logo/logo3.webp"
                alt="tijocity45"
                className={`${compact ? 'h-10 w-10 sm:h-12 sm:w-12' : 'h-11 w-11 sm:h-14 sm:w-14'} shrink-0 object-contain`}
            />
            <span className="flex flex-col leading-tight">
                <span className="whitespace-nowrap text-sm font-semibold tracking-wide text-current sm:text-base">tijocity45</span>
                <span className="mt-0.5 hidden whitespace-nowrap text-[8px] tracking-[0.12em] text-current/70 sm:block">AYURVEDA · HEALTH · HAPPINESS</span>
            </span>
        </Link>
    );
}
