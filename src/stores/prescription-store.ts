import type { ChiefComplaintType, ClinicalAlertType, DiagnosisType, InvestigationType, ItemSource, MeedicineType, HistoryType, NoteImageType, PrescriptionResponseType, VitalSourceType, VitalsType, FollowUpType } from "@/types/prescription";
import { noteImagesForSubmit } from "@/lib/note-images";
import { hasAnyVital, vitalsForSubmit } from "@/lib/vitals";
import { composeDose, parseDuration } from "@/lib/rx-compose";
import { scheduleFromRoutine, scheduleFromStored } from "@/lib/rx-format";
import { serializeMedicine } from "@/lib/rx-medicine";
import {
    EMPTY_FOLLOW_UP,
    filledMemorySectionValues,
    isMemorySectionFilled,
    omitMemoryOwnedSections,
    type AppliedMemories,
    type AppliedMemory,
    type MemoryBody,
    type MemorySectionKey,
    type MemorySectionValues,
} from "@/lib/memory";
import { create } from "zustand";
import { createContext, useContext } from "react";
import { parseSoapSections } from "@/lib/soap-notes";

function routineForGenerated(routine?: { gap_hours?: number; meal_times?: string[] }) {
    const meals = routine?.meal_times ?? [];
    return {
        beforeBreakfast: meals.includes("before_breakfast"),
        afterBreakfast: meals.includes("after_breakfast"),
        beforeLunch: meals.includes("before_lunch"),
        afterLunch: meals.includes("after_lunch"),
        beforeDinner: meals.includes("before_dinner"),
        afterDinner: meals.includes("after_dinner"),
        gapHours: routine?.gap_hours || 0,
    };
}

function mapGeneratedChiefComplaints(items: PrescriptionResponseType["chief_complaints"] | undefined) {
    return items?.map(item => ({
        name: item.complaint_name,
        duration: "",
        notes: item.clinical_note || "",
    })) || [];
}

function mapGeneratedHistory(items: PrescriptionResponseType["history"] | undefined) {
    return items?.map(item => ({
        name: item.history_name,
        duration: "",
        notes: item.clinical_note || "",
    })) || [];
}

function mapGeneratedDiagnoses(items: PrescriptionResponseType["diagnoses"] | undefined) {
    return items?.map(item => ({
        name: item.diagnosis_name,
        icd_code: item.icd_code || "",
        confidence: item.confidence,
        clinical_reasoning: item.clinical_reasoning,
        source: item.source,
        role: item.role,
    })).sort((a, b) => (b.confidence || 0) - (a.confidence || 0)) || [];
}

function mapGeneratedMedicines(items: PrescriptionResponseType["medicines"] | undefined) {
    return items?.map(item => {
        // Prefer the structured fields ARIS emits; fall back to deriving from the flat
        // dosage/routine/duration for older variants or drafts.
        const routine = routineForGenerated(item.routine);
        const hasStructuredDuration = item.duration_value != null || !!item.duration_unit || !!item.duration_preset;
        const hasStructuredFields = !!(item.type || item.route || item.dose || item.schedule);
        return {
            medicine_id: item.medicine_id,
            name: item.trade_name || item.generic_name,
            value: item.trade_name || item.generic_name,
            trade_name: item.trade_name,
            generic_name: item.generic_name,
            type: item.type,
            dosage_form: item.dosage_form,
            route: item.route,
            site: item.site,
            dose: item.dose,
            instructions: item.instructions,
            frequencyCode: item.frequency_code,
            // The read card shows `dosage` directly, so compose it from the structured
            // fields when provided — otherwise the stale flat string leaks.
            dosage: hasStructuredFields ? composeDose({ dose: item.dose, route: item.route, site: item.site }) : item.dosage,
            duration: hasStructuredDuration
                ? { value: item.duration_value ?? undefined, unit: item.duration_unit, preset: item.duration_preset }
                : parseDuration(item.duration),
            routine,
            // A schedule is sent only when there is a regular rhythm; an as-needed drug
            // (SOS/Stat duration) intentionally has none, so don't resurrect a stale
            // routine. The legacy routine fallback is only for drafts/old variants.
            schedule: item.schedule
                ? scheduleFromStored({ schedule: item.schedule })
                : hasStructuredFields ? {} : scheduleFromRoutine(routine),
            reasoning: item.purpose,
            source: item.source,
            suggestedStrength: item.strength ?? undefined,
        };
    }) || [];
}

