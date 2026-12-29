import { useEffect } from "react";
import { useStableCallback } from "@/hooks/use-stable-callback";
import { chapterHasTargets, runTour } from "./run-tour";
import type { TourChapterId } from "./tour-chapters";
import { useTourStore } from "./tour-store";

const OPEN_DIALOG = '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]';

interface Options {
    /** The page has drawn the controls this chapter points at. */
    ready: boolean;
    /** Still new enough to be offered the chapter again after skipping it. */
    offerEligible: boolean;
}

/**
 * Ties a chapter to the page it explains. The first time the page is ready the chapter
 * opens on its own; afterwards, until it is finished, the header offers it instead, and
 * "Take the tour" can open it at any time.
 */
export function useTourChapter(id: TourChapterId, { ready, offerEligible }: Options) {
    const progress = useTourStore((s) => s.progress[id]);
    const offerDismissed = useTourStore((s) => Boolean(s.offerDismissed[id]));
    const requested = useTourStore((s) => s.requested === id);
    const running = useTourStore((s) => s.running);

    // While its page is ready, this chapter is the one "Take the tour" opens.
    useEffect(() => {
        if (!ready) return;
        useTourStore.getState().setCurrent(id);
        return () => {
            if (useTourStore.getState().current === id) useTourStore.getState().setCurrent(null);
        };
    }, [id, ready]);

    const start = useStableCallback(() => {
        const store = useTourStore.getState();
        if (store.running) return;
        const started = runTour(id, (finished) => {
            const after = useTourStore.getState();
            after.setRunning(false);
            // Finished: never offered again. Skipped: offered again on a later visit.
            if (finished) after.markFinished(id);
            else after.dismissOffer(id);
        });
        if (started) {
            store.setRunning(true);
            store.markStarted(id);
        }
    });

    const autoStart = ready && (requested || !progress?.started);

    useEffect(() => {
        if (!autoStart) return;
        let tries = 0;
        let timer: ReturnType<typeof setTimeout>;
        // Wait for the page to settle and for any dialog (the pad invitation, a membership
        // notice) to close, so the tour never stacks on top of something else.
        const attempt = () => {
            if (document.querySelector(OPEN_DIALOG) || !chapterHasTargets(id)) {
                if (++tries < 60) timer = setTimeout(attempt, 500);
                return;
            }
            useTourStore.getState().request(null);
            start();
        };
        timer = setTimeout(attempt, 700);
        return () => clearTimeout(timer);
    }, [autoStart, id, start]);

    const offer = ready && offerEligible && !running && Boolean(progress?.started) && !progress?.finished && !offerDismissed;

    // The header shows the offer, so it never covers the page itself.
    useEffect(() => {
        if (!offer) return;
        useTourStore.getState().setOffer(id);
        return () => {
            if (useTourStore.getState().offer === id) useTourStore.getState().setOffer(null);
        };
    }, [offer, id]);

    return { start };
}

