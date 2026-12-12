/**
 * Schémas Zod partagés entre les formulaires (client) et les server functions.
 * Aucun import serveur ici : ce fichier part aussi dans le bundle client.
 */
import { z } from 'zod'
import { isPairingCode, normalizePairingCode } from '#/core/pairing'
import { isValidTimeZone } from '#/core/timezone'
import { CHILD_AVATARS } from '#/lib/avatars'
import { m } from '#/paraglide/messages'

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: () => m.auth_error_email_invalid() }))

export const passwordSchema = z
  .string()
  .min(10, { error: () => m.auth_error_password_short() })
  .max(128, { error: () => m.auth_error_password_long() })

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { error: () => m.auth_error_password_required() }),
})

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: () => m.auth_error_name_required() })
    .max(50),
  email: emailSchema,
  password: passwordSchema,
})

export const householdSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: () => m.household_error_name_required() })
    .max(60, { error: () => m.household_error_name_long() }),
  timezone: z.string().refine(isValidTimeZone, { error: () => m.household_error_timezone() }),
})

export const childSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: () => m.child_error_name_required() })
    .max(30, { error: () => m.child_error_name_long() }),
  avatar: z.enum(CHILD_AVATARS, { error: () => m.child_error_avatar() }),
})

export const childIdSchema = z.object({ childId: z.uuid() })

const count = (max: number) =>
  z
    .number({ error: () => m.settings_error_number() })
    .int({ error: () => m.settings_error_number() })
    .min(0, { error: () => m.settings_error_range({ max }) })
    .max(max, { error: () => m.settings_error_range({ max }) })

export const calibrationSchema = z.object({
  // Gains et décroissance en points (10 points = 1 cercle).
  gain1: count(200),
  gain2: count(200),
  gain3: count(200),
  graceDays: count(30),
  decayPerDay: count(200),
  screen1: count(240),
  screen2: count(240),
  screen3: count(240),
  screenDailyCap: count(1440),
})

export const inviteSchema = z.object({ email: emailSchema })

/** Jeton d'invitation : 32 octets en base64url (43 caractères). */
export const tokenSchema = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/) })

export const invitationIdSchema = z.object({ invitationId: z.uuid() })

/** Code d'appairage saisi par l'enfant : normalisé (majuscules, sans espaces) puis vérifié. */
export const pairingCodeSchema = z
  .string()
  .transform(normalizePairingCode)
  .refine(isPairingCode, { error: () => m.pair_error_code_format() })

export const pairDeviceSchema = z.object({
  code: pairingCodeSchema,
  label: z
    .string()
    .trim()
    .max(40, { error: () => m.pair_error_label_long() }),
})

export const deviceIdSchema = childIdSchema.extend({ deviceId: z.uuid() })