function mapGeneratedInvestigations(items: PrescriptionResponseType["investigations"] | undefined) {
    return items?.map(item => ({
        name: item.investigation_name,
        // Only the doctor's own words go in the printed notes; Arise's why is reasoning.
        notes: item.note || "",
        reasoning: item.reason || undefined,
        priority: item.priority || "routine",
        source: item.source,
    })) || [];
}

// Olive's suggestions wait beside the prescription and are never saved until the doctor
// accepts one, which moves it into its section.
export type SuggestionSection = "diagnosis" | "investigation" | "medicine";

export interface Suggestions {
    diagnosis: DiagnosisType[];
    investigation: InvestigationType[];
    medicine: MeedicineType[];
}

const NO_SUGGESTIONS: Suggestions = { diagnosis: [], investigation: [], medicine: [] };

function isSuggestion(item: { source?: ItemSource }) {
    return item.source === "olive";
}

function doctorItems<T extends { source?: ItemSource }>(items: T[]) {
    return items.filter(item => !isSuggestion(item));
}


export interface PrescriptionStoreType {
    patientId: string | null;
    sessionId: string | null;
    // patient TODO

    isGenerating: boolean;

    chiefComplaint: ChiefComplaintType[];
    history: HistoryType[];
    diagnosis: DiagnosisType[];
    investigation: InvestigationType[];

    medicine: MeedicineType[];
    unresolvedMedicines: string[];
    suggestions: Suggestions;
    alerts: ClinicalAlertType[];
    advice: string[];
    summary: string;
    vitalSources: Record<string, VitalSourceType>;
    noteImages: NoteImageType[];
    safetyNet: string[];
    vitals: VitalsType;
    followUp: FollowUpType;

    // Which memory each section currently holds, if any. Never persisted — it lives for
    // the editing session, which is all undo needs.
    appliedMemories: AppliedMemories;

    // methods
    initiatePrescription: (patientId: string, sessionId: string) => void;
    setGenerating: (value: boolean) => void;
    setPartialData: (data: Pick<PrescriptionResponseType, 'chief_complaints' | 'history' | 'summary' | 'safety_net' | 'diagnoses' | 'vitals' | 'vital_sources' | 'follow_up'>) => void;
    applyScribeData: (data: Pick<PrescriptionResponseType, 'chief_complaints' | 'history' | 'summary' | 'safety_net' | 'vitals' | 'vital_sources' | 'follow_up' | 'advice'>) => void;
    applyDecideData: (data: Pick<PrescriptionResponseType, 'diagnoses' | 'medicines' | 'investigations' | 'unresolved_mentions' | 'alerts'>) => void;
    getInitialPrescription: (data: PrescriptionResponseType) => Promise<void>;
    applyMemory: (memoryName: string, body: MemoryBody, sections?: MemorySectionKey[]) => void;
    undoMemorySection: (section: MemorySectionKey) => void;
    getSubmitPayload: (sessionId: string) => Record<string, unknown>;

    // chief complaint methods
    addChiefComplaint: (data: ChiefComplaintType) => void;
    addEmptyChiefComplaint: () => void;
    updateChiefComplaint: (index: number, data: Partial<ChiefComplaintType>) => void;
    removeChiefComplaint: (index: number) => void;

    // history methods
    addHistory: (data: HistoryType) => void;
    addEmptyHistory: () => void;
    updateHistory: (index: number, data: Partial<HistoryType>) => void;
    removeHistory: (index: number) => void;

    // diagnosis methods
    addDiagnosis: (data: DiagnosisType) => void;
    addEmptyDiagnosis: () => void;
    updateDiagnosis: (index: number, data: Partial<DiagnosisType>) => void;
    removeDiagnosis: (index: number) => void;

    // investigation methods
    addInvestigation: (data: InvestigationType) => void;
    addEmptyInvestigation: () => void;
    updateInvestigation: (index: number, data: Partial<InvestigationType>) => void;
    removeInvestigation: (index: number) => void;

    setSummary: (value: string) => void;

    // clinical-note photo methods (each file is already uploaded when it lands here)
    addNoteImages: (images: NoteImageType[]) => void;
    removeNoteImage: (blobName: string) => void;

