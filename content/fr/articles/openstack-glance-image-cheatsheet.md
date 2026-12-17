---
title: "Configurer ses images cloud avec Glance"
date: 2025-08-20
draft: false
description: "Aide-mémoire des propriétés d'image Glance : identification de l'OS, disque et réseau VirtIO, UEFI et Secure Boot, vTPM, avec les commandes prêtes à l'emploi pour Linux et Windows."
pillar: "Images système"
tags: ["openstack", "glance", "nova", "images système", "virtio", "windows"]
---

Une image cloud n'est pas qu'un disque. Glance stocke avec elle des
**propriétés** que Nova lit au démarrage de chaque instance pour construire
la machine virtuelle : contrôleur disque, carte réseau, firmware, agent
invité. Une propriété oubliée donne un écran noir, une carte réseau absente
ou un Windows qui refuse de démarrer.

Cet aide-mémoire couvre les propriétés utiles avec l'hyperviseur KVM (pilote
libvirt de Nova), les pièges courants et les commandes à copier. Il ne
remplace pas [la documentation officielle](https://docs.openstack.org/glance/latest/admin/useful-image-properties.html).

## Les deux commandes à retenir

### Linux (Ubuntu 24.04, UEFI, VirtIO)

```bash
openstack image create "ubuntu-24.04" \
  --file ubuntu-24.04.qcow2 \
  --disk-format qcow2 \
  --container-format bare \
  --property os_type=linux \
  --property os_distro=ubuntu \
  --property os_version=24.04 \
  --property architecture=x86_64 \
  --property hw_firmware_type=uefi \
  --property hw_machine_type=q35 \
  --property hw_disk_bus=scsi \
  --property hw_scsi_model=virtio-scsi \
  --property hw_vif_model=virtio \
  --property hw_vif_multiqueue_enabled=true \
  --property hw_qemu_guest_agent=yes
```

### Windows Server 2025 (pilotes VirtIO déjà installés dans l'image)

```bash
openstack image create "windows-server-2025" \
  --file windows-server-2025.qcow2 \
  --disk-format qcow2 \
  --container-format bare \
  --property os_type=windows \
  --property os_distro=windows \
  --property os_version=2025 \
  --property architecture=x86_64 \
  --property hw_firmware_type=uefi \
  --property hw_machine_type=q35 \
  --property os_secure_boot=required \
  --property hw_disk_bus=scsi \
  --property hw_scsi_model=virtio-scsi \
  --property hw_vif_model=virtio \
  --property hw_qemu_guest_agent=yes \
  --property hw_pointer_model=usbtablet
```

> **Stockage Ceph.** Avec un backend Ceph (RBD), chargez l'image en `raw`
> plutôt qu'en `qcow2`. Nova et Cinder peuvent alors cloner l'image sans la
> copier, et les instances démarrent en quelques secondes.

## Identifier le système

| Propriété      | Valeurs             | Effet                                          |
| -------------- | ------------------- | ---------------------------------------------- |
| `os_type`      | `linux`, `windows`  | Agit sur la machine créée (voir plus bas)      |
| `os_distro`    | `ubuntu`, `windows` | Nom normalisé de la distribution               |
| `os_version`   | `24.04`, `2025`     | Version, chaîne libre                          |
| `architecture` | `x86_64`, `aarch64` | Architecture CPU, utilisée par l'ordonnanceur  |
| `os_admin_user`| `Administrator`     | Compte dont `nova set-password` change le mot de passe |

`os_type=windows` n'est pas décoratif. Le pilote libvirt active alors les
*enlightenments* Hyper-V (meilleures performances sous KVM), crée une
partition d'échange en FAT32 et limite le nom d'hôte injecté à moins de 16
caractères, la limite NetBIOS.

Pour `os_distro`, Glance reconnaît une liste fermée de valeurs, en
minuscules, reprise du vocabulaire du projet libosinfo : `almalinux`,
`centos`, `debian`, `fedora`, `freebsd`, `opensuse`, `rhel`, `rocky`,
`ubuntu`, `windows`, entre autres. S'y tenir évite les `Ubuntu`, `ubuntu`
et `Ubuntu Server` mélangés dans un même catalogue, et rend les filtres
fiables :

```bash
openstack image list --property os_distro=rocky --property os_version=9
```

## Disque et réseau

| Propriété                   | Valeurs                     | Effet                                     |
| --------------------------- | --------------------------- | ----------------------------------------- |
| `hw_disk_bus`               | `virtio`, `scsi`, `sata`, `ide` | Bus du disque racine                  |
| `hw_scsi_model`             | `virtio-scsi`               | Contrôleur utilisé quand le bus est `scsi` |
| `hw_cdrom_bus`              | mêmes valeurs               | Bus du lecteur de CD (config drive, ISO)  |
| `hw_vif_model`              | `virtio`, `e1000`, `e1000e` | Modèle de carte réseau                    |
| `hw_vif_multiqueue_enabled` | `true`                      | Une file réseau par vCPU                  |

Deux combinaisons ont du sens pour le disque :

- **`hw_disk_bus=virtio`** seul : virtio-blk, le plus simple, un
  périphérique PCI par disque.
- **`hw_disk_bus=scsi` avec `hw_scsi_model=virtio-scsi`** : un seul
  contrôleur pour tous les disques, prise en charge de `discard` (TRIM)
  pour rendre l'espace libéré au stockage, et des noms `/dev/sdX`
  familiers. C'est le choix par défaut ci-dessus.

`hw_scsi_model` seul, avec `hw_disk_bus=virtio`, n'a aucun effet : le
contrôleur SCSI n'est pas utilisé.

## Firmware et sécurité

| Propriété          | Valeurs                         | Effet                              |
| ------------------ | ------------------------------- | ---------------------------------- |
| `hw_firmware_type` | `bios`, `uefi`                  | Firmware de la machine virtuelle   |
| `hw_machine_type`  | `q35`, `pc`                     | Chipset émulé                      |
| `os_secure_boot`   | `required`, `optional`, `disabled` | Démarrage sécurisé UEFI         |
| `hw_tpm_version`   | `2.0`                           | Ajoute un TPM virtuel              |
| `hw_tpm_model`     | `tpm-crb`, `tpm-tis`            | Interface du TPM                   |

Sur x86_64, Secure Boot exige `hw_firmware_type=uefi` **et** le chipset
Q35, soit par `hw_machine_type=q35` sur l'image, soit par le réglage
`libvirt.hw_machine_type` de l'hôte. Avec `optional`, Nova ne l'active que
si toutes les conditions sont réunies, sans prévenir sinon. Si la saveur
porte aussi `os:secure_boot` avec une valeur différente, la création de
l'instance échoue.

Le TPM virtuel demande que l'opérateur l'ait activé côté Nova
(`libvirt.swtpm_enabled` sur chaque hôte de calcul). Il est exigé par Windows 11 et utile pour BitLocker ;
Windows Server n'en a pas besoin pour s'installer.

## Exploitation

| Propriété             | Valeurs     | Effet                                                     |
| --------------------- | ----------- | --------------------------------------------------------- |
| `hw_qemu_guest_agent` | `yes`       | Canal pour l'agent invité : arrêt propre, gel des disques |
| `os_require_quiesce`  | `yes`       | Refuse un snapshot si l'agent ne peut pas geler les disques |
| `hw_pointer_model`    | `usbtablet` | Curseur aligné dans la console VNC ou SPICE               |
| `hw_video_model`      | `virtio`, `vga`, `none` | Carte graphique émulée                        |
| `img_config_drive`    | `optional`, `mandatory` | Impose le config drive à l'instance           |

`hw_qemu_guest_agent=yes` ne fait qu'ajouter le canal : l'agent doit être
installé dans l'image (`qemu-guest-agent` sous Linux, MSI fourni avec les
pilotes virtio-win sous Windows).

