import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState } from 'react'
import { Illustration } from '#/components/illustration'
import { Button } from '#/components/ui/button'
import { screenDurationChoices } from '#/core/screen-sessions'
import { formatClock } from '#/core/timer'
import { type ScreenSession, type ScreenTime, screenTimeQuery } from '#/lib/screen-queries'
import { childTodayKey } from '#/lib/today-queries'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'
import { startScreenSession, stopScreenSession } from '#/server/screen-time'
import { childErrorMessage } from './child-errors'
import { Modal } from './modal'
import { createAudioContext, playChime, TimerDisc, useWakeLock } from './visual-timer'

const TICK_MS = 250

type View = { kind: 'timer'; session: ScreenSession } | { kind: 'done' } | { kind: 'stopped' }

/** Heure locale courte (« 16:35 »). */
function formatTime(ms: number): string {
  return new Intl.DateTimeFormat(getLocale(), { hour: '2-digit', minute: '2-digit' }).format(ms)
}

/**
 * Temps d'écran de l'enfant, sous les chiffres de la carte de progression : bouton
 * « Utiliser mon temps d'écran », choix de la durée puis décompte plein écran.
 * L'état vient du serveur : une session en cours survit à un rechargement de page.
 */
export function ScreenTimeControls({ screen, fetchedAt }: { screen: ScreenTime; fetchedAt: number }) {
  const queryClient = useQueryClient()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [view, setView] = useState<View | null>(null)
  /** Session que l'enfant a réduite ou déjà terminée : on ne la rouvre pas d'office. */
  const [ignored, setIgnored] = useState<number | null>(null)
  const [sound, setSound] = useState(true)
  const audio = useRef<AudioContext | null>(null)
  // Décalage entre l'horloge du serveur et celle de l'appareil, pour un décompte juste.
  const offset = screen.serverNow - fetchedAt
  const active = screen.active

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: screenTimeQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: childTodayKey }),
    ])

  const start = useMutation({
    mutationFn: (minutes: number) => startScreenSession({ data: { minutes } }),
    onSuccess: async () => {
      setIgnored(null)
      setPickerOpen(false)
      await refresh()
    },
  })

  const stop = useMutation({
    mutationFn: () => stopScreenSession(),
    onSettled: refresh,
  })

  // Une session en cours (nouvelle, ou retrouvée après rechargement) ouvre le décompte.
  useEffect(() => {
    if (!active || view !== null || active.startedAt === ignored) return
    if (active.endsAt <= Date.now() + offset) return
    setView({ kind: 'timer', session: active })
  }, [active, view, ignored, offset])

  useEffect(() => () => void audio.current?.close().catch(() => {}), [])

  /** Le contexte audio doit naître d'un geste de l'enfant pour pouvoir sonner plus tard. */
  const prepareAudio = () => {
    if (!audio.current) audio.current = createAudioContext()
    void audio.current?.resume().catch(() => {})
  }

  const minimize = () => {
    if (view?.kind === 'timer') setIgnored(view.session.startedAt)
    setView(null)
  }

  const finish = (session: ScreenSession) => {
    setIgnored(session.startedAt)
    if (sound) {
      // Après un rechargement, le contexte n'existe pas encore : on tente quand même.
      if (!audio.current) audio.current = createAudioContext()
      if (audio.current) {
        void audio.current.resume().catch(() => {})
        playChime(audio.current)
      }
    }
    setView({ kind: 'done' })
    stop.mutate()
  }

  const stopNow = (session: ScreenSession) => {
    stop.mutate(undefined, {
      onSuccess: () => {
        setIgnored(session.startedAt)
        setView({ kind: 'stopped' })
      },
    })
  }

  const hasTime = screen.balance > 0

  return (
    <>
      {active ? (
        <Button
          variant="sun"
          size="xl"
          className="mt-4 h-auto min-h-15 w-full py-3 leading-tight whitespace-normal"
          onClick={() => {
            setIgnored(null)
            setView({ kind: 'timer', session: active })
          }}
        >
          <span aria-hidden="true">⏳</span>
          {m.screen_resume_button()}
        </Button>
      ) : hasTime ? (
        <Button
          size="xl"
          className="mt-4 h-auto min-h-15 w-full py-3 leading-tight whitespace-normal"
          onClick={() => {
            start.reset()
            setPickerOpen(true)
          }}
        >
          <span aria-hidden="true">📺</span>
          {m.screen_use_button()}
        </Button>
      ) : (
        <p className="mt-3 text-center text-sm text-muted-foreground">
          {screen.earned > 0 ? m.screen_all_used() : m.screen_stat_hint_earn()}
        </p>
      )}

      <DurationPicker
        open={pickerOpen}
        balance={screen.balance}
        pending={start.isPending}
        error={start.isError ? childErrorMessage(start.error) : null}
        onPick={(minutes) => {
          prepareAudio()
          start.mutate(minutes)
        }}
        onClose={() => setPickerOpen(false)}
      />

      <Modal
        open={view !== null}
        onClose={() => (view?.kind === 'timer' ? minimize() : setView(null))}
        label={m.screen_dialog_label()}
        className="m-0 h-dvh max-h-none w-full max-w-none"
      >
        {view?.kind === 'timer' ? (
          <Countdown
            session={view.session}
            offset={offset}
            sound={sound}
            onToggleSound={() => {
              prepareAudio()
              setSound((s) => !s)
            }}
            stopping={stop.isPending}
            error={stop.isError ? childErrorMessage(stop.error) : null}
            onStop={() => stopNow(view.session)}
            onDone={() => finish(view.session)}
            onMinimize={minimize}
          />
        ) : view ? (
          <Finished
            kind={view.kind}
            balance={screen.active ? null : screen.balance}
            onClose={() => setView(null)}
          />
        ) : null}
      </Modal>
    </>
  )
}

