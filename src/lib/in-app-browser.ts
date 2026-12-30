// Messenger, Facebook and Instagram open links in their own small browser. It keeps its own
// sign-in apart from Chrome or Safari, may block the microphone, and on Android often blocks
// autoplay. WhatsApp opens links in the phone's real browser, so it is not listed.
const IN_APP_BROWSER = /FBAN|FBAV|FB_IAB|Instagram/i;

export function isInAppBrowser(): boolean {
    return IN_APP_BROWSER.test(navigator.userAgent);
}

export function isAndroid(): boolean {
    return /Android/i.test(navigator.userAgent);
}

export function inAppBrowserName(): string {
    const agent = navigator.userAgent;
    if (/Messenger/i.test(agent)) return "Messenger";
    if (/Instagram/i.test(agent)) return "Instagram";
    return "Facebook";
}

// On Android this opens the same page in Chrome, or the page itself if Chrome is missing.
// iPhone has no such link: there the person uses the in-app browser's own "Open in Safari".
export function chromeIntentUrl(href: string = window.location.href): string {
    const url = new URL(href);
    const fallback = encodeURIComponent(url.href);
    return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
}
