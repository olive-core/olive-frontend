import { Button } from "@/components/ui/button";
import { formatPlanPeriod, formatTaka, planTotals, pluralizeConsultations } from "@/lib/subscription";
import type { MembershipPlan, SubscriptionStatus } from "@/types/subscription";

import EarlyRenewalNotice from "./early-renewal-notice";

function MonthOptions({ options, value, onChange }: { options: number[]; value: number; onChange: (months: number) => void }) {
    return (
        <div>
            <p className="mb-2 text-sm font-medium text-slate-600">Months</p>
            <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-100 p-1" role="group" aria-label="Months">
                {options.map((option) => (
                    <button
                        key={option}
                        type="button"
                        onClick={() => onChange(option)}
                        aria-pressed={value === option}
                        aria-label={`${option} month${option === 1 ? "" : "s"}`}
                        className={`min-h-11 cursor-pointer rounded-xl text-base font-semibold transition ${
                            value === option ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        {option}
                    </button>
                ))}
            </div>
        </div>
    );
}

interface PlanReviewProps {
    status: SubscriptionStatus;
    plan: MembershipPlan;
    months: number;
    onMonthsChange: (months: number) => void;
    onContinue: () => void;
}

export default function PlanReview({ status, plan, months, onMonthsChange, onContinue }: PlanReviewProps) {
    const totals = planTotals(plan, months);

    return (
        <div className="space-y-5">
            <div>
                <p className="text-sm text-slate-500">Your plan</p>
                <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
                <p className="text-sm text-slate-600">
                    {formatTaka(plan.price)} / {formatPlanPeriod(plan)} · {plan.consultations.toLocaleString("en-BD")} consultations
                </p>
            </div>

            {status.month_options.length > 1 && (
                <MonthOptions options={status.month_options} value={months} onChange={onMonthsChange} />
            )}

            <div className="space-y-1 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm text-slate-500">Total</span>
                    <span className="text-xl font-bold text-slate-900">{formatTaka(totals.amount)}</span>
                </div>
                <p className="text-sm text-slate-500">
                    {pluralizeConsultations(totals.consultations)} for {totals.validityDays} days from approval, or until they&apos;re
                    used, whichever comes first. Unused consultations expire at the end.
                </p>
            </div>

            <EarlyRenewalNotice status={status} />

            <Button className="min-h-11 w-full" size="lg" onClick={onContinue}>
                Continue to payment
            </Button>
        </div>
    );
}
