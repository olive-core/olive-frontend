
import { useCallback, useState } from "react";
import { useTourChapter } from "@/components/tour/use-tour-chapter";
import { useNewDoctor } from "@/components/tour/use-new-doctor";
import { AnimatePresence, motion } from "motion/react";
import PatientInfo from "./patient/patient-info";
import { cn, handleError } from "@/lib/utils";
import { lookupByPhone } from "@/lib/patient";
import NumberGroupInputMemo from "./number-group-input";
import PatientSkeleton from "./patient/skeleton";
import NewPatient from "./patient/new-patient";
import PatientPicker from "@/components/shared/patient-picker";
import type { ShowContentStatus } from "@/types/patient";
import { useAuthStore } from "@/stores/auth-store";
import { withDoctorPrefix } from "@/lib/clinician";
import DoctorQueuePanel from "./queue/doctor-queue-panel";
import { emptyPhone } from "@/lib/phone";

export default function WelcomeScreen() {

    // `clinician` is only populated after registration or a profile edit; a plain sign-in
    // never sets it. Fall back to the name from the accounts payload (set at sign-in and
    // persisted) so the greeting shows for every logged-in doctor, not just freshly
    // registered ones.
    const clinician = useAuthStore(state => state.clinician);
    const clinicianName = useAuthStore(state => state.accounts.clinicianName);
    const doctorName = withDoctorPrefix(clinician?.name ?? clinicianName);

    const [showContent, setShowContent] = useState<ShowContentStatus>({ status: "NOTHING" });
    const [phoneNumber, setPhoneNumber] = useState<string[]>(emptyPhone);
    const [queueState, setQueueState] = useState({ ready: false, hasWaiting: false });

    // Wait until the queue is known before offering manual entry, then hide it
    // whenever a patient is waiting — one action on screen, no refresh flicker.
    const showManualEntry = queueState.ready && !queueState.hasWaiting;

    const newDoctor = useNewDoctor();
    useTourChapter("home", { ready: queueState.ready, offerEligible: newDoctor });

    const handlePhoneComplete = useCallback(async (isComplete: boolean) => {

        if (!isComplete) {
            setShowContent({ status: "NOTHING" });
            return;
        }

        try {
            setShowContent({ status: "LOADING" });
            const found = await lookupByPhone("+88" + phoneNumber.join("").trim());
            // A phone may already reach one or more patients; always show the picker so
            // "New patient" stays available even when there's exactly one.
            if (found.length === 0) {
                setShowContent({ status: "PATIENT_CREATE", initialValues: { name: "", age: "", sex: "male" } });
            } else {
                setShowContent({ status: "PATIENT_PICK", candidates: found });
            }
        } catch (error) {
            setShowContent({ status: "ERROR", message: "An error occurred while fetching patient data." });
            handleError(error, "An error occurred while fetching patient data.");
            return;
        }

    }, [phoneNumber])


    return (
        <div className="">
            {/* With the phone entry hidden, the live queue becomes the focal point,
                so it drops toward the vertical center like the phone entry does. */}
            <div className={cn(queueState.hasWaiting && "mt-[12vh]")}>
                <DoctorQueuePanel onStateChange={setQueueState} />
            </div>

            {showManualEntry && (
                <>
                    <motion.div
                        initial={{ marginTop: "30%" }}
                        animate={{ marginTop: showContent.status !== "NOTHING" ? "0%" : "15%" }}
                        key="phone-input"
                    />

                    <motion.div className="flex flex-col items-center justify-center mb-10">
                        <p className="mb-6 text-lg text-center text-slate-500 font-light">
                            {doctorName
                                ? `${doctorName}, enter your patient's phone number`
                                : "Enter your patient's phone number"}
                        </p>
                        <div data-tour="patient-phone" className="w-full max-w-md px-4 sm:px-0">
                            <NumberGroupInputMemo
                                onComplete={handlePhoneComplete}
                                numberInput={phoneNumber}
                                setNumberInput={setPhoneNumber}
                            />
                        </div>
                    </motion.div>
                </>
            )}


            <AnimatePresence initial={false}>
                {showManualEntry && showContent.status !== "NOTHING" && (
                    <motion.div
                        key={showContent.status}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="mt-10 w-full max-w-xl mx-auto"
                    >
                        {(() => {
                            switch (showContent.status) {
                                case "PATIENT_INFO":
                                    return (
                                        <PatientInfo
                                            userId={showContent.userId}
                                            phone={phoneNumber.join("").trim()}
                                            setShowContent={setShowContent}
                                        />
                                    );

                                case "PATIENT_PICK":
                                    return (
                                        <PatientPicker
                                            candidates={showContent.candidates}
                                            actionLabel="Select patient"
                                            onAction={(patient) => setShowContent({ status: "PATIENT_INFO", userId: patient.patient_id })}
                                            onSelect={(patient) => setShowContent({ status: "PATIENT_INFO", userId: patient.patient_id })}
                                            onNew={() => setShowContent({ status: "PATIENT_CREATE", initialValues: { name: "", age: "", sex: "male" } })}
                                        />
                                    );

                                case "PATIENT_CREATE":
                                    return (
                                        <NewPatient
                                            phone={phoneNumber.join("").trim()}
                                            name={showContent.initialValues?.name}
                                            age={showContent.initialValues?.age}
                                            sex={showContent.initialValues?.sex}
                                            userId={showContent.userId}
                                            onExistingPatientReady={(patientId) => setShowContent({ status: "PATIENT_INFO", userId: patientId })}
                                        />
                                    );

                                case "LOADING":
                                    return <PatientSkeleton />;

                                case "ERROR":
                                    return (
                                        <div className="text-rose-500 text-center bg-rose-100 p-4 rounded">
                                            {showContent.message}
                                        </div>
                                    );

                                default:
                                    return null;
                            }
                        })()}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