/** Choix de la durée : 5, 10, 15, 20, 30 min (selon le solde) et « Tout ». */
function DurationPicker({
  open,
  balance,
  pending,
  error,
  onPick,
  onClose,
}: {
  open: boolean
  balance: number
  pending: boolean
  error: string | null
  onPick: (minutes: number) => void
  onClose: () => void
}) {
  const titleId = useId()
  const choices = screenDurationChoices(balance)
  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      className="mx-auto mt-auto mb-0 w-full max-w-xl md:my-auto"
    >
      <div className="flex max-h-[90dvh] flex-col gap-5 overflow-y-auto rounded-t-[2rem] bg-background p-6 md:rounded-[2rem] md:p-8">
        <div className="flex items-start gap-4">
          <span
            className="grid size-16 shrink-0 place-items-center rounded-full bg-lagon-soft text-4xl"
            aria-hidden="true"
          >
            📺
          </span>
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="text-2xl font-extrabold">
              {m.screen_picker_title()}
            </h2>
            <p className="text-muted-foreground">{m.screen_picker_text({ minutes: balance })}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {choices.map((minutes) => (
            <Button
              key={minutes}
              variant="outline"
              size="xl"
              className="w-full px-4"
              disabled={pending}
              onClick={() => onPick(minutes)}
            >
              {m.screen_picker_minutes({ minutes })}
            </Button>
          ))}
          <Button
            size="xl"
            className={cn('w-full px-4', choices.length % 2 === 0 && 'col-span-2 sm:col-span-1')}
            disabled={pending}
            onClick={() => onPick(balance)}
          >
            {m.screen_picker_all({ minutes: balance })}
          </Button>
        </div>

        <p className="text-sm text-muted-foreground">{m.screen_picker_honor()}</p>

        {error && (
          <p role="alert" className="rounded-2xl bg-corail-soft px-4 py-3 font-semibold text-encre">
            {error}
          </p>
        )}
        <p aria-live="polite" className="sr-only">
          {pending ? m.screen_starting() : ''}
        </p>

        <Button type="button" variant="ghost" size="lg" className="self-end" onClick={onClose}>
          {m.screen_picker_close()}
        </Button>
      </div>
    </Modal>
  )
}

