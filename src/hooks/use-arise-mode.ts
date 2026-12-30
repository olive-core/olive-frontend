import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import api from "@/lib/axios";
import { useAuthStore } from "@/stores/auth-store";
import type { ClinicianProfileSettings } from "@/hooks/use-clinician-profile";

export type AriseMode = "scribe" | "copilot";

// Saves the doctor's mode. The screen flips at once and rolls back if the save fails,
// so a one-tap switch never waits on the network. Arise reads the saved mode when the
// draft is generated, after Finish, so a change during recording applies to this visit.
export function useSetAriseMode() {
    const userId = useAuthStore((state) => state.userId);
    const queryClient = useQueryClient();
    const key = ["clinician", userId];

    return useMutation({
        mutationFn: async (mode: AriseMode) => api.put(`/clinician/${userId}`, { arise_mode: mode }),
        onMutate: async (mode) => {
            await queryClient.cancelQueries({ queryKey: key });
            const previous = queryClient.getQueryData<ClinicianProfileSettings>(key);
            queryClient.setQueryData<ClinicianProfileSettings>(key, (old) => (old ? { ...old, arise_mode: mode } : old));
            return { previous };
        },
        onError: (_error, _mode, context) => {
            queryClient.setQueryData(key, context?.previous);
            toast.error("Could not change the mode");
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
    });
}
