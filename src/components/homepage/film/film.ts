// The launch film, cut twice: 16:9 for laptops, 9:16 for phones. Everything about which cut
// to show is decided by the screen's orientation, so a phone held upright gets the upright cut.
export type FilmCut = "landscape" | "portrait";

export const FILM_DURATION_LABEL = "1:26";
export const FILM_PATH = "/film" as const;

export const FILM_SOURCES: Record<FilmCut, { film: string; preview: string; poster: string }> = {
    landscape: {
        film: "/video/olive-film-16x9-1080.mp4",
        preview: "/video/preview-16x9.mp4",
        poster: "/video/poster-16x9.webp",
    },
    portrait: {
        // 720p is sharp on a phone screen and half the data of the 1080p master.
        film: "/video/olive-film-9x16-720.mp4",
        preview: "/video/preview-9x16.mp4",
        poster: "/video/poster-9x16.webp",
    },
};

export const PORTRAIT_QUERY = "(orientation: portrait)";

export const FILM_SHARE_TEXT = "Talk to your patient in Bangla, English or both. Olive drafts the prescription in clinical English.";

export function filmShareUrl(): string {
    return `${window.location.origin}${FILM_PATH}`;
}

// Moving pictures are skipped for people who asked for less motion or less data. They still
// get the poster and the play button.
export function shouldAutoplayPreview(): boolean {
    if (typeof window === "undefined") return false;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return false;
    return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
