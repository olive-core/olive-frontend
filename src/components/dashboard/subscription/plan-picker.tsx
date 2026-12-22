import { CheckIcon } from "lucide-react";
import { useState } from "react";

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
        <ul className={cn("space-y-2.5", className)}>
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
        <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">{text}</span>
    );
}

// The plan carrying a badge (Founding Cohort's "Limited enrollment") is the one featured.
function featuredPlanOf(plans: MembershipPlan[]): MembershipPlan {
    return plans.find((plan) => plan.tagline) ?? plans[0];
}

// --- Wide screens: side-by-side cards, button right under the price so it is in view.

function PlanCard({ plan, featured, onSelect }: { plan: MembershipPlan; featured: boolean; onSelect: () => void }) {
    const period = formatPlanPeriod(plan);
    return (
        <article
            className={cn(
                "flex flex-col rounded-3xl border bg-white p-5",
                featured ? "border-2 border-brand-500 shadow-sm" : "border-slate-200",
            )}
        >
            <div className="flex min-h-6 items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
                {plan.tagline && <PlanBadge text={plan.tagline} />}
            </div>
            <p className="mt-2 text-slate-500">
                <span className="text-3xl font-bold tracking-tight text-slate-900">{formatTaka(plan.price)}</span> / {period}
            </p>
            <p className="mt-1 font-medium text-brand-700">
                {plan.consultations.toLocaleString("en-BD")} consultations / {period}
            </p>
            <Button
                size="lg"
                variant={featured ? "default" : "secondary"}
                className="mt-4 min-h-11 w-full"
                onClick={onSelect}
            >
                {featured ? `Join ${plan.name}` : "Select plan"}
            </Button>
            <hr className="my-5 border-slate-100" />
            <p className="font-semibold text-slate-900">Full access to Olive</p>
            <FeatureList className="mt-3" />
        </article>
    );
}

// --- Phones: plans differ only in how many consultations they include, so the
// shared features are stated once as what every plan includes, then the doctor
// picks a size from a radio list and confirms with one button. The button is not
// pinned: a pinned bar would cover the other plans and hide that they exist.

function PlanOption({ plan, checked, onCheck }: { plan: MembershipPlan; checked: boolean; onCheck: () => void }) {
    const period = formatPlanPeriod(plan);
    return (
        <button
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={onCheck}
            className={cn(
                "flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition",
                checked ? "border-brand-500 bg-brand-50/60" : "border-slate-200 bg-white",
            )}
        >
            <span
                aria-hidden
                className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border-2",
                    checked ? "border-brand-600" : "border-slate-300",
                )}
            >
                {checked && <span className="size-2.5 rounded-full bg-brand-600" />}
            </span>
            <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold text-slate-900">{plan.name}</span>
                    {plan.tagline && <PlanBadge text={plan.tagline} />}
                </span>
                <span className="mt-0.5 block text-sm text-slate-600">
                    {plan.consultations.toLocaleString("en-BD")} consultations / {period}
                </span>
            </span>
            <span className="shrink-0 text-right">
                <span className="block font-semibold text-slate-900">{formatTaka(plan.price)}</span>
                <span className="block text-xs text-slate-500">/ {period}</span>
            </span>
        </button>
    );
}

function PlanChooser({ plans, onSelect }: PlanPickerProps) {
    const [checkedCode, setCheckedCode] = useState(() => featuredPlanOf(plans).code);
    const checked = plans.find((plan) => plan.code === checkedCode) ?? plans[0];

    return (
        <div className="rounded-3xl border border-slate-200 bg-white">
            <section aria-labelledby="every-plan-heading" className="rounded-t-3xl bg-brand-50/60 px-4 py-4">
                <h3 id="every-plan-heading" className="font-semibold text-slate-900">
                    Every plan includes all of Olive
                </h3>
                <FeatureList className="mt-3" />
            </section>

            <div className="px-4 pt-4">
                <h3 id="plan-size-heading" className="font-semibold text-slate-900">
                    Choose how many consultations you need
                </h3>
                <div role="radiogroup" aria-labelledby="plan-size-heading" className="mt-3 space-y-2.5">
                    {plans.map((plan) => (
                        <PlanOption
                            key={plan.code}
                            plan={plan}
                            checked={plan.code === checked.code}
                            onCheck={() => setCheckedCode(plan.code)}
                        />
                    ))}
                </div>
            </div>

            <div className="px-4 pt-4 pb-4">
                <Button size="lg" className="min-h-12 w-full text-base" onClick={() => onSelect(checked.code)}>
                    Continue with {checked.name} · {formatTaka(checked.price)}
                </Button>
            </div>
        </div>
    );
}

interface PlanPickerProps {
    plans: MembershipPlan[];
    onSelect: (planCode: string) => void;
}

export default function PlanPicker({ plans, onSelect }: PlanPickerProps) {
    const featured = featuredPlanOf(plans);
    return (
        <div>
            <h3 className="mb-4 hidden text-lg font-semibold text-slate-800 xl:block">Choose a plan</h3>

            <div className="hidden gap-4 xl:grid xl:grid-cols-3">
                {plans.map((plan) => (
                    <PlanCard
                        key={plan.code}
                        plan={plan}
                        featured={plan.code === featured.code}
                        onSelect={() => onSelect(plan.code)}
                    />
                ))}
            </div>

            <div className="xl:hidden">
                <PlanChooser plans={plans} onSelect={onSelect} />
            </div>
        </div>
    );
}
