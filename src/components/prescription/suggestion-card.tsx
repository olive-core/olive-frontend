import { Check, X } from "lucide-react";
import { Button } from "../ui/button";

interface SuggestionCardProps {
    tag: string;
    name: string;
    detail?: string;
    reasoning?: string;
    onAccept: () => void;
    onDismiss: () => void;
}

const ACTION_BUTTON = "size-11 sm:size-8 cursor-pointer";

// An Olive suggestion. It is never part of the prescription until the doctor accepts it, so
// it is muted and dashed and never reads as the doctor's own line. Only the two buttons act:
// a stray tap on the card itself does nothing.
export default function SuggestionCard({ tag, name, detail, reasoning, onAccept, onDismiss }: SuggestionCardProps) {
    return (
        <div data-tour="suggestion" className="flex items-start gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 py-1.5 pl-2.5 pr-1">
            <div className="min-w-0 flex-1 py-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                        {tag}
                    </span>
                    <span className="text-[14px] leading-tight text-slate-700">{name}</span>
                </div>
                {detail && <p className="mt-1 text-xs text-slate-600">{detail}</p>}
                {reasoning && <p className="mt-0.5 text-xs leading-snug text-slate-500">{reasoning}</p>}
            </div>

            <div className="flex shrink-0 items-center">
                <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Add ${name}`}
                    className={`${ACTION_BUTTON} text-slate-500 hover:bg-brand-50 hover:text-brand-600`}
                    onClick={onAccept}
                >
                    <Check className="h-4 w-4" />
                </Button>
                <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Dismiss ${name}`}
                    className={`${ACTION_BUTTON} text-slate-400 hover:text-rose-500`}
                    onClick={onDismiss}
                >
                    <X className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}

// Once above a section's suggestions: none of them is on the prescription until ticked.
export function SuggestionCaption() {
    return <p className="px-1 pt-1 text-[11px] leading-snug text-slate-500">Suggested by Olive. Not on the prescription yet.</p>;
}
