import { ArrowLeftIcon, ClockIcon, MailIcon, MessageCircleIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useSubscriptionStatus } from "@/hooks/use-subscription";
import { CONTACT_EMAIL, CONTACT_WHATSAPP_DISPLAY, whatsappContactUrl } from "@/lib/contact";
import { formatTaka, formatUntilDate, planTotals, pluralizeConsultations } from "@/lib/subscription";
import type { PendingPayment, SubscriptionStatus } from "@/types/subscription";

import EarlyRenewalNotice from "./early-renewal-notice";
import MembershipSummary from "./membership-summary";
import PaidClaimForm from "./paid-claim-form";
import PaymentHistory from "./payment-history";
import PaymentInstructions from "./payment-instructions";
import PlanPicker from "./plan-picker";
import PlanReview from "./plan-review";

type Step = "choose" | "review" | "instructions" | "claim";

const PREVIOUS_STEP: Record<Exclude<Step, "choose">, Step> = {
    review: "choose",
    instructions: "review",
    claim: "instructions",
};

// Status, payment steps and history read best at a phone-like width; only the plan
// comparison spreads across the page.
const NARROW = "w-full max-w-xl";

function StepCard({ children }: { children: React.ReactNode }) {
    return <div className={`${NARROW} rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6`}>{children}</div>;
}

function PendingReview({ pending }: { pending: PendingPayment }) {
    const months = `${pending.months} month${pending.months === 1 ? "" : "s"}`;
    return (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
            <ClockIcon className="size-12 text-brand-500" />
            <h3 className="text-lg font-semibold text-slate-800">Payment under review</h3>
            <p className="max-w-sm text-sm text-slate-500">
                We&apos;ve received your payment approval request for {pending.plan_name ?? "a membership"} ({months},{" "}
                {formatTaka(pending.amount)}), submitted on {formatUntilDate(pending.created_at)}. We&apos;ll check it against our
                bKash records and send you an SMS once it&apos;s approved. Your consultations become available then.
            </p>
        </div>
    );
}

function NoPlansOpen() {
    return (
        <p className="py-6 text-center text-sm text-slate-500">
            No plans are open right now. Please contact us and we&apos;ll set up your membership.
        </p>
    );
}

function ContactHelp() {
    return (
        <div className="flex flex-col items-center gap-1 text-center text-sm text-slate-500">
            <span>Need help with payment?</span>
            <div className="flex flex-wrap justify-center gap-x-4">
                <a
                    href={whatsappContactUrl("Hello, I need help with my Olive membership.")}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 underline-offset-4 hover:text-slate-700 hover:underline"
                >
                    <MessageCircleIcon className="size-4" /> WhatsApp {CONTACT_WHATSAPP_DISPLAY}
                </a>
                <a
                    href={`mailto:${CONTACT_EMAIL}?subject=Olive%20membership`}
                    className="inline-flex min-h-11 items-center gap-1.5 underline-offset-4 hover:text-slate-700 hover:underline"
                >
                    <MailIcon className="size-4" /> {CONTACT_EMAIL}
                </a>
            </div>
        </div>
    );
}

export default function MembershipPanel() {
    const { data: status, isLoading, isError, refetch } = useSubscriptionStatus();

    const [step, setStep] = useState<Step>("choose");
    const [planCode, setPlanCode] = useState<string | null>(null);
    const [months, setMonths] = useState(1);

    if (isError) {
        return (
            <div role="alert" className="rounded-2xl border border-slate-200 p-5 text-sm text-slate-600">
                Your membership couldn’t load.
                <Button variant="outline" className="mt-3 min-h-11" onClick={() => refetch()}>
                    Try again
                </Button>
            </div>
        );
    }

    if (isLoading || !status) {
        return <div className="h-40 animate-pulse rounded-3xl bg-slate-100" />;
    }

    const pending = status.pending_payment;
    const plan = status.plans.find((option) => option.code === planCode);
    const totals = plan ? planTotals(plan, months) : null;

    const choosePlan = (code: string) => {
        setPlanCode(code);
        setStep("review");
    };

    const finishClaim = async () => {
        await refetch();
        setStep("choose");
        setPlanCode(null);
    };

    const backButton = step !== "choose" && (
        <button
            type="button"
            onClick={() => setStep(PREVIOUS_STEP[step])}
            className="mb-4 inline-flex min-h-11 cursor-pointer items-center gap-1 text-sm text-slate-500 transition hover:text-slate-700"
        >
            <ArrowLeftIcon className="size-4" /> Back
        </button>
    );

    function renderPurchase(current: SubscriptionStatus) {
        if (pending) return <StepCard><PendingReview pending={pending} /></StepCard>;
        if (current.plans.length === 0) return <StepCard><NoPlansOpen /></StepCard>;
        if (step === "choose" || !plan || !totals) return <PlanPicker plans={current.plans} onSelect={choosePlan} />;

        return (
            <StepCard>
                {backButton}
                {step === "review" && (
                    <PlanReview
                        status={current}
                        plan={plan}
                        months={months}
                        onMonthsChange={setMonths}
                        onContinue={() => setStep("instructions")}
                    />
                )}
                {step === "instructions" && (
                    <div className="space-y-4">
                        <PaymentInstructions
                            bkashNumber={current.bkash_number}
                            amount={totals.amount}
                            purchaseLabel={`${plan.name}, ${months} month${months === 1 ? "" : "s"}: ${pluralizeConsultations(totals.consultations)} for ${totals.validityDays} days.`}
                            onPaid={() => setStep("claim")}
                        />
                        <EarlyRenewalNotice status={current} />
                    </div>
                )}
                {step === "claim" && <PaidClaimForm planCode={plan.code} months={months} onSubmitted={finishClaim} />}
            </StepCard>
        );
    }

    return (
        <div className="w-full space-y-6">
            <div className={NARROW}>
                <MembershipSummary status={status} />
            </div>

            {renderPurchase(status)}

            <div className={NARROW}>
                <PaymentHistory />
            </div>

            <div className={NARROW}>
                <ContactHelp />
            </div>
        </div>
    );
}
