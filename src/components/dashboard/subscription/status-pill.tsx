import { useSubscriptionStatus } from "@/hooks/use-subscription";
import { summarizeMembership } from "@/lib/subscription";

import { STATUS_TONE_CLASSES } from "./status-tone";

export default function SubscriptionStatusPill() {
    const { data: status } = useSubscriptionStatus();
    if (!status) return null;

    const summary = summarizeMembership(status);

    return (
        <span
            className={`mt-2 inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${STATUS_TONE_CLASSES[summary.tone]}`}
        >
            {summary.short}
        </span>
    );
}
