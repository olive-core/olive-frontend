import { PlusCircle, Trash2, XIcon } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { useState, type ReactNode } from "react";
import EditSurface from "./editor/edit-surface";

import type {
    ListInfoFieldName,
    ListInfoType,
    ChiefComplaintType,
    DiagnosisType,
    HistoryType,
    InvestigationType,
} from "@/types/prescription";
import DebouncedSearchSelect, { type Option } from "./debounced-search-select";
import api from "@/lib/axios";
import { useInvestigationSearch } from "@/hooks/use-investigation-search";
import SectionItem, { type SectionItemProps } from "./paper/section-item";
import { SectionMemoryButton } from "@/components/memory/apply-memory-button";
import MemoryUndoBar from "@/components/memory/memory-undo-bar";
import { MEMORY_SECTION_BY_FIELD_NAME } from "@/lib/memory";

interface ListInfoProps {
    title: string;
    info: ListInfoType[];
    fieldName: ListInfoFieldName;
    addEmptyItem: () => void;
    updateItem: (index: number, data: Partial<ListInfoType>) => void;
    removeItem: (index: number) => void;
    /** Shown under the items: Olive's suggestions for this section, if any. */
    children?: ReactNode;
    /** Marks this section for the guided tour. */
    tour?: string;
}

export default function ListInfo({ title, info, fieldName, addEmptyItem, updateItem, removeItem, children, tour }: ListInfoProps) {
    const [editingItemStatus, setEditingItemStatus] = useState<{ index: number, status: "add" | "update" } | null>(null);

    const editingItemIndex = editingItemStatus ? editingItemStatus.index : null;
    const setEditingItemIndex = (index: number | null) => {
        if (index === null) {
            setEditingItemStatus(null);
        } else {
            const status = index >= info.length ? "add" : "update";
            setEditingItemStatus({ index, status });
        }
    }



    const isDiagnosis = fieldName === "diagnosis";
    const memorySection = MEMORY_SECTION_BY_FIELD_NAME[fieldName];

    const handleAdd = () => {
        addEmptyItem();
        setEditingItemIndex(info.length); // Set to the new item's index
    }

    return (
        <div
            data-tour={tour}
            className={`flex flex-col gap-2 p-2 rounded-xl transition-colors duration-300 
            ${isDiagnosis ? "bg-brand-50/40 border border-brand-300 pl-3" : ""}`}
        >
            {/* Header */}
            <div className="flex items-center justify-between px-1">
                <h3 className={`font-bold text-xs uppercase tracking-widest ${isDiagnosis ? "text-brand-700" : "text-slate-500"}`}>
                    {title}
                </h3>
                <div className="flex items-center">
                    <SectionMemoryButton section={memorySection} />
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-11 text-xs font-bold text-brand-600 hover:bg-brand-100/50 sm:h-7"
                        onClick={handleAdd}
                    >
                        <PlusCircle className="size-3 mr-1" /> Add
                    </Button>
                </div>
            </div>

            <MemoryUndoBar section={memorySection} />

            {/* List Items */}
            <div className="flex flex-col gap-1.5">
                {info.map((item, index) => (
                    <InfoItem
                        key={`${fieldName}-${index}`}
                        index={index}
                        item={item}
                        title={title}
                        isDiagnosis={isDiagnosis}
                        onUpdate={updateItem}
                        onRemove={removeItem}
                        editingItemIndex={editingItemIndex}
                        setEditingItemIndex={setEditingItemIndex}
                        editingItemStatus={editingItemStatus?.status || null}
                        fieldName={fieldName}
                    />
                ))}
                {children}
            </div>
        </div>
    );
}

// ----------------------------------------------------------------------
// Sub-Components
// ----------------------------------------------------------------------

interface InfoItemProps {
    item: ListInfoType;
    index: number;
    /** Section name, used as the sheet header when the editor opens on a phone. */
    title: string;
    isDiagnosis: boolean;
    onUpdate: (index: number, item: ListInfoType) => void;
    onRemove: (index: number) => void;
    editingItemIndex: number | null;
    setEditingItemIndex: (index: number | null) => void;
    editingItemStatus: "add" | "update" | null;
    fieldName: ListInfoFieldName;
}

