import { useState } from "react";
import { CheckIcon, LinkIcon, Share2Icon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";
import { FILM_SHARE_TEXT, filmShareUrl } from "./film";

// WhatsApp gets the link alone: its preview already shows the headline, so added text repeats it.
const TARGETS = [
    { label: "WhatsApp", href: (url: string) => `https://wa.me/?text=${encodeURIComponent(url)}` },
    { label: "Facebook", href: (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { label: "LinkedIn", href: (url: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
    { label: "X", href: (url: string) => `https://x.com/intent/post?text=${encodeURIComponent(FILM_SHARE_TEXT)}&url=${encodeURIComponent(url)}` },
];

// Phones get their own share sheet, which already knows every app the person uses.
// Laptops get a short list instead: desktop share sheets rarely reach WhatsApp or Messenger.
function prefersNativeShare(): boolean {
    return typeof navigator.share === "function" && window.matchMedia?.("(pointer: coarse)").matches === true;
}

export default function FilmShareButton({ className }: { className?: string }) {
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    const shareNatively = async () => {
        try {
            // Link only: Messenger and others send any text as a second message, repeating the
            // headline the link preview already shows.
            await navigator.share({ title: "Olive", url: filmShareUrl() });
            track("share", { method: "share_sheet" });
        } catch {
            // Closing the share sheet rejects too. Nothing to tell the person.
        }
    };

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(filmShareUrl());
            track("share", { method: "copy_link" });
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            window.prompt("Copy this link", filmShareUrl());
        }
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-full bg-black/55 px-4 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-white",
                    className,
                )}
                onClick={(event) => {
                    if (!prefersNativeShare()) return;
                    event.preventDefault();
                    void shareNatively();
                }}
            >
                <Share2Icon className="size-4" aria-hidden />
                Share
            </PopoverTrigger>
            <PopoverContent align="end" className="z-[70] w-56 p-1.5">
                <button
                    type="button"
                    onClick={copyLink}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-sm font-medium text-brand-ink hover:bg-brand-mist"
                >
                    {copied ? <CheckIcon className="size-4 text-brand" aria-hidden /> : <LinkIcon className="size-4 text-slate-500" aria-hidden />}
                    {copied ? "Link copied" : "Copy link"}
                </button>
                {TARGETS.map((target) => (
                    <a
                        key={target.label}
                        href={target.href(filmShareUrl())}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => { setOpen(false); track("share", { method: target.label.toLowerCase() }); }}
                        className="block rounded-md py-2.5 pl-[2.375rem] pr-3 text-sm font-medium text-brand-ink hover:bg-brand-mist"
                    >
                        {target.label}
                    </a>
                ))}
            </PopoverContent>
        </Popover>
    );
}
