import { formatUntilDate, pluralizeConsultations, summarizeMembership, type StatusTone } from "@/lib/subscription";
import type { SubscriptionStatus } from "@/types/subscription";

import { STATUS_TONE_CLASSES } from "./status-tone";

function allowanceOf(status: SubscriptionStatus): number {
    return status.membership?.consultations ?? status.trial_limit;
}

// The renewal status, which can differ from the label: an active doctor may also have a renewal under review.
function renewalStatusOf(status: SubscriptionStatus): { label: string; tone: StatusTone } {
    if (status.pending_payment) return { label: "Payment under review", tone: "pending" };
    if (status.state === "active") return { label: "Active", tone: "good" };
    if (status.state === "trial") return { label: "Trial", tone: "neutral" };
    return { label: "Renewal needed", tone: "warning" };
}

function RemainingBar({ remaining, total }: { remaining: number; total: number }) {
    const percent = total > 0 ? Math.min(100, Math.round((remaining / total) * 100)) : 0;
    return (
        <div
            className="h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Consultations left"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={remaining}
        >
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${percent}%` }} />
        </div>
    );
}

export default function MembershipSummary({ status }: { status: SubscriptionStatus }) {
    const summary = summarizeMembership(status);
    const showsUsage = status.state === "trial" || status.state === "active";
    const total = allowanceOf(status);
    const renewal = renewalStatusOf(status);

    return (
        <section aria-label="Your membership" className="rounded-2xl border border-brand-100 bg-brand-50/60 px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-brand-700/70">Your membership</p>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_TONE_CLASSES[renewal.tone]}`}>
                    {renewal.label}
                </span>
            </div>

            <p className="mt-1 text-lg font-semibold text-brand-800">{summary.label}</p>

            {showsUsage ? (
                <div className="mt-3 space-y-2">
                    <p className="text-sm text-slate-600">
                        <span className="text-2xl font-bold text-slate-900">{status.consultations_remaining.toLocaleString("en-BD")}</span>{" "}
                        of {pluralizeConsultations(total)} left
                    </p>
                    <RemainingBar remaining={status.consultations_remaining} total={total} />
                    {status.membership && (
                        <p className="text-sm text-slate-500">Valid until {formatUntilDate(status.membership.ends_at)}</p>
                    )}
                </div>
            ) : (
                <p className="mt-1 text-sm text-slate-600">{summary.detail}</p>
            )}
        </section>
    );
}
