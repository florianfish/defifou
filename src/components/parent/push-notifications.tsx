/**
 * Abonnement aux notifications push sur cet appareil (parents).
 * - iOS et iPadOS : Web Push n'existe que dans la PWA installée (`display-mode: standalone`) ;
 *   hors de l'app installée, on explique comment l'ajouter à l'écran d'accueil.
 * - La permission n'est demandée que sur un tap (exigence de Safari, et respect du parent).
 * L'état dépend du navigateur : il est détecté après le montage (rien au rendu serveur).
 */
import { useMutation, useQuery } from '@tanstack/react-query'
import type * as React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Illustration } from '#/components/illustration'
import { Button } from '#/components/ui/button'
import { AppError, errorMessage } from '#/lib/app-errors'
import { pushConfigQuery } from '#/lib/queries'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { sendTestPush, subscribePush, unsubscribePush } from '#/server/push-subscriptions'

type PushState = 'loading' | 'unconfigured' | 'unsupported' | 'needs-install' | 'denied' | 'off' | 'on'

function isIos(): boolean {
  const ua = navigator.userAgent
  // iPadOS se présente comme un Mac : on le reconnaît à son écran tactile.
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isPushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

/** Clé publique VAPID (base64url) → octets, pour `applicationServerKey`. */
function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(padded)
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

function toPayload(sub: PushSubscription) {
  const json = sub.toJSON()
  return { endpoint: sub.endpoint, p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' }
}

/** État de l'abonnement de cet appareil, et actions associées. */
function usePushSubscription() {
  const { data: config } = useQuery(pushConfigQuery)
  const [state, setState] = useState<PushState>('loading')
  const registration = useRef<ServiceWorkerRegistration | null>(null)
  const publicKey = config?.publicKey

  const detect = useCallback(async () => {
    if (config === undefined) return
    if (!publicKey) return setState('unconfigured')
    if (!isPushSupported()) return setState(isIos() && !isStandalone() ? 'needs-install' : 'unsupported')
    if (Notification.permission === 'denied') return setState('denied')
    try {
      await navigator.serviceWorker.register('/sw.js')
      const reg = await navigator.serviceWorker.ready
      registration.current = reg
      const sub = await reg.pushManager.getSubscription()
      if (sub && Notification.permission === 'granted') {
        // Resynchronise le serveur : l'abonnement a pu être supprimé (404/410) ou renouvelé.
        await subscribePush({ data: toPayload(sub) }).catch(() => undefined)
        setState('on')
      } else {
        setState('off')
      }
    } catch {
      setState('unsupported')
    }
  }, [config, publicKey])

  useEffect(() => {
    void detect()
  }, [detect])

  const enable = useMutation({
    mutationFn: async () => {
      if (!publicKey) throw new Error(AppError.pushNotConfigured)
      // Appelé directement dans le geste de l'utilisateur (Safari l'exige).
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'denied' : 'off')
        return
      }
      const reg = registration.current ?? (await navigator.serviceWorker.ready)
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }))
      await subscribePush({ data: toPayload(sub) })
      setState('on')
    },
  })

  const disable = useMutation({
    mutationFn: async () => {
      const reg = registration.current ?? (await navigator.serviceWorker.ready)
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await unsubscribePush({ data: { endpoint: sub.endpoint } })
        await sub.unsubscribe()
      }
      setState('off')
    },
  })

  const test = useMutation({ mutationFn: () => sendTestPush() })

  return { state, enable, disable, test }
}

function InstallSteps() {
  const steps = [m.push_install_step_share(), m.push_install_step_add(), m.push_install_step_open()]
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-ciel-soft p-4">
      <p className="font-display text-lg font-bold">📲 {m.push_install_title()}</p>
      <p className="text-sm">{m.push_install_intro()}</p>
      <ol className="flex flex-col gap-2">
        {steps.map((step, i) => (
          <li key={step} className="flex items-start gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ciel font-display text-sm font-bold text-nuage">
              {i + 1}
            </span>
            <span className="pt-0.5 text-sm">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Notice({ children, tone = 'muted' }: { children: React.ReactNode; tone?: 'muted' | 'warn' }) {
  return (
    <p className={cn('rounded-xl px-4 py-3 text-sm', tone === 'warn' ? 'bg-corail-soft' : 'bg-muted')}>
      {children}
    </p>
  )
}

/** Bloc « Notifications » des réglages : activer, tester, désactiver. */
export function PushSettings() {
  const { state, enable, disable, test } = usePushSubscription()
  const error = enable.error ?? disable.error ?? test.error

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{m.push_intro()}</p>

      {state === 'loading' && <div className="h-15 animate-pulse rounded-2xl bg-muted" aria-hidden="true" />}
      {state === 'unconfigured' && <Notice>{m.push_unconfigured()}</Notice>}
      {state === 'unsupported' && <Notice>{m.push_unsupported()}</Notice>}
      {state === 'needs-install' && <InstallSteps />}
      {state === 'denied' && <Notice tone="warn">🔕 {m.push_denied()}</Notice>}

      {state === 'off' && (
        <Button
          size="xl"
          className="md:self-start"
          disabled={enable.isPending}
          onClick={() => enable.mutate()}
        >
          <span aria-hidden="true">🔔</span> {m.push_enable()}
        </Button>
      )}

      {state === 'on' && (
        <>
          <p className="flex items-center gap-2 self-start rounded-full bg-lagon-soft px-4 py-2 font-display font-bold text-lagon-deep">
            <span aria-hidden="true">🔔</span> {m.push_enabled()}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button variant="sun" size="lg" disabled={test.isPending} onClick={() => test.mutate()}>
              {m.push_test()}
            </Button>
            <Button variant="ghost" size="lg" disabled={disable.isPending} onClick={() => disable.mutate()}>
              {m.push_disable()}
            </Button>
          </div>
          {test.data && (
            <p role="status" className="text-sm font-medium">
              {test.data.sent > 0 ? `✨ ${m.push_test_sent()}` : m.push_test_none()}
            </p>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {enable.error ? m.push_error() : errorMessage(error)}
        </p>
      )}
    </div>
  )
}

/** Carte du tableau de bord, affichée tant que les notifications ne sont pas activées sur cet appareil. */
export function PushPromptCard() {
  const { state, enable } = usePushSubscription()
  if (state !== 'off' && state !== 'needs-install') return null

  return (
    <section
      aria-labelledby="push-card-title"
      className="flex flex-col gap-4 rounded-2xl bg-soleil-soft p-5 md:flex-row md:items-center"
    >
      <Illustration name="validate" className="w-20 shrink-0 self-center" />
      <div className="flex flex-1 flex-col gap-3">
        <div>
          <h2 id="push-card-title" className="text-xl font-bold">
            {m.push_card_title()}
          </h2>
          <p className="text-sm text-encre/75">{m.push_card_text()}</p>
        </div>
        {state === 'needs-install' ? (
          <InstallSteps />
        ) : (
          <>
            <Button
              size="lg"
              className="self-start"
              disabled={enable.isPending}
              onClick={() => enable.mutate()}
            >
              <span aria-hidden="true">🔔</span> {m.push_enable()}
            </Button>
            {enable.error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {m.push_error()}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  )
}
