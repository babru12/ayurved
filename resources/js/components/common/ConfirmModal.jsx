import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
    show = false,
    title,
    description,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    tone = 'danger',
    processing = false,
    onClose,
    onConfirm,
}) {
    useEffect(() => {
        if (!show) {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (event.key === 'Escape' && !processing) {
                onClose?.();
            }
        };

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [show, onClose, processing]);

    if (!show || typeof document === 'undefined') {
        return null;
    }

    const isDanger = tone === 'danger';

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            aria-describedby="confirm-modal-desc"
            className="fixed inset-0 z-[90] flex items-center justify-center p-4"
        >
            <button
                type="button"
                aria-label="Close confirmation dialog"
                onClick={() => !processing && onClose?.()}
                className="fixed inset-0 z-0 bg-black/50 backdrop-blur-[2px]"
            />

            <div className="relative z-10 w-full max-w-sm overflow-hidden rounded-3xl border border-[#E8E5D9] bg-white p-6 shadow-2xl shadow-[#243B2D]/20">
                <button
                    type="button"
                    aria-label="Close"
                    disabled={processing}
                    onClick={() => onClose?.()}
                    className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#697467] transition hover:bg-[#F0EFE5] hover:text-[#254C38] disabled:opacity-50"
                >
                    <X size={18} />
                </button>

                <span
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                        isDanger ? 'bg-red-50 text-red-700' : 'bg-[#F0EFE5] text-[#254C38]'
                    }`}
                >
                    <AlertTriangle size={22} />
                </span>

                <h2 id="confirm-modal-title" className="mt-4 font-lora text-2xl font-medium text-[#254C38]">
                    {title}
                </h2>
                <p id="confirm-modal-desc" className="mt-2 text-sm leading-6 text-[#697467]">
                    {description}
                </p>

                <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        disabled={processing}
                        onClick={() => onClose?.()}
                        className="inline-flex items-center justify-center rounded-full border border-[#D8D8C9] px-5 py-2.5 text-sm font-semibold text-[#254C38] transition hover:bg-[#F0EFE5] disabled:opacity-50"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        disabled={processing}
                        onClick={() => onConfirm?.()}
                        className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-60 ${
                            isDanger ? 'bg-red-700 hover:bg-red-800' : 'bg-[#254C38] hover:bg-[#193827]'
                        }`}
                    >
                        {processing ? 'Please wait…' : confirmLabel}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}
