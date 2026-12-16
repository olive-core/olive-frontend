import { usePrescriptionStore } from "@/stores/prescription-store";
import type { DiagnosisType, InvestigationType } from "@/types/prescription";
import SuggestionCard, { SuggestionCaption } from "./suggestion-card";

type ListSection = "diagnosis" | "investigation";

function describe(section: ListSection, item: DiagnosisType | InvestigationType) {
    if (section === "diagnosis") {
        const diagnosis = item as DiagnosisType;
        return {
            tag: diagnosis.role === "probable" ? "Probable" : "Differential",
            reasoning: diagnosis.clinical_reasoning,
        };
    }
    return { tag: "Suggested", reasoning: (item as InvestigationType).reasoning };
}

// Olive's diagnoses or tests, under the doctor's own. A tick moves one into the section.
export default function SuggestedItems({ section }: { section: ListSection }) {
    const items = usePrescriptionStore(state => state.suggestions[section]);
    const acceptSuggestion = usePrescriptionStore(state => state.acceptSuggestion);
    const dismissSuggestion = usePrescriptionStore(state => state.dismissSuggestion);

    if (items.length === 0) return null;

    return (
        <>
            <SuggestionCaption />
            {items.map((item, index) => (
                <SuggestionCard
                    key={`${section}-suggestion-${index}-${item.name}`}
                    name={item.name}
                    {...describe(section, item)}
                    onAccept={() => acceptSuggestion(section, index)}
                    onDismiss={() => dismissSuggestion(section, index)}
                />
            ))}
        </>
    );
}
