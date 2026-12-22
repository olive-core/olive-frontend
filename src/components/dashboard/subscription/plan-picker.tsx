import { CheckIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatPlanPeriod, formatTaka } from "@/lib/subscription";
import { cn } from "@/lib/utils";
import type { MembershipPlan } from "@/types/subscription";

// Every plan includes all of Olive; plans differ only in their allowance.
const PLAN_FEATURES = [
    "Ambient Olive AI (Scribe & Copilot)",
    "Prescriptions & clinical notes",
    "Electronic patient records & Memory",
    "Clinical insights",
    "Prescription sharing via SMS",
];

function FeatureList({ className }: { className?: string }) {
    return (
        <ul className={cn("space-y-3", className)}>
            {PLAN_FEATURES.map((feature) => (
                <li key={feature} className="flex gap-3 text-sm leading-6 text-slate-700">
                    <CheckIcon className="mt-1 size-4 shrink-0 text-brand-600" />
                    {feature}
                </li>
            ))}
        </ul>
    );
}

function PlanBadge({ text }: { text: string }) {
    return (
        <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">{text}</span>
    );
}

// The plan carrying a badge (Founding Cohort's "Limited enrollment") is the one featured.
function isFeatured(plan: MembershipPlan): boolean {
    return Boolean(plan.tagline);
}

function PlanCard({ plan, onSelect }: { plan: MembershipPlan; onSelect: () => void }) {
    const featured = isFeatured(plan);
    const period = formatPlanPeriod(plan);
    return (
        <article
            className={cn(
                "flex flex-col rounded-3xl border bg-white p-6",
                featured ? "border-2 border-brand-500 shadow-sm" : "border-slate-200",
            )}
        >
            <div className="h-7">{plan.tagline && <PlanBadge text={plan.tagline} />}</div>
            <h3 className="mt-3 text-lg font-semibold text-slate-900">{plan.name}</h3>
            <p className="mt-3 text-slate-500">
                <span className="text-3xl font-bold tracking-tight text-slate-900">{formatTaka(plan.price)}</span> / {period}
            </p>
            <p className="mt-3 font-medium text-brand-700">
                {plan.consultations.toLocaleString("en-BD")} consultations / {period}
            </p>
            <hr className="my-5 border-slate-100" />
            <p className="font-semibold text-slate-900">Full access to Olive</p>
            <FeatureList className="mt-4 flex-1" />
            <Button
                size="lg"
                variant={featured ? "default" : "secondary"}
                className="mt-6 min-h-11 w-full"
                onClick={onSelect}
            >
                {featured ? `Join ${plan.name}` : "Select plan"}
            </Button>
        </article>
    );
}

function PlanRow({ plan, onSelect }: { plan: MembershipPlan; onSelect: () => void }) {
    const period = formatPlanPeriod(plan);
    return (
        <li>
            <button
                type="button"
                onClick={onSelect}
                className="flex min-h-16 w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left transition active:bg-slate-50"
            >
                <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">{plan.name}</span>
                        {plan.tagline && <PlanBadge text={plan.tagline} />}
                    </span>
                    <span className="mt-0.5 block text-sm text-brand-700">
                        {plan.consultations.toLocaleString("en-BD")} consultations / {period}
                    </span>
                </span>
                <span className="shrink-0 text-right">
                    <span className="block font-semibold text-slate-900">{formatTaka(plan.price)}</span>
                    <span className="block text-xs text-slate-500">/ {period}</span>
                </span>
                <ChevronRightIcon className="size-4 shrink-0 text-slate-400" />
            </button>
        </li>
    );
}

interface PlanPickerProps {
    plans: MembershipPlan[];
    onSelect: (planCode: string) => void;
}

// Wide screens compare plans side by side; a phone gets a tappable list and the
// shared features once, instead of the same five lines repeated under every plan.
export default function PlanPicker({ plans, onSelect }: PlanPickerProps) {
    return (
        <div>
            <h3 className="text-lg font-semibold text-slate-800">Choose a plan</h3>

            <div className="mt-4 hidden gap-4 xl:grid xl:grid-cols-3">
                {plans.map((plan) => (
                    <PlanCard key={plan.code} plan={plan} onSelect={() => onSelect(plan.code)} />
                ))}
            </div>

            <div className="mt-3 space-y-5 xl:hidden">
                <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    {plans.map((plan) => (
                        <PlanRow key={plan.code} plan={plan} onSelect={() => onSelect(plan.code)} />
                    ))}
                </ul>
                <section aria-label="Included in every plan" className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                    <p className="font-semibold text-slate-900">Full access to Olive</p>
                    <p className="text-sm text-slate-500">Included in every plan</p>
                    <FeatureList className="mt-3" />
                </section>
            </div>
        </div>
    );
}
