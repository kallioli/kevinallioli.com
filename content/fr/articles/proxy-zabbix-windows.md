---
title: "Porter le proxy Zabbix sous Windows : des processus aux threads"
date: 2026-12-17
draft: false
description: "Un proxy Zabbix sur un serveur Windows, sans VM Linux à côté. Comment je l'ai porté, des processus aux threads."
pillar: "Supervision"
tags: ["zabbix", "windows", "supervision", "portage", "msi"]
---

Zabbix ne publie son proxy que pour Linux. Sur le papier, ce n'est pas un
problème : on pose une petite VM Linux sur le site et on n'en parle plus.

Mais la réalité est souvent tout autre. Certaines entreprises ne déploient
que du Microsoft. D'autres n'ont personne en interne qui connaît Linux, ou
sont tout simplement réticentes à installer un autre système.

Dans ces cas-là, un proxy Zabbix sous Linux peut vite poser problème. On
se retrouve à installer une machine que personne ne maintiendra, qu'on finira
par oublier, voire par abandonner.

Alors j'ai voulu savoir si on pouvait faire tourner le vrai proxy Zabbix,
compilé depuis le code officiel, comme un service Windows normal, installé
avec un MSI. [Le résultat est sur GitHub](/projets/zabbix-proxy-windows/).
Voilà comment ça marche, et ce qui coince encore.

![Les équipements du site remontent leurs données au proxy Zabbix installé sur le serveur Windows du site, qui les garde dans un tampon SQLite et les envoie par lots au serveur Zabbix, chez le prestataire ou dans le cloud.](img/articles/proxy-zabbix-windows/position-proxy.svg "Le proxy collecte sur place et transmet au serveur Zabbix. Icônes : selfh.st/icons, CC BY 4.0.")

> Build communautaire non officiel, sans lien avec Zabbix SIA.

## Le vrai problème : `fork()`

Sous Linux, le proxy n'est pas un programme, c'est une famille. Un processus
principal démarre, puis crée par `fork()` un processus pour chaque type de
travail : les pollers, les trappers, les pingers, les syncers, les
préprocesseurs, etc. Tout ce petit monde partage des caches en mémoire
partagée et se parle par des sockets Unix.

Windows n'a pas de `fork()`. On peut l'émuler, mais c'est lent et fragile, et
je ne voulais pas bâtir là-dessus. J'ai fait un autre choix d'architecture :
**chaque worker devient un thread, dans un seul processus**. Une fois ce choix
fait, le reste suit presque tout seul.

