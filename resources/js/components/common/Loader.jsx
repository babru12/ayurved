export default function Loader({ label = 'Loading…' }) {
    return (
        <div role="status" className="flex items-center justify-center gap-3 p-8 text-sm text-gray-600">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#254C38]/20 border-t-[#254C38]" />
            <span>{label}</span>
        </div>
    );
}
