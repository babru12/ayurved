import { useState } from 'react';
import axios from 'axios';
import { CheckCircle2, Loader2, MapPin, Truck, XCircle } from 'lucide-react';

export default function PincodeChecker({
    initialPincode = '',
    invoiceAmount = 499,
    weightGrams = 250,
    onResult,
    className = '',
}) {
    const [pincode, setPincode] = useState(initialPincode);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);

    const check = async (event) => {
        if (event) event.preventDefault();
        const cleaned = pincode.trim();
        if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
            const invalid = {
                serviceable: false,
                pincode: cleaned,
                message: 'Please enter a valid 6-digit Indian PIN code.',
            };
            setResult(invalid);
            onResult?.(invalid);
            return;
        }

        setLoading(true);
        try {
            const { data } = await axios.post(route('shipping.check-pincode'), {
                pincode: cleaned,
                is_cod: false,
                invoice_amount: invoiceAmount,
                weight_grams: weightGrams,
            });
            setResult(data);
            onResult?.(data);
        } catch (err) {
            const fallback = {
                serviceable: false,
                pincode: cleaned,
                message: err?.response?.data?.message || 'Unable to check PIN code serviceability right now.',
            };
            setResult(fallback);
            onResult?.(fallback);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`rounded-2xl border border-[#E8E5D9] bg-[#F6F5EF] p-4 ${className}`}>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#9B7847]">
                <Truck size={15} />
                <span>Check Delivery Availability</span>
            </div>
            <p className="mt-1 text-xs text-[#697467]">
                Enter your 6-digit Indian PIN code for estimated delivery dates.
            </p>

            <form onSubmit={check} className="mt-3 flex gap-2">
                <div className="relative flex-1">
                    <MapPin size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#899286]" />
                    <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="e.g. 751001"
                        aria-label="Delivery PIN code"
                        className="w-full rounded-xl border border-[#D8D8C9] bg-white py-2.5 pl-9 pr-3 text-sm font-medium text-[#243B2D] outline-none transition focus:border-[#254C38]"
                    />
                </div>
                <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#254C38] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#193827] disabled:opacity-60"
                >
                    {loading && <Loader2 size={14} className="animate-spin" />}
                    {loading ? 'Checking' : 'Check'}
                </button>
            </form>

            {result && (
                <div
                    role="status"
                    className={`mt-3 flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs leading-5 ${
                        result.serviceable
                            ? 'border border-emerald-200 bg-emerald-50 text-emerald-900'
                            : 'border border-red-200 bg-red-50 text-red-800'
                    }`}
                >
                    {result.serviceable ? (
                        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-700" />
                    ) : (
                        <XCircle size={16} className="mt-0.5 shrink-0 text-red-600" />
                    )}
                    <div>
                        <p className="font-semibold">
                            {result.serviceable
                                ? `Deliverable to ${result.pincode}${result.city ? ` (${result.city}${result.state ? `, ${result.state}` : ''})` : ''}`
                                : 'Not serviceable'}
                        </p>
                        <p className="mt-0.5">
                            {result.serviceable ? (
                                <>
                                    Est. delivery: <strong>{result.expected_delivery}</strong> via {result.carrier || 'Ekart Logistics'}.
                                </>
                            ) : (
                                result.message
                            )}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
