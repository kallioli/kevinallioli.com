---
translationKey: "oic"
title: "Open Images"
type: projects
weight: 10
description: "Des images cloud pour OpenStack et Proxmox : builds reproductibles, signature cosign keyless, provenance embarquée dans chaque image."
status: "Actif depuis 2022 - plus de 35 images, 23 familles de systèmes"
icons: [openstack, proxmox, rockylinux, debian, nixos, talos, freebsd, opnsense]
facts:
  - key: "site"
    value: "openimages.cloud"
    url: "https://openimages.cloud"
  - key: "registre"
    value: "images.openimages.cloud"
    url: "https://images.openimages.cloud"
  - key: "code"
    value: "github.com/open-img-cloud"
    url: "https://github.com/open-img-cloud"
  - key: "licence"
    value: "GPL-2.0 pour la plupart des dépôts"
  - key: "rôle"
    value: "Auteur et mainteneur"
summary: "Images cloud prêtes à l'emploi pour OpenStack et Proxmox. Distributions Linux, FreeBSD, Talos, Flatcar, OPNsense et images de service OpenStack (Octavia, Manila, Trove). Construites sur GitHub Actions, signées avec cosign sans clé à conserver, livrées avec leur provenance dans un MANIFEST.json."
tags: ["Rocky Linux", "Debian", "Ubuntu", "NixOS", "FreeBSD", "Talos", "Flatcar", "OPNsense", "Octavia"]
verify:
  command: |-
    cosign verify-blob alpine-3.23.4-uefi-x86_64.qcow2 \
      --bundle alpine-3.23.4-uefi-x86_64.qcow2.bundle \
      --new-bundle-format \
      --certificate-identity-regexp 'https://github.com/open-img-cloud/' \
      --certificate-oidc-issuer https://token.actions.githubusercontent.com
  note: "Vous pouvez vérifier ce que vous démarrez sans avoir à me faire confiance."
links:
  - label: "openimages.cloud"
    url: "https://openimages.cloud"
  - label: "github.com/open-img-cloud"
    url: "https://github.com/open-img-cloud"
---

Open Images publie des images cloud prêtes à l'emploi pour OpenStack
et Proxmox : plus de 35 images réparties en 23 familles. Dix-sept
distributions Linux (d'AlmaLinux et Rocky Linux à NixOS, Talos et
Flatcar), FreeBSD, OPNsense, une image de secours, et les images de
service OpenStack : amphores Octavia, Manila et Trove.

Ce qui distingue ces images des images officielles des distributions n'est
pas leur contenu. C'est ce qu'on peut en dire avec certitude.

## Le problème

Vous démarrez une image cloud. Elle vient d'un miroir, elle a un nom de
fichier et une somme de contrôle. La somme prouve que le fichier n'a pas
été altéré depuis sa publication. Elle ne dit rien de ce qui s'est passé
avant : quel dépôt, quelle révision, quelle machine, quels paquets à quelle
date, quelles retouches appliquées après l'installation de base.

Sur une machine, c'est un détail. Sur une flotte, c'est la couche dont
tout le reste hérite, et c'est la seule que personne ne relit.

## Ce qui est mis en place

**Builds reproductibles.** Chaque image est construite par un workflow
GitHub Actions, à partir de sources amont épinglées et d'un conteneur de
build lui-même étiqueté. La révision du dépôt, l'URL d'exécution du build
et l'empreinte du conteneur constructeur sont écrites dans le
`MANIFEST.json` livré à côté de l'image.

**Signature cosign keyless.** Les images sont signées via l'OIDC de GitHub
Actions. Il n'y a pas de clé privée à conserver, donc pas de clé privée à
perdre. La vérification se fait contre l'identité du workflow qui a
produit l'image :

```bash
cosign verify-blob alpine-3.23.4-uefi-x86_64.qcow2 \
  --bundle alpine-3.23.4-uefi-x86_64.qcow2.bundle --new-bundle-format \
  --certificate-identity-regexp 'https://github.com/open-img-cloud/' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

**Chemins immuables.** Le registre public sert les images sous
`images.openimages.cloud/<os>/<version>/<fichier>`. Un chemin publié ne
change plus. Un alias `latest/` mutable existe à côté, pour ceux qui le
veulent, mais ce n'est jamais lui qui fait foi.

## L'architecture

La chaîne de build vit dans un dépôt `.github` partagé, sous forme de
workflows réutilisables et d'actions composites. Chaque dépôt d'image
reste mince : un `VERSION`, un script de personnalisation (libguestfs ou
diskimage-builder selon la distribution), un détecteur de nouvelle version
amont, et deux workflows appelants.

Côté stockage, la source de vérité est
[l'Object Storage d'Infomaniak](https://www.infomaniak.com/en/hosting/public-cloud/object-storage),
en Suisse, servi derrière le CDN de Cloudflare. Un petit Worker route les chemins
`/<os>/*` vers les compartiments correspondants.

## Pourquoi ça compte

Le mot souverain est aujourd'hui vendu comme une propriété
géographique. Mais un datacentre situé en Europe qui démarre des images
dont personne ne sait reconstruire la généalogie ne vous donne aucune
garantie supplémentaire : il déplace la confiance, il ne la supprime pas.

L'objectif d'Open Images est de rendre cette confiance inutile. Vous
pouvez vérifier ce que vous démarrez sans avoir à me croire.
