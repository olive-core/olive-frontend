import { useState } from "react";
import { AxiosError } from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import api from "@/lib/axios";
import { handleError } from "@/lib/utils";
import { track } from "@/lib/analytics";
import { useAuthStore } from "@/stores/auth-store";

interface EarlyAccessFormProps {
    onAccepted: () => void;
}

// Shown before the doctor sign-up form while Olive is invite-only. The server checks the
// code again when the account is created, so this screen is a courtesy, not the gate.
export default function EarlyAccessForm({ onAccepted }: EarlyAccessFormProps) {
    const setAccessCode = useAuthStore((state) => state.setAccessCode);

    const [code, setCode] = useState("");
    const [isChecking, setIsChecking] = useState(false);
    const [invalid, setInvalid] = useState(false);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        const trimmed = code.trim();
        if (!trimmed || isChecking) return;
        setIsChecking(true);
        setInvalid(false);
        try {
            await api.post("/auth/early-access", { code: trimmed });
            setAccessCode(trimmed);
            onAccepted();
        } catch (error) {
            if (error instanceof AxiosError && error.response?.status === 403) {
                setInvalid(true);
                track("invite_code_rejected");
            } else {
                handleError(error, "Couldn't check the code. Please try again.");
            }
        } finally {
            setIsChecking(false);
        }
    }

    return (
        <Card className="max-w-xl mx-auto py-8">
            <CardHeader>
                <CardTitle className="text-center">Early access</CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={onSubmit} className="space-y-3">
                    <p className="text-sm text-slate-500 text-center">Olive is invite-only for now.</p>
                    <Label htmlFor="invite-code">Invite code</Label>
                    <Input
                        id="invite-code"
                        placeholder="Enter your invite code"
                        value={code}
                        onChange={(e) => { setCode(e.target.value); setInvalid(false); }}
                        autoComplete="off"
                        autoCapitalize="characters"
                        aria-invalid={invalid}
                        autoFocus
                    />
                    {invalid && <p className="text-sm text-rose-600">That invite code isn't valid.</p>}
                    <Button type="submit" className="w-full" isLoading={isChecking} disabled={!code.trim()}>
                        Continue
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