    // vitals methods
    setVitals: (data: Partial<VitalsType>) => void;

    // follow-up methods
    setFollowUp: (data: Partial<FollowUpType>) => void;

    // advice methods
    setAdvice: (data: string[]) => void;

    // medicine methods
    addMedicine: (data: MeedicineType) => void;
    addEmptyMedicine: () => void;
    updateMedicine: (index: number, data: Partial<MeedicineType>) => void;
    removeMedicine: (index: number) => void;
    moveMedicine: (from: number, to: number) => void;

    // unresolved-medicine methods
    resolveUnresolvedMedicine: (index: number) => number;
    dismissUnresolvedMedicine: (index: number) => void;

    // suggestion methods
    acceptSuggestion: (section: "diagnosis" | "investigation", index: number) => void;
    // A medicine joins the prescription only with the brand the doctor picked.
    acceptSuggestedMedicine: (index: number, medicine: MeedicineType) => void;
    dismissSuggestion: (section: SuggestionSection, index: number) => void;

    // alert methods
    dismissAlert: (index: number) => void;

    resetStore: () => void;
}

export const createPrescriptionStore = () => create<PrescriptionStoreType>(
    (set, get) => {
        return ({
            patientId: null,
            sessionId: null,

            isGenerating: false,

            chiefComplaint: [],
            history: [],
            diagnosis: [],
            investigation: [],

            summary: "",
            vitalSources: {},
            noteImages: [],
            safetyNet: [],
            vitals: {},
            followUp: EMPTY_FOLLOW_UP,

            medicine: [],
            unresolvedMedicines: [],
            suggestions: NO_SUGGESTIONS,
            alerts: [],
            advice: [],

            appliedMemories: {},

            initiatePrescription: (patientId, sessionId) => {
                get().resetStore();
                set({ patientId, sessionId });
            },

            resetStore: () => set({
                isGenerating: false,
                chiefComplaint: [],
                history: [],
                diagnosis: [],
                investigation: [],
                summary: "",
                vitalSources: {},
                noteImages: [],
                safetyNet: [],
                vitals: {},
                followUp: EMPTY_FOLLOW_UP,
                medicine: [],
                unresolvedMedicines: [],
                suggestions: NO_SUGGESTIONS,
                alerts: [],
                advice: [],
                appliedMemories: {},
            }),

            setGenerating: (value) => set({ isGenerating: value }),

            setPartialData: (data) => {
                // Medicine and investigation are blanked until the full draft arrives, so a
                // re-generate never leaves the previous run's list on screen.
                const diagnoses = mapGeneratedDiagnoses(data.diagnoses);
                set({
                    suggestions: { ...NO_SUGGESTIONS, diagnosis: diagnoses.filter(isSuggestion) },
                    summary: data.summary,
                    vitalSources: data.vital_sources ?? {},
                    safetyNet: data.safety_net ?? [],
                    vitals: data.vitals ?? {},
                    ...omitMemoryOwnedSections({
                        chiefComplaint: mapGeneratedChiefComplaints(data.chief_complaints),
                        history: mapGeneratedHistory(data.history),
                        diagnosis: doctorItems(diagnoses),
                        followUp: { ...EMPTY_FOLLOW_UP, ...data.follow_up },
                        medicine: [],
                        investigation: [],
                    }, get().appliedMemories),
                });
            },

            applyScribeData: (data) => {
                set({
                    summary: data.summary ?? "",
                    vitalSources: data.vital_sources ?? {},
                    safetyNet: data.safety_net ?? [],
                    vitals: data.vitals ?? {},
                    ...omitMemoryOwnedSections({
                        chiefComplaint: mapGeneratedChiefComplaints(data.chief_complaints),
                        history: mapGeneratedHistory(data.history),
                        followUp: { ...EMPTY_FOLLOW_UP, ...data.follow_up },
                        advice: data.advice ?? [],
                    }, get().appliedMemories),
                });
            },

            applyDecideData: (data) => {
                // Decide's medicines arrive already gated (database-verified), so they use the
                // same mapping as the final draft.
                const diagnoses = mapGeneratedDiagnoses(data.diagnoses);
                const medicines = mapGeneratedMedicines(data.medicines);
                const investigations = mapGeneratedInvestigations(data.investigations);
                set({
                    unresolvedMedicines: data.unresolved_mentions ?? [],
                    alerts: data.alerts ?? [],
                    suggestions: {
                        diagnosis: diagnoses.filter(isSuggestion),
                        investigation: investigations.filter(isSuggestion),
                        medicine: medicines.filter(isSuggestion),
                    },
                    ...omitMemoryOwnedSections({
                        diagnosis: doctorItems(diagnoses),
                        medicine: doctorItems(medicines),
                        investigation: doctorItems(investigations),
                    }, get().appliedMemories),
                });
            },

            getInitialPrescription: async (data: PrescriptionResponseType) => {
                const diagnoses = mapGeneratedDiagnoses(data.diagnoses);
                const medicines = mapGeneratedMedicines(data.medicines);
                const investigations = mapGeneratedInvestigations(data.investigations);
                set({
                    sessionId: data.session_id,
                    summary: data.summary,
                    vitalSources: data.vital_sources ?? {},
                    safetyNet: data.safety_net ?? [],
                    vitals: data.vitals ?? {},
                    unresolvedMedicines: data.unresolved_mentions ?? [],
                    alerts: data.alerts ?? [],
                    suggestions: {
                        diagnosis: diagnoses.filter(isSuggestion),
                        investigation: investigations.filter(isSuggestion),
                        medicine: medicines.filter(isSuggestion),
                    },
                    ...omitMemoryOwnedSections({
                        chiefComplaint: mapGeneratedChiefComplaints(data.chief_complaints),
                        history: mapGeneratedHistory(data.history),
                        diagnosis: doctorItems(diagnoses),
                        investigation: doctorItems(investigations),
                        medicine: doctorItems(medicines),
                        advice: data.advice ?? [],
                        followUp: { ...EMPTY_FOLLOW_UP, ...data.follow_up },
                    }, get().appliedMemories),
                })
            },

            // Writes every section the memory carries — or just the ones asked for, when the
            // doctor applies it from a single section's button. Sections the memory leaves
            // blank are untouched, and each section it replaces keeps what it replaced.
            applyMemory: (memoryName, body, sections) => {
                const state = get();
                const patch = filledMemorySectionValues(body, sections);
                const appliedMemories = { ...state.appliedMemories };

                for (const key of Object.keys(patch) as MemorySectionKey[]) {
                    appliedMemories[key] = {
                        memoryName,
                        replaced: state[key],
                        applied: patch[key] as AppliedMemory["applied"],
                    };
                }

                set({ ...(patch as Partial<PrescriptionStoreType>), appliedMemories });
            },

            undoMemorySection: (section) => {
                const { appliedMemories } = get();
                const entry = appliedMemories[section];
                if (!entry) return;

                const remaining = { ...appliedMemories };
                delete remaining[section];
                set({
                    [section]: entry.replaced,
                    appliedMemories: remaining,
                } as Partial<PrescriptionStoreType>);
            },

            getSubmitPayload: (sessionId: string) => {
                const state = get()
                return {
                    session_id: sessionId,
                    chief_complaints: state.chiefComplaint.map(item => ({
                        ccn_id: null,
                        name_text: item.name,
                        duration: item.duration,
                        notes: item.notes
                    })),
                    histories: state.history.map(item => ({
                        hn_id: null,
                        name_text: item.name,
                        duration: item.duration,
                        notes: item.notes
                    })),
                    // `reasoning` and `source` are saved for the doctor's own record. The print
                    // ignores them and the server strips them from the patient's copy.
                    diagnoses: state.diagnosis.map(item => ({
                        dn_id: null,
                        name_text: item.name,
                        reasoning: item.clinical_reasoning || null,
                        source: item.source ?? null,
                    })),
                    investigations: state.investigation.map(item => ({
                        investigation_name_id: null,
                        name_text: item.name,
                        reason: item.notes,
                        priority: "routine",
                        reasoning: item.reasoning || null,
                        source: item.source ?? null,
                    })),
                    rx_list: state.medicine.map(item => ({
                        ...serializeMedicine(item),
                        reasoning: item.reasoning || null,
                        source: item.source ?? null,
                    })),
                    advice_list: state.advice,
                    on_examinations: hasAnyVital(state.vitals) ? [vitalsForSubmit(state.vitals)] : [],
                    follow_up_days: state.followUp.follow_up_days,
                    follow_up_notes: state.followUp.follow_up_notes || null,
                    summary: state.summary || null,
                    clinical_note: noteFromSummary(state.summary),
                    vital_sources: sourcesForSubmittedVitals(
                        state.vitals,
                        state.vitalSources,
                        sessionId,
                    ),
                    safety_net: state.safetyNet,
                    note_images: noteImagesForSubmit(state.noteImages),
                }
            },

            // chief complaint methods
            addChiefComplaint: (data) => set((state) => ({ chiefComplaint: [...state.chiefComplaint, data] })),
            addEmptyChiefComplaint: () => set((state) => ({ chiefComplaint: [...state.chiefComplaint, { name: "", duration: "", notes: "" }] })),
            updateChiefComplaint: (index, data) => set((state) => {
                const updated = [...state.chiefComplaint];
                updated[index] = { ...updated[index], ...data };
                return { chiefComplaint: updated };
            }),
            removeChiefComplaint: (index) => set((state) => {
                const updated = [...state.chiefComplaint];
                updated.splice(index, 1);
                return { chiefComplaint: updated };
            }),

            // history methods
            addHistory: (data) => set((state) => ({ history: [...state.history, data] })),
            addEmptyHistory: () => set((state) => ({ history: [...state.history, { name: "", duration: "", notes: "" }] })),
            updateHistory: (index, data) => set((state) => {
                const updated = [...state.history];
                updated[index] = { ...updated[index], ...data };
                return { history: updated };
            }),
            removeHistory: (index) => set((state) => {
                const updated = [...state.history];
                updated.splice(index, 1);
                return { history: updated };
            }),

            // diagnosis methods
            addDiagnosis: (data) => set((state) => ({ diagnosis: [...state.diagnosis, data] })),
            addEmptyDiagnosis: () => set((state) => ({ diagnosis: [...state.diagnosis, { name: "" }] })),
            updateDiagnosis: (index, data) => set((state) => {
                const updated = [...state.diagnosis];
                updated[index] = { ...updated[index], ...data };
                return { diagnosis: updated };
            }),
            removeDiagnosis: (index) => set((state) => {
                const updated = [...state.diagnosis];
                updated.splice(index, 1);
                return { diagnosis: updated };
            }),

            // investigation methods
            addInvestigation: (data) => set((state) => ({ investigation: [...state.investigation, data] })),
            addEmptyInvestigation: () => set((state) => ({ investigation: [...state.investigation, { name: "", notes: "" }] })),
            updateInvestigation: (index, data) => set((state) => {
                const updated = [...state.investigation];
                updated[index] = { ...updated[index], ...data };
                return { investigation: updated };
            }),
            removeInvestigation: (index) => set((state) => {
                const updated = [...state.investigation];
                updated.splice(index, 1);
                return { investigation: updated };
            }),

            setSummary: (value) => set({ summary: value }),

            // Photos are the doctor's own, so re-generating a draft never touches them.
            addNoteImages: (images) => set((state) => ({ noteImages: [...state.noteImages, ...images] })),
            removeNoteImage: (blobName) => set((state) => ({
                noteImages: state.noteImages.filter((image) => image.blob_name !== blobName),
            })),

            // vitals methods
            setVitals: (data) => set((state) => {
                const observedAt = new Date().toISOString();
                const vitalSources = { ...state.vitalSources };
                for (const [field, value] of Object.entries(data)) {
                    if (value == null) delete vitalSources[field];
                    else if (state.sessionId) {
                        vitalSources[field] = { observed_at: observedAt, session_id: state.sessionId };
                    }
                }
                return { vitals: { ...state.vitals, ...data }, vitalSources };
            }),

            // follow-up methods
            setFollowUp: (data) => set((state) => ({ followUp: { ...state.followUp, ...data } })),

            // advice methods
            setAdvice: (data) => set({ advice: data }),

            // medicine methods
            addMedicine: (data) => set((state) => ({ medicine: [...state.medicine, data] })),
            addEmptyMedicine: () => set((state) => ({ medicine: [...state.medicine, { name: "", value: "", dosage: "", routine: {}, schedule: {}, dose: {}, duration: {} }] })),
            updateMedicine: (index, data) => set((state) => {
                const updated = [...state.medicine];
                updated[index] = { ...updated[index], ...data };

                return { medicine: updated };
            }),
            removeMedicine: (index) => set((state) => {
                const updated = [...state.medicine];
                updated.splice(index, 1);
                return { medicine: updated };
            }),
            moveMedicine: (from, to) => set((state) => {
                if (to < 0 || to >= state.medicine.length) return {};
                const updated = [...state.medicine];
                const [moved] = updated.splice(from, 1);
                updated.splice(to, 0, moved);
                return { medicine: updated };
            }),

            // Promote an unresolved mention into a fresh, empty medicine row and open it. The
            // search starts blank — the heard text is the garble the search already failed on,
            // so the doctor types the real name; returns the new row's index for the editor.
            resolveUnresolvedMedicine: (index) => {
                set((state) => ({
                    unresolvedMedicines: state.unresolvedMedicines.filter((_, i) => i !== index),
                    medicine: [...state.medicine, { name: "", value: "", dosage: "", routine: {}, schedule: {}, dose: {}, duration: {} }],
                }));
                return get().medicine.length - 1;
            },
            acceptSuggestion: (section, index) => set((state) => {
                const accepted = state.suggestions[section][index];
                if (!accepted) return {};
                return {
                    [section]: [...state[section], accepted],
                    suggestions: { ...state.suggestions, [section]: without(state.suggestions[section], index) },
                } as Partial<PrescriptionStoreType>;
            }),

            acceptSuggestedMedicine: (index, medicine) => set((state) => ({
                medicine: [...state.medicine, { ...medicine, source: "olive", suggestedStrength: undefined }],
                suggestions: { ...state.suggestions, medicine: without(state.suggestions.medicine, index) },
            })),

            dismissSuggestion: (section, index) => set((state) => ({
                suggestions: { ...state.suggestions, [section]: without(state.suggestions[section], index) },
            })),

            dismissAlert: (index) => set((state) => ({ alerts: without(state.alerts, index) })),

            dismissUnresolvedMedicine: (index) => set((state) => ({
                unresolvedMedicines: state.unresolvedMedicines.filter((_, i) => i !== index),
            })),

        })
    }
)

