import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/auth-store'

// Copilot mode: Arise also suggests diagnoses, tests and medicines. Off is Scribe mode,
// where it only records what the doctor said.
export default function ClinicalSuggestionsPreference({ enabled, prescriptionsEnabled }: { enabled: boolean; prescriptionsEnabled: boolean }) {
  const { userId } = useAuthStore()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: async (value: boolean) => api.put(`/clinician/${userId}`, { arise_mode: value ? 'copilot' : 'scribe' }),
    onSuccess: (_response, value) => {
      queryClient.invalidateQueries({ queryKey: ['clinician', userId] })
      toast.success(value ? 'Clinical suggestions on' : 'Clinical suggestions off')
    },
    onError: () => toast.error('Could not update clinical suggestions'),
  })
  return (
    <div className="flex items-start justify-between gap-5">
      <div>
        <h3 id="suggestions-label" className="text-sm font-semibold text-slate-900">Clinical suggestions</h3>
        <p id="suggestions-description" className="mt-1 text-sm leading-relaxed text-slate-500">Olive suggests diagnoses, tests and medicines from the consultation. You add or dismiss each one.</p>
      </div>
      <button type="button" role="switch" aria-labelledby="suggestions-label" aria-describedby="suggestions-description" aria-checked={enabled}
        disabled={mutation.isPending || !prescriptionsEnabled} onClick={() => mutation.mutate(!enabled)}
        className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-50">
        <span className={`flex h-6 w-11 items-center rounded-full p-1 transition-colors ${enabled ? 'bg-brand-500' : 'bg-slate-300'}`}><span className={`size-4 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none ${enabled ? 'translate-x-5' : ''}`} /></span>
      </button>
    </div>
  )
}
