import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/auth-store'

type AriseMode = 'scribe' | 'copilot'

const MODES: { value: AriseMode; label: string; description: string }[] = [
  { value: 'scribe', label: 'Scribe mode', description: 'Olive writes up what you say in the consultation.' },
  { value: 'copilot', label: 'Copilot mode', description: 'Olive also suggests diagnoses, tests and medicines. You decide.' },
]

// Scribe mode records what the doctor said. Copilot mode adds clinical suggestions the doctor
// adds or dismisses one by one. Stored as the clinician's arise_mode.
export default function ClinicalSuggestionsPreference({ enabled, prescriptionsEnabled }: { enabled: boolean; prescriptionsEnabled: boolean }) {
  const { userId } = useAuthStore()
  const queryClient = useQueryClient()
  const current: AriseMode = enabled ? 'copilot' : 'scribe'
  const mutation = useMutation({
    mutationFn: async (mode: AriseMode) => api.put(`/clinician/${userId}`, { arise_mode: mode }),
    onSuccess: (_response, mode) => {
      queryClient.invalidateQueries({ queryKey: ['clinician', userId] })
      toast.success(mode === 'copilot' ? 'Copilot mode on' : 'Scribe mode on')
    },
    onError: () => toast.error('Could not change the mode'),
  })
  const disabled = mutation.isPending || !prescriptionsEnabled
  return (
    <div>
      <h3 id="arise-mode-label" className="text-sm font-semibold text-slate-900">Consultation mode</h3>
      <div role="radiogroup" aria-labelledby="arise-mode-label" className="mt-3 grid gap-3 sm:grid-cols-2">
        {MODES.map((mode) => {
          const selected = current === mode.value
          return (
            <button key={mode.value} type="button" role="radio" aria-checked={selected} disabled={disabled}
              onClick={() => { if (!selected) mutation.mutate(mode.value) }}
              className={`flex min-h-11 flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-50 ${selected ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-slate-300'}`}>
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <span className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-brand-500' : 'border-slate-300'}`}>
                  {selected && <span className="size-2 rounded-full bg-brand-500" />}
                </span>
                {mode.label}
              </span>
              <span className="text-sm leading-relaxed text-slate-500">{mode.description}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