const defaultPrescriptionStore = createPrescriptionStore();

// A demo owns its own in-memory store. Existing doctor screens and imperative
// getState() callers continue to use the original default store.
export const PrescriptionStoreContext = createContext<ReturnType<typeof createPrescriptionStore> | null>(null);
function useScopedPrescriptionStore<T = PrescriptionStoreType>(
    selector: (state: PrescriptionStoreType) => T = ((state) => state as unknown as T),
): T {
    const scoped = useContext(PrescriptionStoreContext);
    return (scoped ?? defaultPrescriptionStore)(selector);
}
export const usePrescriptionStore = Object.assign(useScopedPrescriptionStore, defaultPrescriptionStore);

// The undo a section should offer. It appears only where the memory actually replaced
// something, and only until the doctor edits past it — every edit builds a new value, so
// comparing against what the apply wrote is enough to tell that they have moved on.
export function selectMemoryUndo(
    state: PrescriptionStoreType,
    section: MemorySectionKey,
): AppliedMemory | null {
    const entry = state.appliedMemories[section];
    if (!entry || entry.applied !== state[section]) return null;
    return isMemorySectionFilled(section, entry.replaced as MemorySectionValues[MemorySectionKey]) ? entry : null;
}

function without<T>(items: T[], index: number): T[] {
    return items.filter((_, i) => i !== index);
}

function noteFromSummary(summary: string) {
    const sections = parseSoapSections(summary);
    if (!sections) return null;
    const text = (key: string) => sections.find((section) => section.key === key)?.text ?? "";
    return {
        subjective: text("S"),
        objective: text("O"),
        assessment: text("A"),
        plan: text("P"),
    };
}

function sourcesForSubmittedVitals(
    vitals: VitalsType,
    existing: Record<string, VitalSourceType>,
    sessionId: string,
): Record<string, VitalSourceType> {
    const submittedAt = new Date().toISOString();
    return Object.fromEntries(
        Object.entries(vitals)
            .filter(([, value]) => value != null)
            .map(([field]) => [
                field,
                existing[field] ?? { observed_at: submittedAt, session_id: sessionId },
            ]),
    );
}
