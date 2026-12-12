/**
 * Schémas Zod des récompenses de palier, partagés entre le formulaire (client)
 * et les server functions. Aucun import serveur ici.
 */
import { z } from 'zod'
import { MAX_CIRCLE } from '#/core/settings'
import { childIdSchema } from '#/lib/schemas'
import { m } from '#/paraglide/messages'

/** Code d'erreur : une récompense existe déjà pour ce cercle (index unique enfant + cercle). */
export const REWARD_CIRCLE_TAKEN = 'REWARD_CIRCLE_TAKEN'

export const REWARD_LABEL_MAX = 80

export const rewardSchema = z.object({
  circle: z
    .number({ error: () => m.reward_error_circle_range() })
    .int({ error: () => m.reward_error_circle_range() })
    .min(1, { error: () => m.reward_error_circle_range() })
    .max(MAX_CIRCLE, { error: () => m.reward_error_circle_range() }),
  label: z
    .string()
    .trim()
    .min(1, { error: () => m.reward_error_label_required() })
    .max(REWARD_LABEL_MAX, { error: () => m.reward_error_label_long() }),
})

export const rewardIdSchema = childIdSchema.extend({ rewardId: z.uuid() })

export const createRewardSchema = rewardSchema.extend(childIdSchema.shape)

export const updateRewardSchema = rewardSchema.extend(rewardIdSchema.shape)

export const deliverRewardSchema = rewardIdSchema.extend({ delivered: z.boolean() })
