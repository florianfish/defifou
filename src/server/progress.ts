import { createServerFn } from '@tanstack/react-start'
import { and, eq } from 'drizzle-orm'
import { localDay } from '#/core/days'
import { summarizeProgress } from '#/core/progress-input'
import { getDb } from '#/db'
import { completion, household, milestoneReward } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import { childIdSchema } from '#/lib/schemas'
import { requireChildOfHousehold } from '#/server/guards'

/**
 * Progression d'un enfant (niveau, rang, série, temps d'écran du jour, courbe, récompenses).
 * Rien n'est stocké : tout est recalculé à partir des completions validées.
 */
export const getChildProgress = createServerFn({ method: 'GET' })
  .validator(childIdSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    const db = getDb()
    const [home, completions, rewards] = await Promise.all([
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
    ])
    if (!home) throw new Error(AppError.noHousehold)

    return summarizeProgress({
      settingsOverrides: home.settings,
      completions,
      rewards,
      today: localDay(new Date(), home.timezone),
    })
  })
