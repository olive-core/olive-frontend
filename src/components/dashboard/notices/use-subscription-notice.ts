import { useSubscriptionStatus } from "@/hooks/use-subscription";
import { pluralizeConsultations } from "@/lib/subscription";
import type { DashboardNotice } from "./notice";

// Warns on the last few consultations of the trial or a membership. Hidden while a
// renewal is under review, since the doctor has already acted.
export function useSubscriptionNotice(): DashboardNotice | null {
    const { data: status } = useSubscriptionStatus();

    if (!status || status.nudge_level === "none" || status.pending_payment) return null;

    const remaining = pluralizeConsultations(status.consultations_remaining);
    const message =
        status.nudge_level === "trial_low"
            ? `${remaining} left in your free trial. Choose a plan to keep going.`
            : `${remaining} left in your membership. Renew to keep going.`;

    return {
        id: `subscription-${status.nudge_level}`,
        tone: "warning",
        message,
        action: { label: "View membership", to: "/doctor/billing" },
    };
}
