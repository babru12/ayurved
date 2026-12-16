import Logo from '@/components/common/Logo';

export default function AuthLayout({ children }) {
    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F6F5EF] px-4 py-10 font-lato sm:px-6">
            <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-[#DDE4D4]/70 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-[#E9DDC8]/60 blur-3xl" />
            <div className="relative z-10 w-full max-w-md">
                <div className="mb-7 flex justify-center"><Logo compact className="text-[#254C38]" /></div>
                {children}
                <p className="mt-6 text-center text-xs text-[#778076]">Thoughtful wellness, rooted in nature.</p>
            </div>
        </main>
    );
}
