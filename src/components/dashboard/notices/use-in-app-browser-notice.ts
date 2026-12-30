import toast from "react-hot-toast";
import { chromeIntentUrl, inAppBrowserName, isAndroid, isInAppBrowser } from "@/lib/in-app-browser";
import type { DashboardNotice } from "./notice";

// A doctor who registered from a Messenger link is signed in only inside Messenger's browser.
// Opening Olive later from Chrome, Safari or the home screen would ask them to sign in again,
// and Messenger can clear its browser data, so they are asked to move once, early.
export function useInAppBrowserNotice(): DashboardNotice | null {
    if (!isInAppBrowser()) return null;

    const app = inAppBrowserName();
    if (isAndroid()) {
        return {
            id:      "in-app-browser",
            tone:    "warning",
            message: `You're using Olive inside ${app}, which can sign you out. Open it in Chrome and sign in once to stay signed in.`,
            action:  { label: "Open in Chrome", onClick: () => { window.location.href = chromeIntentUrl(`${window.location.origin}/sign-in`); } },
        };
    }
    return {
        id:      "in-app-browser",
        tone:    "warning",
        message: `You're using Olive inside ${app}, which can sign you out. Open ${window.location.host} in Safari and sign in once to stay signed in.`,
        action:  { label: "Copy link", onClick: copySiteLink },
    };
}

async function copySiteLink() {
    try {
        await navigator.clipboard.writeText(window.location.origin);
        toast.success("Link copied. Paste it into Safari.");
    } catch {
        toast.error(`Couldn't copy. Type ${window.location.host} into Safari.`);
    }
}
