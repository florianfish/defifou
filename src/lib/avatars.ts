/** Avatars proposés pour un enfant : des animaux, rien d'identifiant (PRD §7). */
export const CHILD_AVATARS = [
  '🦊',
  '🐼',
  '🐯',
  '🦁',
  '🐸',
  '🐵',
  '🐨',
  '🐰',
  '🐶',
  '🐱',
  '🐻',
  '🐧',
  '🦄',
  '🐙',
  '🐢',
  '🦉',
] as const

export type ChildAvatar = (typeof CHILD_AVATARS)[number]
