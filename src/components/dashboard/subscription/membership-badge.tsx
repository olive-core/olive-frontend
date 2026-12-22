import { Link } from "@tanstack/react-router";
import { BadgeCheckIcon } from "lucide-react";

import { useSubscriptionStatus } from "@/hooks/use-subscription";
import { summarizeMembership } from "@/lib/subscription";

export default function MembershipBadge() {
    const { data: status } = useSubscriptionStatus();
    if (!status) return null;

    const summary = summarizeMembership(status);

    return (
        <Link
            to="/doctor/billing"
            className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 px-5 py-4 transition hover:bg-brand-50"
        >
            <div className="flex items-center gap-3">
                <BadgeCheckIcon className="size-5 shrink-0 text-brand-600" />
                <span className="font-semibold text-brand-800">{summary.label}</span>
            </div>
            <span className="text-right text-sm font-medium text-brand-700">{summary.detail}</span>
        </Link>
    );
}