/** Décompte plein écran d'une session, calé sur l'horloge du serveur. */
function Countdown({
  session,
  offset,
  sound,
  onToggleSound,
  stopping,
  error,
  onStop,
  onDone,
  onMinimize,
}: {
  session: ScreenSession
  offset: number
  sound: boolean
  onToggleSound: () => void
  stopping: boolean
  error: string | null
  onStop: () => void
  onDone: () => void
  onMinimize: () => void
}) {
  const [now, setNow] = useState(() => Date.now() + offset)
  const remaining = Math.max(0, session.endsAt - now)
  const total = session.plannedMinutes * 60_000
  const clock = formatClock(remaining)

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now() + offset), TICK_MS)
    return () => clearInterval(interval)
  }, [offset])

  useWakeLock(remaining > 0)

  const ended = useRef(false)
  useEffect(() => {
    if (remaining > 0 || ended.current) return
    ended.current = true
    onDone()
  }, [remaining, onDone])

  return (
    <div className="flex min-h-full flex-col bg-background">
      <header className="band flex items-center gap-3 px-4 py-3 [--band:var(--lagon)] md:px-8">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-full bg-nuage text-3xl"
          aria-hidden="true"
        >
          📺
        </span>
        <h2 className="min-w-0 flex-1 truncate text-xl font-extrabold md:text-2xl">
          {m.screen_timer_title()}
        </h2>
        <Button variant="onBand" size="icon-lg" onClick={onMinimize} aria-label={m.screen_minimize()}>
          <span aria-hidden="true" className="text-2xl leading-none">
            ✕
          </span>
        </Button>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-6 lg:flex-row lg:gap-16">
        <div className="relative aspect-square w-[min(78vw,52dvh)] lg:w-[min(42vw,68dvh)]">
          <TimerDisc
            fraction={total > 0 ? remaining / total : 0}
            label={m.screen_timer_remaining_label({ time: clock })}
            tone="stroke-lagon"
          />
        </div>

        <div className="flex w-full max-w-sm flex-col items-center gap-5 text-center">
          <p
            className="font-display text-7xl font-extrabold tabular-nums tracking-tight md:text-8xl"
            aria-hidden="true"
          >
            {clock}
          </p>
          <div className="flex flex-col gap-1">
            <p className="text-lg">{m.screen_timer_running()}</p>
            <p className="font-semibold text-muted-foreground">
              {m.screen_timer_ends_at({ time: formatTime(session.endsAt - offset) })}
            </p>
          </div>
          {error && (
            <p role="alert" className="w-full rounded-2xl bg-corail-soft px-4 py-3 font-semibold text-encre">
              {error}
            </p>
          )}
          <Button variant="outline" size="xl" className="w-full" disabled={stopping} onClick={onStop}>
            <span aria-hidden="true">✋</span>
            {stopping ? m.screen_stopping() : m.screen_stop()}
          </Button>
          <button
            type="button"
            aria-pressed={sound}
            onClick={onToggleSound}
            className={cn(
              'inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-semibold transition-colors',
              sound ? 'bg-lagon-soft text-encre' : 'bg-muted text-muted-foreground',
            )}
          >
            <span aria-hidden="true">{sound ? '🔔' : '🔕'}</span>
            {m.screen_sound()}
          </button>
        </div>
      </div>
    </div>
  )
}

/** Fin du décompte (« C'est fini ! ») ou arrêt volontaire (« Bien joué ! »). */
function Finished({
  kind,
  balance,
  onClose,
}: {
  kind: 'done' | 'stopped'
  /** Solde restant, une fois connu. */
  balance: number | null
  onClose: () => void
}) {
  const titleId = useId()
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-6 bg-soleil-soft px-6 py-10 text-center">
      <Illustration name="celebrate" priority className="w-56 pop-in md:w-72" />
      <div className="flex max-w-md flex-col gap-2">
        <h2 id={titleId} className="text-4xl font-extrabold md:text-5xl">
          {kind === 'done' ? m.screen_done_title() : m.screen_stopped_title()}
        </h2>
        <p className="text-lg">{kind === 'done' ? m.screen_done_text() : m.screen_stopped_text()}</p>
        {kind === 'stopped' && balance !== null && balance > 0 && (
          <p className="text-lg font-semibold">{m.screen_stopped_balance({ minutes: balance })}</p>
        )}
      </div>
      <Button size="xl" className="w-full max-w-sm" onClick={onClose}>
        {m.screen_done_ok()}
      </Button>
    </div>
  )
}
