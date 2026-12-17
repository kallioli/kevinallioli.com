---
title: "NixOS pour des images cloud : bilan honnête"
date: 2026-12-14
draft: true
description: "Ce que Nix apporte vraiment à une chaîne de build d'images cloud, ce qu'il coûte, et pourquoi déclaratif ne veut pas encore dire reproductible."
pillar: "Images système"
tags: ["nixos", "images système", "reproductibilité", "cloud-init"]
---

Parmi les images d'[Open Image Cloud](/projets/open-image-cloud/), NixOS est
la seule qui ne part pas d'une image officielle retouchée. Elle est décrite
entièrement en Nix et construite par le framework d'images natif de NixOS.
Voici ce que ça donne en pratique, sur une image qui doit respecter les
mêmes règles que toutes les autres du catalogue.

## Pourquoi essayer Nix ici

Pour les autres distributions, la chaîne de build prend l'image officielle
et la modifie avec libguestfs : ajout de paquets, fichiers de configuration,
nettoyage. Le résultat dépend de l'image de départ, des miroirs au moment du
build et de l'ordre des retouches.

Avec NixOS, il n'y a pas d'image de départ. Le système entier est une
expression : les paquets, les services, le chargeur de démarrage, les
utilisateurs. La commande de build est la même à chaque version :

```sh
nix build .#openstack
```

Elle produit un qcow2 compressé à partir de deux fichiers,
[`config.nix`](https://github.com/open-img-cloud/nixos/blob/main/build/config.nix)
et `openstack-slim.nix`, et d'un `flake.nix` généré depuis un modèle où ne
change que le numéro de version.

## Ce qui fonctionne bien

### Une image lisible de bout en bout

Tout ce que contient l'image est dans le dépôt, avec la raison de chaque
choix en commentaire. Par exemple, la console :

```nix
# tty1 pour la console VNC, ttyS0 (en dernier, pour qu'elle possède
# /dev/console) pour le journal série que lisent OpenStack et Proxmox.
boot.kernelParams = [ "console=tty1" "console=ttyS0,115200n8" ];
```

Ou le durcissement SSH, qui resserre les valeurs par défaut du module
OpenStack amont :

```nix
services.openssh.settings.PermitRootLogin = lib.mkForce "no";
services.openssh.settings.PasswordAuthentication = lib.mkForce false;
services.openssh.settings.KbdInteractiveAuthentication = lib.mkForce false;
users.users.root.hashedPassword = "!";
```

Il n'y a pas d'état caché : pas de fichier modifié à la main dans une image,
pas de script de post-installation dont l'effet dépend de l'ordre.

### Une image réellement minimale

Le profil `headless`, pas de canal nixpkgs copié dans le disque, pas de
documentation, seulement les locales `C` et `en_US`. On obtient ce qu'on a
déclaré, et rien d'autre.

### Les mises à jour mécaniques

NixOS publie deux versions par an, `YY.05` et `YY.11`. Un robot quotidien
détecte le nouveau tag dans nixpkgs et ouvre une demande de fusion qui
change le fichier `VERSION`. La fusion suffit à construire, signer, tester
et publier.

## Ce qui coûte cher

### Faire entrer NixOS dans un contrat commun

L'image doit passer le même contrat de démarrage que les autres : clé SSH
injectée, cloud-init terminé, nom d'hôte, disque agrandi, IPv6. Plusieurs
points ont demandé un travail spécifique :

- le module OpenStack amont installe la clé de l'instance pour `root`
  uniquement. Root étant désactivé, l'image aurait été injoignable sans un
  utilisateur `nixos` qui reçoit la même clé ;
- la distribution `nixos` de cloud-init ne sait pas rendre la configuration
  réseau. Le réseau reste donc géré par NixOS (DHCP, IPv4 et IPv6), et
  cloud-init ne s'occupe que du nom d'hôte, du disque et de la clé ;
- NixOS génère déjà les clés d'hôte SSH. cloud-init le faisait aussi, les
  deux entraient en concurrence et le service échouait. Il a fallu le
  désactiver côté cloud-init ;
- le paquet NixOS de cloud-init ne fournit ni la configuration de
  journalisation ni le script `keys-to-console`. Sans correction,
  `cloud-init status` rapportait un état dégradé sur une image pourtant
  fonctionnelle.

Aucun de ces points n'est difficile pris seul. Ensemble, ils représentent
plus de lignes de configuration que tout le reste de l'image.

### La chaîne de build elle-même

Construire une image NixOS demande Nix, les flakes, et l'accès à KVM pour
la machine virtuelle de build. Dans un runner de CI, il a fallu installer
Nix en mode mono-utilisateur dans un conteneur Ubuntu, préparer
`/etc/nix/nix.conf` avant l'installeur pour qu'il ne réclame pas le groupe
`nixbld`, et corriger le `PATH` à la main. C'est de la plomberie qui n'existe
pas avec libguestfs.

### La courbe d'apprentissage

Le langage Nix, les modules, la priorité des options (`lib.mkForce`), le
framework d'images : rien de tout cela ne ressemble à l'administration
Linux habituelle. Pour un opérateur qui connaît bien Debian ou Rocky, le
coût d'entrée est réel, et il se paie à chaque fois qu'il faut comprendre
pourquoi une option ne s'applique pas.

## Déclaratif ne veut pas encore dire reproductible

C'est le point sur lequel je veux être précis. Le dépôt n'a pas de
`flake.lock` : chaque build prend la tête de la branche `nixos-<version>`
au moment du build. Deux builds de la même version à deux semaines
d'intervalle n'ont donc pas exactement les mêmes paquets.

C'est un choix assumé : une image cloud doit embarquer les correctifs de
sécurité publiés depuis la sortie de la version. Mais il faut l'appeler par
son nom. L'image est **déclarative** et **traçable** (le `MANIFEST.json`
indique le commit et le run de build), elle n'est pas reproductible au
sens strict d'un build bit à bit. Pour l'être, il faudrait épingler nixpkgs
dans un `flake.lock` et le mettre à jour par demande de fusion, comme le
fichier `VERSION`.

## Est-ce que je le referais

Oui, dans ce périmètre précis : une image dont le contenu doit être
entièrement lisible, et pour des utilisateurs qui veulent NixOS dans leur
cloud. Le fichier de configuration est la meilleure documentation de
l'image qu'on puisse fournir.

Non, comme méthode générale pour toutes les distributions. Pour Debian ou
Rocky, partir de l'image officielle et la retoucher reste plus simple, plus
proche de ce que les utilisateurs connaissent, et suffisant tant que la
provenance est écrite et l'image testée.

## À retenir

- Nix rend l'image entièrement lisible : tout ce qu'elle contient est
  déclaré et commenté.
- L'intégration dans un contrat commun (cloud-init, SSH, utilisateur par
  défaut) coûte plus cher que la description de l'image elle-même.
- Sans `flake.lock`, une image NixOS est déclarative, pas reproductible au
  sens strict. C'est un compromis acceptable pour suivre les correctifs, à
  condition de le dire.

L'image et sa recette complète sont sur
[openimages.cloud](https://openimages.cloud/images/nixos/) et dans le dépôt
[open-img-cloud/nixos](https://github.com/open-img-cloud/nixos).
