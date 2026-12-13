## Quoi et pourquoi

<!-- Ce que change cette PR, et le problème qu'elle résout. « Closes #123 » si une issue existe. -->

## Captures

<!-- Pour un changement d'interface : avant / après, sur téléphone si possible. Aucune donnée réelle d'enfant. -->

## Vérifications

- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passe
- [ ] Les textes de l'UI passent par Paraglide (`messages/fr.json` puis `en.json`)
- [ ] Interface enfant : zones tactiles ≥ 48 px et `prefers-reduced-motion` respecté (si concerné)
- [ ] Pas de nouvelle dépendance lourde ni de service tiers côté client
