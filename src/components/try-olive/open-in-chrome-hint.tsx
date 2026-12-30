import { ExternalLinkIcon } from "lucide-react";
import { chromeIntentUrl, inAppBrowserName, isAndroid, isInAppBrowser } from "@/lib/in-app-browser";

// Android's Messenger browser started recordings that never finished, so offer Chrome before
// the doctor records. On iPhone the same browser records fine, so nothing is shown there.
export default function OpenInChromeHint() {
    if (!isInAppBrowser() || !isAndroid()) return null;

    return (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs leading-relaxed text-brand-900">
            <p>{inAppBrowserName()}'s browser can block the microphone. Recording works best in Chrome.</p>
            <a
                href={chromeIntentUrl()}
                data-analytics="open_in_chrome_try"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-700"
            >
                Open in Chrome
                <ExternalLinkIcon className="size-4" aria-hidden />
            </a>
        </div>
    );
}
