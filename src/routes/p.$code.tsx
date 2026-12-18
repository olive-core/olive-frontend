import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import api from "@/lib/axios";
import OliveLogo from "@/components/shared/olive-logo";
import { useAuthStore } from "@/stores/auth-store";

type PortalAccessResponse = {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    user: { id: string };
    prescription_id: string;
    patient_id: string | null;
};

export const Route = createFileRoute("/p/$code")({
    component: PrescriptionLinkRedeem,
});

function PrescriptionLinkRedeem() {
    const { code } = Route.useParams();
    const navigate = useNavigate();
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function redeem() {
            try {
                const response = await api.post<PortalAccessResponse>("/portal/access", { code });
                if (cancelled) return;

                useAuthStore.setState({
                    isLoggedIn: true,
                    accessToken: response.data.access_token,
                    refreshToken: response.data.refresh_token,
                    userId: response.data.user.id,
                    activeView: "patient",
                    activePatientId: response.data.patient_id ?? undefined,
                });

                navigate({
                    to: "/patient/prescriptions/$prescriptionId",
                    params: { prescriptionId: response.data.prescription_id },
                    replace: true,
                });
            } catch (error) {
                if (cancelled) return;
                const status = (error as { response?: { status?: number } })?.response?.status;
                setErrorMessage(
                    status === 404
                        ? "This prescription link has expired or is invalid."
                        : "We couldn't open your prescription. Please try signing in.",
                );
            }
        }

        redeem();
        return () => {
            cancelled = true;
        };
    }, [code, navigate]);

    if (errorMessage) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
                <OliveLogo className="mb-4" />
                <p className="text-rose-600">{errorMessage}</p>
                <button
                    type="button"
                    onClick={() => navigate({ to: "/sign-in" })}
                    className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
                >
                    Go to sign in
                </button>
            </div>
        );
    }

    return (
        // Patients arrive here from an SMS link; the logo tells them who sent it.
        <div className="flex min-h-screen flex-col items-center justify-center gap-8">
            <OliveLogo />
            <p className="text-slate-600">Opening your prescription…</p>
        </div>
    );
}
