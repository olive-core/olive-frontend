import type { StatusTone } from "@/lib/subscription";

export const STATUS_TONE_CLASSES: Record<StatusTone, string> = {
    good: "bg-brand-50 text-brand-700",
    neutral: "bg-slate-100 text-slate-600",
    warning: "bg-amber-50 text-amber-700",
    pending: "bg-sky-50 text-sky-700",
};