const InfoItem = ({ item, index, title, isDiagnosis, onUpdate, onRemove, editingItemIndex, setEditingItemIndex, editingItemStatus, fieldName }: InfoItemProps) => {

    const setIsEditing = (value: boolean) => {
        if (value) {
            setEditingItemIndex(index);
        } else {
            setEditingItemIndex(null);
        }
    }

    // The open editor brings its own card (or, on a phone, its own sheet), so the row is
    // handed over to it entirely rather than wrapped around it.
    if (editingItemIndex === index) {
        return (
            <EditingItem
                item={item}
                index={index}
                title={title}
                setIsEditing={setIsEditing}
                onUpdate={onUpdate}
                onRemove={onRemove}
                editingItemStatus={editingItemStatus}
                fieldName={fieldName}
            />
        );
    }

    return (
        <div
            className={`group relative transition-all duration-200 rounded-lg border py-1 px-2 cursor-pointer
                ${isDiagnosis
                    ? "bg-white/80 border-brand-100 hover:border-brand-300"
                    : "bg-muted hover:bg-accent border-border"
                }`}
            onClick={() => setIsEditing(true)}
        >
            <NonEditingItem
                item={item}
                index={index}
                onRemove={onRemove}
                fieldName={fieldName}
            />
        </div>
    );
};

interface EditingItemProps {
    item: ListInfoType;
    index: number;
    title: string;
    setIsEditing: (value: boolean) => void;
    onUpdate: (index: number, item: ListInfoType) => void;
    onRemove: (index: number) => void;
    editingItemStatus: "add" | "update" | null;
    fieldName: ListInfoFieldName;
}

const FIELD_LABELS: Record<ListInfoFieldName, string> = {
    "chief-complaint": "Chief complaint",
    "history": "History",
    "diagnosis": "Diagnosis",
    "investigation": "Investigation",
};

type DiagnosisSearchResult = {
    short_description: string;
    icd_code?: string | null;
};


const EditingItem = ({ item, index, title, setIsEditing, onUpdate, onRemove, editingItemStatus, fieldName }: EditingItemProps) => {
    // Local state for the form inputs
    const [localItem, setLocalItem] = useState<ListInfoType>(item);
    const handleSave = () => {
        if (!localItem.name.trim()) {
            onRemove(index); // If empty name, delete it
        } else {
            onUpdate(index, localItem);
        }
        setIsEditing(false);
    };

    const handleCancel = () => {
        // If adding a new item and canceling, remove it
        if (editingItemStatus === "add") {
            onRemove(index);
        }
        setIsEditing(false);
    }

    // Type Guards: Determine what fields are available to edit based on the item type
    const hasDuration = "duration" in localItem;
    // DiagnosisType strictly has no notes in your definition
    const hasNotes = "notes" in localItem;

    // Chief complaint and history are clinician-authored free text. Diagnosis and
    // investigation have real catalogues, so only those fields expose search.
    const isInvestigation = fieldName === "investigation";
    const isDiagnosis = fieldName === "diagnosis";
    const usesCatalogue = isInvestigation || isDiagnosis;
    const { search: searchInvestigations, ready: investigationReady } = useInvestigationSearch();

    const searchDiagnoses = async (query: string): Promise<Option[]> => {
        const res = await api.get<DiagnosisSearchResult[]>(
            `/diagnosis-name/search?q=${encodeURIComponent(query)}`
        );

        return res.data.map(item => ({
            label: item.short_description,
            value: item.short_description,
            icd_code: item.icd_code ?? undefined,
        }));
    };

    const fetchOptions = isInvestigation ? searchInvestigations : searchDiagnoses;

    return (
        <EditSurface
            title={title}
            onCommit={handleSave}
            className="relative z-10 rounded-lg border border-brand-500 bg-white shadow-lg transition-all duration-200"
            footer={
                <EditingItemActions
                    onRemove={() => { onRemove(index); setIsEditing(false); }}
                    onCancel={handleCancel}
                    onSave={handleSave}
                />
            }
        >
            <div className="w-full space-y-4 p-4">
                {/* Timeline sits beside the name on a desktop and under it on a phone, where a
                    third of a phone column is too narrow to type a duration into. */}
                <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="flex-1 space-y-1">
                        <FieldLabel>{FIELD_LABELS[fieldName]}</FieldLabel>

                        {usesCatalogue ? (
                            <DebouncedSearchSelect
                                value={{
                                    label: localItem.name,
                                    value: localItem.name,
                                    icd_code: isDiagnosis ? (localItem as DiagnosisType).icd_code : undefined,
                                }}
                                onChange={option => {
                                    if (isDiagnosis) {
                                        setLocalItem({
                                            ...localItem,
                                            name: option?.value || "",
                                            icd_code: option?.icd_code,
                                        });
                                        return;
                                    }
                                    setLocalItem({ ...localItem, name: option?.value || "" });
                                }}
                                fetchOptions={fetchOptions}
                                placeholder={`Search or enter ${FIELD_LABELS[fieldName].toLowerCase()}...`}
                                minLength={isInvestigation ? 1 : undefined}
                                debounceTime={isInvestigation ? 120 : undefined}
                                queryKeyBase={isInvestigation ? [`${fieldName}-search`, investigationReady] : `${fieldName}-search`}
                            />
                        ) : (
                            <Input
                                autoFocus
                                className={FIELD_INPUT}
                                value={localItem.name}
                                placeholder={`Enter ${FIELD_LABELS[fieldName].toLowerCase()}...`}
                                enterKeyHint="done"
                                onChange={(event) => setLocalItem({ ...localItem, name: event.target.value })}
                                onKeyDown={(event) => event.key === "Enter" && handleSave()}
                            />
                        )}
                    </div>

                    {hasDuration && (
                        <div className="w-full space-y-1 sm:w-1/3">
                            <FieldLabel>Timeline</FieldLabel>
                            <Input
                                className={FIELD_INPUT}
                                value={(localItem as ChiefComplaintType).duration || ""}
                                placeholder="e.g. 5 days"
                                enterKeyHint="done"
                                onChange={(event) => setLocalItem({ ...localItem, duration: event.target.value })}
                                onKeyDown={(event) => event.key === "Enter" && handleSave()}
                            />
                        </div>
                    )}
                </div>

                {hasNotes && (
                    <div className="space-y-1">
                        <FieldLabel>Clinical Notes</FieldLabel>
                        <Input
                            className={FIELD_INPUT}
                            value={(localItem as ChiefComplaintType).notes || ""}
                            placeholder="Additional details..."
                            enterKeyHint="done"
                            onChange={(event) => setLocalItem({ ...localItem, notes: event.target.value })}
                            onKeyDown={(event) => event.key === "Enter" && handleSave()}
                        />
                    </div>
                )}
            </div>
        </EditSurface>
    );
};

