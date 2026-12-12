import { m } from '#/paraglide/messages'

/**
 * Avertissement souple (PRD §2.3, « charge limitée ») : bienveillant, il ne bloque rien.
 * `count` : nombre de défis actifs une fois l'action faite.
 */
export function SoftLimitNotice({ count, limit, name }: { count: number; limit: number; name: string }) {
  return (
    <div role="status" className="flex gap-3 rounded-xl bg-accent/20 px-4 py-3 text-sm text-foreground">
      <span aria-hidden="true" className="text-xl">
        🌱
      </span>
      <p>
        <span className="font-semibold">{m.challenge_soft_limit_title({ count, name })}</span>{' '}
        {m.challenge_soft_limit_text({ limit })}
      </p>
    </div>
  )
}
