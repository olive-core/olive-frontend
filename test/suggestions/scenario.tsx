import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { usePrescriptionStore } from "@/stores/prescription-store";
import { MedicineContainer } from "@/components/prescription/medicine-container";
import ClinicalAlerts from "@/components/prescription/clinical-alerts";
import SuggestedItems from "@/components/prescription/suggested-items";
import PrescriptionPrintBody from "@/components/prescription/paper/prescription-print-body";
import { PrintFitContext, PRINT_FIT_LEVELS } from "@/components/prescription/paper/print-fit";
import { searchBrandsOfGeneric } from "@/hooks/use-medicine-search";
import type { PrescriptionResponseType } from "@/types/prescription";

let failures = 0;
function check(label: string, passed: boolean, detail = "") {
    if (!passed) failures += 1;
    console.log(`${passed ? "  PASS" : "  FAIL"}  ${label}${passed || !detail ? "" : `   -> ${detail}`}`);
}
const section = (title: string) => console.log(`\n${title}`);
const wait = (ms: number) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });

type DecideData = Pick<PrescriptionResponseType, "diagnoses" | "medicines" | "investigations" | "unresolved_mentions" | "alerts">;

const DECIDE: DecideData = {
    diagnoses: [
        { diagnosis_name: "Mechanical low back pain", icd_code: "", confidence: 95, clinical_reasoning: "Pain after lifting.", source: "doctor" },
        { diagnosis_name: "Lumbar disc prolapse", icd_code: "", confidence: 80, clinical_reasoning: "Pain radiates down the leg.", source: "olive", role: "differential" },
    ],
    medicines: [
        {
            generic_name: "Omeprazole", trade_name: "Seclo 20", medicine_id: "m-seclo", purpose: "acidity",
            dosage: "", duration: "", routine: { gap_hours: 0, meal_times: [] }, type: "capsule", dosage_form: "Capsule",
            schedule: { morning: 1, timing: "before" }, duration_value: 14, duration_unit: "Days", source: "doctor",
        },
        {
            generic_name: "Naproxen", trade_name: "", medicine_id: null, purpose: "Pain relief.",
            dosage: "", duration: "", routine: { gap_hours: 0, meal_times: [] }, type: "tablet", dosage_form: "Tablet",
            schedule: { morning: 1, noon: 0, night: 1, timing: "after" }, duration_value: 5, duration_unit: "Days",
            source: "olive", strength: "500 mg",
        },
    ],
    investigations: [
        { investigation_name: "CBC", reason: "Anaemia screen.", note: "Fasting sample", priority: "routine", source: "doctor" },
        { investigation_name: "Serum creatinine", reason: "Kidney function before an NSAID.", note: null, priority: "routine", source: "olive" },
    ],
    unresolved_mentions: [],
};

const URGENT = "Signs of shock. Start IV fluids and admit now.";
const CAUTION = "Ibuprofen raises bleeding risk in suspected dengue.";
const ALERTS: NonNullable<DecideData["alerts"]> = [
    { level: "urgent", text: URGENT, reasoning: "Cold extremities and low BP on day 4 of fever." },
    { level: "caution", text: CAUTION, reasoning: null },
];
const CAPTION = "Suggested by Olive. Not on the prescription yet.";

const store = () => usePrescriptionStore.getState();

