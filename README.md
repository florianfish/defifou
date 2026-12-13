<div align="center">
  <img src="public/icon-192.png" width="96" alt="" />

# Défi Fou

**Des petits défis du quotidien pour les enfants et ados avec un TDAH.<br />
On grimpe de cercle en cercle, jusqu'au 1000ᵉ.**

[![CI](https://github.com/yoanbernabeu/defifou/actions/workflows/ci.yml/badge.svg)](https://github.com/yoanbernabeu/defifou/actions/workflows/ci.yml)
[![Licence AGPL-3.0](https://img.shields.io/badge/licence-AGPL--3.0-7c5cff)](./LICENSE)
[![Cloudflare Workers](https://img.shields.io/badge/h%C3%A9bergement-Cloudflare%20gratuit-f38020?logo=cloudflare&logoColor=white)](./docs/auto-hebergement.md)
[![PWA](https://img.shields.io/badge/PWA-iPhone%20%C2%B7%20iPad%20%C2%B7%20Android-0d9488)](#-comment-ça-marche)

[Comment ça marche](#-comment-ça-marche) · [Fonctionnalités](#-fonctionnalités) ·
[Héberger votre instance](#-héberger-votre-instance) · [Contribuer](#-contribuer)

<br />

<img src="docs/images/parent-suivi-ipad.webp" width="820" alt="Page de suivi d'une enfant sur iPad : cercle 118, rang Explorateur, dernières activités validées" />

</div>

<br />

« Range ta chambre. » « Habille-toi. » « Ton sac, tu l'as préparé ? » Pour un enfant avec un TDAH, les
routines du quotidien sont une montagne, et les rappels en boucle usent tout le monde.

**Défi Fou transforme ces routines en petits défis concrets.** L'enfant les déclare lui-même sur sa tablette,
un parent les valide d'un geste depuis son téléphone, et chaque réussite fait grimper son cercle. On monte
vite, on ne redescend presque pas : l'app est pensée pour encourager, jamais pour punir.

## 🎯 Comment ça marche

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/images/enfant-accueil.webp" width="200" alt="Accueil de l'enfant : cercle 160, série de 23 jours, temps d'écran gagné" /></td>
    <td align="center" width="25%"><img src="docs/images/enfant-bravo.webp" width="200" alt="Défi déclaré : « Trop fort ! »" /></td>
    <td align="center" width="25%"><img src="docs/images/parent-validation.webp" width="200" alt="File de validation du parent" /></td>
    <td align="center" width="25%"><img src="docs/images/enfant-temps-ecran.webp" width="200" alt="Minuteur visuel du temps d'écran" /></td>
  </tr>
  <tr>
    <td align="center"><b>1. L'enfant voit ses défis</b><br /><sub>Son cercle, son rang, sa série et son temps d'écran gagné.</sub></td>
    <td align="center"><b>2. Il dit « Je l'ai fait ! »</b><br /><sub>Et c'est la fête, tout de suite.</sub></td>
    <td align="center"><b>3. Le parent valide</b><br /><sub>Une notification, un tap. Un refus ne coûte rien.</sub></td>
    <td align="center"><b>4. La récompense tombe</b><br /><sub>Des cercles et du temps d'écran, avec un minuteur visuel.</sub></td>
  </tr>
</table>

## ✨ Fonctionnalités

### Pour l'enfant

- **Peu d'éléments par écran**, de grosses zones tactiles, des animations réservées aux réussites.
- **1000 cercles et 11 rangs illustrés**, d'Apprenti à Légende Fou, avec un minuteur visuel pour les défis
  chronométrés.
- **Défis improvisés** : « J'ai fait autre chose ! » pour une bonne action imprévue.
- **Temps d'écran gagné** par les défis, à consommer avec un compte à rebours.
- **Aucun compte, aucun e-mail** : sa tablette est reliée par un QR code.

### Pour les parents

- **Défis sur mesure** : quotidiens, certains jours, x fois par semaine ou ponctuels, avec une difficulté
  et un minuteur.
- **Une bibliothèque de 43 défis** prêts à l'emploi, classés par thème (matin, soir, école, émotions…), chacun
  avec une astuce.
- **Validation par notification push**, à deux parents si besoin, sans doublon.
- **Récompenses de palier** (« au cercle 50, on va au cinéma ») et coups de pouce à la main.
- **Suivi par enfant** : points, série, dernières activités, courbe de progression.
- **Calibrage réglable** : points par difficulté, bonus de série, temps d'écran gagné, période de grâce.

<div align="center">
  <img src="docs/images/parent-bibliotheque.webp" width="260" alt="Bibliothèque de défis classés par thème, avec astuces pour les parents" />
</div>

## 🧠 Pensé pour le TDAH

- **Récompense immédiate** : la fête a lieu dès la déclaration, sans attendre la validation.
- **Pas de découragement** : une série cassée ne fait rien perdre, deux jours sans défi non plus. Au-delà,
  on redescend très lentement, et jamais sous un palier de récompense déjà atteint.
- **Concret et visuel** : des défis courts, formulés à la première personne, et un minuteur qu'on voit
  se vider.
- **Sobre** : `prefers-reduced-motion` est respecté, aucune publicité, aucune notification pour l'enfant.

## 🔒 Vie privée

L'app est utilisée par des mineurs, alors elle en fait le moins possible avec leurs données :

- un prénom ou un pseudo et un avatar, rien d'autre ;
- **aucun tracking, aucune analytics, aucun service tiers** côté client ;
- **chaque famille héberge son instance** : les données ne quittent pas votre compte Cloudflare.

## 🚀 Héberger votre instance

Défi Fou tourne sur **votre propre compte Cloudflare, dans l'offre gratuite**, qui suffit largement pour une
famille. Comptez une vingtaine de minutes, sans serveur à gérer.

```bash
git clone https://github.com/yoanbernabeu/defifou.git && cd defifou
git switch -C main "$(git describe --tags --abbrev=0)"   # la dernière release
pnpm install && pnpm exec wrangler login
pnpm exec wrangler d1 create defifou   # database_id → wrangler.jsonc
pnpm exec pushforge vapid              # clé publique → wrangler.jsonc, clé privée → secret
pnpm db:migrate:remote
pnpm run deploy                        # affiche l'adresse de votre instance
pnpm exec wrangler secret put BETTER_AUTH_SECRET     # + BETTER_AUTH_URL, VAPID_PRIVATE_JWK, SIGNUP_ALLOWED_EMAILS
```

👉 **Le guide pas à pas est dans [docs/auto-hebergement.md](./docs/auto-hebergement.md)** : chaque valeur à
remplacer, les premiers pas dans l'app, le déploiement automatique depuis un fork, les mises à jour et les
sauvegardes. Les nouveautés de chaque version sont sur la [page des releases](https://github.com/yoanbernabeu/defifou/releases).

## 🚧 Où en est le projet

Défi Fou est déjà utilisable et en essai en famille. Avant la v1.0, il reste notamment :

- les célébrations animées à l'ouverture de l'app et l'historique mensuel ;
- l'export et la suppression complète des données du foyer ;
- un audit d'accessibilité et des tests de bout en bout ;
- une image Docker pour l'auto-hébergement hors Cloudflare.

Le détail est dans le [plan d'implémentation](./PLAN.md), et le produit est décrit dans le [PRD](./PRD.md).

## 🛠️ Développement

[TanStack Start](https://tanstack.com/start) (React 19, Vite) · Cloudflare Workers + D1 (SQLite) · Drizzle ·
Better Auth · Web Push ([PushForge](https://github.com/draphy/pushforge)) · Tailwind v4 + shadcn/ui ·
Paraglide JS · Vitest · Biome

Prérequis : Node 24 et pnpm 9.

```bash
pnpm install
cp .dev.vars.example .dev.vars   # puis remplir les secrets (voir commentaires)
pnpm db:migrate:local            # crée la base D1 locale
pnpm dev                         # http://localhost:3000
```

En local, l'inscription est ouverte à `parent@test.dev` (voir `SIGNUP_ALLOWED_EMAILS` dans `.dev.vars`).
Les notifications push sont facultatives : sans clés VAPID, l'app fonctionne, sans notifications.

<details>
<summary>Toutes les commandes</summary>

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

</details>

La logique métier (cercles, rangs, séries, temps d'écran) vit dans `src/core/`, en TypeScript pur et
couverte par les tests. Les conventions du projet sont dans [CLAUDE.md](./CLAUDE.md).

## 🤝 Contribuer

Le projet fonctionne en **« issue first »** : toutes les contributions passent par les
[issues](https://github.com/yoanbernabeu/defifou/issues/new/choose), et le code est écrit par le mainteneur.
Les pull requests sont réservées au mainteneur.

Et pas besoin de coder pour aider : un bug, une idée, un retour d'usage, ou un défi qui marche bien chez vous
et peut aider d'autres familles ([suggérer un défi](https://github.com/yoanbernabeu/defifou/issues/new?template=challenge.yml)).

Voir [CONTRIBUTING.md](./CONTRIBUTING.md) et le [code de conduite](./CODE_OF_CONDUCT.md). Pour une faille de
sécurité, suivez [SECURITY.md](./SECURITY.md) plutôt que d'ouvrir une issue.

## 📄 Licence

[AGPL-3.0](./LICENSE). Vous pouvez utiliser, modifier et héberger Défi Fou librement. Si vous proposez une
version modifiée en tant que service, vous devez en publier le code source.
