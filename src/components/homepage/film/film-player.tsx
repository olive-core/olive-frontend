import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRightIcon, PlayIcon, RotateCcwIcon, Volume2Icon, XIcon } from "lucide-react";
import { matchesMediaQuery } from "@/hooks/use-media-query";
import { track } from "@/lib/analytics";
import FilmShareButton from "./film-share-button";
import { FILM_DURATION_LABEL, FILM_LOGO_CARD_SECONDS, FILM_SOURCES, PORTRAIT_QUERY, type FilmCut } from "./film";

const PROGRESS_MARKS = [25, 50, 75];

type Props = {
    open: boolean;
    onClose: () => void;
};

// The whole screen goes to the film: black backdrop, the cut that fits the screen, sound on.
// Share stays in reach the whole time, and the end offers the next step.
export default function FilmPlayer({ open, onClose }: Props) {
    return (
        <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-black" />
                <DialogPrimitive.Content
                    aria-describedby={undefined}
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-black outline-none"
                    onOpenAutoFocus={(event) => event.preventDefault()}
                >
                    <DialogPrimitive.Title className="sr-only">Olive film</DialogPrimitive.Title>
                    <PlayerBody onClose={onClose} />
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}

// Mounted per opening, so every viewing starts fresh and picks the cut for the screen as it is now.
function PlayerBody({ onClose }: { onClose: () => void }) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [cut] = useState<FilmCut>(() => (matchesMediaQuery(PORTRAIT_QUERY) ? "portrait" : "landscape"));
    const [needsSound, setNeedsSound] = useState(false);
    const [playBlocked, setPlayBlocked] = useState(false);
    const [showEndScreen, setShowEndScreen] = useState(false);
    const source = FILM_SOURCES[cut];
    const report = useFilmReport(cut);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        video.focus();
        // Browsers refuse sound without a recent tap, as on a shared link opened cold.
        // Then the film plays silently and a button offers the sound. Some in-app browsers
        // (Messenger on Android) refuse even silent autoplay: then a large play button shows,
        // so the still first frame never looks like the whole page.
        video.play().catch(() => {
            video.muted = true;
            setNeedsSound(true);
            video.play().catch(() => {
                setPlayBlocked(true);
                track("film_autoplay_blocked");
            });
        });
    }, []);

    const turnSoundOn = () => {
        const video = videoRef.current;
        if (!video) return;
        video.muted = false;
        setNeedsSound(false);
        report.soundOn();
        void video.play();
    };

    const playWithSound = () => {
        const video = videoRef.current;
        if (!video) return;
        video.muted = false;
        setNeedsSound(false);
        setPlayBlocked(false);
        void video.play();
    };

    const watchAgain = () => {
        const video = videoRef.current;
        if (!video) return;
        setShowEndScreen(false);
        video.currentTime = 0;
        track("film_replay");
        void video.play();
    };

    return (
        <>
            <video
                ref={videoRef}
                src={source.film}
                poster={source.poster}
                controls
                playsInline
                preload="auto"
                tabIndex={-1}
                className="h-full w-full object-contain outline-none"
                onEnded={() => { setShowEndScreen(true); report.complete(); }}
                onPlay={() => { setPlayBlocked(false); report.start(); }}
                onTimeUpdate={(event) => {
                    report.progress(event.currentTarget);
                    if (event.currentTarget.currentTime >= FILM_LOGO_CARD_SECONDS) setShowEndScreen(true);
                }}
                onVolumeChange={(event) => {
                    if (event.currentTarget.muted) return;
                    setNeedsSound(false);
                    if (needsSound) report.soundOn();
                }}
            />

            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-end gap-2 bg-gradient-to-b from-black/40 to-transparent px-3 pb-6 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
                {!showEndScreen && <FilmShareButton className="pointer-events-auto" />}
                <DialogPrimitive.Close
                    aria-label="Close the film"
                    className="pointer-events-auto inline-flex size-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-white"
                >
                    <XIcon className="size-5" aria-hidden />
                </DialogPrimitive.Close>
            </div>

            {playBlocked && !showEndScreen && (
                <button
                    type="button"
                    onClick={playWithSound}
                    data-analytics="film_play_blocked"
                    className="absolute left-1/2 top-1/2 inline-flex h-16 -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-full bg-white px-7 text-lg font-semibold text-brand-ink shadow-xl"
                >
                    <PlayIcon className="size-6 fill-brand text-brand" aria-hidden />
                    Play film · {FILM_DURATION_LABEL}
                </button>
            )}

            {needsSound && !playBlocked && !showEndScreen && (
                <button
                    type="button"
                    onClick={turnSoundOn}
                    className="absolute bottom-24 left-1/2 inline-flex h-12 -translate-x-1/2 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-brand-ink shadow-lg"
                >
                    <Volume2Icon className="size-5 text-brand" aria-hidden />
                    Tap for sound
                </button>
            )}

            {showEndScreen && (
                // Light enough for the closing logo to show through; the next step sits below it.
                // A tap anywhere but the buttons closes the film, as the close button does.
                <div
                    className="absolute inset-0 flex flex-col items-center justify-end gap-3 bg-black/55 px-6 pb-[max(5.5rem,env(safe-area-inset-bottom))] text-center"
                    onClick={(event) => {
                        if (!(event.target as Element).closest("a, button")) onClose();
                    }}
                >
                    <p className="mb-3 font-display text-2xl text-white sm:text-3xl">Bring Olive to your practice.</p>
                    <Link
                        to="/sign-in"
                        data-analytics="register_film_end"
                        className="inline-flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-full bg-brand px-6 text-base font-semibold text-white hover:bg-brand-700"
                    >
                        Register
                        <ArrowRightIcon className="size-5" aria-hidden />
                    </Link>
                    <div className="flex w-full max-w-xs gap-3">
                        <button
                            type="button"
                            onClick={watchAgain}
                            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-black/40 text-sm font-semibold text-white backdrop-blur-md hover:bg-black/55"
                        >
                            <RotateCcwIcon className="size-4" aria-hidden />
                            Watch again
                        </button>
                        <FilmShareButton className="flex-1 justify-center bg-black/40 hover:bg-black/55" />
                    </div>
                </div>
            )}
        </>
    );
}

// Each milestone of one viewing is reported once: started, sound on, 25/50/75%, finished.
function useFilmReport(cut: FilmCut) {
    const reported = useRef(new Set<string>());
    const once = (key: string, send: () => void) => {
        if (reported.current.has(key)) return;
        reported.current.add(key);
        send();
    };
    return {
        start: () => once("start", () => track("film_start", { cut })),
        soundOn: () => once("sound", () => track("film_sound_on")),
        complete: () => once("complete", () => track("film_complete")),
        progress: (video: HTMLVideoElement) => {
            if (!video.duration) return;
            const percent = (video.currentTime / video.duration) * 100;
            for (const mark of PROGRESS_MARKS) {
                if (percent >= mark) once(`progress-${mark}`, () => track("film_progress", { percent: mark }));
            }
        },
    };
}
