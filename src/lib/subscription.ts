import { AxiosError } from "axios";

import type { MembershipPlan, SubscriptionStatus } from "@/types/subscription";

// Free consultations before a membership is needed, for pages shown before sign-in (the
// signed-in app reads trial_limit from the server). Must match the backend's
// TRIAL_CONSULTATION_LIMIT; change both together.
export const FREE_TRIAL_CONSULTATIONS = 15;

export function isSubscriptionBlocked(error: unknown): boolean {
    return error instanceof AxiosError && error.response?.status === 402;
}

export function getSubscriptionStatusFromError(error: unknown): SubscriptionStatus | null {
    if (error instanceof AxiosError && error.response?.status === 402) {
        return (error.response.data?.detail as SubscriptionStatus) ?? null;
    }
    return null;
}

export function formatTaka(amount: number): string {
    return `৳${amount.toLocaleString("en-BD")}`;
}

export function formatUntilDate(iso: string | null): string {
    if (!iso) return "";
    return new Date(iso).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

export function pluralizeConsultations(count: number): string {
    return `${count.toLocaleString("en-BD")} consultation${count === 1 ? "" : "s"}`;
}

// Plans run 30 days, which doctors read as a month.
export function formatPlanPeriod(plan: MembershipPlan): string {
    return plan.validity_days === 30 ? "month" : `${plan.validity_days} days`;
}

// Buying several months multiplies both the allowance and the validity.
export function planTotals(plan: MembershipPlan, months: number) {
    return {
        amount: plan.price * months,
        consultations: plan.consultations * months,
        validityDays: plan.validity_days * months,
    };
}

export type StatusTone = "good" | "neutral" | "warning" | "pending";

export interface MembershipStatusSummary {
    label: string;
    detail: string;
    // Fits the navbar pill.
    short: string;
    tone: StatusTone;
}

// One wording for the navbar pill, the account badge and the membership page.
export function summarizeMembership(status: SubscriptionStatus): MembershipStatusSummary {
    const remaining = pluralizeConsultations(status.consultations_remaining);
    const membership = status.membership;

    if (!status.allowed && status.pending_payment) {
        return {
            label: "Payment under review",
            detail: "Your membership starts once it's approved",
            short: "Payment under review",
            tone: "pending",
        };
    }
    if (status.state === "trial") {
        return {
            label: "Free trial",
            detail: `${remaining} left of ${status.trial_limit}`,
            short: `Trial · ${status.consultations_remaining} left`,
            tone: "neutral",
        };
    }
    if (status.state === "active" && membership) {
        return {
            label: membership.plan_name,
            detail: `${remaining} left · until ${formatUntilDate(membership.ends_at)}`,
            short: `${status.consultations_remaining} left · until ${formatUntilDate(membership.ends_at)}`,
            tone: status.nudge_level === "membership_low" ? "warning" : "good",
        };
    }
    if (status.lock_reason === "allowance_used") {
        return { label: "All consultations used", detail: "Renew to continue", short: "Consultations used up", tone: "warning" };
    }
    if (status.lock_reason === "expired") {
        return { label: "Membership expired", detail: "Renew to continue", short: "Membership expired", tone: "warning" };
    }
    return { label: "Free trial ended", detail: "Choose a plan to continue", short: "Trial ended", tone: "warning" };
}
