/**
 * Temps d'écran de l'enfant (PRD §4.6) : gagné par les défis validés du jour, non cumulable,
 * et « dépensé » par sessions. L'app ne bloque pas l'appareil : tout repose sur l'honneur.
 * Chaque fonction passe par `requireDevice` : l'enfant est déduit du cookie d'appareil.
 */
import { createServerFn } from '@tanstack/react-start'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { localDay } from '#/core/days'
import { toValidatedCompletions } from '#/core/progress-input'
import { screenStartRefusal, summarizeScreenTime, usedMinutesAtStop } from '#/core/screen-sessions'
import { screenTimeForDay } from '#/core/screen-time'
import { resolveSettings } from '#/core/settings'
import { getDb } from '#/db'
import { completion, household, screenSession } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import { startScreenSessionSchema } from '#/lib/schemas'
import { requireDevice } from '#/server/guards'
import { loadScreenSessions } from '#/server/progress-data'

/** Minutes gagnées aujourd'hui par l'enfant, et le jour local du foyer. */
async function earnedToday(childId: string, householdId: string) {
  const db = getDb()
  const home = await db
    .select({ timezone: household.timezone, settings: household.settings })
    .from(household)
    .where(eq(household.id, householdId))
    .get()
  if (!home) throw new Error(AppError.noHousehold)
  const today = localDay(new Date(), home.timezone)
  const rows = await db
    .select({ day: completion.day, status: completion.status, difficulty: completion.difficulty })
    .from(completion)
    .where(
      and(eq(completion.childId, childId), eq(completion.status, 'validated'), eq(completion.day, today)),
    )
    .all()
  const difficulties = toValidatedCompletions(rows).map((c) => c.difficulty)
  return { today, earned: screenTimeForDay(difficulties, resolveSettings(home.settings)) }
}

/** Ferme les sessions ouvertes arrivées à leur terme : elles comptent pour leur durée prévue. */
async function closeExpiredSessions(childId: string, now: number) {
  await getDb().run(sql`
    UPDATE screen_session
    SET ended_at = started_at + planned_minutes * 60000, used_minutes = planned_minutes
    WHERE child_id = ${childId} AND ended_at IS NULL
      AND started_at + planned_minutes * 60000 <= ${now}`)
}

/** Gagné, consommé, solde et session en cours, avec l'heure du serveur (pour caler le décompte). */
export const getScreenTime = createServerFn({ method: 'GET' }).handler(async () => {
  const { child: kid, householdId } = await requireDevice()
  const { today, earned } = await earnedToday(kid.id, householdId)
  const now = Date.now()
  const sessions = await loadScreenSessions(kid.id, today)
  return { today, serverNow: now, ...summarizeScreenTime({ earned, sessions, today, now }) }
})

/** « Utiliser mon temps d'écran » : ouvre une session, dans la limite du solde, une à la fois. */
export const startScreenSession = createServerFn({ method: 'POST' })
  .validator(startScreenSessionSchema)
  .handler(async ({ data }) => {
    const { child: kid, householdId } = await requireDevice()
    const { today, earned } = await earnedToday(kid.id, householdId)
    const now = Date.now()
    await closeExpiredSessions(kid.id, now)
    const sessions = await loadScreenSessions(kid.id, today)
    const { balance } = summarizeScreenTime({ earned, sessions, today, now })

    const refusal = screenStartRefusal({ minutes: data.minutes, balance, sessions, now })
    if (refusal === 'already_running') throw new Error(AppError.screenAlreadyRunning)
    if (refusal !== null) throw new Error(AppError.screenNotEnough)

    // Insertion conditionnelle : deux appuis simultanés n'ouvrent qu'une seule session.
    const id = crypto.randomUUID()
    const result = await getDb().run(sql`
      INSERT INTO screen_session (id, child_id, day, started_at, planned_minutes)
      SELECT ${id}, ${kid.id}, ${today}, ${now}, ${data.minutes}
      WHERE NOT EXISTS (
        SELECT 1 FROM screen_session WHERE child_id = ${kid.id} AND ended_at IS NULL
      )`)
    if (!result.meta.changes) throw new Error(AppError.screenAlreadyRunning)

    return { id, startedAt: now, endsAt: now + data.minutes * 60_000, plannedMinutes: data.minutes }
  })

/**
 * « J'arrête » (ou fin du décompte) : ferme la session ouverte. Les minutes utilisées sont
 * arrondies à la minute supérieure ; sans session ouverte, ne fait rien.
 */
export const stopScreenSession = createServerFn({ method: 'POST' }).handler(async () => {
  const { child: kid } = await requireDevice()
  const db = getDb()
  const now = Date.now()
  const open = await db
    .select()
    .from(screenSession)
    .where(and(eq(screenSession.childId, kid.id), isNull(screenSession.endedAt)))
    .all()

  let usedMinutes = 0
  for (const row of open) {
    const session = { startedAt: row.startedAt.getTime(), plannedMinutes: row.plannedMinutes }
    const used = usedMinutesAtStop(session, now)
    const endedAt = Math.min(now, session.startedAt + session.plannedMinutes * 60_000)
    await db
      .update(screenSession)
      .set({ endedAt: new Date(endedAt), usedMinutes: used })
      .where(and(eq(screenSession.id, row.id), isNull(screenSession.endedAt)))
    usedMinutes += used
  }
  return { stopped: open.length > 0, usedMinutes }
})
