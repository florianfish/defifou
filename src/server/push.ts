/**
 * Envoi des notifications Web Push (VAPID) aux parents, avec PushForge (`@pushforge/builder`,
 * basé sur WebCrypto : `web-push` ne fonctionne pas sur Workers).
 *
 * Module **interne** : aucune server function ici. Les appelants (déclaration côté enfant,
 * notification de test) l'importent côté serveur.
 *
 * Règles :
 * - un envoi ne fait **jamais** échouer l'appelant : les erreurs sont journalisées et avalées ;
 * - un abonnement auquel le service push répond 404 ou 410 est supprimé (expiré ou révoqué).
 *
 * Ne pas bloquer la réponse : `runInBackground(promise)` confie la promesse à `waitUntil`,
 * exporté par `cloudflare:workers` (même API que `ctx.waitUntil`, accessible hors du handler
 * `fetch`, donc depuis une server function TanStack Start). Le Worker répond tout de suite et
 * reste en vie jusqu'à la fin de l'envoi.
 */
import { env, waitUntil } from 'cloudflare:workers'
import { buildPushHTTPRequest } from '@pushforge/builder'
import { and, eq, inArray } from 'drizzle-orm'
import { localDay } from '#/core/days'
import { declarationPayload, isCatchUp, isGoneSubscription, type PushPayload } from '#/core/validation'
import { getDb } from '#/db'
import { challenge, child, completion, household, householdMember, pushSubscription } from '#/db/schema'
import { m } from '#/paraglide/messages'

export type { PushPayload }

export interface PushReport {
  /** Notifications acceptées par le service push (2xx). */
  sent: number
  /** Abonnements supprimés (404 ou 410). */
  removed: number
  /** Échecs (réseau, refus, clé invalide…), journalisés. */
  failed: number
}

/** Durée de vie d'une notification chez le service push : au-delà, elle n'a plus d'intérêt. */
const PUSH_TTL_SECONDS = 12 * 60 * 60
const PUSH_TIMEOUT_MS = 10_000

/** Les clés VAPID sont-elles configurées (secret `VAPID_PRIVATE_JWK`) ? */
export function isPushConfigured(): boolean {
  return Boolean(env.VAPID_PRIVATE_JWK?.trim() && env.VAPID_PUBLIC_KEY?.trim())
}

function adminContact(): string {
  const contact = env.VAPID_CONTACT?.trim() || 'https://github.com/yoanbernabeu/defifou'
  return contact.startsWith('https://') || contact.startsWith('mailto:') ? contact : `mailto:${contact}`
}

interface StoredSubscription {
  id: string
  endpoint: string
  p256dh: string
  auth: string
}

/** Construit la requête PushForge (chiffrement du contenu et signature VAPID). */
export function buildPushRequest(
  sub: Pick<StoredSubscription, 'endpoint' | 'p256dh' | 'auth'>,
  payload: PushPayload,
) {
  return buildPushHTTPRequest({
    privateJWK: env.VAPID_PRIVATE_JWK,
    subscription: { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
    message: {
      payload: { ...payload },
      adminContact: adminContact(),
      options: { ttl: PUSH_TTL_SECONDS, urgency: 'high' },
    },
  })
}

type SendResult = 'sent' | 'gone' | 'failed'

async function sendOne(sub: StoredSubscription, payload: PushPayload): Promise<SendResult> {
  try {
    const { endpoint, headers, body } = await buildPushRequest(sub, payload)
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(PUSH_TIMEOUT_MS),
    })
    if (res.ok) return 'sent'
    if (isGoneSubscription(res.status)) return 'gone'
    console.warn(`[push] refus du service push (${res.status}) pour l'abonnement ${sub.id}`)
    return 'failed'
  } catch (error) {
    console.warn(`[push] échec de l'envoi à l'abonnement ${sub.id}`, error)
    return 'failed'
  }
}

