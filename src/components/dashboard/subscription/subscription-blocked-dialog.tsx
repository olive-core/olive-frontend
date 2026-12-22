import { useNavigate } from "@tanstack/react-router";
import { LockIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useSubscriptionGate } from "@/stores/subscription-gate-store";
import type { SubscriptionStatus } from "@/types/subscription";

// Patient records stay open whatever the reason; only starting a new consultation stops.
function describeBlock(blocked: SubscriptionStatus | null) {
    if (blocked?.pending_payment) {
        return {
            title: "Your payment is under review",
            description: "You can start new consultations as soon as it's approved. We'll send you an SMS.",
        };
    }
    if (blocked?.lock_reason === "allowance_used") {
        return {
            title: "You've used all your consultations",
            description: "Renew your membership to start a new consultation. Your patient records remain available.",
        };
    }
    if (blocked?.lock_reason === "expired") {
        return {
            title: "Your membership has expired",
            description: "Renew your membership to start a new consultation. Your patient records remain available.",
        };
    }
    return {
        title: "Your free trial has ended",
        description: "Choose a plan to start a new consultation. Your patient records remain available.",
    };
}

export default function SubscriptionBlockedDialog() {
    const { blocked, clear } = useSubscriptionGate();
    const navigate = useNavigate();

    const { title, description } = describeBlock(blocked);

    const goToBilling = () => {
        clear();
        navigate({ to: "/doctor/billing" });
    };

    return (
        <Dialog open={Boolean(blocked)} onOpenChange={(open) => !open && clear()}>
            <DialogContent>
                <DialogHeader>
                    <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                        <LockIcon className="size-6" />
                    </div>
                    <DialogTitle className="text-center">{title}</DialogTitle>
                    <DialogDescription className="text-center">{description}</DialogDescription>
                </DialogHeader>
                <DialogFooter className="sm:justify-center">
                    <Button variant="outline" onClick={clear}>
                        Not now
                    </Button>
                    <Button onClick={goToBilling}>View membership</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
