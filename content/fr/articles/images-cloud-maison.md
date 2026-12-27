---
title: "Pourquoi je construis mes propres images cloud"
date: 2026-12-27
draft: false
description: "Les images officielles des distributions sont bonnes. Ce qui manque, c'est tout ce qu'on refait autour à chaque version, et la preuve de leur origine."
pillar: "Images système"
tags: ["images système", "chaîne d'approvisionnement", "cosign", "openstack", "proxmox"]
robots: "noindex, nofollow"
build:
  list: never
sitemap:
  disable: true
---

Debian, Rocky Linux et Ubuntu publient de bonnes images cloud. Alors
pourquoi est-ce que je passe du temps à en construire d'autres ?

Pas parce que les leurs sont mauvaises. Parce que je refaisais toujours le
même travail autour, et parce qu'il y a des questions auxquelles une image
officielle ne répond pas.

J'ai conçu des images système chez Infomaniak, sur des environnements
OpenStack de plus de 5 000 serveurs. Depuis 2022, j'en construis aussi en
public, avec [Open Images](/projets/open-image-cloud/) : plus de trente
images pour OpenStack et Proxmox, signées et testées. Voici ce que j'y gagne,
et ce que ça me coûte.

## Le travail qu'on refait à chaque version

Prenez une image officielle et mettez-la sur votre cloud. En général, il
reste à faire ceci :

1. ajouter l'agent invité (`qemu-guest-agent`) quand il manque ;
2. adapter la configuration de cloud-init à la plateforme ;
3. renseigner les propriétés Glance : distribution, bus disque, firmware ;
4. vérifier que l'instance démarre, reçoit sa clé SSH, agrandit son disque
   et résout les noms.

Rien de difficile. Puis la distribution sort une nouvelle version, et on
recommence. Avec une seule image, ça passe. Avec trente, non.

Et chaque opérateur de cloud refait ce travail dans son coin, avec ses
propres écarts. C'est ce que je voulais arrêter : le faire une fois, en
public, avec les recettes sous les yeux de tout le monde.

## Ce qu'une somme de contrôle ne dit pas

Une image officielle, c'est un fichier, une somme de contrôle et, selon la
distribution, une signature de cette somme.

La somme prouve que votre fichier est bien celui qui a été publié. Elle ne
dit pas quelle machine l'a construit, à partir de quoi, ni ce qui a été
modifié en route.

Pour un poste de travail, je m'en contente. Pour une flotte, la question
« d'où vient cette image ? » finit par arriver, et il vaut mieux avoir la
réponse avant l'audit qu'après l'incident.

Chaque version que je publie est donc accompagnée d'un `MANIFEST.json` :

```jsonc
{
  "version":      "<version>",
  "sha256":       "…",
  "upstream_url": "<l'image officielle de départ>",
  "built_at":     "2026-…Z",
  "commit":       "<révision du dépôt de build>",
  "build_url":    "https://github.com/…/actions/runs/…",
  "builder_tool": "libguestfs",
  "builder":      { "image": "<conteneur de build>", "digest": "sha256:…" }
}
```

L'image de départ, le commit, l'exécution de la CI, le conteneur de build :
tout est écrit, et tout se vérifie.

