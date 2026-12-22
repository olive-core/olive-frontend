import { InfoIcon } from "lucide-react";

import { formatUntilDate, pluralizeConsultations } from "@/lib/subscription";
import type { SubscriptionStatus } from "@/types/subscription";

// Renewing early starts a fresh membership and the running one's unused consultations
// end with it, so the doctor is told before they pay.
export default function EarlyRenewalNotice({ status }: { status: SubscriptionStatus }) {
    const membership = status.membership;
    if (status.state !== "active" || !membership || status.consultations_remaining === 0) return null;

    return (
        <div role="note" className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <InfoIcon className="mt-0.5 size-4 shrink-0" />
            <p>
                Your current {membership.plan_name} membership still has{" "}
                <span className="font-semibold">{pluralizeConsultations(status.consultations_remaining)}</span> until{" "}
                {formatUntilDate(membership.ends_at)}. Once this payment is approved, the new membership replaces it and those
                consultations will no longer be available.
            </p>
        </div>
    );
}
