---
translationKey: "colophon"
title: "Colophon"
description: "Comment ce site est construit, versionné, déployé, et ce qu'il charge exactement."
---

Un site qui affirme que la souveraineté se vérifie doit être vérifiable
lui-même. Voici donc ce qu'il est, exactement.

{{< build-manifest >}}

## Construction

Le site est généré par [Hugo](https://gohugo.io) en version *extended*,
épinglée dans le fichier `.hugo-version` du dépôt et lue par la même
chaîne en local et en intégration continue. Pas de `latest` : une version
flottante rend un build irreproductible et c'est exactement ce que ce site
reproche aux autres.

Aucun thème tiers. Tous les gabarits sont écrits dans ce dépôt. Les thèmes
Hugo populaires sont reconnaissables au premier coup d'œil et constituent
une dépendance de plus à suivre ; ici il n'y a rien à suivre.

Pas de Node, pas de `npm`, pas de bundler. Le SCSS est transpilé, minifié
et empreinté par Hugo Pipes. Les URL d'assets contiennent leur empreinte,
ce qui les rend immuables et permet de les mettre en cache un an sans
revalidation, exactement comme les chemins du registre d'images d'Open
Image Cloud.

## Ce que le navigateur télécharge

Une page HTML, une feuille de style, deux fichiers de police préchargés,
et un troisième seulement si la page contient un caractère hors du latin
de base. S'y ajoute un seul script venu d'un autre domaine, celui de la
mesure d'audience, décrit plus bas.

Une seule famille, [IBM Plex](https://www.ibm.com/plex/), sous licence SIL
Open Font License, servie depuis ce domaine en `woff2`. Plex Sans est une
police variable : un fichier porte toutes les graisses. Trois fichiers
pèsent 92 Ko au total. Pas de Google Fonts : demander une police à un
tiers, c'est lui annoncer chacune de vos visites.

Pas de publicité, pas de cookie de suivi, pas de CDN externe pour les
polices ou les styles.

La page [Contact](/contact/) charge un élément de plus : le widget
anti-robot Turnstile de Cloudflare. Le formulaire est envoyé à un Worker
séparé, sur `contact.kevinallioli.com`, qui vérifie le jeton Turnstile
puis me transmet le message par e-mail. Rien n'est stocké. Cette page a sa propre politique de sécurité, qui n'autorise que
`challenges.cloudflare.com` en plus de ce que les autres pages autorisent.

## Mesure d'audience

Jusqu'en décembre 2026, cette page disait « pas d'analytics ». J'ai changé
d'avis : j'écris des articles et je veux savoir lesquels sont lus. Les
statistiques du serveur ne me le disaient pas, elles comptent surtout des
robots.

J'utilise Cloudflare Web Analytics, chez l'hébergeur qui sert déjà ce
site. Son script vient de `static.cloudflareinsights.com` et renvoie ses
mesures à `kevinallioli.com`, sur `/cdn-cgi/rum`. Je vois les pages vues, le site
de provenance, le pays, le type de navigateur et les temps de chargement.

D'après [la documentation de Cloudflare](https://developers.cloudflare.com/speed/observatory/rum-beacon/),
le script ne lit et n'écrit ni cookie ni `localStorage`, et l'adresse IP
est écartée sans être conservée. Un bloqueur de scripts suffit pour ne pas
être compté, et le site fonctionne pareil.

## JavaScript

Une fonction, en ligne dans le `<head>`, qui lit une préférence de thème
en `localStorage`, l'applique avant le premier rendu et révèle le bouton
de bascule. Sans JavaScript, le bouton reste caché et le thème suit
`prefers-color-scheme`. Le seul autre script des pages d'article est celui
de la mesure d'audience.

L'empreinte SHA-256 de ce script est reportée ci-dessus, et c'est la même
valeur que la directive `script-src` de l'en-tête
`Content-Security-Policy`. Elle est calculée au build : le script ne peut
pas changer sans que la politique change avec lui.

## En-têtes

Le fichier `_headers` est généré par un gabarit, pas écrit à la main. La
politique de sécurité de contenu se réduit à `default-src 'self'`,
l'empreinte du script ci-dessus et le domaine du script de mesure.
S'y ajoutent HSTS, `nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, `frame-ancestors
'none'` et une `Permissions-Policy` qui refuse à peu près toutes les API
du navigateur, puisque le site n'en utilise aucune.

## Hébergement et déploiement

Le dépôt est sur GitHub. Chaque poussée sur `main` déclenche une action
qui installe la version épinglée de Hugo, vérifie son empreinte, construit
le site, contrôle que l'empreinte de la CSP correspond bien au script
servi, puis publie avec `wrangler` sur Cloudflare Workers Static Assets. Le
jeton d'API vit dans les secrets du dépôt ; il n'apparaît nulle part dans
le code.

Il n'y a aucun script Worker devant le site, et c'est délibéré : les
en-têtes de `_headers` sont posés par le serveur d'assets, mais pas sur une
réponse produite par du code Worker. Un Worker placé devant, même de trois
lignes, retirerait silencieusement la politique de sécurité de toutes les
pages. La redirection depuis `www` est donc une règle de zone, qui
s'exécute de toute façon avant les Workers.

Le hash du commit affiché plus haut est injecté au moment du build. Il
désigne l'état exact du dépôt qui a produit la page que vous lisez.

## Typographie

IBM Plex Sans porte toutes les phrases, y compris celles de la navigation.
Une seule graisse par rôle, et la hiérarchie vient de la taille et de la
couleur plutôt que du changement de famille.

IBM Plex Mono ne sert qu'à ce qui se mesure plutôt qu'à ce qui se lit :
dates, numéros de changement, versions, empreintes. La chasse fixe est ici
une exigence et non un costume, parce qu'une empreinte se compare colonne
par colonne.

Corps à 18 pixels, interligne 1,7, mesure limitée à 68 caractères. Sur
écran large, une colonne étroite à gauche porte le relevé, la colonne
large porte l'argument.

Deux thèmes, clair et sombre, dérivés d'un même jeu de variables CSS. Pas
de couleur d'accent : les liens sont en encre soulignée. L'ambre est
réservé à ce qui a un état, un brouillon ou un changement en revue.

## Licence

Les textes sont sous
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Le code
des gabarits et des styles est sous licence MIT. IBM Plex Sans et IBM Plex
Mono sont sous SIL OFL 1.1.
