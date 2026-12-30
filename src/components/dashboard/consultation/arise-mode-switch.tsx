import { useClinicianProfile } from "@/hooks/use-clinician-profile";
import { useSetAriseMode, type AriseMode } from "@/hooks/use-arise-mode";
import { cn } from "@/lib/utils";

const OPTIONS: { value: AriseMode; label: string; caption: string }[] = [
    { value: "scribe", label: "Scribe", caption: "Olive writes only what you say." },
    { value: "copilot", label: "Copilot", caption: "Olive also suggests when it's confident. You decide." },
];

// The doctor's mode, shown where it takes effect: on the recorder, before Finish.
// One tap switches it; the choice is saved and stays for the next patient too.
// Hidden when the doctor has no AI draft, since the mode would change nothing.
export default function AriseModeSwitch() {
    const { data } = useClinicianProfile();
    const setMode = useSetAriseMode();

    if (!data || data.prescription_enabled === false || data.generate_ai_draft === false) return null;

    const current: AriseMode = data.arise_mode === "copilot" ? "copilot" : "scribe";
    const caption = OPTIONS.find((option) => option.value === current)!.caption;

    return (
        <div data-tour="arise-mode" className="flex w-full flex-col items-center gap-2 border-t border-slate-100 pt-4">
            <div role="group" aria-label="Consultation mode" className="inline-flex rounded-full bg-slate-100 p-0.5">
                {OPTIONS.map((option) => {
                    const selected = current === option.value;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => { if (!selected && !setMode.isPending) setMode.mutate(option.value); }}
                            className={cn(
                                "h-8 rounded-full px-4 text-[13px] font-medium transition-colors pointer-coarse:h-10 pointer-coarse:px-5",
                                "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600",
                                selected
                                    ? cn("bg-white shadow-sm", option.value === "copilot" ? "text-brand-700" : "text-slate-800")
                                    : "text-slate-500 hover:text-slate-700",
                            )}
                        >
                            {option.label}
                        </button>
                    );
                })}
            </div>
            <p aria-live="polite" className="max-w-xs text-center text-xs leading-relaxed text-slate-500">{caption}</p>
        </div>
    );
}
