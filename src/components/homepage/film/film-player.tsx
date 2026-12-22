import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRightIcon, RotateCcwIcon, Volume2Icon, XIcon } from "lucide-react";
import { matchesMediaQuery } from "@/hooks/use-media-query";
import FilmShareButton from "./film-share-button";
import { FILM_SOURCES, PORTRAIT_QUERY, type FilmCut } from "./film";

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
    const [ended, setEnded] = useState(false);
    const source = FILM_SOURCES[cut];

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        video.focus();
        // Browsers refuse sound without a recent tap, as on a shared link opened cold.
        // Then the film plays silently and a button offers the sound.
        video.play().catch(() => {
            video.muted = true;
            setNeedsSound(true);
            video.play().catch(() => undefined);
        });
    }, []);

    const turnSoundOn = () => {
        const video = videoRef.current;
        if (!video) return;
        video.muted = false;
        setNeedsSound(false);
        void video.play();
    };

    const watchAgain = () => {
        const video = videoRef.current;
        if (!video) return;
        setEnded(false);
        video.currentTime = 0;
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
                onEnded={() => setEnded(true)}
                onPlay={() => setEnded(false)}
                onVolumeChange={(event) => !event.currentTarget.muted && setNeedsSound(false)}
            />

            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-end gap-2 bg-gradient-to-b from-black/40 to-transparent px-3 pb-6 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
                {!ended && <FilmShareButton className="pointer-events-auto" />}
                <DialogPrimitive.Close
                    aria-label="Close the film"
                    className="pointer-events-auto inline-flex size-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-white"
                >
                    <XIcon className="size-5" aria-hidden />
                </DialogPrimitive.Close>
            </div>

            {needsSound && !ended && (
                <button
                    type="button"
                    onClick={turnSoundOn}
                    className="absolute bottom-24 left-1/2 inline-flex h-12 -translate-x-1/2 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-brand-ink shadow-lg"
                >
                    <Volume2Icon className="size-5 text-brand" aria-hidden />
                    Tap for sound
                </button>
            )}

            {ended && (
                // A tap anywhere but the buttons closes the film, as the close button does.
                <div
                    className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 px-6 text-center"
                    onClick={(event) => {
                        if (!(event.target as Element).closest("a, button")) onClose();
                    }}
                >
                    <p className="mb-3 font-display text-2xl text-white sm:text-3xl">Try it with your own voice.</p>
                    <Link
                        to="/try"
                        className="inline-flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-full bg-brand px-6 text-base font-semibold text-white hover:bg-brand-700"
                    >
                        Try Olive, no account needed
                        <ArrowRightIcon className="size-5" aria-hidden />
                    </Link>
                    <div className="flex w-full max-w-xs gap-3">
                        <button
                            type="button"
                            onClick={watchAgain}
                            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white/15 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/25"
                        >
                            <RotateCcwIcon className="size-4" aria-hidden />
                            Watch again
                        </button>
                        <FilmShareButton className="flex-1 justify-center bg-white/15 hover:bg-white/25" />
                    </div>
                </div>
            )}
        </>
    );
}
