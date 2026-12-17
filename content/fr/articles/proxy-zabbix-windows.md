---
title: "Porter le proxy Zabbix sous Windows : des processus aux threads"
date: 2026-12-17
draft: false
description: "Zabbix ne publie son proxy que pour Linux. Le faire tourner comme un service Windows natif tient presque entièrement à une décision : un thread par worker au lieu d'un processus."
pillar: "Supervision"
tags: ["zabbix", "windows", "supervision", "portage", "msi"]
---

Zabbix publie son proxy pour Linux uniquement. Quand un site à superviser
n'a qu'un serveur Windows, il reste trois options : une machine virtuelle
Linux de plus à maintenir, WSL, ou pas de proxy du tout. Aucune n'est
satisfaisante pour un prestataire qui gère plusieurs sites clients.

[Le portage](/projets/zabbix-proxy-windows/) compile le code source
officiel du proxy pour Windows et l'installe comme un service Windows
ordinaire, livré en MSI. Cet article explique ce qu'il a fallu changer, et
pourquoi presque tout découle d'une seule décision.

![Les équipements du site remontent leurs données au proxy Zabbix installé sur le serveur Windows du site, qui les garde dans un tampon SQLite et les envoie par lots au serveur Zabbix, chez le prestataire ou dans le cloud.](img/articles/proxy-zabbix-windows/position-proxy.svg "Le proxy collecte sur place et transmet au serveur Zabbix.")

> Build communautaire non officiel, sans lien avec Zabbix SIA. « Zabbix »
> est une marque de Zabbix SIA.

## Un proxy Zabbix, c'est une famille de processus

Sur Linux, le proxy démarre un processus principal qui crée par `fork()` un
processus par type de travail : pollers, trappers, pingers, syncers,
gestionnaire de préprocesseurs, etc. Ces processus partagent des caches en
mémoire partagée, se synchronisent avec des verrous et se parlent par des
sockets Unix.

Windows n'a pas de `fork()`. On peut l'émuler, mais mal et lentement. Le
choix du portage est autre : **chaque worker devient un thread d'un seul
processus**. Cette décision entraîne presque tout le reste.

![Sur Linux, le processus principal zabbix_proxy crée par fork un processus par type de worker, qui partagent une mémoire partagée, communiquent par sockets Unix et pinguent avec fping. Dans le portage Windows, un seul service contient un thread par worker, partage le tas, communique en TCP local, utilise l'API ICMP de Windows et un tampon SQLite en mode WAL.](img/articles/proxy-zabbix-windows/processus-threads.svg "Même code de Zabbix, deux modèles d'exécution.")

## Ce que ce choix change

### La mémoire partagée devient de la mémoire ordinaire

Entre threads d'un même processus, il n'y a rien à partager : le tas est
commun. Les segments de mémoire partagée deviennent des allocations
ordinaires, et les verrous Unix sont remplacés par les primitives de
synchronisation de Windows.

### L'IPC interne passe en TCP local

Les composants du proxy échangent des messages par des sockets Unix. Le
portage les remplace par des connexions TCP sur la boucle locale. Le
protocole interne ne change pas, seul le transport.

### Le ping ICMP parle directement à Windows

Sur Linux, Zabbix délègue les pings à `fping`, qui demande des droits
élevés. Le portage utilise l'API ICMP native de Windows : pas de binaire
externe, pas d'élévation.

### Le tampon SQLite en mode WAL

Le proxy garde les données collectées dans une base SQLite en attendant de
les envoyer au serveur. Avec des threads au lieu de processus, plusieurs
syncers écrivent dans la même base au même moment. Le mode WAL (journal en
écriture anticipée) évite qu'ils se bloquent mutuellement.

## Ne pas forker Zabbix

Le dépôt ne contient pas le code de Zabbix. Comme un paquet de
distribution Linux, il contient la version amont épinglée et les
modifications appliquées par-dessus :

```
UPSTREAM_VERSION   version de Zabbix ciblée
overlay/           fichiers ajoutés (code Windows, makefiles nmake, MSI, tests)
patches/           modifications des fichiers amont, une par sujet
scripts/           préparation, rebase, régénération des patches
```

Les patches sont découpés par sujet, ce qui rend le portage lisible :

```
0001-build-msvc-makefiles.patch
0002-platform-headers.patch
0003-threads-instead-of-fork.patch
0004-shared-memory-and-locks.patch
0005-ipc-over-loopback.patch
0006-icmp-windows-api.patch
0007-snmp-ssh.patch
0008-sqlite-wal.patch
0009-portability-fixes.patch
```

Lire `patches/` suffit pour savoir exactement ce que le portage change dans
Zabbix. C'est aussi ce qui rend les mises à jour tenables : passer à une
nouvelle version de Zabbix revient à réappliquer chaque patch en fusion à
trois voies et à résoudre les conflits listés. Un workflow hebdomadaire
fait cet essai à l'avance contre la dernière version publiée, pour qu'un
changement amont incompatible se voie avant le jour de la sortie.

## Ce qui fonctionne

| Fonction | État |
|---|---|
| Proxy actif et passif, tampon SQLite | Oui |
| Vérifications agent, simples, trapper, agent HTTP | Oui |
| Ping ICMP natif, sans fping ni élévation | Oui |
| SNMP v1, v2c, v3 authPriv (SHA et AES) | Oui, OID numériques |
| Traps SNMP (service `snmptrapd` inclus) | Oui |
| SSH, ODBC, LDAP | Oui |
| Prétraitement, y compris JavaScript | Oui |
| Supervision VMware | Compilée, pas encore testée sur un vCenter réel |
| IPMI | Non, signalé comme non pris en charge |

La CI tourne sur Windows Server 2022 et 2025 : installation, démarrage et
arrêt du service, mise à jour, collecte de bout en bout contre un serveur
de substitution, et le proxy complet sous AddressSanitizer. Deux séries
sont maintenues, Zabbix 8.0 LTS et 7.4, chacune sur sa branche : la version
du proxy doit correspondre à la version majeure du serveur.

## Installer

```powershell
msiexec /i zabbix_proxy-8.0.0-x64.msi SERVER=zabbix.example.com HOSTNAME=proxy-site-a /qn
Start-Service "Zabbix Proxy"
```

Il reste à déclarer `proxy-site-a` comme proxy actif sur le serveur et à
lui affecter des hôtes. La configuration est dans `%ProgramFiles%\Zabbix
Proxy`, le journal et le tampon dans `%ProgramData%\Zabbix Proxy`. Les mises
à jour conservent le `zabbix_proxy.conf` modifié. Le binaire n'est pas
encore signé : il se vérifie avec le fichier `SHA256SUMS` de la version.

## À retenir

- L'absence de `fork()` impose un modèle à threads. Mémoire partagée,
  verrous, IPC et ping en découlent directement.
- Garder le code amont intact et isoler chaque changement dans un patch
  thématique rend le portage lisible et les montées de version mécaniques.
- Les manques sont écrits noir sur blanc (IPMI, VMware non testé, binaire
  non signé). Un portage communautaire n'inspire confiance que s'il dit ce
  qu'il ne fait pas.

Le code, les patches et les MSI sont sur
[github.com/kallioli/zabbix-proxy-windows](https://github.com/kallioli/zabbix-proxy-windows).
Les retours de déploiements réels sont les bienvenus, en particulier sur de
grandes flottes SNMP ou VMware.
