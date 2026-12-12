/**
 * Coups de pouce des parents : des cercles offerts à la main, stockés en points et comptés
 * par le moteur. Chaque fonction vérifie que l'enfant appartient au foyer du parent connecté.
 */
import { createServerFn } from '@tanstack/react-start'
import { and, eq } from 'drizzle-orm'
import { bonusPoints } from '#/core/circle-bonus'
import { localDay } from '#/core/days'
import { resolveSettings } from '#/core/settings'
import { getDb } from '#/db'
import { circleBonus, household } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import { addCircleBonusSchema, circleBonusIdSchema } from '#/lib/schemas'
import { requireChildOfHousehold, requireParentOfChild } from '#/server/guards'

/** Offre `circles` cercles aujourd'hui (fuseau du foyer), avec un motif facultatif. */
export const addCircleBonus = createServerFn({ method: 'POST' })
  .validator(addCircleBonusSchema)
  .handler(async ({ data }) => {
    const { user, child: row } = await requireParentOfChild(data.childId)
    const db = getDb()
    const home = await db
      .select({ timezone: household.timezone, settings: household.settings })
      .from(household)
      .where(eq(household.id, row.householdId))
      .get()
    if (!home) throw new Error(AppError.noHousehold)

    const settings = resolveSettings(home.settings)
    return db
      .insert(circleBonus)
      .values({
        childId: row.id,
        day: localDay(new Date(), home.timezone),
        points: bonusPoints(data.circles, settings.pointsPerCircle),
        reason: data.reason,
        createdBy: user.id,
      })
      .returning({ id: circleBonus.id })
      .get()
  })

/** Annule un coup de pouce : le niveau, recalculé, redescend d'autant. */
export const deleteCircleBonus = createServerFn({ method: 'POST' })
  .validator(circleBonusIdSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    const deleted = await getDb()
      .delete(circleBonus)
      .where(and(eq(circleBonus.id, data.bonusId), eq(circleBonus.childId, row.id)))
      .returning({ id: circleBonus.id })
      .get()
    if (!deleted) throw new Error(AppError.notFound)
    return { ok: true }
  })