function storeRules() {
    section("The store keeps suggestions out of the prescription");
    store().resetStore();
    store().applyDecideData(DECIDE);

    check("the doctor's diagnosis is in the section", store().diagnosis.map(d => d.name).join() === "Mechanical low back pain");
    check("Olive's diagnosis waits as a suggestion", store().suggestions.diagnosis.map(d => d.name).join() === "Lumbar disc prolapse");
    check("Olive's medicine waits as a suggestion", store().medicine.length === 1 && store().suggestions.medicine.length === 1);
    check("an investigation's printed note is the doctor's own", store().investigation[0].notes === "Fasting sample");
    check("Arise's why for a test is reasoning, not the note", store().investigation[0].reasoning === "Anaemia screen.");

    const payload = store().getSubmitPayload("s1") as Record<string, any[]>;
    check("a suggestion is never saved", payload.diagnoses.length === 1 && payload.investigations.length === 1 && payload.rx_list.length === 1);
    check("the saved test note is the doctor's note", payload.investigations[0].reason === "Fasting sample",
        payload.investigations[0].reason);
    check("reasoning is saved beside it", payload.investigations[0].reasoning === "Anaemia screen.");
    check("a medicine's reasoning is saved", payload.rx_list[0].reasoning === "acidity");

    store().acceptSuggestion("diagnosis", 0);
    const accepted = store().diagnosis[1];
    check("accepting a diagnosis moves it into the section", store().diagnosis.length === 2 && store().suggestions.diagnosis.length === 0);
    check("an accepted diagnosis keeps Olive as its source and its reasoning",
        accepted?.source === "olive" && accepted?.clinical_reasoning === "Pain radiates down the leg.");
    const saved = (store().getSubmitPayload("s1") as Record<string, any[]>).diagnoses[1];
    check("and is saved that way", saved?.source === "olive" && saved?.reasoning === "Pain radiates down the leg.");

    store().dismissSuggestion("investigation", 0);
    check("dismissing a test leaves the doctor's tests alone",
        store().suggestions.investigation.length === 0 && store().investigation.length === 1);
}

async function brandSearch() {
    section("Brands of a suggested generic");
    const options = await searchBrandsOfGeneric("Naproxen", "", { category: "tablet", strength: "500 mg" });
    const names = options.map(option => option.trade_name).join(", ");
    check("only that generic's brands, the suggested form and strength first", names === "Naprosyn, Anaflex, Naprox Gel", names);
    const typed = await searchBrandsOfGeneric("Naproxen", "ana", { category: "tablet", strength: "500 mg" });
    check("typing narrows by brand name", typed.map(option => option.trade_name).join() === "Anaflex");
}

function mount(node: React.ReactNode) {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => {
        root.render(
            <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
                {node}
            </QueryClientProvider>,
        );
    });
    return { host, unmount: () => act(() => root.unmount()) };
}

const mountMedicines = () => mount(<MedicineContainer />);

const button = (host: HTMLElement, label: string) =>
    [...host.querySelectorAll("button")].find(b => b.getAttribute("aria-label") === label || b.textContent?.trim() === label);

async function pickBrand(host: HTMLElement, tradeName: string) {
    const input = host.querySelector<HTMLInputElement>("input[placeholder^='Pick a brand of']");
    await act(async () => { input?.focus(); });
    await wait(300);
    const option = [...host.querySelectorAll<HTMLElement>("[role='option']")].find(o => o.textContent?.includes(tradeName));
    await act(async () => { option?.click(); });
    return Boolean(input && option);
}

async function acceptingAMedicine() {
    section("A suggested medicine joins the prescription only with a brand");
    store().resetStore();
    store().applyDecideData(DECIDE);
    const { host, unmount } = mountMedicines();

    check("the suggestion shows its generic, strength and regimen",
        host.textContent?.includes("Naproxen 500 mg") === true && host.textContent?.includes("1+0+1") === true);

    await act(async () => { button(host, "Add Naproxen 500 mg")?.click(); });
    check("adding it opens a brand picker", host.querySelector("input[placeholder='Pick a brand of Naproxen 500 mg']") !== null);
    check("Done waits for a brand", button(host, "Done")?.disabled === true);

    await act(async () => { button(host, "Cancel")?.click(); });
    check("Cancel leaves it a suggestion", store().suggestions.medicine.length === 1 && store().medicine.length === 1);

    await act(async () => { button(host, "Add Naproxen 500 mg")?.click(); });
    check("a brand of the suggested strength can be picked", await pickBrand(host, "Naprosyn"));
    await act(async () => { button(host, "Done")?.click(); });
    const added = store().medicine[1];
    check("Done adds it with that brand", added?.trade_name === "Naprosyn" && store().suggestions.medicine.length === 0);
    check("the suggested regimen is kept", added?.schedule?.morning === 1 && added?.schedule?.night === 1 && added?.duration?.value === 5);
    check("it is saved as accepted from Olive, with its reasoning",
        added?.source === "olive" && added?.reasoning === "Pain relief.");
    unmount();

    section("Another strength keeps the rhythm but not the amounts");
    store().resetStore();
    store().applyDecideData(DECIDE);
    const second = mountMedicines();
    await act(async () => { button(second.host, "Add Naproxen 500 mg")?.click(); });
    await pickBrand(second.host, "Anaflex");
    await act(async () => { button(second.host, "Done")?.click(); });
    const other = store().medicine[1];
    check("a 250 mg brand clears the tablet counts", other?.trade_name === "Anaflex" && !other?.schedule?.morning && !other?.schedule?.night,
        JSON.stringify(other?.schedule));
    check("and keeps the timing and duration", other?.schedule?.timing === "after" && other?.duration?.value === 5);
    second.unmount();
}

