import { useCallback, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth-store";
import { handleError } from "@/lib/utils";
import { useNavigate } from "@tanstack/react-router";
import type { ActiveView } from "@/types/auth";
import NumberGroupInputMemo from "../dashboard/number-group-input";
import PatientSkeleton from "../dashboard/patient/skeleton";
import CreateDoctorForm from "./create-doctor-form";
import CreatePatientForm from "./create-patient-form";
import CreateAttendantForm from "./create-attendant-form";
import RoleSelector from "./role-selector";
import AccountSelector from "./account-selector";
import EarlyAccessForm from "./early-access-form";
import api from "@/lib/axios";
import { track } from "@/lib/analytics";
import { isBangladeshiMobile } from "@/lib/phone";

type ShowPanel = null | "accounts" | "role-select" | "early-access" | "doctor-form" | "patient-form" | "attendant-form" | "invalid-number" | "error";

const ROLE_TO_PANEL: Record<'patient' | 'clinician' | 'attendant', ShowPanel> = {
    patient: "patient-form",
    clinician: "doctor-form",
    attendant: "attendant-form",
};

export default function SignInForm() {

    const navigate = useNavigate();
    const { sendOtp, checkUser, accounts } = useAuthStore();

    const [isLoading, setIsLoading] = useState(false);
    const [isChecking, setIsChecking] = useState(false);

    const [phoneNumber, setPhoneNumber] = useState<string[]>(["0", "1"].concat(Array(9).fill("")));

    const [showPanel, setShowPanel] = useState<ShowPanel>(null);

    const submitButtonRef = useRef<HTMLButtonElement>(null);

    const handlePhoneComplete = useCallback(async (isComplete: boolean) => {
        // An incomplete number (e.g. after the reset button) must clear whatever panel is
        // showing — those account/role/form cards belong to the previous number.
        if (!isComplete) {
            setShowPanel(null);
            return;
        }
        const localNumber = phoneNumber.join("").trim();
        try {
            setIsChecking(true);
            setShowPanel(null);
            const { exists } = await checkUser("+88".concat(localNumber));
            // A new number is checked before the invite code and forms, because the SMS service
            // would reject a mistyped one only at the very end. Existing accounts always continue.
            if (!exists && !isBangladeshiMobile(localNumber)) {
                track("phone_number_invalid");
                setShowPanel("invalid-number");
                return;
            }
            setShowPanel(exists ? "accounts" : "role-select");
        } catch (error) {
            console.error(error)
            setShowPanel("error");
        } finally {
            setIsChecking(false);
        }
    }, [checkUser, phoneNumber])

    // While Olive is invite-only, a new doctor enters an invite code before the sign-up form.
    async function chooseRole(role: 'patient' | 'clinician' | 'attendant') {
        if (role !== "clinician") {
            setShowPanel(ROLE_TO_PANEL[role]);
            return;
        }
        try {
            const { data } = await api.get<{ required: boolean }>("/auth/early-access");
            setShowPanel(data.required ? "early-access" : "doctor-form");
        } catch (error) {
            handleError(error, "Something went wrong. Please try again.");
        }
    }

    // Verify against the identity the person picked, then land them there.
    async function continueAs(view: ActiveView, patientId?: string) {
        setIsLoading(true);
        try {
            await sendOtp("+88".concat(phoneNumber.join("").trim()));
            toast.success("OTP sent successfully!");
            navigate({ to: "/enter-otp", search: { exists: 1, view, patient_id: patientId } });
        } catch (error) {
            handleError(error, "Failed to send OTP. Please try again.");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="space-y-4">
            <NumberGroupInputMemo
                numberInput={phoneNumber}
                setNumberInput={setPhoneNumber}
                onComplete={handlePhoneComplete}
            />

            {isChecking && <PatientSkeleton />}

            {showPanel === "accounts" && (
                <div className="flex flex-col gap-3">
                    <AccountSelector accounts={accounts} onSelect={continueAs} busy={isLoading} />
                    <Button ref={submitButtonRef} variant="ghost" disabled={isLoading} onClick={() => setShowPanel("role-select")}>
                        Add another account
                    </Button>
                </div>
            )}

            {showPanel === "role-select" && (
                <RoleSelector accounts={accounts} onSelect={chooseRole} />
            )}

            {showPanel === "early-access" && (
                <EarlyAccessForm onAccepted={() => setShowPanel("doctor-form")} />
            )}

            {showPanel === "doctor-form" && (
                <CreateDoctorForm phoneNumber={phoneNumber} />
            )}

            {showPanel === "patient-form" && (
                <CreatePatientForm phoneNumber={phoneNumber} />
            )}

            {showPanel === "attendant-form" && (
                <CreateAttendantForm phoneNumber={phoneNumber} />
            )}

            {showPanel === "invalid-number" && (
                <p role="alert" className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    This doesn't look like a Bangladeshi mobile number. Check the digits after 01, for example 017XXXXXXXX.
                </p>
            )}

            {showPanel === "error" && (
                <div className="border-rose-300 rounded-md px-6 py-4 text-rose-600 bg-rose-100 mt-4">Something went wrong!</div>
            )}
        </div>
    )
}