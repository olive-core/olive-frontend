import { cn } from "@/lib/utils";

// The primary logo (leaf on the i). Keep it at least 100px wide: below that the leaf
// stops reading as a leaf, and the guidelines switch to the symbol on its own.
// Dark mode swaps in the White Smoke wordmark; the leaf stays Forest Green.
export default function OliveLogo({ width = 104, className }: { width?: number; className?: string }) {
    const props = { alt: "Olive", width, height: Math.round(width * 0.415), style: { width } };
    return (
        <>
            <img src="/logo/olive-logo.svg" {...props} className={cn("h-auto shrink-0 dark:hidden", className)} />
            <img src="/logo/olive-logo-on-dark.svg" {...props} className={cn("hidden h-auto shrink-0 dark:block", className)} />
        </>
    );
}