![La chaîne d'Open Images en cinq étapes : image officielle, personnalisation, démarrage dans QEMU, signature et publication, puis démarrage sur un vrai OpenStack. Un échec dans QEMU bloque la publication. Un échec sur OpenStack arrive après la publication et met la release en erreur.](img/articles/images-cloud-maison/chaine.svg "Le parcours d'une image retouchée. Le dernier test arrive après la publication, et ce n'est pas idéal.")

## Une signature sans clé à garder

Je signe les images avec [cosign](https://docs.sigstore.dev/), sans clé
privée. La signature est liée à l'identité du workflow GitHub qui a construit
l'image. Je n'ai donc pas de clé à stocker, ni à perdre.

Pour vérifier une image, dont le nom de fichier est dans `$F` :

```bash
cosign verify-blob "$F" --bundle "$F.bundle" --new-bundle-format \
  --certificate-identity-regexp '^https://github.com/open-img-cloud/\.github/\.github/workflows/build-(libguestfs|dib|nix-flake|freebsd)-image\.yml@' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

Le détail qui compte est dans l'expression régulière. Elle désigne le
workflow de build partagé, pas le dépôt de l'image. Un dépôt qui utiliserait
sa propre recette de build ne passerait pas cette vérification.

## La même politique partout

Les images qui utilisent cloud-init partagent la même politique :

```yaml
datasource_list: ['ConfigDrive', 'OpenStack', 'NoCloud', 'None']
disable_root: true
ssh_pwauth: false
preserve_hostname: false
```

Pas de connexion root, pas de mot de passe en SSH, et le config drive lu en
premier parce qu'il ne dépend pas du réseau. Aucun de ces réglages n'est
original. L'intérêt, c'est de les retrouver à l'identique sur une Rocky Linux
et sur une Alpine.

Quelques images n'utilisent pas cloud-init, comme Talos, Flatcar ou OPNsense.
Elles ont leurs propres règles, et leurs propres tests.

## Tester pour de vrai, et ce que ça m'a appris

Avant la publication, les images retouchées démarrent dans QEMU. Si
cloud-init ne va pas au bout, rien n'est publié.

Ensuite, un second test démarre une instance sur un vrai OpenStack. Il vérifie
la clé SSH, le DNS, le nom d'hôte, l'agrandissement du disque, l'agent invité
et l'IPv6. Ces deux tests automatiques ne datent que de mai 2026, alors que
le projet existe depuis 2022. J'aurais dû commencer par là.

Le second m'a surtout appris que mes tests aussi avaient des bugs :

- **Un nom trop long.** Je donnais aux instances de test des noms à rallonge.
  Avec le domaine ajouté par le cloud, le nom d'hôte dépassait 64 caractères
  et cloud-init signalait une erreur. L'image n'y était pour rien.
- **Un DHCP lent.** J'ai mesuré plus de deux minutes d'attente dans une
  région. Mon test abandonnait trop tôt.
- **Un outil de build cassé.** Une nouvelle version de mon conteneur de build
  a coupé le réseau pendant la personnalisation. J'ai dû revenir à la
  précédente, le temps de corriger.

Il reste une limite : ce test passe juste après la publication, pas avant.
S'il échoue, la release est marquée en erreur, mais l'image est déjà en
ligne.

## Ce que ça coûte

- **Du suivi, tout le temps.** Un robot regarde chaque jour si une
  distribution a sorti une version et ouvre une pull request. Il faut encore
  la relire et la fusionner, pour plus de trente images.
- **Des bugs en plus.** Chaque retouche peut casser quelque chose que la
  distribution n'a jamais testé. Les tests réduisent le risque, ils ne
  l'annulent pas.
- **Des exceptions.** Sur NixOS, cloud-init ne sait pas configurer le réseau,
  c'est donc NixOS qui s'en charge. FreeBSD a son propre outillage. Il faut
  documenter chaque cas, sinon la promesse d'uniformité devient fausse.
- **Une infrastructure à tenir.** Du stockage, un routeur devant, un cloud de
  test. Si l'un des trois tombe, les publications s'arrêtent.

## Quand je vous le déconseille

Gardez l'image officielle si :

- vous gérez quelques instances, pas une flotte ;
- elle démarre bien chez vous, et personne ne vous demandera d'où elle vient ;
- vous n'avez pas le temps de suivre les nouvelles versions.

Une image maison que personne ne met à jour est pire qu'une image officielle.

## Ce que je retiens

- Une somme de contrôle prouve que le fichier est le bon. Elle ne prouve pas
  d'où il vient.
- Le plus dur n'est pas de construire une image. C'est de recommencer
  proprement à chaque version.
- Il faut tester sur un vrai cloud, et se méfier aussi de ses propres tests.

Le catalogue est sur [openimages.cloud](https://openimages.cloud), et les
recettes de build sont sur
[github.com/open-img-cloud](https://github.com/open-img-cloud). Si une image
ne démarre pas chez vous, ouvrez un ticket : c'est ce qui m'aide le plus.