// text-base below `sm`: iOS Safari zooms the page in on any input under 16px and never
// zooms back out.
const FIELD_INPUT = "h-11 text-base sm:h-9 sm:text-sm";

const FieldLabel = ({ children }: { children: React.ReactNode }) => (
    <p className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">{children}</p>
);

interface EditingItemActionsProps {
    onRemove: () => void;
    onCancel: () => void;
    onSave:   () => void;
}

function EditingItemActions({ onRemove, onCancel, onSave }: EditingItemActionsProps) {
    return (
        <div className="flex flex-wrap justify-between items-center gap-2 border-t border-slate-100 px-4 pt-2 pb-4">
            <Button
                variant="ghost"
                size="sm"
                className="h-11 text-xs font-bold text-rose-500 hover:bg-rose-50 hover:text-rose-600 px-2 sm:h-8"
                onClick={onRemove}
            >
                <Trash2 className="size-3.5 mr-1.5" /> Remove
            </Button>
            <div className="flex gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-11 text-xs font-bold text-slate-500 sm:h-8"
                    onClick={onCancel}
                >
                    Cancel
                </Button>
                <Button
                    size="sm"
                    className="h-11 text-xs font-bold px-4 sm:h-8"
                    onClick={onSave}
                >
                    Done
                </Button>
            </div>
        </div>
    );
}

function mapToSectionItemProps(item: ListInfoType, fieldName: ListInfoFieldName): SectionItemProps {
    if (fieldName === "diagnosis") {
        const diagnosis = item as DiagnosisType;
        return {
            name:       diagnosis.name,
            icdCode:    diagnosis.icd_code ?? null,
            confidence: diagnosis.confidence ?? null,
            reasoning:  diagnosis.clinical_reasoning ?? null,
        };
    }

    if (fieldName === "investigation") {
        const investigation = item as InvestigationType;
        return {
            name:      investigation.name,
            notes:     investigation.notes || null,
            reasoning: investigation.reasoning ?? null,
            priority:  investigation.priority ?? null,
        };
    }

    const standard = item as ChiefComplaintType | HistoryType;
    return {
        name:     standard.name,
        duration: standard.duration ?? null,
        notes:    standard.notes ?? null,
    };
}

const NonEditingItem = ({ item, index, onRemove, fieldName }: { item: ListInfoType; index: number; onRemove: (i: number) => void, fieldName: ListInfoFieldName }) => {
    return (
        <div className="flex justify-between items-center">
            <div className="flex-1 min-w-0">
                <SectionItem {...mapToSectionItemProps(item, fieldName)} />
            </div>

            {/* Hover reveal is a desktop affordance: a touch screen has no hover, so on a
                phone this button was invisible and the row had no way to be removed. */}
            <Button
                size="icon"
                variant="ghost"
                aria-label="Remove item"
                className="size-11 shrink-0 text-slate-500 transition-opacity hover:text-slate-700 sm:size-9 sm:opacity-0 sm:group-hover:opacity-100"
                onClick={(e) => {
                    e.stopPropagation();
                    onRemove(index);
                }}
            >
                <XIcon className="h-4 w-4" />
            </Button>
        </div>
    );
};
