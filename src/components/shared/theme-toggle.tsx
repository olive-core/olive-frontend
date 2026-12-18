import { MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";

// Icon button for the patient and attendant headers. The doctor's account menu has its own item.
export default function ThemeToggle({ className }: { className?: string }) {
    const [theme, setTheme] = useTheme();
    const dark = theme === "dark";
    return (
        <Button variant="nav-icon" aria-label={dark ? "Use light mode" : "Use dark mode"} onClick={() => setTheme(dark ? "light" : "dark")} className={className}>
            {dark ? <SunIcon /> : <MoonIcon />}
        </Button>
    );
}
