import { CompassIcon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTourStore } from "./tour-store";

// The header's quiet invitation to a chapter the doctor skipped earlier. One tap opens
// it; the × puts it away until the next visit.
export default function TourOffer({ className }: { className?: string }) {
    const offer = useTourStore((s) => s.offer);
    if (!offer) return null;

    const { request, dismissOffer } = useTourStore.getState();

    return (
        <div className={cn("flex shrink-0 items-center rounded-full bg-brand-50 text-brand-800 animate-in fade-in duration-300", className)}>
            <button
                type="button"
                onClick={() => request(offer)}
                className="flex h-9 items-center gap-1.5 rounded-full pl-3 pr-1.5 text-sm font-medium transition-colors hover:text-brand-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
                <CompassIcon className="size-4" aria-hidden />
                <span className="sm:hidden">Tour</span>
                <span className="hidden sm:inline">Take a quick tour</span>
            </button>
            <button
                type="button"
                onClick={() => dismissOffer(offer)}
                aria-label="Not now"
                className="flex size-9 items-center justify-center rounded-full text-brand-700/70 transition-colors hover:text-brand-900 focus-visible:outline-2 focus-visible:outline-brand"
            >
                <XIcon className="size-3.5" aria-hidden />
            </button>
        </div>
    );
}

/** Try Olive's header button: opens the chapter on screen, and stands out while offered. */
export function TourButton() {
    const offer = useTourStore((s) => s.offer);
    const current = useTourStore((s) => s.current);
    if (!current) return null;

    return (
        <button
            type="button"
            onClick={() => useTourStore.getState().request(current)}
            className={cn(
                "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                offer ? "bg-brand-50 text-brand-800 hover:bg-brand-100" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
            )}
        >
            <CompassIcon className="size-4" aria-hidden />
            {offer ? "Take a quick tour" : "Tour"}
        </button>
    );
}
