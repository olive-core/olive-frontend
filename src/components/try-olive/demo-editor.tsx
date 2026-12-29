import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import toast from "react-hot-toast";
import { usePrescriptionStore } from "@/stores/prescription-store";
import { MemoryApplyEnabledContext } from "@/components/memory/memory-apply-context";
import { SampleMemoryContext } from "@/components/memory/sample-memory-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import DocumentSwitcher, { type PrescriptionDocument } from "@/components/prescription/document-switcher";
import PrescriptionActions from "@/components/prescription/prescription-actions";
import { usePrescriptionDocuments } from "@/components/prescription/prescription-documents";
import PatientStrip from "@/components/prescription/paper/patient-strip";
import { ResolvedPrescriptionHeader } from "@/components/prescription/header/clinician-prescription-header";
import { resolveLetterhead } from "@/lib/header-config";
import { MAX_NOTE_IMAGES, noteImageRejection } from "@/lib/note-images";
import type { DemoPatient } from "@/lib/try-olive";
import SampleConversation from "./sample-conversation";
import { useTourChapter } from "@/components/tour/use-tour-chapter";
import { SAMPLE_MEMORIES } from "./sample-content";

const DEMO_LETTERHEAD = resolveLetterhead({
    clinician_name: "Dr. Farhan Ahmed",
    qualification: "MBBS (Dhaka Medical College)\nFCPS (Medicine)",
    bmdc_no: "DEMO-0000",
    clinician_header_config: {
        preset: "classic-split", accent_color: "#268229", show_medical_symbol: true,
        designation: "Consultant, Internal Medicine",
        chamber_name: "Olive Demo Medical Centre",
        contact_lines: [
            { id: "demo-address", kind: "address", value: "Suite 201, Example Road, Dhaka" },
            { id: "demo-hours", kind: "hours", value: "Saturday–Thursday · 5:00–9:00 PM" },
            { id: "demo-serial", kind: "serial", value: "01XXX-XXXXXX" },
        ],
    },
});

export function DemoDoctorInfo() {
    return <div className="space-y-2">
        <ResolvedPrescriptionHeader letterhead={DEMO_LETTERHEAD} responsive />
        <p className="text-[11px] text-slate-500">Fictional doctor and chamber · Sample prescription header</p>
    </div>;
}
export function DemoPatientInfo({ patient }: { patient: DemoPatient }) {
    const [dateTime] = useState(() => new Date());
    const birth = new Date(dateTime); birth.setFullYear(birth.getFullYear() - patient.age);
    return <PatientStrip name={patient.name} dateOfBirth={birth.toISOString()} sex={patient.sex} dateTime={dateTime} />;
}


export default function DemoEditor({ patient, onGenerate, onCancel }: { patient: DemoPatient; onGenerate: () => void; onCancel: () => void }) {
    const store = usePrescriptionStore();
    const [document, setDocument] = useState<PrescriptionDocument>("prescription");
    useTourChapter("try-draft", { ready: true, offerEligible: true });
    const [registerOpen, setRegisterOpen] = useState(false);
    const imageUrls = useRef(new Set<string>());
    useEffect(() => () => { for (const url of imageUrls.current) URL.revokeObjectURL(url); }, []);
    const addImages = (files: File[]) => {
        const room = MAX_NOTE_IMAGES - store.noteImages.length;
        if (files.length > room) toast.error(`Up to ${MAX_NOTE_IMAGES} photos per note`);
        const images = files.slice(0, Math.max(0, room)).flatMap(file => {
            const rejection = noteImageRejection(file);
            if (rejection) { toast.error(rejection); return []; }
            const url = URL.createObjectURL(file); imageUrls.current.add(url);
            return [{ blob_name: url, url }];
        });
        store.addNoteImages(images);
    };
    const saveAndPrintButton = <Button onClick={() => setRegisterOpen(true)} className="h-12 w-full px-8 font-bold shadow-md sm:h-9 sm:w-auto">Save &amp; Print</Button>;
    const { prescriptionPaper, clinicalNotes } = usePrescriptionDocuments({
        header: <DemoDoctorInfo />, patientStrip: <DemoPatientInfo patient={patient} />,
        saveAndPrintButton, onPrintNotes: () => setRegisterOpen(true), onAddImages: addImages,
        onRemoveImage: image => { URL.revokeObjectURL(image.blob_name); imageUrls.current.delete(image.blob_name); store.removeNoteImage(image.blob_name); },
    });
    return <SampleMemoryContext value={SAMPLE_MEMORIES}>
        <MemoryApplyEnabledContext value={true}>
            <div className="px-4"><SampleConversation review /></div>
            <DocumentSwitcher value={document} onValueChange={setDocument}
                notesHasContent={!!store.summary?.trim() || store.safetyNet.length > 0 || store.noteImages.length > 0}
                actions={<PrescriptionActions onGenerate={onGenerate} onCancel={onCancel} hasBeenGenerated />}
                prescription={prescriptionPaper} notes={clinicalNotes} />
            <div className="pb-6" />
            <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
                <DialogContent><DialogHeader><DialogTitle>Start saving your consultations</DialogTitle><DialogDescription>Create an account as a doctor, patient, or attendant. This fictional practice session will not be saved or added to your records.</DialogDescription></DialogHeader>
                    <DialogFooter className="gap-2"><Button variant="outline" onClick={() => setRegisterOpen(false)}>Keep exploring</Button><Button asChild><Link to="/sign-in">Register or sign in</Link></Button></DialogFooter>
                </DialogContent>
            </Dialog>
        </MemoryApplyEnabledContext>
    </SampleMemoryContext>;
}
