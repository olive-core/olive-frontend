import { useCallback, useEffect, useState } from "react";
import api from "@/lib/axios";
import type { Option } from "@/components/prescription/debounced-search-select";
import {
    ensureMedicineIndex,
    filterMedicineIndex,
    isMedicineIndexReady,
    searchMedicineIndex,
} from "@/lib/medicine-search/index-store";
import { normalizeDosageForm, type MedicineCategory } from "@/lib/dosage-form";
import { genericLabel } from "@/lib/medicine-search/types";
import type { MedicineRecord } from "@/lib/medicine-search/types";

const RESULT_LIMIT = 200;
const SERVER_MIN_QUERY_LENGTH = 2;

function toOption(record: MedicineRecord): Option {
    const generic = genericLabel(record);
    const label = record.trade_name ?? generic;
    return {
        label,
        value: label,
        trade_name: record.trade_name ?? undefined,
        // Composed "generic + strength" for display continuity in the prescription.
        generic_name: generic || undefined,
        dosage_form: record.dosage_form ?? undefined,
        strength: record.strength ?? undefined,
    };
}

async function searchOnServer(query: string): Promise<Option[]> {
    return (await searchRecordsOnServer(query, "both")).map(toOption);
}

async function searchRecordsOnServer(query: string, searchIn: "both" | "generic"): Promise<MedicineRecord[]> {
    if (query.trim().length < SERVER_MIN_QUERY_LENGTH) return [];
    const res = await api.get<MedicineRecord[]>(
        `/medicine/search?q=${encodeURIComponent(query)}&search_in=${searchIn}`,
    );
    return res.data;
}

export function sameStrength(a?: string | null, b?: string | null): boolean {
    const key = (strength?: string | null) => (strength ?? "").toLowerCase().replace(/\s+/g, "").replace("gm", "g");
    return Boolean(a && b) && key(a) === key(b);
}

export interface BrandPreference {
    category?: MedicineCategory;
    strength?: string;
}

// The brands of one generic, for an Olive suggestion the doctor is accepting: the suggested
// form and strength first, then the rest of its forms. A snapshot cached before
// `generic_canonical` existed, or none at all yet, falls back to a search by the name.
export async function searchBrandsOfGeneric(generic: string, query: string, preferred: BrandPreference): Promise<Option[]> {
    const brands = isMedicineIndexReady()
        ? filterMedicineIndex(record => record.generic_canonical === generic)
        : [];
    const pool = brands.length > 0
        ? brands
        : isMedicineIndexReady()
            ? searchMedicineIndex(generic, RESULT_LIMIT).map(hit => hit.record)
            : await searchRecordsOnServer(generic, "generic");

    const typed = query.trim().toLowerCase();
    const rank = (record: MedicineRecord) =>
        (normalizeDosageForm(record.dosage_form) === preferred.category ? 0 : 2)
        + (sameStrength(record.strength, preferred.strength) ? 0 : 1);

    return pool
        .filter(record => !typed || (record.trade_name ?? "").toLowerCase().includes(typed))
        .sort((a, b) => rank(a) - rank(b) || (a.trade_name ?? "").localeCompare(b.trade_name ?? ""))
        .map(toOption);
}

// Searches the local index once it is ready; until then (a user's very first
// visit) it transparently falls back to the server endpoint.
export function useMedicineSearch() {
    const [ready, setReady] = useState(isMedicineIndexReady());

    useEffect(() => {
        let active = true;
        ensureMedicineIndex()
            .catch(() => undefined)
            .finally(() => {
                if (active) setReady(isMedicineIndexReady());
            });
        return () => {
            active = false;
        };
    }, []);

    const search = useCallback(async (query: string): Promise<Option[]> => {
        if (isMedicineIndexReady()) {
            return searchMedicineIndex(query, RESULT_LIMIT).map(hit => toOption(hit.record));
        }
        return searchOnServer(query);
    }, []);

    return { search, ready };
}