## Ce qu'il ne faut pas définir à la main

OpenStack pose lui-même certaines propriétés. Elles apparaissent dans
`openstack image show`, mais les recopier dans une nouvelle image n'a pas
de sens :

- `instance_uuid`, `image_type=snapshot`, `base_image_ref` : posées sur les
  snapshots d'instance ;
- `cinder_encryption_key_id` et `cinder_encryption_key_deletion_policy` :
  posées quand on crée une image depuis un volume chiffré ;
- `hw_rng_model` : sans effet depuis Ussuri, Nova ajoute de lui-même un
  périphérique virtio-rng.

À l'inverse, un snapshot **hérite** des propriétés de l'image d'origine.
Une erreur dans l'image de base se propage donc à toutes les images qui en
dérivent.

## Windows : deux façons de passer en VirtIO

Windows n'a pas de pilote VirtIO à l'installation. Sans pilote de stockage,
il s'arrête au démarrage sur `INACCESSIBLE_BOOT_DEVICE`.

**La bonne méthode** est d'intégrer les pilotes virtio-win, l'agent invité
et Cloudbase-Init au moment de construire l'image, puis de la charger
directement avec les propriétés VirtIO (commande plus haut). Des outils
comme [windows-openstack-imaging-tools](https://github.com/cloudbase/windows-openstack-imaging-tools)
automatisent cette construction.

**Pour rattraper une image existante** sans pilotes :

1. Chargez-la avec `hw_disk_bus=sata` et `hw_vif_model=e1000e`. Avec
   `hw_machine_type=q35`, le bus `ide` n'existe pas : utilisez `sata`.
2. Démarrez une instance, installez les pilotes virtio-win et l'agent.
3. Attachez un petit volume quelconque à l'instance : Windows charge alors
   le pilote de stockage VirtIO et le garde actif au démarrage suivant.
4. Arrêtez l'instance et faites-en un snapshot. Installer des pilotes dans
   une instance ne modifie pas l'image d'origine.
5. Passez le snapshot en VirtIO :

```bash
openstack image set <SNAPSHOT_ID> \
  --property hw_disk_bus=scsi \
  --property hw_scsi_model=virtio-scsi \
  --property hw_vif_model=virtio
```

## Linux contre Windows

| Propriété             | Linux                   | Windows Server                         |
| --------------------- | ----------------------- | -------------------------------------- |
| `os_type`             | `linux`                 | `windows`                              |
| `os_distro`           | `ubuntu`, `debian`, `rocky`… | `windows`                         |
| `os_version`          | `24.04`, `12`, `9`…     | `2019`, `2022`, `2025`                 |
| `hw_firmware_type`    | `uefi`                  | `uefi`                                 |
| `hw_machine_type`     | `q35`                   | `q35`                                  |
| `os_secure_boot`      | `optional`              | `required`                             |
| `hw_disk_bus`         | `scsi` (ou `virtio`)    | `scsi` si pilotes intégrés, sinon `sata` |
| `hw_scsi_model`       | `virtio-scsi`           | `virtio-scsi` si pilotes intégrés      |
| `hw_vif_model`        | `virtio`                | `virtio` si pilotes intégrés, sinon `e1000e` |
| `hw_qemu_guest_agent` | `yes`                   | `yes` (agent virtio-win)               |
| `hw_pointer_model`    | inutile                 | `usbtablet`                            |
| Initialisation        | cloud-init              | Cloudbase-Init                         |

Secure Boot sous Linux dépend du chargeur de démarrage signé de la
distribution (shim) : la plupart des grandes distributions le fournissent,
mais une image construite à la main doit le vérifier avant de passer en
`required`.

## Vérifier

Côté Glance, les propriétés réellement posées :

```bash
openstack image show <IMAGE_ID> -c properties -f yaml
```

Dans une instance Linux, ce que Nova a réellement construit :

```bash
lsblk -o NAME,TRAN,MODEL      # disque : virtio-blk (vda) ou SCSI (sda)
ethtool -i eth0 | head -1     # pilote réseau : virtio_net
ls /sys/firmware/efi          # présent si le firmware est UEFI
mokutil --sb-state            # état de Secure Boot
```

## Pour aller plus loin

- [Glance : *Useful image properties*](https://docs.openstack.org/glance/latest/admin/useful-image-properties.html)
- [Nova : UEFI et Secure Boot](https://docs.openstack.org/nova/latest/admin/secure-boot.html)
- [Nova : TPM virtuel](https://docs.openstack.org/nova/latest/admin/emulated-tpm.html)
- [libosinfo](https://libosinfo.org) (vocabulaire des noms de systèmes)
- [Cloudbase-Init](https://cloudbase.it/cloudbase-init/) et [pilotes virtio-win](https://fedorapeople.org/groups/virt/virtio-win/direct-downloads/latest-virtio/)
