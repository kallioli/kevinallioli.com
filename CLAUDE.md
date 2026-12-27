# kevinallioli.com : notes pour les agents

Site personnel de Kevin Allioli, architecte Cloud & DevOps. Hugo, en français
(langue par défaut) et en anglais, déployé sur Cloudflare Workers Static Assets.

## Commandes

- `make dev` : serveur local avec brouillons et dates futures.
- `make check` : build de production, puis vérification du hash CSP. À lancer
  avant chaque push.
- La CI (`.github/workflows/ci.yml`) lance le build, un scan de secrets, puis
  le déploiement et un smoke test, sur `main` seulement.

## Règles de travail

- Travaille sur une branche et ouvre une PR. Ne pousse jamais directement sur
  `main`.
- **Ne fusionne jamais une PR sans l'accord explicite de Kevin dans la
  conversation.** Attends que la CI soit verte, demande, puis fusionne en squash.
- Pour créer une PR, passe par l'API REST si `gh pr create` échoue :
  `gh api repos/kallioli/kevinallioli.com/pulls -f title=… -f head=… -f base=main`.
- Écris les messages de commit en français, à l'impératif ou au nominal court.

## Contraintes techniques

- **CSP stricte** (`style-src 'self'`) : pas d'attribut `style` dans le HTML.
  Une modification de style par JavaScript via le CSSOM (`el.style.x = …`) est
  autorisée.
- **Un seul script**, `assets/js/theme.js`, inliné et hashé.
  `scripts/check-csp-hash.sh` vérifie que toutes les pages portent le même hash.
  Chaque module attend `DOMContentLoaded`, car le script est chargé dans le
  `<head>`.
- **Sass** : `rgba()` plutôt que la syntaxe `rgb(0 0 0 / x)`, que le
  compilateur refuse.
- **Markup par langue** : un bloc `[languages.xx.markup]` remplace celui de la
  racine au lieu d'en hériter. Un réglage Goldmark ou highlight se répète donc
  à la racine et dans chaque langue.
- **Paramètres par langue** dans `[languages.xx.params]`, par exemple `cvPDF`.
- **Date d'un article** : jamais dans le futur, sinon il n'est pas construit
  (`buildFuture` est désactivé en production).

## Contenu

- Chaque article existe en français (`content/fr/articles/x.md`) et en anglais
  (`content/en/articles/x.md`), sous le même nom de fichier. La version anglaise
  peut avoir son propre `slug`.
- Front matter : `title`, `date`, `draft`, `description`, `pillar`, `tags`.
  Piliers FR : Terrain OpenStack, Images système, Supervision, IA appliquée,
  Souveraineté, Métier / architecture. Leurs équivalents EN figurent dans les
  articles anglais existants.
- **Relecture d'un nouvel article** : il part d'abord en ligne non listé, avec
  ce front matter :

  ```yaml
  robots: "noindex, nofollow"
  build:
    list: never
  sitemap:
    disable: true
  ```

  On retire ces lignes quand Kevin valide la publication.
- **Voix** : première personne, phrases courtes, exemples vécus, erreurs
  assumées. Pas de ton « texte d'IA ». Aucun tiret cadratin.
- **Schémas** : SVG générés par script, au style du site (fond `#0b1524`, encre
  `#e4ebf2`, accent `#6fd0f2`, polices IBM Plex). Ils sont rangés dans
  `assets/img/articles/<article>/`, avec le préfixe `en-` pour la version
  anglaise, et ont un texte alternatif détaillé et une légende. Les logos
  viennent de selfh.st/icons (CC BY 4.0), crédités en légende.

## Confidentialité

- Ne publie aucune information professionnelle ou personnelle de Kevin
  (employeur, projets à venir, clients) qui ne figure pas déjà sur le site,
  sans son accord explicite.
- Aucun secret dans le dépôt ni dans les PR. Les tokens se trouvent dans les
  secrets GitHub Actions, et c'est Kevin qui les y ajoute.
