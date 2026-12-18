import { useSyncExternalStore } from "react";

// Light is the default. Dark only when the person chose it; index.html applies the stored
// choice before the first paint so the page never flashes the other theme.
export type Theme = "light" | "dark";

const KEY = "olive-theme";
const listeners = new Set<() => void>();

function current(): Theme {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setTheme(theme: Theme) {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
        localStorage.setItem(KEY, theme);
    } catch {
        // Private mode or blocked storage: the choice lasts for this page only.
    }
    listeners.forEach((listener) => listener());
}

export function useTheme(): [Theme, (theme: Theme) => void] {
    const theme = useSyncExternalStore(
        (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        current,
    );
    return [theme, setTheme];
}
