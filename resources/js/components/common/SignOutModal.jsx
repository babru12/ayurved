import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { LogOut, X } from 'lucide-react';

export default function SignOutModal({ show = false, onClose, onConfirm, processing = false }) {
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

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sign-out-modal-title"
            aria-describedby="sign-out-modal-desc"
            className="fixed inset-0 z-[90] flex items-center justify-center p-4"
        >
            <button
                type="button"
                aria-label="Close sign out confirmation"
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

                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                    <LogOut size={22} />
                </span>

                <h2 id="sign-out-modal-title" className="mt-4 font-lora text-2xl font-medium text-[#254C38]">
                    Sign out of tijocity45?
                </h2>
                <p id="sign-out-modal-desc" className="mt-2 text-sm leading-6 text-[#697467]">
                    Your shopping cart and saved addresses stay linked to your account for when you come back.
                </p>

                <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        disabled={processing}
                        onClick={() => onClose?.()}
                        className="inline-flex items-center justify-center rounded-full border border-[#D8D8C9] px-5 py-2.5 text-sm font-semibold text-[#254C38] transition hover:bg-[#F0EFE5] disabled:opacity-50"
                    >
                        Stay signed in
                    </button>
                    <button
                        type="button"
                        disabled={processing}
                        onClick={() => onConfirm?.()}
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-red-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:opacity-60"
                    >
                        <LogOut size={15} />
                        {processing ? 'Signing out…' : 'Sign out'}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}
