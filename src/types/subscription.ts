export type AccessStateName = "trial" | "active" | "locked";
export type LockReason = "trial_ended" | "allowance_used" | "expired";
export type NudgeLevel = "none" | "trial_low" | "membership_low";
export type PaymentMethod = "bkash" | "nagad" | "bank" | "cash";

export interface MembershipPlan {
    code: string;
    name: string;
    price: number;
    consultations: number;
    validity_days: number;
    tagline: string | null;
}

export interface CurrentMembership {
    plan_code: string;
    plan_name: string;
    consultations: number;
    consultations_used: number;
    consultations_remaining: number;
    starts_at: string;
    ends_at: string;
}

export interface PendingPayment {
    plan_name: string | null;
    amount: number;
    months: number;
    consultations: number | null;
    created_at: string;
}

// consultations_used / consultations_remaining describe whichever allowance applies
// now: the free trial, or the current membership.
export interface SubscriptionStatus {
    state: AccessStateName;
    allowed: boolean;
    lock_reason: LockReason | null;
    nudge_level: NudgeLevel;
    consultations_used: number;
    consultations_remaining: number;
    trial_limit: number;
    membership: CurrentMembership | null;
    plans: MembershipPlan[];
    month_options: number[];
    currency: string;
    bkash_number: string;
    pending_payment: PendingPayment | null;
}

export interface PaymentClaim {
    plan_code: string;
    months: number;
    txn_ref: string;
    sender_msisdn: string;
    method: PaymentMethod;
}

export interface PaymentHistoryEntry {
    id: number;
    plan_name: string | null;
    months: number;
    amount: number;
    consultations: number | null;
    status: "claimed" | "verified" | "rejected";
    txn_ref: string | null;
    created_at: string;
    membership_starts_at: string | null;
    membership_ends_at: string | null;
}
