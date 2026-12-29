import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { TourChapterId } from "./tour-chapters";

interface ChapterProgress {
    /** Opened at least once, on its own or by request. After that it is only offered. */
    started?: boolean;
    /** Walked through to the last step. A finished chapter is no longer offered. */
    finished?: boolean;
}

interface TourStore {
    progress: Partial<Record<TourChapterId, ChapterProgress>>;
    /** Offers closed in this visit. Not persisted: the offer returns next visit. */
    offerDismissed: Partial<Record<TourChapterId, true>>;
    /** The chapter for the page on screen, so "Take the tour" knows what to open. */
    current: TourChapterId | null;
    /** A chapter asked for from elsewhere, opened as soon as its page is ready. */
    requested: TourChapterId | null;
    running: boolean;
    /** The chapter currently offered in the header, if any. */
    offer: TourChapterId | null;
    markStarted: (id: TourChapterId) => void;
    markFinished: (id: TourChapterId) => void;
    dismissOffer: (id: TourChapterId) => void;
    setCurrent: (id: TourChapterId | null) => void;
    request: (id: TourChapterId | null) => void;
    setRunning: (running: boolean) => void;
    setOffer: (offer: TourChapterId | null) => void;
}

// Kept in the browser, like the pad invitation. A doctor on a second device sees the first
// chapters once more there, which is acceptable for a tour.
export const useTourStore = create<TourStore>()(
    persist(
        (set) => ({
            progress: {},
            offerDismissed: {},
            current: null,
            requested: null,
            running: false,
            offer: null,
            markStarted: (id) => set((s) => ({ progress: { ...s.progress, [id]: { ...s.progress[id], started: true } } })),
            markFinished: (id) => set((s) => ({ progress: { ...s.progress, [id]: { started: true, finished: true } } })),
            dismissOffer: (id) => set((s) => ({ offerDismissed: { ...s.offerDismissed, [id]: true } })),
            setCurrent: (current) => set({ current }),
            request: (requested) => set({ requested }),
            setRunning: (running) => set({ running }),
            setOffer: (offer) => set({ offer }),
        }),
        { name: "olive-tour", partialize: (s) => ({ progress: s.progress }) },
    ),
);
