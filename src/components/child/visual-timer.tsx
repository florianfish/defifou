import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Illustration } from '#/components/illustration'
import { Button } from '#/components/ui/button'
import {
  createTimer,
  formatClock,
  pauseTimer,
  resetTimer,
  startTimer,
  timerFraction,
  timerPhase,
  timerRemaining,
} from '#/core/timer'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { Modal } from './modal'

const TICK_MS = 250
const PIE_RADIUS = 45
const PIE_CIRCUMFERENCE = 2 * Math.PI * PIE_RADIUS

type AudioContextCtor = typeof AudioContext

/** Contexte audio, créé au premier appui (les navigateurs l'exigent), ou `null` s'il n'existe pas. */
export function createAudioContext(): AudioContext | null {
  const Ctor: AudioContextCtor | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext
  if (!Ctor) return null
  try {
    return new Ctor()
  } catch {
    return null
  }
}

/** Petit carillon de fin (quatre notes douces), synthétisé en WebAudio : aucun fichier son. */
export function playChime(ctx: AudioContext) {
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((frequency, i) => {
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    const start = ctx.currentTime + i * 0.2
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7)
    oscillator.connect(gain).connect(ctx.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.75)
  })
}

/**
 * Maintient l'écran allumé tant que `active` est vrai (Wake Lock API). Dégradation silencieuse
 * si l'API est absente ou refusée ; le verrou est redemandé au retour au premier plan.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let sentinel: WakeLockSentinel | null = null
    let cancelled = false
    const request = async () => {
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (cancelled) await lock.release()
        else sentinel = lock
      } catch {
        // Refusé (économie d'énergie, onglet masqué…) : le minuteur fonctionne quand même.
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible' && (sentinel === null || sentinel.released)) void request()
    }
    void request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      void sentinel?.release().catch(() => {})
    }
  }, [active])
}

/**
 * Disque qui se vide (façon « Time Timer ») : la part colorée est le temps restant.
 * `tone` : classe de trait du secteur (corail pour les défis par défaut).
 */
