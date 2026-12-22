import { Button } from "@/components/ui/button";
import { formatTaka, planTotals, pluralizeConsultations } from "@/lib/subscription";
import type { MembershipPlan, SubscriptionStatus } from "@/types/subscription";

import EarlyRenewalNotice from "./early-renewal-notice";

function formatPerConsultation(plan: MembershipPlan): string {
    const perConsultation = plan.price / plan.consultations;
    return `৳${perConsultation.toLocaleString("en-BD", { maximumFractionDigits: 2 })} per consultation`;
}

function PlanOption({ plan, selected, onSelect }: { plan: MembershipPlan; selected: boolean; onSelect: () => void }) {
    return (
        <button
            type="button"
            onClick={onSelect}
            aria-pressed={selected}
            className={`w-full cursor-pointer rounded-2xl border-2 p-4 text-left transition ${
                selected ? "border-brand-500 bg-brand-50" : "border-slate-200 hover:border-slate-300"
            }`}
        >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="font-semibold text-slate-800">{plan.name}</span>
                <span className="text-xl font-bold text-slate-900">{formatTaka(plan.price)}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm text-slate-500">
                <span>
                    {pluralizeConsultations(plan.consultations)} · {plan.validity_days} days
                </span>
                <span>{formatPerConsultation(plan)}</span>
            </div>
            {plan.tagline && <p className="mt-2 text-sm font-medium text-brand-700">{plan.tagline}</p>}
        </button>
    );
}

function MonthOptions({ options, value, onChange }: { options: number[]; value: number; onChange: (months: number) => void }) {
    return (
        <div>
            <p className="mb-2 text-sm font-medium text-slate-600">Months</p>
            <div className="grid grid-cols-4 gap-2">
                {options.map((option) => (
                    <button
                        key={option}
                        type="button"
                        onClick={() => onChange(option)}
                        aria-pressed={value === option}
                        aria-label={`${option} month${option === 1 ? "" : "s"}`}
                        className={`min-h-11 cursor-pointer rounded-xl border-2 py-2 text-center transition ${
                            value === option
                                ? "border-brand-500 bg-brand-50 text-brand-700"
                                : "border-slate-200 text-slate-600 hover:border-slate-300"
                        }`}
                    >
                        <span className="block text-lg font-semibold">{option}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}

interface PlanPickerProps {
    status: SubscriptionStatus;
    planCode: string | null;
    months: number;
    onPlanChange: (planCode: string) => void;
    onMonthsChange: (months: number) => void;
    onContinue: () => void;
}

export default function PlanPicker({ status, planCode, months, onPlanChange, onMonthsChange, onContinue }: PlanPickerProps) {
    const plan = status.plans.find((option) => option.code === planCode);
    const totals = plan ? planTotals(plan, months) : null;

    return (
        <div className="space-y-5">
            <div>
                <h3 className="text-lg font-semibold text-slate-800">Choose a plan</h3>
                <p className="mt-1 text-sm text-slate-500">Every plan includes all of Olive. Plans differ only in how many consultations they include.</p>
            </div>

            <div className="space-y-3">
                {status.plans.map((option) => (
                    <PlanOption
                        key={option.code}
                        plan={option}
                        selected={option.code === planCode}
                        onSelect={() => onPlanChange(option.code)}
                    />
                ))}
            </div>

            {status.month_options.length > 1 && (
                <MonthOptions
                    options={status.month_options}
                    value={months}
                    onChange={onMonthsChange}
                />
            )}

            {totals && (
                <div className="space-y-1 border-t border-slate-100 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm text-slate-500">Total</span>
                        <span className="text-xl font-bold text-slate-900">{formatTaka(totals.amount)}</span>
                    </div>
                    <p className="text-sm text-slate-500">
                        {pluralizeConsultations(totals.consultations)} for {totals.validityDays} days from approval, or until
                        they&apos;re used, whichever comes first. Unused consultations expire at the end.
                    </p>
                </div>
            )}

            <EarlyRenewalNotice status={status} />

            <Button className="min-h-11 w-full" size="lg" disabled={!plan} onClick={onContinue}>
                Continue to payment
            </Button>
        </div>
    );
}
