import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSubmitPaymentClaim } from "@/hooks/use-subscription";
import { handleError } from "@/lib/utils";

interface PaidClaimFormProps {
    planCode: string;
    months: number;
    onSubmitted: () => void;
}

export default function PaidClaimForm({ planCode, months, onSubmitted }: PaidClaimFormProps) {
    const [txnRef, setTxnRef] = useState("");
    const [senderMsisdn, setSenderMsisdn] = useState("");
    const { mutateAsync, isPending } = useSubmitPaymentClaim();
    const txnRefId = useId();
    const senderId = useId();

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        try {
            await mutateAsync({
                plan_code: planCode,
                months,
                method: "bkash",
                txn_ref: txnRef.trim(),
                sender_msisdn: senderMsisdn.trim(),
            });
            onSubmitted();
        } catch (error) {
            handleError(error, "Could not submit your payment. Please try again.");
        }
    };

    return (
        <form className="space-y-4" onSubmit={submit}>
            <div>
                <h3 className="font-semibold text-slate-800">Confirm your payment</h3>
                <p className="text-sm text-slate-500">Enter the details from your bKash confirmation.</p>
            </div>

            <div className="space-y-3">
                <div className="space-y-1.5">
                    <label htmlFor={txnRefId} className="text-sm font-medium text-slate-600">Transaction ID</label>
                    <Input
                        id={txnRefId}
                        value={txnRef}
                        onChange={(e) => setTxnRef(e.target.value)}
                        placeholder="e.g. 8N7A6B5C4D"
                        autoCapitalize="characters"
                        autoComplete="off"
                        minLength={4}
                        maxLength={40}
                        required
                    />
                </div>
                <div className="space-y-1.5">
                    <label htmlFor={senderId} className="text-sm font-medium text-slate-600">Sender number</label>
                    <Input
                        id={senderId}
                        value={senderMsisdn}
                        onChange={(e) => setSenderMsisdn(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        inputMode="tel"
                        autoComplete="tel"
                        minLength={6}
                        maxLength={20}
                        required
                    />
                </div>
            </div>

            <Button type="submit" className="min-h-11 w-full" size="lg" disabled={isPending}>
                {isPending ? "Submitting…" : "Submit for review"}
            </Button>
        </form>
    );
}