![Sur Linux, le processus principal zabbix_proxy crée par fork un processus par type de worker, qui partagent une mémoire partagée, communiquent par sockets Unix et pinguent avec fping. Dans le portage Windows, un seul service contient un thread par worker, partage le tas, communique en TCP local, utilise l'API ICMP de Windows et un tampon SQLite en mode WAL.](img/articles/proxy-zabbix-windows/processus-threads.svg "Même code de Zabbix, deux modèles d'exécution. Icônes : selfh.st/icons, CC BY 4.0.")

Concrètement :

- **La mémoire partagée disparaît.** Des threads d'un même processus voient
  déjà la même mémoire. Les segments partagés deviennent des allocations
  normales, et les verrous Unix sont remplacés par ceux de Windows.
- **Les sockets Unix passent en TCP local.** Le protocole interne de Zabbix
  ne bouge pas, seul le transport change.
- **Plus besoin de `fping`.** Sous Linux, Zabbix lui délègue les pings, avec
  des droits élevés. Ici, le proxy parle directement à l'API ICMP de
  Windows. Pas de binaire en plus, pas d'élévation.
- **SQLite passe en mode WAL.** C'est le tampon où le proxy garde les données
  avant de les envoyer. Avec des threads, plusieurs syncers écrivent en même
  temps dans la même base, et le mode par défaut les faisait s'attendre.

Sur ce dernier point, des tests ont été réalisés avec la configuration
suivante :

- **Machine** : poste de développement, disque NVMe.
- **Charge** : six flux trapper en parallèle.
- **Répétitions** : deux passes.

Voici les résultats obtenus :

| Mesure | WAL, comparé au mode par défaut |
| --- | --- |
| Vidage de la file d'attente | 2,7 fois plus rapide |
| Données entrantes absorbées | 3 fois plus |

Le proxy garde aussi `synchronous=OFF`, le réglage par défaut de Zabbix pour
SQLite. Avec `synchronous=NORMAL`, le débit d'un seul émetteur tombait à peu
près de moitié. La contrepartie : en cas de coupure de courant, les dernières
écritures peuvent être perdues.

## Pourquoi ne pas forker Zabbix directement ?

Le premier réflexe serait de copier le code de Zabbix dans un dépôt et de le
modifier. C'est tentant. Sauf que ça devient vite
ingérable, dès la première nouvelle version : il faut tout réécrire, tout
retravailler.

Du coup, je me suis inspiré de la méthode des distributions Linux. Le dépôt
ne contient pas Zabbix. Il contient le numéro de la version amont visée, les
fichiers que j'ajoute et mes modifications sous forme de patches, un par
sujet :

```text
0001-build-msvc-makefiles.patch
0002-platform-headers.patch
0003-threads-instead-of-fork.patch
0004-shared-memory-and-locks.patch
0005-ipc-over-loopback.patch
0006-icmp-windows-api.patch
0007-snmp-ssh.patch
0008-sqlite-wal.patch
0009-portability-fixes.patch
0010-ipmi.patch
0011-vmware-per-thread-state.patch
```

Si vous voulez savoir exactement ce qui change, vous lisez ce dossier, et
c'est tout. Pour une nouvelle version, on réapplique les patches
et on règle les conflits un par un. Et pour ne pas le découvrir le jour de
la sortie, un workflow tourne chaque semaine contre la dernière version
publiée : si un changement chez Zabbix casse un patch, on le voit avant.

## Ce qui marche, et ce qui ne marche pas

| Fonction | État |
|---|---|
| Proxy actif et passif, tampon SQLite | Oui |
| Vérifications agent, simples, trapper, agent HTTP | Oui |
| Ping ICMP natif, sans fping ni élévation | Oui |
| SNMP v1, v2c, v3 authPriv (SHA et AES) | Oui, OID numériques |
| Traps SNMP (service `snmptrapd` inclus) | Oui |
| SSH, ODBC, LDAP | Oui |
| Prétraitement, y compris JavaScript | Oui |
| IPMI 1.5 et 2.0 (série 8.0 seulement) | Oui, testé sur simulateur, pas sur du vrai matériel |
| Supervision VMware | Compilée, pas encore testée sur un vCenter réel |

Je préfère être honnête : VMware n'a jamais vu un vrai vCenter, et
l'IPMI n'a tourné que contre un simulateur. Si c'est ce dont vous avez besoin,
testez avant de compter dessus.

Côté tests, la CI tourne sur Windows Server 2022 et 2025 : installation,
démarrage, arrêt, mise à jour, collecte de bout en bout, et le proxy entier
sous AddressSanitizer pour attraper les erreurs mémoire. Deux séries sont
maintenues actuellement : Zabbix 8.0 LTS et 7.4. La version du proxy doit correspondre à celle
de votre serveur.

## Installation

```powershell
msiexec /i zabbix_proxy-8.0.1-x64.msi SERVER=zabbix.example.com HOSTNAME=proxy-site-a /qn
Start-Service "Zabbix Proxy"
```

Vous pouvez aussi l'installer depuis l'Explorateur Windows, en
double-cliquant sur le MSI. L'assistant demande l'adresse du serveur Zabbix,
le nom du proxy et le port d'écoute.

Il reste à déclarer `proxy-site-a` comme proxy actif côté serveur et à lui
confier des hôtes. La configuration est dans `%ProgramFiles%\Zabbix Proxy`,
les journaux et le tampon dans `%ProgramData%\Zabbix Proxy`. Une mise à
jour garde votre `zabbix_proxy.conf`.

Le binaire n'est pas encore signé. En attendant, vérifiez-le avec le fichier
`SHA256SUMS` de la version.

## Et maintenant

Le code, les patches et les MSI sont sur
[github.com/kallioli/zabbix-proxy-windows](https://github.com/kallioli/zabbix-proxy-windows).

Ce qui m'aiderait le plus, ce sont des retours de vrais déploiements,
surtout sur de gros parcs SNMP ou avec VMware. Si vous l'installez quelque
part, dites-moi ce qui casse.
