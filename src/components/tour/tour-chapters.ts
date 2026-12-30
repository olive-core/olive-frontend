// The guided tour, written as short chapters that each open where their subject lives:
// the dashboard, the recording screen and the draft. Every step points at a real control,
// found by its data-tour attribute; steps whose control is not on screen are left out, so
// one chapter fits phone, tablet and desktop layouts and both Scribe and Copilot mode.

export type TourChapterId = "home" | "recording" | "draft" | "try-record" | "try-draft";

export interface TourStep {
    /** Value of the data-tour attribute on the control this step points at. */
    target: string;
    title: string;
    text: string;
}

export const TOUR_CHAPTERS: Record<TourChapterId, TourStep[]> = {
    home: [
        { target: "patient-phone", title: "Start with a phone number", text: "Type your patient's number. Olive finds them, or you add a new patient, and the consultation begins." },
        { target: "queue", title: "Patients waiting", text: "Patients your assistant checks in appear here. Tap one to start." },
        { target: "nav", title: "Your pages", text: "Consultations keeps every saved visit. Memory holds your usual plans for common cases. Insights shows your practice at a glance." },
        { target: "account-menu", title: "Make it yours", text: "Set up your prescription pad and chambers, and choose Scribe or Copilot mode. You can take this tour again from here." },
    ],
    recording: [
        { target: "recorder", title: "Olive is listening", text: "Talk to your patient as usual, in Bangla, English or both. No need to dictate." },
        { target: "recorder-pause", title: "Pause anytime", text: "Pause for a private moment, then resume. You can open other pages too; recording keeps going." },
        { target: "recorder-finish", title: "Finish & Prescribe", text: "When the consultation ends, tap here. Olive drafts the prescription and notes in seconds." },
        { target: "arise-mode", title: "Scribe or Copilot", text: "Scribe writes only what you say. Copilot also suggests, when it's confident, so some visits get none. Switch anytime; it stays until you change it." },
        { target: "past-visits", title: "Past visits", text: "This patient's earlier prescriptions, for reference while you talk." },
    ],
    draft: [
        { target: "rx-section", title: "Your draft", text: "Olive filled this in from the conversation. Tap any line to edit it, + to add, × to remove." },
        { target: "rx-alerts", title: "Safety notes", text: "Copilot flags things to check, like a risky combination. For you only, never printed." },
        { target: "suggestion", title: "Copilot suggestions", text: "Ideas for you to consider. Nothing reaches the prescription unless you tap ✓." },
        { target: "rx-medicines", title: "Medicines", text: "Check each medicine and dose below. Tap one to change its brand, dose or duration." },
        { target: "apply-memory", title: "Apply memory", text: "Reuse your usual plan for a common case in one tap. Undo if it does not fit." },
        { target: "notes-tab", title: "Clinical notes", text: "Your private note of the visit. Never shown to the patient." },
        { target: "save-print", title: "Save & Print", text: "Saves the visit, prints the prescription and sends your patient a link to it by SMS." },
    ],
    "try-record": [
        { target: "try-patient", title: "Your practice patient", text: "A fictional patient. Change the name, age or sex if you like." },
        { target: "try-sample", title: "A script, if you need one", text: "Read this sample consultation aloud, alone or with a colleague. Or speak your own fictional case." },
        { target: "try-start", title: "Start the consultation", text: "Allow the microphone and speak naturally in Bangla, English or both. Tap Finish when you are done." },
    ],
    "try-draft": [
        { target: "rx-section", title: "Your draft", text: "Olive filled this in from what you said. Tap any line to edit it, + to add, × to remove." },
        { target: "rx-alerts", title: "Safety notes", text: "Copilot flags things to check, like a risky combination. For you only, never printed." },
        { target: "suggestion", title: "Copilot suggestions", text: "Ideas for you to consider. Nothing reaches the prescription unless you tap ✓." },
        { target: "rx-medicines", title: "Medicines", text: "Check each medicine and dose below. Tap one to change its brand, dose or duration." },
        { target: "apply-memory", title: "Apply memory", text: "Your usual plans for common cases, in one tap. Try Dengue Fever, then Undo." },
        { target: "notes-tab", title: "Clinical notes", text: "A private note of the visit, for you only. Never shown to the patient." },
        { target: "save-print", title: "Save & Print", text: "In your own account this saves, prints and texts the patient a link. Here it opens registration." },
    ],
};

/**
 * A chapter that only makes sense around one control waits for it: the recording chapter
 * stays closed while the screen shows a notice instead of the live recorder.
 */
export const TOUR_ANCHORS: Partial<Record<TourChapterId, string>> = {
    recording: "recorder",
    draft: "rx-section",
    "try-draft": "rx-section",
};

/** New doctors are offered the tour again until they have this many consultations. */
export const TOUR_OFFER_CONSULTATIONS = 15;
