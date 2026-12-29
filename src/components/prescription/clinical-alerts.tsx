import { OctagonAlert, TriangleAlert, X } from "lucide-react";
import { usePrescriptionStore } from "@/stores/prescription-store";
import type { ClinicalAlertType } from "@/types/prescription";
import { Button } from "../ui/button";

const LEVEL_STYLE = {
    urgent: {
        label: "Olive · Urgent",
        Icon: OctagonAlert,
        box: "border-rose-300 bg-rose-50",
        icon: "text-rose-600",
        pill: "bg-rose-100 text-rose-700",
        text: "text-rose-950",
        reasoning: "text-rose-900/70",
    },
    caution: {
        label: "Olive · Caution",
        Icon: TriangleAlert,
        box: "border-amber-300 bg-amber-50",
        icon: "text-amber-600",
        pill: "bg-amber-100 text-amber-800",
        text: "text-amber-950",
        reasoning: "text-amber-900/70",
    },
} as const;

// Copilot's warnings, above the prescription's sections. Editor only: they are not part of
// the prescription, so they never print, never save and never reach the patient.
export default function ClinicalAlerts() {
    const alerts = usePrescriptionStore(state => state.alerts);
    const dismissAlert = usePrescriptionStore(state => state.dismissAlert);

    if (alerts.length === 0) return null;

    return (
        <div role="region" aria-label="Clinical alerts" data-tour="rx-alerts" className="mt-3 flex flex-col gap-1.5">
            {alerts.map((alert, index) => (
                <AlertRow
                    key={`alert-${index}-${alert.text}`}
                    alert={alert}
                    onDismiss={() => dismissAlert(index)}
                />
            ))}
        </div>
    );
}

function AlertRow({ alert, onDismiss }: { alert: ClinicalAlertType; onDismiss: () => void }) {
    const style = LEVEL_STYLE[alert.level] ?? LEVEL_STYLE.caution;
    const { Icon } = style;
    return (
        <div className={`flex items-start gap-2 rounded-lg border py-1.5 pl-2.5 pr-1 ${style.box}`}>
            <Icon className={`mt-1.5 size-4 shrink-0 ${style.icon}`} aria-hidden="true" />
            <div className="min-w-0 flex-1 py-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style.pill}`}>
                        {style.label}
                    </span>
                    <span className={`text-[14px] leading-tight ${style.text}`}>{alert.text}</span>
                </div>
                {alert.reasoning && (
                    <p className={`mt-0.5 text-xs leading-snug ${style.reasoning}`}>{alert.reasoning}</p>
                )}
            </div>
            <Button
                size="icon"
                variant="ghost"
                aria-label="Dismiss alert"
                className="size-11 shrink-0 cursor-pointer text-slate-400 hover:bg-white/60 hover:text-slate-600 sm:size-8"
                onClick={onDismiss}
            >
                <X className="h-4 w-4" />
            </Button>
        </div>
    );
}
