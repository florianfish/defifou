# Contribuer à Défi Fou

Merci de votre intérêt ! Les contributions sont les bienvenues : corrections, traductions, défis pour la
bibliothèque, idées.

## Avant de commencer

- Merci de respecter le [code de conduite](./CODE_OF_CONDUCT.md).
- Pour un changement important, ouvrez d'abord une issue pour en discuter.
- Le produit est décrit dans [`PRD.md`](./PRD.md) et l'avancement dans [`PLAN.md`](./PLAN.md).
- Les conventions du code (architecture, langue, UI) sont dans [`CLAUDE.md`](./CLAUDE.md).

## En bref

- **UI, commentaires et docs en français**, identifiants de code en anglais.
- Tous les textes de l'UI passent par Paraglide (`messages/fr.json`, puis `messages/en.json`).
- `src/core/` reste de la logique pure, testée avec Vitest.
- Pas d'analytics ni de service tiers côté client : l'app est utilisée par des mineurs.
- Le Worker doit rester sous 2,5 Mio compressés (`pnpm size`) : évitez les dépendances lourdes.
- Commits en anglais, à l'impératif, préfixés par un type : `feat: …`, `fix: …`, `docs: …`.

## Vérifier avant d'ouvrir une pull request

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

En contribuant, vous acceptez que votre code soit publié sous licence [AGPL-3.0](./LICENSE).
