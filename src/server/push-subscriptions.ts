/**
 * Abonnements Web Push des parents (un par appareil et navigateur).
 * L'abonnement appartient toujours à l'utilisateur de la session : jamais fourni par le client.
 */
import { env } from 'cloudflare:workers'
import { createServerFn } from '@tanstack/react-start'
import { and, eq } from 'drizzle-orm'
import { getDb } from '#/db'
import { pushSubscription } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import { pushEndpointSchema, pushSubscriptionSchema } from '#/lib/schemas'
import { m } from '#/paraglide/messages'
import { requireParent } from '#/server/guards'
import { isPushConfigured, sendPushToUsers } from '#/server/push'

/** Clé publique VAPID à passer à `pushManager.subscribe` (null si le serveur n'est pas configuré). */
export const getPushConfig = createServerFn({ method: 'GET' }).handler(async () => {
  await requireParent()
  return { publicKey: isPushConfigured() ? env.VAPID_PUBLIC_KEY.trim() : null }
})

/**
 * Enregistre l'abonnement de cet appareil (upsert sur l'endpoint). Un endpoint déjà connu change
 * de propriétaire s'il est réutilisé par un autre parent sur le même navigateur.
 */
export const subscribePush = createServerFn({ method: 'POST' })
  .validator(pushSubscriptionSchema)
  .handler(async ({ data }) => {
    const { user } = await requireParent()
    await getDb()
      .insert(pushSubscription)
      .values({ userId: user.id, endpoint: data.endpoint, p256dh: data.p256dh, auth: data.auth })
      .onConflictDoUpdate({
        target: pushSubscription.endpoint,
        set: { userId: user.id, p256dh: data.p256dh, auth: data.auth },
      })
    return { ok: true }
  })

export const unsubscribePush = createServerFn({ method: 'POST' })
  .validator(pushEndpointSchema)
  .handler(async ({ data }) => {
    const { user } = await requireParent()
    await getDb()
      .delete(pushSubscription)
      .where(and(eq(pushSubscription.endpoint, data.endpoint), eq(pushSubscription.userId, user.id)))
    return { ok: true }
  })

/** Notification de test vers tous les appareils abonnés du parent connecté. */
export const sendTestPush = createServerFn({ method: 'POST' }).handler(async () => {
  const { user } = await requireParent()
  if (!isPushConfigured()) throw new Error(AppError.pushNotConfigured)
  return sendPushToUsers([user.id], {
    title: m.push_test_title(),
    body: m.push_test_body(),
    tag: 'test',
    url: '/parent',
  })
})