function printedMarkup() {
    return renderToStaticMarkup(
        <PrintFitContext value={PRINT_FIT_LEVELS[0]}>
            <PrescriptionPrintBody data={store().getSubmitPayload("s1")} />
        </PrintFitContext>,
    );
}

async function alertsStayInTheEditor() {
    section("Copilot's alerts stay in the editor");
    store().resetStore();
    store().applyDecideData({ ...DECIDE, alerts: ALERTS });
    check("alerts are kept from Decide", store().alerts.map(a => a.level).join() === "urgent,caution");

    const { host, unmount } = mount(<ClinicalAlerts />);
    const text = host.textContent ?? "";
    check("both alerts are shown with their level", text.includes(URGENT) && text.includes(CAUTION)
        && text.includes("Olive · Urgent") && text.includes("Olive · Caution"), text);
    check("an alert's reasoning is shown", text.includes("Cold extremities"));

    const payload = store().getSubmitPayload("s1");
    check("alerts are never saved", !("alerts" in payload) && !JSON.stringify(payload).includes("IV fluids"));
    const printed = printedMarkup();
    check("the doctor's own lines do print", printed.includes("Mechanical low back pain") && printed.includes("Seclo 20"));
    check("alerts never print", !printed.includes(URGENT) && !printed.includes(CAUTION) && !printed.includes("Olive · "));
    check("suggestions and their caption never print", !printed.includes(CAPTION)
        && !printed.includes("Lumbar disc prolapse") && !printed.includes("Serum creatinine") && !printed.includes("Naproxen"));

    await act(async () => { button(host, "Dismiss alert")?.click(); });
    check("dismissing removes just that alert", store().alerts.length === 1 && store().alerts[0].text === CAUTION
        && !(host.textContent ?? "").includes(URGENT));
    await act(async () => { button(host, "Dismiss alert")?.click(); });
    check("with none left the strip is gone", host.querySelector("[aria-label='Clinical alerts']") === null);
    unmount();

    store().resetStore();
    await store().getInitialPrescription({ ...DECIDE, alerts: ALERTS } as unknown as PrescriptionResponseType);
    check("the finished draft carries its alerts", store().alerts.length === 2);
    await store().getInitialPrescription({ ...DECIDE } as unknown as PrescriptionResponseType);
    check("a draft without alerts has none", store().alerts.length === 0);
    store().applyDecideData({ ...DECIDE, alerts: ALERTS });
    store().resetStore();
    check("a new run starts without the last run's alerts", store().alerts.length === 0);
}

async function captionMarksSuggestions() {
    section("A caption marks suggestions as not on the prescription");
    store().resetStore();
    store().applyDecideData(DECIDE);
    const diagnoses = mount(<SuggestedItems section="diagnosis" />);
    const count = (host: HTMLElement) => (host.textContent ?? "").split(CAPTION).length - 1;
    check("shown once above a section's suggestions", count(diagnoses.host) === 1, diagnoses.host.textContent ?? "");
    await act(async () => { button(diagnoses.host, "Dismiss Lumbar disc prolapse")?.click(); });
    check("gone once the section has none", count(diagnoses.host) === 0);
    diagnoses.unmount();

    const medicines = mountMedicines();
    check("medicine suggestions carry it too", count(medicines.host) === 1);
    await act(async () => { button(medicines.host, "Dismiss Naproxen 500 mg")?.click(); });
    check("and lose it with the last one", count(medicines.host) === 0);
    medicines.unmount();
}

async function run() {
    storeRules();
    await brandSearch();
    await acceptingAMedicine();
    await alertsStayInTheEditor();
    await captionMarksSuggestions();
    console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILED`);
    if (failures > 0) process.exitCode = 1;
}

export const runTest = run;
