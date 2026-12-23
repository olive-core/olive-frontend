import type { AnyRouter } from "@tanstack/react-router";

// Google Analytics and Microsoft Clarity, for signed-out visitors on Olive's public pages only.
// They never run inside the app or on patient links, where patient details are on screen.
const GA_MEASUREMENT_ID = "G-F54V6JWP2S";
const CLARITY_PROJECT_ID = "zxgedrcqu5";

const TRACKED_PATHS = new Set(["/", "/film", "/try", "/about", "/sign-in", "/enter-otp"]);
const OPT_OUT_KEY = "olive-no-track";
// Only campaign tags survive into the reported address; other query values are left out.
const KEPT_QUERY_KEYS = /^(utm_\w+|fbclid|gclid)$/;

type EventParams = Record<string, string | number | undefined>;

declare global {
    interface Window {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
        clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
    }
}

let loaded = false;

function isLiveSite(): boolean {
    return import.meta.env.PROD && /(^|\.)oliveai\.life$/.test(window.location.hostname);
}

// Opening any page with ?no_track keeps this browser out of the numbers, for the team's own visits.
function isOptedOut(): boolean {
    if (new URLSearchParams(window.location.search).has("no_track")) {
        localStorage.setItem(OPT_OUT_KEY, "1");
    }
    return localStorage.getItem(OPT_OUT_KEY) === "1";
}

function isTrackedPath(pathname: string): boolean {
    return TRACKED_PATHS.has(pathname.replace(/\/+$/, "") || "/");
}

function addScript(src: string) {
    const script = document.createElement("script");
    script.async = true;
    script.src = src;
    document.head.appendChild(script);
}

function loadTools() {
    // Both tools expect their queue to collect the arguments object itself, as in their official snippets.
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", GA_MEASUREMENT_ID, { send_page_view: false });
    addScript(`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`);

    window.clarity = window.clarity || function clarity() {
        // eslint-disable-next-line prefer-rest-params
        (window.clarity!.q = window.clarity!.q || []).push(arguments);
    };
    addScript(`https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`);

    document.addEventListener("click", reportTaggedButton, { capture: true });
    loaded = true;
}

function reportTaggedButton(event: MouseEvent) {
    const button = (event.target as Element | null)?.closest?.("[data-analytics]");
    if (button) track("button_click", { button: button.getAttribute("data-analytics") ?? undefined });
}

function reportedAddress(): string {
    const { origin, pathname, search } = window.location;
    const kept = [...new URLSearchParams(search)].filter(([key]) => KEPT_QUERY_KEYS.test(key));
    return origin + pathname + (kept.length ? `?${new URLSearchParams(kept)}` : "");
}

export function track(name: string, params?: EventParams) {
    if (loaded) window.gtag?.("event", name, params);
}

// Called at sign-in and registration: ties this browser's earlier visits to the account.
// Only the internal account ID is sent, never a name or phone number.
export function trackAccount(userId: string, event: "login" | "sign_up", params?: EventParams) {
    if (!loaded) return;
    window.gtag?.("config", GA_MEASUREMENT_ID, { user_id: userId, send_page_view: false });
    window.clarity?.("identify", userId);
    track(event, params);
}

export function startAnalytics(router: AnyRouter, isSignedIn: () => boolean) {
    if (!isLiveSite() || isOptedOut()) return;

    router.subscribe("onResolved", ({ toLocation }) => {
        const tracked = isTrackedPath(toLocation.pathname) && !isSignedIn();
        if (tracked) {
            if (!loaded) loadTools();
            window.gtag?.("event", "page_view", { page_location: reportedAddress(), page_title: document.title });
            return;
        }
        if (loaded) {
            // Leaving the public pages (usually right after signing in): stop both tools now, then
            // reload so the app opens in a fresh page where neither was ever loaded.
            (window as unknown as Record<string, boolean>)[`ga-disable-${GA_MEASUREMENT_ID}`] = true;
            window.clarity?.("stop");
            window.location.replace(toLocation.href);
        }
    });
}
