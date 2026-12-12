import { createServerFn } from '@tanstack/react-start'
import { and, asc, eq, isNull } from 'drizzle-orm'
import { getDb } from '#/db'
import { child } from '#/db/schema'
import { childIdSchema, childSchema } from '#/lib/schemas'
import { requireChildOfHousehold, requireParent } from '#/server/guards'

const childColumns = { id: child.id, name: child.name, avatar: child.avatar }

/** Enfants actifs (non archivés) du foyer. */
export const listChildren = createServerFn({ method: 'GET' }).handler(async () => {
  const { householdId } = await requireParent()
  return getDb()
    .select(childColumns)
    .from(child)
    .where(and(eq(child.householdId, householdId), isNull(child.archivedAt)))
    .orderBy(asc(child.createdAt), asc(child.name))
    .all()
})

export const getChild = createServerFn({ method: 'GET' })
  .validator(childIdSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    return { id: row.id, name: row.name, avatar: row.avatar, archived: row.archivedAt !== null }
  })

export const createChild = createServerFn({ method: 'POST' })
  .validator(childSchema)
  .handler(async ({ data }) => {
    const { householdId } = await requireParent()
    const row = await getDb()
      .insert(child)
      .values({ householdId, name: data.name, avatar: data.avatar })
      .returning(childColumns)
      .get()
    return row
  })

export const updateChild = createServerFn({ method: 'POST' })
  .validator(childSchema.extend(childIdSchema.shape))
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    await getDb()
      .update(child)
      .set({ name: data.name, avatar: data.avatar })
      .where(and(eq(child.id, row.id), eq(child.householdId, row.householdId)))
    return { ok: true }
  })

/** Archivage : l'enfant disparaît de la liste, ses données sont conservées. */
export const archiveChild = createServerFn({ method: 'POST' })
  .validator(childIdSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    await getDb()
      .update(child)
      .set({ archivedAt: new Date() })
      .where(and(eq(child.id, row.id), eq(child.householdId, row.householdId)))
    return { ok: true }
  })
