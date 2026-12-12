import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { FormError, FormField, fieldClass, firstError } from '#/components/form-field'
import { Illustration } from '#/components/illustration'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { deviceNameFromUserAgent, normalizePairingCode, PAIRING_CODE_LENGTH } from '#/core/pairing'
import { errorMessage } from '#/lib/app-errors'
import { deviceSessionQuery } from '#/lib/queries'
import { pairDeviceSchema } from '#/lib/schemas'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { pairDevice } from '#/server/devices'

/**
 * Page publique d'appairage. Le QR code affiché chez le parent pointe ici (`?code=…`) :
 * l'appareil photo natif de la tablette ouvre l'URL, aucun scanner intégré n'est nécessaire.
 */
export const Route = createFileRoute('/appairer')({
  validateSearch: z.object({ code: z.string().max(20).optional() }),
  head: () => ({
    meta: [
      { title: `${m.pair_page_title()} · ${m.app_name()}` },
      // Le code est dans l'URL : ni indexation ni fuite via le Referer.
      { name: 'robots', content: 'noindex' },
      { name: 'referrer', content: 'no-referrer' },
    ],
  }),
  component: PairPage,
})

function PairPage() {
  const search = Route.useSearch()
  const queryClient = useQueryClient()
  const router = useRouter()
  const [code, setCode] = useState(() =>
    normalizePairingCode(search.code ?? '').slice(0, PAIRING_CODE_LENGTH),
  )
  const [label, setLabel] = useState('')
  const [labelTouched, setLabelTouched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  // Nom par défaut déduit du navigateur (« iPad »…), tant que l'enfant n'a rien tapé.
  useEffect(() => {
    if (labelTouched) return
    const name = deviceNameFromUserAgent(navigator.userAgent, navigator.maxTouchPoints)
    setLabel(name ?? m.device_default_label())
  }, [labelTouched])

  async function submit() {
    setError(null)
    const parsed = pairDeviceSchema.safeParse({ code, label })
    if (!parsed.success) {
      setError(firstError(parsed.error.issues) ?? m.pair_error_code_format())
      return
    }
    setPending(true)
    try {
      await pairDevice({ data: parsed.data })
      queryClient.removeQueries({ queryKey: deviceSessionQuery.queryKey })
      await router.navigate({ to: '/enfant' })
    } catch (e) {
      setError(errorMessage(e))
      setPending(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center gap-6 px-6 py-10 text-center">
      <Illustration name="pair" priority className="w-44" />
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">{m.pair_page_title()}</h1>
        <p className="text-lg text-muted-foreground">{m.pair_intro()}</p>
      </header>
      <form
        noValidate
        className="flex w-full flex-col gap-5 text-left"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <FormField id="pair-code" label={m.pair_code_label()} hint={m.pair_code_hint()}>
          <Input
            id="pair-code"
            name="code"
            value={code}
            onChange={(e) => setCode(normalizePairingCode(e.target.value).slice(0, PAIRING_CODE_LENGTH))}
            autoComplete="one-time-code"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            inputMode="text"
            maxLength={PAIRING_CODE_LENGTH + 2}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'pair-error' : undefined}
            className={cn(
              fieldClass,
              'h-20 text-center font-mono text-4xl font-bold tracking-[0.4em] uppercase md:text-4xl',
            )}
          />
        </FormField>
        <FormField id="pair-label" label={m.pair_label_label()} hint={m.pair_label_hint()}>
          <Input
            id="pair-label"
            name="label"
            value={label}
            maxLength={40}
            onChange={(e) => {
              setLabelTouched(true)
              setLabel(e.target.value)
            }}
            className={fieldClass}
          />
        </FormField>
        <div id="pair-error">
          <FormError message={error} />
        </div>
        <Button type="submit" size="xl" disabled={pending || code.length < PAIRING_CODE_LENGTH}>
          {pending ? m.pair_pending() : m.pair_submit()}
        </Button>
      </form>
    </main>
  )
}
