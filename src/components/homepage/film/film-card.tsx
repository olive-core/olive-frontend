import { useState } from "react";
import { PlayIcon } from "lucide-react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { FILM_DURATION_LABEL, FILM_SOURCES, PORTRAIT_QUERY, shouldAutoplayPreview } from "./film";

// The film's first seconds play silently in the hero, so the page is already moving when it
// opens. One tap anywhere on the card starts the real film, full screen and with sound.
export default function FilmCard({ onPlay, className }: { onPlay: () => void; className?: string }) {
    const portrait = useMediaQuery(PORTRAIT_QUERY);
    const [autoplay] = useState(shouldAutoplayPreview);
    const source = FILM_SOURCES[portrait ? "portrait" : "landscape"];

    return (
        <button
            type="button"
            onClick={onPlay}
            aria-label={`Watch the Olive film, ${FILM_DURATION_LABEL}`}
            className={cn(
                "group relative block overflow-hidden rounded-3xl bg-brand-ink shadow-2xl shadow-brand/30 ring-1 ring-black/5 transition-transform duration-300 hover:scale-[1.015] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand motion-reduce:transition-none",
                portrait ? "aspect-[9/16] h-[min(34svh,20rem)]" : "aspect-video w-full max-w-[36rem] lg:w-[46%] lg:max-w-none",
                className,
            )}
        >
            {autoplay ? (
                <video
                    // A new source per orientation; the key swaps the element rather than patching it.
                    key={source.preview}
                    src={source.preview}
                    poster={source.poster}
                    autoPlay
                    muted
                    loop
                    playsInline
                    disablePictureInPicture
                    aria-hidden
                    className="size-full object-cover"
                />
            ) : (
                <img src={source.poster} alt="" className="size-full object-cover" />
            )}

            <span aria-hidden className="absolute inset-0 flex items-center justify-center">
                <span className="relative flex size-16 items-center justify-center rounded-full bg-brand text-white shadow-xl shadow-brand/40 transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none md:size-20">
                    <span className="absolute inset-0 animate-ping rounded-full bg-brand/35 [animation-duration:2s] motion-reduce:hidden" />
                    <PlayIcon className="relative ml-1 size-7 fill-current md:size-9" />
                </span>
            </span>

            <span aria-hidden className="absolute right-2.5 top-2.5 rounded-full bg-brand-ink/80 px-2 py-0.5 text-xs font-semibold tabular-nums text-white backdrop-blur-sm">
                {FILM_DURATION_LABEL}
            </span>

            <span
                aria-hidden
                className={cn(
                    "absolute bottom-3 whitespace-nowrap rounded-full bg-brand-ink/80 font-semibold text-white backdrop-blur-sm",
                    portrait ? "left-1/2 -translate-x-1/2 px-3 py-1 text-xs" : "left-4 px-3.5 py-1.5 text-sm md:bottom-4",
                )}
            >
                Watch the film
            </span>
        </button>
    );
}
