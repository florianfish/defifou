/**
 * Défis d'un enfant, gérés par le parent (PRD §4.1, §4.2, §5.1).
 * Chaque fonction passe par `requireChildOfHousehold` : l'enfant doit appartenir au foyer du
 * parent connecté, et un défi n'est jamais lu ni modifié hors de cet enfant (sinon : 404).
 */
import { createServerFn } from '@tanstack/react-start'
import { and, asc, count, desc, eq } from 'drizzle-orm'
import { localDay } from '#/core/days'
import { normalizeRecurrence } from '#/core/recurrence'
import { resolveSettings } from '#/core/settings'
import { getDb } from '#/db'
import { challenge, completion, household } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import {
  type ChallengeInput,
  challengeIdSchema,
  childIdSchema,
  createChallengeSchema,
  setChallengeActiveSchema,
  updateChallengeSchema,
} from '#/lib/schemas'
import { findByKey } from '#/library'
import { requireChildOfHousehold } from '#/server/guards'

const challengeColumns = {
  id: challenge.id,
  title: challenge.title,
  emoji: challenge.emoji,
  difficulty: challenge.difficulty,
  recurrence: challenge.recurrence,
  daysMask: challenge.daysMask,
  timesPerWeek: challenge.timesPerWeek,
  date: challenge.date,
  timerMinutes: challenge.timerMinutes,
  libraryKey: challenge.libraryKey,
  active: challenge.active,
}

async function loadHousehold(householdId: string) {
  const row = await getDb()
    .select({ timezone: household.timezone, settings: household.settings })
    .from(household)
    .where(eq(household.id, householdId))
    .get()
  if (!row) throw new Error(AppError.noHousehold)
  return row
}

/** Le défi, s'il appartient bien à cet enfant. Sinon : `NOT_FOUND`. */
async function requireChallengeOfChild(childId: string, challengeId: string) {
  const row = await getDb()
    .select(challengeColumns)
    .from(challenge)
    .where(and(eq(challenge.id, challengeId), eq(challenge.childId, childId)))
    .get()
  if (!row) throw new Error(AppError.notFound)
  return row
}

async function countActive(childId: string): Promise<number> {
  const row = await getDb()
    .select({ n: count() })
    .from(challenge)
    .where(and(eq(challenge.childId, childId), eq(challenge.active, true)))
    .get()
  return row?.n ?? 0
}

/** Valeurs à écrire : récurrence normalisée, bibliothèque et date ponctuelle vérifiées. */
function toValues(data: ChallengeInput, today: string, previousDate?: string | null) {
  if (data.libraryKey !== null && !findByKey(data.libraryKey)) throw new Error(AppError.notFound)
  const recurrence = normalizeRecurrence(data)
  // Un défi ponctuel ne peut pas être fixé dans le passé (sauf s'il y était déjà et reste inchangé).
  if (recurrence.date !== null && recurrence.date < today && recurrence.date !== previousDate) {
    throw new Error(AppError.challengeDatePast)
  }
  return {
    title: data.title,
    emoji: data.emoji,
    difficulty: data.difficulty,
    ...recurrence,
    timerMinutes: data.timerMinutes,
    libraryKey: data.libraryKey,
  }
}

/** Défis de l'enfant (actifs d'abord), avec le contexte utile à l'écran de gestion. */
export const listChallenges = createServerFn({ method: 'GET' })
  .validator(childIdSchema)
  .handler(async ({ data }) => {
    const kid = await requireChildOfHousehold(data.childId)
    const home = await loadHousehold(kid.householdId)
    const settings = resolveSettings(home.settings)
    const rows = await getDb()
      .select({ ...challengeColumns, completions: count(completion.id) })
      .from(challenge)
      .leftJoin(completion, eq(completion.challengeId, challenge.id))
      .where(eq(challenge.childId, kid.id))
      .groupBy(challenge.id)
      .orderBy(desc(challenge.active), asc(challenge.createdAt), asc(challenge.id))
      .all()
    return {
      child: { id: kid.id, name: kid.name, avatar: kid.avatar },
      /** Jour local du foyer : date minimale d'un défi ponctuel. */
      today: localDay(new Date(), home.timezone),
      softActiveLimit: settings.softActiveLimit,
      gains: settings.gains,
      challenges: rows,
    }
  })

export const createChallenge = createServerFn({ method: 'POST' })
  .validator(createChallengeSchema)
  .handler(async ({ data }) => {
    const kid = await requireChildOfHousehold(data.childId)
    const home = await loadHousehold(kid.householdId)
    const values = toValues(data, localDay(new Date(), home.timezone))
    const row = await getDb()
      .insert(challenge)
      .values({ ...values, childId: kid.id, active: true })
      .returning({ id: challenge.id })
      .get()
    const activeCount = await countActive(kid.id)
    const { softActiveLimit } = resolveSettings(home.settings)
    return { id: row.id, activeCount, overSoftLimit: activeCount > softActiveLimit }
  })

export const updateChallenge = createServerFn({ method: 'POST' })
  .validator(updateChallengeSchema)
  .handler(async ({ data }) => {
    const kid = await requireChildOfHousehold(data.childId)
    const current = await requireChallengeOfChild(kid.id, data.challengeId)
    const home = await loadHousehold(kid.householdId)
    const values = toValues(data, localDay(new Date(), home.timezone), current.date)
    await getDb()
      .update(challenge)
      .set(values)
      .where(and(eq(challenge.id, current.id), eq(challenge.childId, kid.id)))
    return { ok: true }
  })

/** Activation et désactivation : l'historique des completions est conservé. */
export const setChallengeActive = createServerFn({ method: 'POST' })
  .validator(setChallengeActiveSchema)
  .handler(async ({ data }) => {
    const kid = await requireChildOfHousehold(data.childId)
    const current = await requireChallengeOfChild(kid.id, data.challengeId)
    await getDb()
      .update(challenge)
      .set({ active: data.active })
      .where(and(eq(challenge.id, current.id), eq(challenge.childId, kid.id)))
    const activeCount = await countActive(kid.id)
    const home = await loadHousehold(kid.householdId)
    const { softActiveLimit } = resolveSettings(home.settings)
    return { activeCount, overSoftLimit: activeCount > softActiveLimit }
  })

/** Suppression définitive, uniquement pour un défi sans aucune completion (sinon : désactiver). */
export const deleteChallenge = createServerFn({ method: 'POST' })
  .validator(challengeIdSchema)
  .handler(async ({ data }) => {
    const kid = await requireChildOfHousehold(data.childId)
    const current = await requireChallengeOfChild(kid.id, data.challengeId)
    const db = getDb()
    const used = await db
      .select({ id: completion.id })
      .from(completion)
      .where(eq(completion.challengeId, current.id))
      .limit(1)
      .get()
    if (used) throw new Error(AppError.challengeHasHistory)
    await db.delete(challenge).where(and(eq(challenge.id, current.id), eq(challenge.childId, kid.id)))
    return { ok: true }
  })
