import Logo from '@/components/common/Logo';

export default function AuthLayout({ children }) {
    return <main className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F4] px-5 py-10"><Logo className="mb-8" /><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm">{children}</div></main>;
}
