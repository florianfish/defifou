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

## Déployer sur Cloudflare (gratuit)

```bash
pnpm exec wrangler login
pnpm exec wrangler d1 create defifou        # reporter le database_id dans wrangler.jsonc
npx @pushforge/builder vapid                # clé publique → wrangler.jsonc (VAPID_PUBLIC_KEY)
pnpm exec wrangler secret put BETTER_AUTH_SECRET   # openssl rand -base64 32
pnpm exec wrangler secret put BETTER_AUTH_URL      # https://defifou.<compte>.workers.dev
pnpm exec wrangler secret put VAPID_PRIVATE_JWK    # clé privée (JWK)
pnpm exec wrangler secret put SIGNUP_ALLOWED_EMAILS  # vous@exemple.fr (inscription fermée par défaut)
pnpm db:migrate:remote
pnpm run deploy
```

Déploiement continu : la CI déploie `main` quand la variable `DEPLOY_ENABLED=true` et les secrets
`CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` sont définis sur le dépôt GitHub.

## Contribuer

Les contributions sont les bienvenues : voir [CONTRIBUTING.md](./CONTRIBUTING.md) et le
[code de conduite](./CODE_OF_CONDUCT.md).
Pour signaler une faille de sécurité, suivre [SECURITY.md](./SECURITY.md) plutôt qu'ouvrir une issue.

## Licence

[AGPL-3.0](./LICENSE). Vous pouvez l'utiliser, la modifier et l'héberger librement ; si vous proposez une
version modifiée en tant que service, vous devez en publier le code source.
