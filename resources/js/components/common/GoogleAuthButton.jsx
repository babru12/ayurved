export default function GoogleAuthButton({ label = 'Continue with Google' }) {
    return (
        <a
            href={route('auth.google')}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#E4E5DF] bg-white px-4 py-3 text-sm font-semibold text-[#30352F] transition hover:border-[#C9CEC4] hover:bg-[#FAFAF8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254C38]"
        >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
                <path fill="#4285F4" d="M23.49 12.27c0-.78-.07-1.53-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v2.95h3.87c2.27-2.09 3.57-5.17 3.57-8.59Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.96-1.08 7.95-2.93l-3.87-2.95c-1.08.72-2.46 1.15-4.08 1.15-3.13 0-5.78-2.11-6.73-4.95H1.27v3.05A12 12 0 0 0 12 24Z" />
                <path fill="#FBBC05" d="M5.27 14.32a7.2 7.2 0 0 1 0-4.64V6.63H1.27a12 12 0 0 0 0 10.74l4-3.05Z" />
                <path fill="#EA4335" d="M12 4.73c1.77 0 3.35.61 4.6 1.81l3.44-3.44C17.95 1.13 15.24 0 12 0A12 12 0 0 0 1.27 6.63l4 3.05c.95-2.84 3.6-4.95 6.73-4.95Z" />
            </svg>
            {label}
        </a>
    );
}
