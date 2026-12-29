import { useSubscriptionStatus } from "@/hooks/use-subscription";
import { TOUR_OFFER_CONSULTATIONS } from "./tour-chapters";

/** A doctor still in the free trial and within their first consultations. */
export function useNewDoctor(): boolean {
    const { data } = useSubscriptionStatus();
    return data?.state === "trial" && data.consultations_used < TOUR_OFFER_CONSULTATIONS;
}
