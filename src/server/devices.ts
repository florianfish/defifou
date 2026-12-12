/**
 * Appairage des appareils enfant (PRD §3) : le parent génère un code court à usage unique,
 * l'appareil l'échange contre un jeton long posé en cookie `httpOnly`. Seuls les hash sont stockés.
 */
import { createServerFn } from '@tanstack/react-start'
import { deleteCookie, getRequestUrl, setCookie } from '@tanstack/react-start/server'
import { and, desc, eq, gt, isNull } from 'drizzle-orm'
import {
  checkPairingCode,
  DEVICE_COOKIE_MAX_AGE_S,
  generatePairingCode,
  pairingExpiresAt,
} from '#/core/pairing'
import { getDb } from '#/db'
import { child, childDevice, pairingCode } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import { childIdSchema, deviceIdSchema, pairDeviceSchema } from '#/lib/schemas'
import { generateToken, hashToken } from '#/lib/tokens'
import { m } from '#/paraglide/messages'
import { DEVICE_COOKIE, findDevice, requireChildOfHousehold } from '#/server/guards'

// ───────────────────────── Côté parent ─────────────────────────

/** Appareils actifs (non révoqués) d'un enfant du foyer. */
export const listDevices = createServerFn({ method: 'GET' })
  .validator(childIdSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    return getDb()
      .select({
        id: childDevice.id,
        label: childDevice.label,
        createdAt: childDevice.createdAt,
        lastSeenAt: childDevice.lastSeenAt,
      })
      .from(childDevice)
      .where(and(eq(childDevice.childId, row.id), isNull(childDevice.revokedAt)))
      .orderBy(desc(childDevice.createdAt))
      .all()
  })

/**
 * Nouveau code d'appairage, renvoyé **en clair une seule fois** (seul son hash est stocké).
 * Les codes non utilisés de cet enfant sont supprimés : un seul code valable à la fois.
 */
export const createPairingCode = createServerFn({ method: 'POST' })
  .validator(childIdSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    if (row.archivedAt) throw new Error(AppError.notFound)
    const code = generatePairingCode()
    const now = new Date()
    const expiresAt = pairingExpiresAt(now)
    const db = getDb()
    await db.batch([
      db.delete(pairingCode).where(and(eq(pairingCode.childId, row.id), isNull(pairingCode.usedAt))),
      db.insert(pairingCode).values({ codeHash: await hashToken(code), childId: row.id, expiresAt }),
    ])
    return { code, expiresAt, createdAt: now }
  })

/** Révocation : le jeton de l'appareil est invalidé immédiatement (au prochain appel). */
export const revokeDevice = createServerFn({ method: 'POST' })
  .validator(deviceIdSchema)
  .handler(async ({ data }) => {
    const row = await requireChildOfHousehold(data.childId)
    await getDb()
      .update(childDevice)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(childDevice.id, data.deviceId),
          eq(childDevice.childId, row.id),
          isNull(childDevice.revokedAt),
        ),
      )
    return { ok: true }
  })

// ───────────────────────── Côté enfant ─────────────────────────

/** `Secure` en HTTPS uniquement : le cookie doit aussi fonctionner sur `http://localhost`. */
function isHttps(): boolean {
  return getRequestUrl().protocol === 'https:'
}

/**
 * Échange un code d'appairage contre une session d'appareil. Page publique : c'est la possession
 * du code (court, 10 min, usage unique) qui autorise l'appairage.
 */
export const pairDevice = createServerFn({ method: 'POST' })
  .validator(pairDeviceSchema)
  .handler(async ({ data }) => {
    const db = getDb()
    const codeHash = await hashToken(data.code)
    const found = await db
      .select({ childId: pairingCode.childId, expiresAt: pairingCode.expiresAt, usedAt: pairingCode.usedAt })
      .from(pairingCode)
      .innerJoin(child, eq(child.id, pairingCode.childId))
      .where(and(eq(pairingCode.codeHash, codeHash), isNull(child.archivedAt)))
      .get()
    if (!found) throw new Error(AppError.pairCodeInvalid)

    const now = new Date()
    const refusal = checkPairingCode(found, now)
    if (refusal === 'used') throw new Error(AppError.pairCodeUsed)
    if (refusal === 'expired') throw new Error(AppError.pairCodeExpired)

    // Usage unique : l'UPDATE conditionnel « réserve » le code ; une requête concurrente n'obtient rien.
    const claimed = await db
      .update(pairingCode)
      .set({ usedAt: now })
      .where(
        and(eq(pairingCode.codeHash, codeHash), isNull(pairingCode.usedAt), gt(pairingCode.expiresAt, now)),
      )
      .returning({ childId: pairingCode.childId })
      .get()
    if (!claimed) throw new Error(AppError.pairCodeUsed)

    // Ce navigateur était déjà relié : l'ancien appareil est révoqué, il ne reste pas orphelin.
    const previous = await findDevice()
    if (previous) {
      await db.update(childDevice).set({ revokedAt: now }).where(eq(childDevice.id, previous.device.id))
    }

    const token = generateToken(32)
    await db.insert(childDevice).values({
      childId: claimed.childId,
      tokenHash: await hashToken(token),
      label: data.label || m.device_default_label(),
      lastSeenAt: now,
    })
    setCookie(DEVICE_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps(),
      path: '/',
      maxAge: DEVICE_COOKIE_MAX_AGE_S,
    })
    return { ok: true }
  })

/** Session de l'appareil courant (garde-fou du layout `/enfant`), ou `null`. */
export const getDeviceSession = createServerFn({ method: 'GET' }).handler(async () => {
  const session = await findDevice()
  if (!session) return null
  return { child: session.child, deviceLabel: session.device.label }
})

/** « Ce n'est pas mon appareil ? » : révoque l'appareil courant et efface son cookie. */
export const unpairCurrentDevice = createServerFn({ method: 'POST' }).handler(async () => {
  const current = await findDevice()
  if (current) {
    await getDb()
      .update(childDevice)
      .set({ revokedAt: new Date() })
      .where(eq(childDevice.id, current.device.id))
  }
  deleteCookie(DEVICE_COOKIE, { path: '/', httpOnly: true, sameSite: 'lax', secure: isHttps() })
  return { ok: true }
})