export function TimerDisc({
  fraction,
  label,
  tone = 'stroke-corail',
}: {
  fraction: number
  label: string
  tone?: string
}) {
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={label} className="size-full">
      <circle cx="100" cy="100" r="96" className="fill-nuage stroke-lilas-soft" strokeWidth="6" />
      {/* Secteur : un cercle de rayon 45 tracé avec un trait de 90 remplit le disque intérieur. */}
      <circle
        cx="100"
        cy="100"
        r={PIE_RADIUS}
        fill="none"
        className={cn(
          tone,
          'motion-safe:transition-[stroke-dashoffset] motion-safe:duration-300 motion-safe:ease-linear',
        )}
        strokeWidth={PIE_RADIUS * 2}
        strokeDasharray={PIE_CIRCUMFERENCE}
        strokeDashoffset={PIE_CIRCUMFERENCE * (1 - fraction)}
        // Départ à midi, puis miroir : le secteur restant s'étend vers la gauche et son bord
        // revient vers midi dans le sens des aiguilles d'une montre, comme un minuteur mécanique.
        transform="translate(200 0) scale(-1 1) rotate(-90 100 100)"
        opacity={fraction > 0 ? 1 : 0}
      />
      {Array.from({ length: 12 }, (_, i) => (
        <line
          key={i}
          x1="100"
          y1="10"
          x2="100"
          y2={i % 3 === 0 ? 22 : 17}
          transform={`rotate(${i * 30} 100 100)`}
          className="stroke-encre/30"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
      <circle cx="100" cy="100" r="9" className="fill-encre" />
    </svg>
  )
}

interface Props {
  title: string
  emoji: string
  minutes: number
  /** Déclaration possible depuis l'écran de fin. */
  onDeclare: () => void
  declaring: boolean
  onClose: () => void
}

/** Contenu du minuteur plein écran (monté à l'ouverture). */
function TimerScreen({ title, emoji, minutes, onDeclare, declaring, onClose }: Props) {
  const titleId = useId()
  const [timer, setTimer] = useState(() => createTimer(minutes))
  const [now, setNow] = useState(() => Date.now())
  const [sound, setSound] = useState(true)
  const audio = useRef<AudioContext | null>(null)
  const phase = timerPhase(timer, now)
  const running = phase === 'running'

  // Horloge : rafraîchie seulement quand le minuteur tourne.
  useEffect(() => {
    if (!running) return
    const interval = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(interval)
  }, [running])

  useWakeLock(running)

  // Fin : carillon (si activé), une seule fois.
  const chimed = useRef(false)
  useEffect(() => {
    if (phase !== 'done' || chimed.current) return
    chimed.current = true
    if (sound && audio.current) playChime(audio.current)
  }, [phase, sound])

  useEffect(() => () => void audio.current?.close().catch(() => {}), [])

  const start = useCallback(() => {
    // Le contexte audio doit naître d'un geste de l'enfant pour pouvoir sonner plus tard.
    if (!audio.current) audio.current = createAudioContext()
    void audio.current?.resume().catch(() => {})
    const t = Date.now()
    setNow(t)
    setTimer((current) => startTimer(current, t))
  }, [])

  const pause = () => {
    const t = Date.now()
    setNow(t)
    setTimer((current) => pauseTimer(current, t))
  }

  const stop = () => {
    setTimer((current) => resetTimer(current))
    setNow(Date.now())
  }

  const remaining = formatClock(timerRemaining(timer, now))
  const done = phase === 'done'

  return (
    <div className="flex min-h-full flex-col bg-background">
      <header className="band flex items-center gap-3 px-4 py-3 [--band:var(--lilas)] md:px-8">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-2xl bg-nuage text-3xl"
          aria-hidden="true"
        >
          {emoji}
        </span>
        <h2 id={titleId} className="min-w-0 flex-1 truncate text-xl font-extrabold md:text-2xl">
          {title}
        </h2>
        <Button variant="onBand" size="icon-lg" onClick={onClose} aria-label={m.timer_close()}>
          <span aria-hidden="true" className="text-2xl leading-none">
            ✕
          </span>
        </Button>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-6 lg:flex-row lg:gap-16">
        <div className="relative aspect-square w-[min(78vw,52dvh)] lg:w-[min(42vw,68dvh)]">
          {done ? (
            <div className="grid size-full place-items-center rounded-full bg-soleil-soft">
              <Illustration name="celebrate" priority className="w-3/4" />
            </div>
          ) : (
            <TimerDisc
              fraction={timerFraction(timer, now)}
              label={m.timer_remaining_label({ time: remaining })}
            />
          )}
        </div>

        <div className="flex w-full max-w-sm flex-col items-center gap-5 text-center">
          {done ? (
            <>
              <p className="font-display text-4xl font-extrabold">{m.timer_done_title()}</p>
              <p className="text-lg">{m.timer_done_text()}</p>
              <Button size="xl" className="w-full" disabled={declaring} onClick={onDeclare}>
                {declaring ? m.declare_sending() : m.declare_button()}
              </Button>
              <Button variant="outline" size="lg" className="w-full" onClick={onClose}>
                {m.timer_done_later()}
              </Button>
            </>
          ) : (
            <>
              <p
                className="font-display text-7xl font-extrabold tabular-nums tracking-tight md:text-8xl"
                aria-hidden="true"
              >
                {remaining}
              </p>
              <p className="min-h-7 text-lg text-muted-foreground" aria-live="polite">
                {phase === 'idle'
                  ? m.timer_ready()
                  : phase === 'paused'
                    ? m.timer_paused()
                    : m.timer_running()}
              </p>
              <div className="flex w-full flex-col gap-3">
                {running ? (
                  <Button variant="sun" size="xl" className="w-full" onClick={pause}>
                    {m.timer_pause()}
                  </Button>
                ) : (
                  <Button size="xl" className="w-full" onClick={start}>
                    {phase === 'paused' ? m.timer_resume() : m.timer_start()}
                  </Button>
                )}
                {phase !== 'idle' && (
                  <Button variant="outline" size="lg" className="w-full" onClick={stop}>
                    {m.timer_stop()}
                  </Button>
                )}
              </div>
              <button
                type="button"
                aria-pressed={sound}
                onClick={() => setSound((s) => !s)}
                className={cn(
                  'inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-semibold transition-colors',
                  sound ? 'bg-lilas-soft text-encre' : 'bg-muted text-muted-foreground',
                )}
              >
                <span aria-hidden="true">{sound ? '🔔' : '🔕'}</span>
                {m.timer_sound()}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/** Minuteur visuel plein écran d'un défi (`timerMinutes`). */
export function VisualTimer(props: Props & { open: boolean }) {
  const { open, ...rest } = props
  return (
    <Modal
      open={open}
      onClose={rest.onClose}
      label={m.timer_dialog_label({ title: rest.title })}
      className="m-0 h-dvh max-h-none w-full max-w-none"
    >
      <TimerScreen {...rest} />
    </Modal>
  )
}
