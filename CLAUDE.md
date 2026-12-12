# Défi Fou — consignes pour Claude

Le produit est décrit dans `PRD.md` et l'avancement dans `PLAN.md` : cocher les tâches au fil de l'eau.

## Langue
- L'UI, les commentaires et les docs sont **en français**, avec tous les accents.
- Les messages de commit suivent la convention de l'équipe : en anglais, à l'impératif, préfixés par un type (`feat`, `fix`, `docs`, `refactor`, `test`, `chore`), sujet de 72 caractères au plus.
- Les identifiants de code sont en anglais (`challenge`, `completion`, `household`…).
- Tous les textes de l'UI passent par Paraglide : `messages/fr.json` d'abord, puis `en.json`. On importe `m` depuis `#/paraglide/messages`, sans texte en dur.

## Architecture
- `src/core/` contient la logique métier **pure** : aucun import de framework, de base de données ou de `cloudflare:workers`. Elle est testée avec Vitest (`*.test.ts` à côté du fichier).
  - Le niveau d'un enfant n'est **jamais stocké** : il est dérivé des `completion` validées par `core/circles`.
  - Le calibrage est dans `core/settings.ts`. `household.settings` ne contient que les surcharges.
- `src/server/` contient les server functions (`createServerFn().validator(zodSchema).handler(...)`). L'API s'appelle `.validator`, pas `.inputValidator`.
  - Chaque fonction appelle un guard (`server/guards.ts`) : parent membre du foyer, ou appareil de l'enfant concerné.
- `src/db/schema.ts` contient le schéma Drizzle. Après modification : `pnpm db:generate --name <nom>` puis `pnpm db:migrate:local`.
- Les bindings et les secrets passent par `import { env } from 'cloudflare:workers'`. Ne jamais les importer dans `src/core/`.
- Les jours sont des chaînes `YYYY-MM-DD` dans le **fuseau du foyer**, calculées côté serveur.

## UI
- Les composants viennent de shadcn/ui (`pnpm dlx shadcn@latest add <composant>`). Vérifier que l'import est bien `#/lib/utils`.
- Interface enfant : zones tactiles ≥ 48 px (`size="xl"` pour les actions principales), peu d'éléments par écran, animations réservées aux réussites, et respect de `prefers-reduced-motion`.
- Couleurs : utiliser les tokens de `src/styles.css` (`primary`, `circle`, `celebrate`…), jamais de couleurs en dur.

## Contraintes
- Le Worker gratuit est limité à 3 Mio compressés, et la CI échoue au-delà de 2,5 Mio (`pnpm size`). Éviter les dépendances lourdes.
- Ne jamais utiliser le package `web-push`, qui n'est pas compatible avec Workers. Utiliser `@pushforge/builder`.
- Pas d'analytics ni de services tiers côté client (données de mineurs).

## Avant de rendre la main
`pnpm lint && pnpm typecheck && pnpm test && pnpm build`
