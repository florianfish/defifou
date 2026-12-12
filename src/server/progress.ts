import { createServerFn } from '@tanstack/react-start'
import { and, eq } from 'drizzle-orm'
import { bonusCircles } from '#/core/circle-bonus'
import { localDay } from '#/core/days'
import { summarizeProgress } from '#/core/progress-input'
import { getDb } from '#/db'
import { completion, household, milestoneReward } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import { childIdSchema } from '#/lib/schemas'
import { requireChildOfHousehold } from '#/server/guards'
import { loadBonuses, loadScreenTime } from '#/server/progress-data'

/** Coups de pouce listés sur la page de progression (les plus récents). */
const RECENT_BONUSES = 10

/**
 * Progression d'un enfant (niveau, rang, série, temps d'écran du jour, courbe, récompenses,
 * coups de pouce récents). Rien n'est stocké : tout est recalculé à partir des completions
 * validées et des coups de pouce.
 */
export const getChildProgress = createServerFn({ method: 'GET' })
  .validator(childIdSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    const db = getDb()
    const [home, completions, rewards, bonuses] = await Promise.all([
      db
        .select({ timezone: household.timezone, settings: household.settings })
        .from(household)
        .where(eq(household.id, row.householdId))
        .get(),
      db
        .select({ day: completion.day, status: completion.status, difficulty: completion.difficulty })
        .from(completion)
        .where(and(eq(completion.childId, row.id), eq(completion.status, 'validated')))
        .all(),
      db
        .select({
          id: milestoneReward.id,
          circle: milestoneReward.circle,
          label: milestoneReward.label,
          deliveredAt: milestoneReward.deliveredAt,
        })
        .from(milestoneReward)
        .where(eq(milestoneReward.childId, row.id))
        .all(),
      loadBonuses(row.id),
    ])
    if (!home) throw new Error(AppError.noHousehold)

    const today = localDay(new Date(), home.timezone)
    const summary = summarizeProgress({
      settingsOverrides: home.settings,
      completions,
      rewards,
      today,
      bonuses,
    })
    const screen = await loadScreenTime(row.id, summary.screenMinutesToday, today)

    return {
      ...summary,
      screen: {
        earned: screen.earned,
        used: screen.used,
        balance: screen.balance,
        running: screen.active !== null,
      },
      bonuses: bonuses.slice(0, RECENT_BONUSES).map((b) => ({
        id: b.id,
        day: b.day,
        circles: bonusCircles(b.points, summary.pointsPerCircle),
        reason: b.reason,
        parentName: b.parentName,
        createdAt: b.createdAt,
      })),
    }
  })
