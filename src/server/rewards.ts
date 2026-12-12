import { createServerFn } from '@tanstack/react-start'
import { and, eq, ne } from 'drizzle-orm'
import { getDb } from '#/db'
import { milestoneReward } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import {
  createRewardSchema,
  deliverRewardSchema,
  REWARD_CIRCLE_TAKEN,
  rewardIdSchema,
  updateRewardSchema,
} from '#/lib/reward-schemas'
import { requireChildOfHousehold } from '#/server/guards'

/**
 * CRUD des récompenses de palier (PRD §4.6). Chaque fonction vérifie que l'enfant
 * appartient au foyer du parent, puis filtre la récompense par `childId`.
 */

/** Refuse un cercle déjà pris par une autre récompense du même enfant. */
async function assertCircleFree(childId: string, circle: number, exceptId?: string) {
  const conditions = [eq(milestoneReward.childId, childId), eq(milestoneReward.circle, circle)]
  if (exceptId) conditions.push(ne(milestoneReward.id, exceptId))
  const taken = await getDb()
    .select({ id: milestoneReward.id })
    .from(milestoneReward)
    .where(and(...conditions))
    .get()
  if (taken) throw new Error(REWARD_CIRCLE_TAKEN)
}

/** Erreur d'index unique (course entre deux parents) traduite en code métier. */
function rethrowUnique(e: unknown): never {
  const text = e instanceof Error ? `${e.message} ${String(e.cause ?? '')}` : ''
  if (text.includes('UNIQUE')) throw new Error(REWARD_CIRCLE_TAKEN)
  throw e
}

export const createReward = createServerFn({ method: 'POST' })
  .validator(createRewardSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    await assertCircleFree(row.id, data.circle)
    try {
      return await getDb()
        .insert(milestoneReward)
        .values({ childId: row.id, circle: data.circle, label: data.label })
        .returning({ id: milestoneReward.id })
        .get()
    } catch (e) {
      rethrowUnique(e)
    }
  })

export const updateReward = createServerFn({ method: 'POST' })
  .validator(updateRewardSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    await assertCircleFree(row.id, data.circle, data.rewardId)
    try {
      const updated = await getDb()
        .update(milestoneReward)
        .set({ circle: data.circle, label: data.label })
        .where(and(eq(milestoneReward.id, data.rewardId), eq(milestoneReward.childId, row.id)))
        .returning({ id: milestoneReward.id })
        .get()
      if (!updated) throw new Error(AppError.notFound)
      return { ok: true }
    } catch (e) {
      rethrowUnique(e)
    }
  })

export const deleteReward = createServerFn({ method: 'POST' })
  .validator(rewardIdSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    const deleted = await getDb()
      .delete(milestoneReward)
      .where(and(eq(milestoneReward.id, data.rewardId), eq(milestoneReward.childId, row.id)))
      .returning({ id: milestoneReward.id })
      .get()
    if (!deleted) throw new Error(AppError.notFound)
    return { ok: true }
  })

/** Marque une récompense comme remise (ou annule la remise). */
export const setRewardDelivered = createServerFn({ method: 'POST' })
  .validator(deliverRewardSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    const updated = await getDb()
      .update(milestoneReward)
      .set({ deliveredAt: data.delivered ? new Date() : null })
      .where(and(eq(milestoneReward.id, data.rewardId), eq(milestoneReward.childId, row.id)))
      .returning({ id: milestoneReward.id })
      .get()
    if (!updated) throw new Error(AppError.notFound)
    return { ok: true }
  })