/** Envoie la notification à tous les abonnements de ces utilisateurs. Ne lève jamais d'erreur. */
export async function sendPushToUsers(userIds: string[], payload: PushPayload): Promise<PushReport> {
  const report: PushReport = { sent: 0, removed: 0, failed: 0 }
  try {
    if (userIds.length === 0) return report
    if (!isPushConfigured()) {
      console.warn('[push] clés VAPID absentes : notification ignorée')
      return report
    }
    const db = getDb()
    const subs = await db
      .select({
        id: pushSubscription.id,
        endpoint: pushSubscription.endpoint,
        p256dh: pushSubscription.p256dh,
        auth: pushSubscription.auth,
      })
      .from(pushSubscription)
      .where(inArray(pushSubscription.userId, userIds))
      .all()

    const results = await Promise.all(subs.map((sub) => sendOne(sub, payload)))
    const gone = subs.filter((_, i) => results[i] === 'gone').map((s) => s.id)
    if (gone.length > 0) {
      await db.delete(pushSubscription).where(inArray(pushSubscription.id, gone))
    }
    report.sent = results.filter((r) => r === 'sent').length
    report.removed = gone.length
    report.failed = results.filter((r) => r === 'failed').length
  } catch (error) {
    console.error('[push] envoi interrompu', error)
  }
  return report
}

/** Envoie la notification à tous les parents membres du foyer. Ne lève jamais d'erreur. */
export async function sendPushToHouseholdParents(
  householdId: string,
  payload: PushPayload,
): Promise<PushReport> {
  try {
    const members = await getDb()
      .select({ userId: householdMember.userId })
      .from(householdMember)
      .where(eq(householdMember.householdId, householdId))
      .all()
    return await sendPushToUsers(
      members.map((row) => row.userId),
      payload,
    )
  } catch (error) {
    console.error('[push] foyer introuvable ou base indisponible', error)
    return { sent: 0, removed: 0, failed: 0 }
  }
}

/**
 * Prévient les parents du foyer qu'un enfant vient de déclarer un défi :
 * « Léo a fait : 🛏️ Ranger sa chambre », tag = id de la completion,
 * url = écran de validation `/parent/valider/<id>`.
 *
 * Ne lève jamais d'erreur. À appeler **sans bloquer** la réponse à l'enfant :
 * `runInBackground(notifyParentsOfDeclaration({ householdId, completionId }))`.
 * Ne fait rien si la completion n'appartient pas au foyer ou n'est plus en attente.
 */
export async function notifyParentsOfDeclaration({
  householdId,
  completionId,
}: {
  householdId: string
  completionId: string
}): Promise<PushReport> {
  try {
    const row = await getDb()
      .select({
        status: completion.status,
        day: completion.day,
        declaredAt: completion.declaredAt,
        improvisedTitle: completion.improvisedTitle,
        improvisedEmoji: completion.improvisedEmoji,
        challengeTitle: challenge.title,
        challengeEmoji: challenge.emoji,
        childName: child.name,
        timezone: household.timezone,
      })
      .from(completion)
      .innerJoin(child, eq(child.id, completion.childId))
      .innerJoin(household, eq(household.id, child.householdId))
      .leftJoin(challenge, eq(challenge.id, completion.challengeId))
      .where(and(eq(completion.id, completionId), eq(child.householdId, householdId)))
      .get()
    if (row?.status !== 'pending') return { sent: 0, removed: 0, failed: 0 }

    const params = {
      name: row.childName,
      emoji: row.challengeEmoji ?? row.improvisedEmoji ?? '⭐',
      title: row.challengeTitle ?? row.improvisedTitle ?? '',
    }
    const catchUp = isCatchUp(row.day, localDay(row.declaredAt, row.timezone))
    const payload = declarationPayload({
      completionId,
      title: catchUp ? m.push_declaration_title_yesterday(params) : m.push_declaration_title(params),
      body: m.push_declaration_body(),
    })
    return await sendPushToHouseholdParents(householdId, payload)
  } catch (error) {
    console.error('[push] notification de déclaration impossible', error)
    return { sent: 0, removed: 0, failed: 0 }
  }
}

/**
 * Poursuit une tâche après l'envoi de la réponse (`waitUntil` de `cloudflare:workers`).
 * Hors d'une requête Workers (tests, scripts), la promesse continue simplement sans être attendue.
 * Les erreurs sont journalisées, jamais propagées.
 */
export function runInBackground(task: Promise<unknown>): void {
  const safe = task.catch((error) => console.error('[push] tâche en arrière-plan', error))
  try {
    waitUntil(safe)
  } catch {
    void safe
  }
}
