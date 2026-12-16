import type { MedicineRecord } from "@/lib/medicine-search/types";

// The cached medicine snapshot, as it is once generic_canonical is filled.
const RECORDS: MedicineRecord[] = [
    { medicine_id: "1", trade_name: "Anaflex", generic_name: "Naproxen", strength: "250 mg", dosage_form: "Tablet", generic_canonical: "Naproxen" },
    { medicine_id: "2", trade_name: "Naprox Gel", generic_name: "Naproxen", strength: "10%", dosage_form: "Gel", generic_canonical: "Naproxen" },
    { medicine_id: "3", trade_name: "Naprosyn", generic_name: "Naproxen", strength: "500 mg", dosage_form: "Tablet", generic_canonical: "Naproxen" },
    { medicine_id: "4", trade_name: "Napa", generic_name: "Paracetamol", strength: "500 mg", dosage_form: "Tablet", generic_canonical: "Paracetamol" },
];

export const ensureMedicineIndex = async () => {};
export const isMedicineIndexReady = () => true;
export const searchMedicineIndex = () => [];
export const filterMedicineIndex = (predicate: (record: MedicineRecord) => boolean) => RECORDS.filter(predicate);
