<div align="center">
  <img src="public/icon-192.png" width="96" alt="" />

# Défi Fou

**Des petits défis du quotidien pour les enfants et ados avec un TDAH,
pour progresser de cercle en cercle, jusqu'au 1000ᵉ.**

</div>

L'enfant déclare ses défis (« Je range ma chambre en 10 min », « Je m'habille dès qu'on me réveille »),
un parent les valide d'un tap, et chaque réussite fait grimper son niveau.
On monte vite, on redescend très lentement : l'app est pensée pour encourager, jamais pour décourager.

- 🎯 Défis quotidiens, certains jours, hebdomadaires ou ponctuels, plus une bibliothèque de défis types
- ✅ Validation parent par notification push
- ⭕ 1000 cercles, rangs nommés, bonus de régularité, période de grâce
- 📱 PWA installable sur smartphone et tablette, sans store
- 🔒 Pas de compte ni d'e-mail pour l'enfant, pas de tracking, données exportables et supprimables

Voir le [PRD](./PRD.md) et le [plan d'implémentation](./PLAN.md).

## Stack

[TanStack Start](https://tanstack.com/start) (React 19, Vite) · Cloudflare Workers + D1 (SQLite) · Drizzle ·
Better Auth · Web Push ([PushForge](https://github.com/draphy/pushforge)) · Tailwind v4 + shadcn/ui ·
Paraglide JS · Vitest · Biome

## Développement

Prérequis : Node 24 et pnpm 9.

```bash
pnpm install
cp .dev.vars.example .dev.vars   # puis remplir les secrets (voir commentaires)
pnpm db:migrate:local            # crée la base D1 locale
pnpm dev                         # http://localhost:3000
```

En local, l'inscription est ouverte à `parent@test.dev` (voir `SIGNUP_ALLOWED_EMAILS` dans `.dev.vars`).
Les notifications push sont facultatives : sans clés VAPID, l'app fonctionne, sans notifications.

| Commande | Rôle |
|---|---|
| `pnpm dev` | Serveur de développement (Worker local, D1 local) |
| `pnpm test` / `pnpm test:watch` | Tests unitaires (Vitest) |
| `pnpm lint` / `pnpm format` | Vérification ou formatage (Biome) |
| `pnpm typecheck` | Vérification TypeScript |
| `pnpm db:generate` | Génère une migration après modification de `src/db/schema.ts` |
| `pnpm db:migrate:local` | Applique les migrations sur la base locale |
| `pnpm db:studio` | Explore la base locale (Drizzle Studio) |
| `pnpm db:reset:local` | Remet la base locale à zéro |
| `pnpm size` | Vérifie la taille du Worker (limite gratuite de 3 Mio), après `pnpm build` |

## Héberger votre instance (Cloudflare, gratuit)

Défi Fou s'installe sur votre propre compte Cloudflare, dans l'offre gratuite : vos données restent chez vous.
Le guide pas à pas, de la création de la base aux premiers pas dans l'app, est dans
**[docs/auto-hebergement.md](./docs/auto-hebergement.md)**.

En résumé :

```bash
pnpm install && pnpm exec wrangler login
pnpm exec wrangler d1 create defifou   # database_id → wrangler.jsonc
pnpm exec pushforge vapid              # clé publique → wrangler.jsonc, clé privée → secret
pnpm db:migrate:remote
pnpm run deploy                        # affiche l'adresse de l'instance
pnpm exec wrangler secret put BETTER_AUTH_SECRET     # + BETTER_AUTH_URL, VAPID_PRIVATE_JWK, SIGNUP_ALLOWED_EMAILS
```

## Contribuer

Les contributions sont les bienvenues : voir [CONTRIBUTING.md](./CONTRIBUTING.md) et le
[code de conduite](./CODE_OF_CONDUCT.md).
Pour signaler une faille de sécurité, suivre [SECURITY.md](./SECURITY.md) plutôt qu'ouvrir une issue.

## Licence

[AGPL-3.0](./LICENSE). Vous pouvez l'utiliser, la modifier et l'héberger librement ; si vous proposez une
version modifiée en tant que service, vous devez en publier le code source.
