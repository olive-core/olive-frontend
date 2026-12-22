import { usePaymentHistory } from "@/hooks/use-subscription";
import { formatTaka, formatUntilDate } from "@/lib/subscription";
import type { PaymentHistoryEntry } from "@/types/subscription";

import { STATUS_TONE_CLASSES } from "./status-tone";

const PAYMENT_STATUS = {
    claimed: { label: "Under review", tone: STATUS_TONE_CLASSES.pending },
    verified: { label: "Approved", tone: STATUS_TONE_CLASSES.good },
    rejected: { label: "Not confirmed", tone: STATUS_TONE_CLASSES.warning },
} as const;

function PaymentRow({ payment }: { payment: PaymentHistoryEntry }) {
    const status = PAYMENT_STATUS[payment.status];
    const months = `${payment.months} month${payment.months === 1 ? "" : "s"}`;

    return (
        <li className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 py-3">
            <div className="min-w-0">
                <p className="font-medium text-slate-800">
                    {payment.plan_name ?? "Membership"} · {months}
                </p>
                <p className="text-sm text-slate-500">
                    {formatUntilDate(payment.created_at)} · {formatTaka(payment.amount)}
                    {payment.txn_ref && <> · {payment.txn_ref}</>}
                </p>
                {payment.membership_starts_at && (
                    <p className="text-sm text-slate-500">
                        Membership {formatUntilDate(payment.membership_starts_at)} – {formatUntilDate(payment.membership_ends_at)}
                    </p>
                )}
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.tone}`}>{status.label}</span>
        </li>
    );
}

export default function PaymentHistory() {
    const { data: payments } = usePaymentHistory();
    if (!payments?.length) return null;

    return (
        <section aria-labelledby="payment-history-heading" className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h3 id="payment-history-heading" className="font-semibold text-slate-800">
                Payment history
            </h3>
            <ul className="mt-1 divide-y divide-slate-100">
                {payments.map((payment) => (
                    <PaymentRow key={payment.id} payment={payment} />
                ))}
            </ul>
        </section>
    );
}
