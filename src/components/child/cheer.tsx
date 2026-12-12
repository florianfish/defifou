import { motion, useReducedMotion } from 'motion/react'
import { useEffect } from 'react'
import { m } from '#/paraglide/messages'

const CHEERS = [m.declare_cheer_1, m.declare_cheer_2, m.declare_cheer_3, m.declare_cheer_4]

/** Encouragement au hasard (varie d'une déclaration à l'autre). */
export function pickCheer(seed: number): string {
  const cheer = CHEERS[Math.abs(seed) % CHEERS.length] ?? m.declare_cheer_1
  return cheer()
}

const PARTICLES = [
  'bg-soleil',
  'bg-corail',
  'bg-lilas',
  'bg-ciel',
  'bg-lagon',
  'bg-soleil',
  'bg-corail',
  'bg-lilas',
]

/**
 * Micro-animation d'encouragement après « Je l'ai fait ! » : une gerbe de confettis ronds
 * (les cercles de la marque) et une bulle de félicitation. Animation réservée aux réussites ;
 * avec `prefers-reduced-motion`, seule la bulle s'affiche, sans mouvement.
 */
export function Cheer({ text, onDone }: { text: string; onDone: () => void }) {
  const reduced = useReducedMotion()

  useEffect(() => {
    const timeout = setTimeout(onDone, 2600)
    return () => clearTimeout(timeout)
  }, [onDone])

  return (
    <motion.div
      className="rings pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 overflow-hidden rounded-3xl bg-soleil text-encre [--rings-x:50%] [--rings-y:50%]"
      aria-hidden="true"
      initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
      animate={reduced ? { opacity: [1, 1, 0] } : { opacity: [0, 1, 1, 0], scale: [0.94, 1.02, 1, 1] }}
      transition={
        reduced ? { duration: 2.4, times: [0, 0.9, 1] } : { duration: 2.4, times: [0, 0.12, 0.82, 1] }
      }
    >
      {!reduced &&
        PARTICLES.map((color, i) => {
          const angle = (i / PARTICLES.length) * Math.PI * 2 + 0.3
          const distance = 70 + (i % 3) * 22
          return (
            <motion.span
              key={i}
              className={`absolute size-3.5 rounded-full ${color === 'bg-soleil' ? 'bg-nuage' : color}`}
              initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
              animate={{ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, scale: 1, opacity: 0 }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
            />
          )
        })}
      <span className="text-5xl">🎉</span>
      <p className="font-display text-3xl font-extrabold">{text}</p>
    </motion.div>
  )
}
