/** Une couleur douce par enfant (ordre de la liste du foyer), pour les distinguer d'un coup d'œil. */
const CHILD_TINTS = ['bg-soleil-soft', 'bg-lilas-soft', 'bg-ciel-soft', 'bg-corail-soft', 'bg-lagon-soft']

export function childTint(index: number): string {
  return CHILD_TINTS[Math.max(index, 0) % CHILD_TINTS.length] ?? 'bg-soleil-soft'
}
