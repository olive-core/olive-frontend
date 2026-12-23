import { useState } from "react";
import { PlayIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { FILM_DURATION_LABEL, FILM_SOURCES, shouldAutoplayPreview } from "./film";

const LABEL = `Watch the Olive film, ${FILM_DURATION_LABEL}`;

function PlayDot({ className }: { className?: string }) {
    return (
        <span className={cn("relative flex shrink-0 items-center justify-center rounded-full bg-brand text-white", className)}>
            <span className="absolute inset-0 animate-ping rounded-full bg-brand/35 [animation-duration:2s] motion-reduce:hidden" />
            <PlayIcon className="relative ml-[8%] size-[45%] fill-current" />
        </span>
    );
}

// Laptops: the film's first seconds play silently beside the headline, so the page is already
// moving when it opens. One click anywhere on the card starts the real film with sound.
export function FilmCard({ onPlay, className }: { onPlay: () => void; className?: string }) {
    const [autoplay] = useState(shouldAutoplayPreview);
    const source = FILM_SOURCES.landscape;

    return (
        <button
            type="button"
            onClick={onPlay}
            data-analytics="watch_film"
            aria-label={LABEL}
            className={cn(
                "group relative block aspect-video w-[46%] shrink-0 overflow-hidden rounded-3xl bg-brand-ink shadow-2xl shadow-brand/30 ring-1 ring-black/5 transition-transform duration-300 hover:scale-[1.015] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand motion-reduce:transition-none",
                className,
            )}
        >
            {autoplay ? (
                <video src={source.preview} poster={source.poster} autoPlay muted loop playsInline disablePictureInPicture aria-hidden className="size-full object-cover" />
            ) : (
                <img src={source.poster} alt="" className="size-full object-cover" />
            )}

            <span aria-hidden className="absolute inset-0 flex items-center justify-center">
                <PlayDot className="size-20 shadow-xl shadow-brand/40 transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none" />
            </span>

            <span aria-hidden className="absolute right-2.5 top-2.5 rounded-full bg-brand-ink/80 px-2 py-0.5 text-xs font-semibold tabular-nums text-white backdrop-blur-sm">
                {FILM_DURATION_LABEL}
            </span>
            <span aria-hidden className="absolute bottom-4 left-4 whitespace-nowrap rounded-full bg-brand-ink/80 px-3.5 py-1.5 text-sm font-semibold text-white backdrop-blur-sm">
                Watch the film
            </span>
        </button>
    );
}

// Phones and tablets: a single pill under the app icon, the first thing to tap. The film
// itself opens full screen in the upright cut, which is where the portrait framing belongs.
export function FilmButton({ onPlay, className }: { onPlay: () => void; className?: string }) {
    return (
        <button
            type="button"
            onClick={onPlay}
            data-analytics="watch_film"
            aria-label={LABEL}
            className={cn(
                "inline-flex h-12 items-center gap-3 rounded-full border border-brand-200 bg-white py-1.5 pl-1.5 pr-5 text-[0.95rem] font-semibold text-brand-ink shadow-lg shadow-brand/15 transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand",
                className,
            )}
        >
            <PlayDot className="size-9" />
            Watch the film
            <span className="font-medium tabular-nums text-slate-500">{FILM_DURATION_LABEL}</span>
        </button>
    );
}
