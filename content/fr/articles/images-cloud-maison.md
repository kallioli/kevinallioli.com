---
title: "Pourquoi je construis mes propres images cloud plutôt que d'utiliser celles des distributions"
date: 2026-12-14
draft: true
description: "Les images officielles des distributions sont bonnes. Le problème n'est pas leur contenu, c'est ce qu'il faut y ajouter à chaque version, et ce qu'on ne peut pas en prouver."
pillar: "Images système"
tags: ["images système", "reproductibilité", "chaîne d'approvisionnement", "cosign", "openstack"]
---

Les images cloud publiées par Debian, Rocky Linux ou Ubuntu sont de bonne
qualité. Ce n'est pas leur contenu que je remets en cause. C'est le
travail qui se répète autour d'elles, et ce qu'elles ne disent pas
d'elles-mêmes.

Ce constat est à l'origine d'[Open Image Cloud](/projets/open-image-cloud/),
un catalogue d'images qcow2 pour OpenStack et Proxmox, construites en
public à partir des images officielles, signées et testées au démarrage
avant chaque publication.

## Ce que fournit une image officielle

Une image officielle, c'est un fichier qcow2, une somme de contrôle et,
selon la distribution, une signature GPG du fichier de sommes.

La somme de contrôle prouve une seule chose : le fichier téléchargé est
celui que le miroir annonce. Elle ne dit rien de la machine qui l'a
produit, de la révision du dépôt de build, ni des retouches appliquées
après l'installation de base. Pour un poste de travail, c'est suffisant.
Pour une flotte de plusieurs milliers d'instances, ces questions finissent
toujours par être posées, en général pendant un audit ou après un
incident.

## Le travail qui se répète

Tout opérateur de cloud finit par refaire les mêmes gestes, à chaque
version amont :

1. télécharger l'image officielle ;
2. ajouter l'agent invité (`qemu-guest-agent`) quand il manque ;
3. corriger la configuration de cloud-init pour l'adapter à la plateforme ;
4. renseigner les propriétés Glance (`os_distro`, `hw_qemu_guest_agent`,
   bus disque, firmware) ;
5. vérifier que l'instance démarre, reçoit sa clé SSH, agrandit son disque
   et résout les noms ;
6. recommencer à la version suivante.

Chaque étape est simple. L'ensemble, répété sur une vingtaine de familles
de systèmes, ne l'est plus. Et chaque opérateur le refait dans son coin,
avec ses propres écarts.

## Ce qu'on gagne à construire soi-même

### Une politique commune à toutes les images

Toutes les images du catalogue reçoivent la même politique cloud-init,
injectée par la chaîne de build plutôt que recopiée dans chaque dépôt :

```yaml
datasource_list: ['ConfigDrive', 'OpenStack', 'NoCloud', 'None']
disable_root: true
ssh_pwauth: false
preserve_hostname: false
```

Le config drive est lu en premier, sans réseau ; le service de métadonnées
ensuite. Pas de connexion root, pas de mot de passe SSH. Un utilisateur par
défaut avec `sudo` sans mot de passe, la console série sur `ttyS0`, et
l'agent invité activé quand la distribution le fournit.

Le gain n'est pas tant la qualité de chaque réglage que leur uniformité :
une Rocky Linux et une Alpine se comportent de la même façon au premier
démarrage.

### La provenance écrite à côté de l'image

Chaque version publiée est accompagnée d'un `MANIFEST.json` qui répond aux
questions que la somme de contrôle laisse ouvertes :

```jsonc
{
  "version":      "<version résolue>",
  "sha256":       "…",
  "upstream_url": "<l'image officielle de départ>",
  "built_at":     "2026-…Z",
  "commit":       "<révision du dépôt de build>",
  "build_url":    "https://github.com/…/actions/runs/…",
  "builder_tool": "libguestfs",
  "builder":      { "image": "<image OCI du builder>", "digest": "sha256:…" }
}
```

Quelle image amont, quel commit, quel run de CI, quel outil de build, quel
conteneur exact. Tout est vérifiable après coup.

### Une signature sans clé à garder

Les images sont signées avec [Sigstore cosign](https://docs.sigstore.dev/)
en mode *keyless* : pas de clé privée à stocker, à faire tourner ni à
perdre. La signature est liée à l'identité OIDC du workflow GitHub qui a
construit l'image, et la vérification porte sur cette identité :

```sh
cosign verify-blob "$F" --bundle "$F.bundle" \
  --certificate-identity-regexp '^https://github.com/open-img-cloud/\.github/\.github/workflows/build-(libguestfs|dib|nix-flake|freebsd)-image\.yml@' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

Le point important est dans l'expression régulière : elle désigne le
workflow de build partagé, pas le dépôt qui l'appelle. Un dépôt d'image ne
peut donc pas produire une signature valide avec sa propre recette de
build : il doit passer par la chaîne commune.

### Un test sur un vrai OpenStack, à chaque version

Avant publication, chaque version démarre sur un OpenStack réel et doit
passer le même contrat : connexion SSH avec la clé injectée, cloud-init
terminé, résolution DNS, nom d'hôte appliqué, disque racine agrandi,
`sudo` sans mot de passe, adresse IPv6 et sortie réseau. Une image qui
échoue n'est pas publiée.

### Des chemins immuables

Chaque version a son adresse, servie avec un cache d'un an et marquée
`immutable`. L'alias `latest/` ne reste en cache que cinq minutes. Une
automatisation peut épingler une version précise ; un humain peut suivre la
dernière ; un `versions.json` liste tout ce qui a été publié pour revenir
en arrière.

## Ce qu'on y perd

L'argument ne tient que si l'on énonce le coût.

- **Du suivi permanent.** Un robot quotidien surveille chaque distribution
  amont et ouvre une demande de fusion à chaque nouvelle version. Il faut
  la relire et la fusionner. Multiplié par une trentaine d'images, c'est
  une charge réelle et continue.
- **Une surface de bug en plus.** Chaque retouche apportée à une image
  officielle peut casser quelque chose que la distribution n'a jamais
  testé. Le contrat de démarrage limite le risque, il ne l'annule pas.
- **Des cas particuliers.** NixOS ne sait pas rendre la configuration
  réseau via cloud-init, FreeBSD a son propre outillage, certaines
  distributions n'empaquettent pas l'agent invité. Chaque exception doit
  être documentée, sinon la promesse d'uniformité devient fausse.
- **Une infrastructure à tenir.** Stockage objet, routeur devant les
  buckets, runners de build avec KVM, un cloud de test. Le jour où l'un
  d'eux tombe, les publications s'arrêtent.

## Quand ça ne vaut pas le coup

L'image officielle reste le bon choix quand :

- on gère quelques instances, pas une flotte ;
- personne ne vous demandera d'où vient une image ni comment elle a été
  produite ;
- la plateforme est déjà configurée pour les images de la distribution, et
  le premier démarrage se passe bien ;
- on n'a ni le temps ni l'envie de suivre les versions amont.

Dans ces cas, une image maison ajoute une dépendance sans apporter de
réponse à une question que personne ne pose.

## À retenir

- Une somme de contrôle prouve l'intégrité du téléchargement, pas l'origine
  de l'image.
- Construire ses images, c'est surtout rendre explicites la provenance, la
  signature et le test, et les rendre identiques d'une distribution à
  l'autre.
- Le coût est le suivi des versions amont. Il ne se justifie qu'à partir
  d'une certaine taille de flotte, ou quand la provenance doit pouvoir être
  démontrée.

Le catalogue, les recettes de build et la vérification des signatures sont
publics sur [openimages.cloud](https://openimages.cloud).
