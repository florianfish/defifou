import { env } from 'cloudflare:workers'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError } from 'better-auth/api'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { and, eq, gt, isNull } from 'drizzle-orm'
import { getDb } from '#/db'
import * as schema from '#/db/schema'
import { extraTrustedOrigins } from '#/lib/origins'
import { isEmailAllowed, parseAllowlist } from '#/lib/signup-policy'

let instance: ReturnType<typeof createAuth> | undefined

/** Un co-parent invité (invitation non acceptée et non expirée) peut créer son compte. */
async function hasPendingInvitation(email: string) {
  const row = await getDb()
    .select({ id: schema.invitation.id })
    .from(schema.invitation)
    .where(
      and(
        eq(schema.invitation.email, email.trim().toLowerCase()),
        isNull(schema.invitation.acceptedAt),
        gt(schema.invitation.expiresAt, new Date()),
      ),
    )
    .get()
  return Boolean(row)
}

function createAuth() {
  const allowlist = parseAllowlist(env.SIGNUP_ALLOWED_EMAILS)
  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: (request) => extraTrustedOrigins(env.BETTER_AUTH_URL, request?.headers.get('origin')),
    database: drizzleAdapter(getDb(), { provider: 'sqlite', schema }),
    emailAndPassword: { enabled: true, minPasswordLength: 10 },
    databaseHooks: {
      user: {
        create: {
          // Inscription fermée par défaut : liste autorisée ou invitation en cours.
          before: async (user) => {
            if (isEmailAllowed(user.email, allowlist) || (await hasPendingInvitation(user.email))) {
              return { data: user }
            }
            throw new APIError('FORBIDDEN', {
              code: 'SIGNUP_CLOSED',
              message: 'Inscription sur invitation uniquement.',
            })
          },
        },
      },
    },
    plugins: [tanstackStartCookies()],
  })
}

export const getAuth = () => (instance ??= createAuth())
