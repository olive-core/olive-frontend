import { usePrescriptionDocuments } from "./prescription-documents";
import { useTourChapter } from "@/components/tour/use-tour-chapter";
import { useNewDoctor } from "@/components/tour/use-new-doctor";
import { usePrescriptionStore } from "@/stores/prescription-store";
import DoctorInfo from "./doctor-info";
import PrescriptionActions from "./prescription-actions";
import PatientInfo from "./patient-info";
import api from "@/lib/axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { PrescriptionView } from "./view";
import { ClinicalNoteView } from "./note-view";
import DocumentSwitcher, { type PrescriptionDocument } from "./document-switcher";
import { Button } from "@/components/ui/button";
import { useTargetedPrint } from "@/hooks/use-targeted-print";
import { useClinicianProfile } from "@/hooks/use-clinician-profile";
import { useNoteImageUpload } from "@/hooks/use-note-image-upload";
import { MemoryApplyEnabledContext } from "@/components/memory/memory-apply-context";
import { clearSyncedSessionChunks } from "@/lib/audio-queue";
import { cn } from "@/lib/utils";

interface PrescriptionProps {
    onGenerate:       () => void;
    onCancel:         () => void;
    hasBeenGenerated: boolean;
}

export default function Prescription({ onGenerate, onCancel, hasBeenGenerated }: PrescriptionProps) {
    const store = usePrescriptionStore();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { consultationId } = useParams({ from: "/doctor/prescribe/$consultationId" });

    const [activeDocument, setActiveDocument] = useState<PrescriptionDocument>("prescription");

    const isGenerating = usePrescriptionStore((state) => state.isGenerating);
    const newDoctor = useNewDoctor();
    useTourChapter("draft", { ready: !isGenerating, offerEligible: newDoctor });

    // Doctors who prescribe on another system run Olive for the clinical note only.
    const { data: clinicianProfile } = useClinicianProfile();
    const prescriptionEnabled = clinicianProfile?.prescription_enabled !== false;

    const { summary, safetyNet, noteImages, addNoteImages, removeNoteImage } = store;

    // Photos upload as soon as they are picked; the note carries only their blob names,
    // which ride along with the rest of the prescription on save.
    const noteImageUpload = useNoteImageUpload({
        sessionId:  consultationId,
        current:    noteImages,
        onUploaded: addNoteImages,
        onRemoved:  (image) => removeNoteImage(image.blob_name),
    });

    // Navigate to the dashboard only after printing finishes — doing it immediately would
    // swap out the DOM before the browser captures the prescription. Printing the note is
    // a side action that keeps the doctor in the session.
    const { printTarget, requestPrint } = useTargetedPrint({
        documentTitles: {
            prescription: `Prescription_Report_${consultationId}`,
            note:         `Clinical_Note_${consultationId}`,
        },
        onAfterPrint: (target) => {
            if (target === "prescription") navigate({ to: "/doctor" });
        },
    });

    const confirmMutation = useMutation({
        mutationFn: async () => {
            const payload = store.getSubmitPayload(consultationId);
            await api.post("/prescription", { ...payload, includes_prescription: prescriptionEnabled });
        },
        onSuccess: () => {
            for (const key of ["clinician-consultations", "case-detail", "consultation-detail", "patient-consultations"]) {
                void queryClient.invalidateQueries({ queryKey: [key] });
            }
            // The consultation is saved, so its upload receipts have nothing left to prove.
            // Audio the server never confirmed is deliberately left alone.
            void clearSyncedSessionChunks(consultationId);

            // A note-only consultation has nothing to hand the patient, so finishing it
            // returns to the dashboard instead of opening the print dialog.
            if (prescriptionEnabled) requestPrint("prescription");
            else navigate({ to: "/doctor" });
        },
    });

    // One button for both tabs: saving always prints the prescription, never the notes,
    // whichever tab it was pressed on (see confirmMutation.onSuccess).
    const saveAndPrintButton = (
        <Button
            onClick={() => confirmMutation.mutate()}
            isLoading={confirmMutation.isPending}
            className="h-12 w-full px-8 font-bold shadow-md sm:h-9 sm:w-auto"
        >
            Save &amp; Print
        </Button>
    );

    const { prescriptionPaper, clinicalNotes } = usePrescriptionDocuments({
        header: <DoctorInfo sessionId={consultationId} />,
        patientStrip: <PatientInfo sessionId={consultationId} />,
        sessionId: consultationId, saveAndPrintButton, prescriptionEnabled,
        onPrintNotes: () => requestPrint("note"),
        onAddImages: noteImageUpload.addImages, onRemoveImage: noteImageUpload.removeImage,
        uploadingImages: noteImageUpload.uploadingCount,
    });

    const sessionActions = (
        <PrescriptionActions
            onGenerate={onGenerate}
            onCancel={onCancel}
            hasBeenGenerated={hasBeenGenerated}
        />
    );

    return (
        <>
            {prescriptionEnabled && (
                <div className={cn("rx-print-mount", printTarget !== "prescription" && "print:hidden")} aria-hidden>
                    <PrescriptionView />
                </div>
            )}
            <div className={cn("rx-print-mount", printTarget !== "note" && "print:hidden")} aria-hidden>
                <ClinicalNoteView />
            </div>

            <div className="print:hidden">
                {prescriptionEnabled ? (
                    // Memory fills prescription sections, so its controls appear only here —
                    // never in a note-only consultation, which has no sections to fill.
                    <MemoryApplyEnabledContext.Provider value={true}>
                        <DocumentSwitcher
                            value={activeDocument}
                            onValueChange={setActiveDocument}
                            notesHasContent={!!summary?.trim() || safetyNet.length > 0 || noteImages.length > 0}
                            actions={sessionActions}
                            prescription={prescriptionPaper}
                            notes={clinicalNotes}
                        />
                    </MemoryApplyEnabledContext.Provider>
                ) : (
                    <>
                        <div className="container mt-3 flex justify-center">{sessionActions}</div>
                        {/* Explains the missing prescription where the doctor would notice it
                            missing, so the dashboard never has to carry that reminder. */}
                        <p className="mx-auto w-full max-w-3xl px-4 pt-4 text-xs text-slate-700">
                            Note-only consultation &middot; prescriptions are off in your{" "}
                            <Link to="/doctor/profile" className="font-medium text-brand-700 underline-offset-2 hover:underline">
                                profile settings
                            </Link>
                            .
                        </p>
                        {clinicalNotes}
                        <div className="mx-auto flex w-full max-w-3xl justify-end px-4 pb-12">
                            <Button
                                onClick={() => confirmMutation.mutate()}
                                isLoading={confirmMutation.isPending}
                                className="h-12 w-full px-8 font-bold shadow-md sm:h-9 sm:w-auto"
                            >
                                Save consultation
                            </Button>
                        </div>
                    </>
                )}
            </div>
        </>
    );
}
