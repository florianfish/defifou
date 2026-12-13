# Héberger sa propre instance de Défi Fou

Ce guide installe Défi Fou sur **votre** compte Cloudflare, dans l'offre gratuite. Comptez une vingtaine de
minutes. Chaque instance est indépendante : vos données restent chez vous.

## Ce qu'il vous faut

- Un compte [Cloudflare](https://dash.cloudflare.com/sign-up) (gratuit, sans carte bancaire).
- [Node.js 24](https://nodejs.org) et [pnpm 9](https://pnpm.io/installation) (`corepack enable` suffit).
- Git.

L'offre gratuite de Cloudflare (100 000 requêtes par jour, 5 Go de base D1) couvre largement une famille,
et même plusieurs.

## 1. Récupérer le code

```bash
git clone https://github.com/yoanbernabeu/defifou.git
cd defifou
git switch -C main "$(git describe --tags --abbrev=0)"   # se placer sur la dernière release
pnpm install
pnpm exec wrangler login        # ouvre le navigateur pour autoriser Wrangler sur votre compte
```

Installez toujours une **release** : la branche `main` du dépôt avance au fil du développement, les
releases sont les versions stables. La liste et les nouveautés sont sur la
[page des releases](https://github.com/yoanbernabeu/defifou/releases).

> Si vous comptez activer le déploiement automatique (étape 6), **forkez** d'abord le dépôt sur GitHub et
> clonez votre fork à la place.

## 2. Créer la base de données

```bash
pnpm exec wrangler d1 create defifou
```

La commande affiche un `database_id`. Ouvrez `wrangler.jsonc` et **remplacez** celui qui s'y trouve (c'est
celui de l'instance du mainteneur, inutilisable chez vous). Si Wrangler propose d'ajouter la base au fichier
lui-même, répondez non : la liaison `DB` existe déjà, seul l'identifiant change.

Créez ensuite les tables :

```bash
pnpm db:migrate:remote
```

## 3. Générer les clés de notification

Les notifications push (« Léo a rangé sa chambre, à valider ! ») utilisent une paire de clés VAPID :

```bash
pnpm exec pushforge vapid
```

Dans `wrangler.jsonc`, section `vars` :

- remplacez `VAPID_PUBLIC_KEY` par la **clé publique** affichée ;
- remplacez `VAPID_CONTACT` par un contact à vous (`mailto:vous@exemple.fr` ou l'URL de votre fork). Les
  services push l'utilisent pour vous joindre en cas de problème.

Gardez la **clé privée (JWK)** sous la main pour l'étape 5. Ne la commitez jamais.

Enregistrez vos valeurs dans git : elles ne sont pas secrètes, et les mises à jour pourront ainsi les
conserver.

```bash
git commit -am "chore: configure my instance"
```

## 4. Premier déploiement

```bash
pnpm run deploy
```

À la fin, Wrangler affiche l'adresse de votre instance, de la forme `https://defifou.<votre-sous-domaine>.workers.dev`.
Si c'est votre premier Worker, Wrangler vous demande d'abord de choisir ce sous-domaine.

L'application ne fonctionne pas encore : il manque les secrets.

## 5. Ajouter les secrets

Chaque commande demande la valeur, puis redéploie automatiquement.

```bash
pnpm exec wrangler secret put BETTER_AUTH_SECRET     # collez le résultat de : openssl rand -base64 32
pnpm exec wrangler secret put BETTER_AUTH_URL        # l'adresse de l'étape 4, sans / final
pnpm exec wrangler secret put VAPID_PRIVATE_JWK      # la clé privée JWK de l'étape 3, en entier
pnpm exec wrangler secret put SIGNUP_ALLOWED_EMAILS  # votre e-mail (plusieurs : séparés par des virgules)
```

L'inscription est **fermée par défaut** : seules les adresses de `SIGNUP_ALLOWED_EMAILS` peuvent créer un
compte. Un co-parent n'a pas besoin d'y figurer : invitez-le depuis l'application. `*` ouvre l'inscription à
tout le monde, à réserver à une instance publique assumée.

Ouvrez votre adresse : c'est prêt.

## Premiers pas

1. **Créez votre compte** parent avec l'e-mail autorisé, puis votre foyer (le fuseau horaire sert à découper
   les journées).
2. **Ajoutez un enfant** : un prénom ou un pseudo et un avatar, rien de plus.
3. **Choisissez ses défis**, dans la bibliothèque ou en créant les vôtres.
4. **Reliez son appareil** : sur la fiche de l'enfant, section « Appareils », touchez « Relier un appareil ».
   Scannez le QR code avec l'appareil photo de sa tablette ou de son téléphone, ou ouvrez l'adresse de
   l'instance, choisissez « Je suis un enfant » et tapez le code à 6 caractères (valable 10 minutes).
   L'enfant n'a ni compte ni e-mail.
5. **Installez l'application** sur l'écran d'accueil, sur l'appareil de l'enfant comme sur le vôtre :
   - iPhone / iPad : Safari → bouton Partager → « Sur l'écran d'accueil » ;
   - Android : Chrome → menu → « Installer l'application ».
6. **Activez les notifications** dans les réglages parent. Sur iPhone et iPad, elles ne fonctionnent que
   depuis l'application installée sur l'écran d'accueil (iOS 16.4 ou plus récent).
7. **Invitez l'autre parent** si besoin : « Réglages du foyer », section « Co-parent ».

## 6. Déploiement automatique (facultatif)

Avec un fork sur GitHub, chaque push sur `main` peut vérifier puis déployer l'application.

1. Envoyez votre branche sur votre fork. La première fois, il faut forcer, pour que votre fork parte de la
   release avec vos réglages :

   ```bash
   git push --force origin main
   ```

2. Dans Cloudflare, **My Profile → API Tokens → Create Token**, modèle « Edit Cloudflare Workers », puis
   ajoutez la permission **Account › D1 › Edit**.
3. Dans votre fork, **Settings → Secrets and variables → Actions** :
   - secrets `CLOUDFLARE_API_TOKEN` (le token) et `CLOUDFLARE_ACCOUNT_ID` (visible dans le tableau de bord
     Cloudflare, colonne de droite de la page Workers) ;
   - variable `DEPLOY_ENABLED` = `true`.

Les secrets de l'étape 5 restent stockés chez Cloudflare : inutile de les redonner à GitHub.

## Mettre à jour

Pour être prévenu des nouvelles versions : sur GitHub, **Watch → Custom → Releases**.

Lisez d'abord les notes de la release : la section « À faire pour mettre à jour » signale une éventuelle
étape en plus (nouveau secret, réglage à changer…). Puis, en remplaçant `v0.2.0` par la nouvelle version :

```bash
git fetch --tags https://github.com/yoanbernabeu/defifou.git
git merge v0.2.0
pnpm install
pnpm db:migrate:remote        # applique les nouvelles migrations, s'il y en a
pnpm run deploy
```

Avec le déploiement automatique, remplacez les trois dernières commandes par `git push` : la CI applique les
migrations et déploie. N'utilisez pas le bouton « Sync fork » de GitHub, qui récupère `main` et non la
dernière release.

Si `wrangler.jsonc` a changé dans la nouvelle version, git peut signaler un conflit : gardez vos propres
valeurs (`database_id`, `VAPID_PUBLIC_KEY`, `VAPID_CONTACT`) et prenez le reste de la nouvelle version.

La version installée est affichée en bas des **Réglages du foyer**.

## Sauvegarder

```bash
pnpm exec wrangler d1 export defifou --remote --output sauvegarde-$(date +%F).sql
```

Cloudflare conserve aussi un historique de la base (« Time Travel » : 7 jours sur l'offre gratuite),
restaurable avec `wrangler d1 time-travel restore`.

## Utiliser votre propre nom de domaine

Ajoutez un domaine personnalisé au Worker (tableau de bord Cloudflare → Workers → defifou → Settings →
Domains & Routes), puis mettez à jour le secret `BETTER_AUTH_URL` avec cette nouvelle adresse. Les appareils
déjà appairés et les notifications devront être réactivés sur la nouvelle adresse.

## En cas de problème

| Symptôme | Piste |
|---|---|
| « Inscription sur invitation uniquement » | Votre e-mail n'est pas dans `SIGNUP_ALLOWED_EMAILS` (la casse n'a pas d'importance). |
| Erreur à la connexion | `BETTER_AUTH_URL` doit être exactement l'adresse ouverte dans le navigateur (`https://`, sans `/` final). |
| Pas de notification | Vérifiez `VAPID_PRIVATE_JWK` et que `VAPID_PUBLIC_KEY` vient de la même paire. Sur iPhone, l'app doit être installée sur l'écran d'accueil. |
| Erreur « no such table » | Les migrations n'ont pas été appliquées : `pnpm db:migrate:remote`. |
| Logs | `pnpm exec wrangler tail` affiche les journaux du Worker en direct. |

Un autre souci ? [Ouvrez une issue](https://github.com/yoanbernabeu/defifou/issues/new/choose).
