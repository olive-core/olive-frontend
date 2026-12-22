import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatTaka } from "@/lib/subscription";

interface PaymentInstructionsProps {
    bkashNumber: string;
    amount: number;
    purchaseLabel: string;
    onPaid: () => void;
}

function CopyableRow({ label, value }: { label: string; value: string }) {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
                <p className="break-words font-semibold text-slate-800">{value}</p>
            </div>
            <Button variant="ghost" size="icon-sm" className="size-11" aria-label={`Copy ${label}`} onClick={copy}>
                {copied ? <CheckIcon className="text-brand-600" /> : <CopyIcon />}
            </Button>
        </div>
    );
}

export default function PaymentInstructions({ bkashNumber, amount, purchaseLabel, onPaid }: PaymentInstructionsProps) {
    return (
        <div className="space-y-4">
            <div>
                <h3 className="break-words font-semibold text-slate-800">Send payment via bKash</h3>
                <p className="text-sm text-slate-500">{purchaseLabel}</p>
                <p className="mt-2 text-sm text-slate-500">
                    Use <span className="font-semibold text-slate-700">Send Money</span> to the number below, then enter the
                    transaction ID from your bKash confirmation.
                </p>
            </div>

            <div className="space-y-2">
                <CopyableRow label="bKash number" value={bkashNumber} />
                <CopyableRow label="Amount" value={formatTaka(amount)} />
            </div>

            <Button className="min-h-11 w-full" size="lg" onClick={onPaid}>
                I&apos;ve paid
            </Button>
        </div>
    );
}
