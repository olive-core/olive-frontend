import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import "./tour.css";
import { TOUR_ANCHORS, TOUR_CHAPTERS, type TourChapterId } from "./tour-chapters";

// A control can exist twice, once per layout (the phone and desktop navigation, say), with
// one of them hidden. The tour points at whichever one is actually on screen.
function isShown(element: Element): boolean {
    const box = element.getBoundingClientRect();
    if (box.width === 0 && box.height === 0) return false;
    return getComputedStyle(element).visibility !== "hidden";
}

function findTarget(target: string): Element | undefined {
    return [...document.querySelectorAll(`[data-tour="${target}"]`)].find(isShown);
}

// The library scrolls only when a control is off screen, but a fixed header or a sticky
// Save & Print bar can cover one that is technically on screen. Anything near the edges is
// brought to the middle first.
function bringIntoComfortableView(element: Element) {
    const box = element.getBoundingClientRect();
    const margin = Math.min(160, window.innerHeight * 0.22);
    const covered = box.top < margin || box.bottom > window.innerHeight - margin;
    if (covered && box.height < window.innerHeight - 2 * margin) {
        element.scrollIntoView({ block: "center", behavior: "instant" });
    }
}

/** True when the chapter can run: its anchor, if it has one, and at least one step are on screen. */
export function chapterHasTargets(id: TourChapterId): boolean {
    const anchor = TOUR_ANCHORS[id];
    if (anchor && !findTarget(anchor)) return false;
    return TOUR_CHAPTERS[id].some((step) => findTarget(step.target));
}

/**
 * Walks the doctor through one chapter. `onEnd` hears whether they reached the end, so a
 * finished chapter stops being offered while a skipped one is offered again. Returns false
 * when nothing in the chapter is on screen.
 */
export function runTour(id: TourChapterId, onEnd: (finished: boolean) => void): boolean {
    const steps = TOUR_CHAPTERS[id].flatMap((step) => {
        const element = findTarget(step.target);
        return element
            ? [{ element, onHighlightStarted: () => bringIntoComfortableView(element), popover: { title: step.title, description: step.text } }]
            : [];
    });
    if (steps.length === 0) return false;

    const tour = driver({
        steps,
        popoverClass: "olive-tour",
        showProgress: true,
        progressText: "{{current}} of {{total}}",
        showButtons: ["next", "previous"],
        nextBtnText: "Next",
        prevBtnText: "Back",
        doneBtnText: "Done",
        overlayColor: "#1c1c1a",
        overlayOpacity: 0.5,
        stagePadding: 6,
        stageRadius: 14,
        popoverOffset: 12,
        smoothScroll: true,
        // Focus the card, not its Next button, so no focus ring flashes on every step.
        focus: "popover",
        scrollIntoView: { block: "center" },
        // The tour explains; it never presses anything on the doctor's behalf.
        disableActiveInteraction: true,
        onPopoverRender: (popover, { driver: active }) => {
            // Step count reads as a quiet label above the title.
            popover.title.before(popover.progress);
            popover.footer.querySelector(".olive-tour-skip")?.remove();
            if (active.isLastStep()) return;
            const skip = document.createElement("button");
            skip.type = "button";
            skip.className = "olive-tour-skip";
            skip.textContent = "Skip";
            skip.addEventListener("click", () => active.destroy());
            popover.footer.prepend(skip);
        },
        onDestroyed: (_element, _step, { reason }) => onEnd(reason === "done"),
    });
    tour.drive();
    return true;
}
