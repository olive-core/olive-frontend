import { usePrescriptionStore } from "@/stores/prescription-store"
import { Button } from "../ui/button";
import { PlusCircleIcon } from "lucide-react";
import { useState } from "react";
import MedicineEdit from "./medicine-edit";
import MedicineView from "./medicine-view";
import UnresolvedMedicineCard from "./unresolved-medicine-card";
import SuggestionCard, { SuggestionCaption } from "./suggestion-card";
import type { MeedicineType } from "@/types/prescription";
import { categoryLabel } from "@/lib/dosage-form";
import { formatDuration, formatSchedule } from "@/lib/rx-format";
import { SectionMemoryButton } from "@/components/memory/apply-memory-button";
import MemoryUndoBar from "@/components/memory/memory-undo-bar";

export const MedicineContainer = () => {

    const {
        medicine,
        unresolvedMedicines,
        addEmptyMedicine,
        updateMedicine,
        removeMedicine,
        moveMedicine,
        resolveUnresolvedMedicine,
        dismissUnresolvedMedicine,
        suggestions,
        acceptSuggestedMedicine,
        dismissSuggestion,
    } = usePrescriptionStore();

    const [editingItemStatus, setEditingItemStatus] = useState<{ index: number, status: "add" | "update" } | null>(null);
    // The suggestion whose brand the doctor is picking. One editor is open at a time.
    const [editingSuggestion, setEditingSuggestion] = useState<number | null>(null);

    const editingItemIndex = editingItemStatus ? editingItemStatus.index : null;

    const setEditingItemIndex = (index: number | null) => {
        setEditingSuggestion(null);
        if (index === null) {
            setEditingItemStatus(null);
        } else {
            const status = index >= medicine.length ? "add" : "update";
            setEditingItemStatus({ index, status });
        }
    }

    const setIsEditing = (value: boolean, index: number) => {
        if (value) {
            setEditingItemIndex(index);
        } else {
            setEditingItemIndex(null);
        }
    }

    const handleAdd = () => {
        setEditingSuggestion(null);
        // Reuse an existing name-less row instead of stacking up empty medicines.
        const emptyIndex = medicine.findIndex(med => !med.name && !med.value);
        if (emptyIndex >= 0) {
            setEditingItemStatus({ index: emptyIndex, status: "add" });
            return;
        }
        addEmptyMedicine();
        setEditingItemStatus({ index: medicine.length, status: "add" }); // the newly appended row
    }

    const openSuggestion = (index: number) => {
        setEditingItemStatus(null);
        setEditingSuggestion(index);
    }

    const handleDismissSuggestion = (index: number) => {
        setEditingSuggestion(null);
        dismissSuggestion("medicine", index);
    }

    // Accepting opens the medicine editor on the suggestion's regimen, to pick a brand.
    // Cancel or Done without a brand leave it a suggestion.
    const renderSuggestion = (med: MeedicineType, idx: number) => {
        if (editingSuggestion === idx) {
            return (
                <MedicineEdit
                    key={`suggestion-${idx}`}
                    medicine={med}
                    index={idx}
                    onUpdate={acceptSuggestedMedicine}
                    onRemove={handleDismissSuggestion}
                    setIsEditing={(isEditing) => { if (!isEditing) setEditingSuggestion(null); }}
                    editingItemStatus="update"
                />
            );
        }
        return (
            <SuggestionCard
                key={`suggestion-${idx}`}
                tag="Suggested"
                name={[med.generic_name, med.suggestedStrength].filter(Boolean).join(" ")}
                detail={suggestedRegimen(med)}
                reasoning={med.reasoning}
                onAccept={() => openSuggestion(idx)}
                onDismiss={() => handleDismissSuggestion(idx)}
            />
        );
    }

    const handleResolveMention = (mentionIndex: number) => {
        const newIndex = resolveUnresolvedMedicine(mentionIndex);
        setEditingItemStatus({ index: newIndex, status: "add" });
    }

    const renderMedicine = (med: MeedicineType, idx: number) => {
        if (editingItemIndex === idx) {
            return (
                (
                    <MedicineEdit
                        key={idx}
                        medicine={med}
                        onRemove={removeMedicine}
                        onUpdate={updateMedicine}
                        index={idx}
                        setIsEditing={setIsEditing}
                        editingItemStatus={editingItemStatus!.status}
                    />
                )
            )
        } else {
            return (
                <MedicineView
                    key={idx}
                    medicine={med}
                    onRemove={removeMedicine}
                    index={idx}
                    setIsEditing={setIsEditing}
                    onMoveUp={idx > 0 ? () => moveMedicine(idx, idx - 1) : undefined}
                    onMoveDown={idx < medicine.length - 1 ? () => moveMedicine(idx, idx + 1) : undefined}
                />
            )
        }
    }


    return (
        <div className="mb-4">
            <div className="pt-2">
                <div data-tour="rx-medicines" className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-md text-brand-600">Medicine (Rx)</h3>
                    <SectionMemoryButton section="medicine" />
                </div>
                <MemoryUndoBar section="medicine" />
                <div className="flex flex-col gap-2 mt-2">
                    {medicine.map((med, idx) => renderMedicine(med, idx))}
                    {suggestions.medicine.length > 0 && <SuggestionCaption />}
                    {suggestions.medicine.map((med, idx) => renderSuggestion(med, idx))}
                    {unresolvedMedicines.map((heardAs, idx) => (
                        <UnresolvedMedicineCard
                            key={`unresolved-${idx}`}
                            heardAs={heardAs}
                            onResolve={() => handleResolveMention(idx)}
                            onDismiss={() => dismissUnresolvedMedicine(idx)}
                        />
                    ))}
                </div>
            </div>

            {/* Full width on a phone: adding a medicine is the most-used action on the page,
                and a thumb reaches the middle of the screen more easily than its left edge. */}
            <Button
                variant={"outline"}
                className="mt-4 flex h-11 w-full items-center gap-2 cursor-pointer text-brand-600 hover:text-brand-700 sm:h-9 sm:w-auto"
                onClick={handleAdd}
            >
                <PlusCircleIcon /> Add Medicine
            </Button>
        </div>
    )
}

function suggestedRegimen(med: MeedicineType): string {
    return [
        categoryLabel(med.type),
        formatSchedule(med.schedule),
        formatDuration(med.duration),
        med.instructions,
    ].filter(Boolean).join(" · ");
}
