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
    <div
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
      aria-hidden="true"
    >
      {!reduced &&
        PARTICLES.map((color, i) => {
          const angle = (i / PARTICLES.length) * Math.PI * 2 + 0.3
          const distance = 90 + (i % 3) * 22
          return (
            <motion.span
              key={i}
              className={`absolute size-3.5 rounded-full ${color}`}
              initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
              animate={{ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, scale: 1, opacity: 0 }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
            />
          )
        })}
      <motion.p
        className="rounded-full bg-encre px-5 py-2.5 font-display text-lg font-bold text-nuage toy-shadow"
        initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.6, y: 10 }}
        animate={
          reduced ? { opacity: 1 } : { opacity: [0, 1, 1, 0], scale: [0.6, 1.08, 1, 1], y: [10, 0, 0, -6] }
        }
        transition={reduced ? { duration: 0 } : { duration: 2.5, times: [0, 0.15, 0.85, 1] }}
      >
        {text} 🎉
      </motion.p>
    </div>
  )
}
