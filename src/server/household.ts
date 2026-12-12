import { createServerFn } from '@tanstack/react-start'
import { eq } from 'drizzle-orm'
import { resolveSettings } from '#/core/settings'
import { applyCalibration, computeOverrides, toCalibration } from '#/core/settings-overrides'
import { getDb } from '#/db'
import { household, householdMember } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import { calibrationSchema, householdSchema } from '#/lib/schemas'
import { findHouseholdId, getSessionUser, requireParent, requireUser } from '#/server/guards'

/** État de connexion (utilisé par les garde-fous de routes) : ne renvoie que l'utilisateur et son foyer. */
export const getViewer = createServerFn({ method: 'GET' }).handler(async () => {
  const user = await getSessionUser()
  if (!user) return { user: null, householdId: null }
  return { user, householdId: await findHouseholdId(user.id) }
})

async function loadHousehold(householdId: string) {
  const row = await getDb().select().from(household).where(eq(household.id, householdId)).get()
  if (!row) throw new Error(AppError.noHousehold)
  return row
}

export const getHousehold = createServerFn({ method: 'GET' }).handler(async () => {
  const { householdId } = await requireParent()
  const row = await loadHousehold(householdId)
  const settings = resolveSettings(row.settings)
  return {
    id: row.id,
    name: row.name,
    timezone: row.timezone,
    calibration: toCalibration(settings),
    hasOverrides: Object.keys(computeOverrides(settings)).length > 0,
  }
})

export const createHousehold = createServerFn({ method: 'POST' })
  .validator(householdSchema)
  .handler(async ({ data }) => {
    const user = await requireUser()
    if (await findHouseholdId(user.id)) throw new Error(AppError.alreadyInHousehold)
    const id = crypto.randomUUID()
    const db = getDb()
    await db.batch([
      db.insert(household).values({ id, name: data.name, timezone: data.timezone }),
      db.insert(householdMember).values({ householdId: id, userId: user.id }),
    ])
    return { id }
  })

export const updateHousehold = createServerFn({ method: 'POST' })
  .validator(householdSchema)
  .handler(async ({ data }) => {
    const { householdId } = await requireParent()
    await getDb()
      .update(household)
      .set({ name: data.name, timezone: data.timezone })
      .where(eq(household.id, householdId))
    return { ok: true }
  })

export const updateCalibration = createServerFn({ method: 'POST' })
  .validator(calibrationSchema)
  .handler(async ({ data }) => {
    const { householdId } = await requireParent()
    const row = await loadHousehold(householdId)
    // On ne stocke que les surcharges : les valeurs égales aux défauts disparaissent.
    const settings = computeOverrides(applyCalibration(resolveSettings(row.settings), data))
    await getDb().update(household).set({ settings }).where(eq(household.id, householdId))
    return { ok: true }
  })

export const resetSettings = createServerFn({ method: 'POST' }).handler(async () => {
  const { householdId } = await requireParent()
  await getDb().update(household).set({ settings: {} }).where(eq(household.id, householdId))
  return { ok: true }
})
