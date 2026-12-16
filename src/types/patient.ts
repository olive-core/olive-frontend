import type { PatientSummary } from "@/lib/patient";

export type PatientInfoType = {
    date_of_birth: string;
    patient_id: string;
    name: string;
    sex?: 'male' | 'female' | 'non_binary';
}

export type PatientUpdatePayload = {
    name?: string;
    date_of_birth?: string;
    sex?: 'male' | 'female' | 'non_binary';
}

// `userId` on PATIENT_INFO/PATIENT_CREATE is the route-facing patient identifier
// (a patient_id) — the name is kept only to match the existing route param.
export type ShowContentStatus =
    | { status: "NOTHING" }
    | { status: "PATIENT_INFO", userId: string }
    | { status: "PATIENT_PICK", candidates: PatientSummary[] }
    | { status: "PATIENT_CREATE", initialValues: { name?: string, age?: string, sex?: 'male' | 'female' | 'non_binary' }, userId?: string }
    | { status: "LOADING" }
    | { status: "ERROR", message: string }


export type HistoryType = {
    prescription_id: string;
    session_id: string;
    created_at: string;
    diagnoses_summary: string[];
    chief_complaints_summary?: string[];
    clinician_id: string;
    clinician_name: string;
    follow_up_of_session_id?: string | null;
    previous_prescription_id?: string | null;
    next_prescription_id?: string | null;
    can_follow_up?: boolean;
    can_edit_notes?: boolean;
    can_share_case?: boolean;
    case_owner_clinician_id?: string | null;
    has_follow_up?: boolean;
}

export type PatientPrescriptionListItem = HistoryType;

export type RxRoutine = {
    gap_hour: number;
    after_lunch: boolean;
    after_dinner: boolean;
    before_lunch: boolean;
    before_dinner: boolean;
    after_breakfast: boolean;
    before_breakfast: boolean;
}

export type RxItem = {
    dosage: string;
    routine: RxRoutine;
    duration: string;
    trade_name: string;
    medicine_id: string | null;
    generic_name: string;

    // Structured fields (optional — older saved prescriptions won't have them).
    dosage_form?: string;
    type?: string;
    route?: string;
    site?: string;
    dose?: { amount?: string; unit?: string };
    schedule?: {
        timing?: string;
        morning?: number;
        noon?: number;
        night?: number;
        gap_hours?: number;
        code?: string;
    };
    frequency_code?: string;
    duration_value?: number | null;
    duration_unit?: string;
    duration_preset?: string;
    instructions?: string;
    // Olive's or Arise's why. The server sends it to the doctor only; never printed.
    reasoning?: string | null;
}

export type DiagnosisItem = {
    dn_id: string | null;
    name_text: string;
    reasoning?: string | null;
}

export type ChiefComplaintItem = {
    notes: string;
    ccn_id: string | null;
    duration: string;
    name_text: string;
}

export type PrescriptionData = {
    rx_list: RxItem[];
    diagnoses: DiagnosisItem[];
    histories: unknown[];
    advice_list: unknown[];
    follow_up_days: number | null;
    investigations: unknown[];
    follow_up_notes: string | null;
    on_examinations: unknown[];
    chief_complaints: ChiefComplaintItem[];
    summary?: string | null;
    safety_net?: string[];
}

export type PrescriptionType = {
    prescription_id: string;
    session_id: string;
    clinician_id: string;
    clinician_name: string;
    patient_id: string;
    patient_name: string;
    prescription_data: PrescriptionData;
    created_at: string;
    updated_at: string;
}
