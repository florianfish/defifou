import type { ChildToday } from '#/lib/today-queries'
import { m } from '#/paraglide/messages'

type Gift = ChildToday['gifts'][number]

function giftTitle(gift: Gift): string {
  const one = gift.circles === 1
  if (gift.parentName) {
    return one
      ? m.bonus_gift_named_one({ parent: gift.parentName })
      : m.bonus_gift_named_many({ parent: gift.parentName, count: gift.circles })
  }
  return one ? m.bonus_gift_generic_one() : m.bonus_gift_generic_many({ count: gift.circles })
}

/** Coups de pouce d'aujourd'hui et d'hier : « 🎁 Camille t'a offert +5 cercles ». */
export function GiftCards({ gifts }: { gifts: readonly Gift[] }) {
  return (
    <ul aria-label={m.bonus_gifts_label()} className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {gifts.map((gift) => (
        <li key={gift.id} className="flex items-center gap-4 rounded-3xl bg-soleil-soft px-5 py-4">
          <span
            aria-hidden="true"
            className="grid size-14 shrink-0 place-items-center rounded-full bg-soleil text-3xl toy-shadow"
          >
            🎁
          </span>
          <div className="min-w-0">
            <p className="font-display text-lg leading-tight font-extrabold">{giftTitle(gift)}</p>
            {gift.reason && <p className="mt-1 text-encre">{m.bonus_gift_reason({ reason: gift.reason })}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}
