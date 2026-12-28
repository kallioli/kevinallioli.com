---
translationKey: "zabbix-proxy-windows"
title: "Proxy Zabbix pour Windows"
type: projects
weight: 20
description: "Le proxy Zabbix compilé nativement pour Windows et livré en MSI : un service Windows, sans machine virtuelle Linux à maintenir sur le site."
status: "Actif depuis 2026 - Zabbix 8.0 LTS et 7.4"
icons: [zabbix]
points:
  - "Chaque worker devient un thread d'un seul processus"
  - "ICMP natif, SNMP v1/v2c/v3 authPriv, traps SNMP"
  - "Tampon SQLite en mode WAL"
  - "CI sur Windows Server 2022 et 2025, AddressSanitizer, MSI"
facts:
  - key: "code"
    value: "github.com/kallioli/zabbix-proxy-windows"
    url: "https://github.com/kallioli/zabbix-proxy-windows"
  - key: "licence"
    value: "AGPL-3.0, comme Zabbix"
  - key: "livrable"
    value: "MSI x64 et SHA256SUMS"
  - key: "rôle"
    value: "Auteur et mainteneur"
links:
  - label: "github.com/kallioli/zabbix-proxy-windows"
    url: "https://github.com/kallioli/zabbix-proxy-windows"
---

Zabbix ne publie son proxy que pour Linux. Quand le site à superviser n'a
qu'un serveur Windows, le choix se résume à une VM Linux de plus à
maintenir, à WSL, ou à pas de proxy du tout. Ce projet compile le code
source officiel du proxy pour Windows et l'installe comme un service
Windows ordinaire.

Build communautaire non officiel, sans lien avec Zabbix SIA.

## Ce qui fonctionne

Proxy actif et passif avec tampon SQLite, vérifications agent, simples,
trapper et agent HTTP, ping ICMP natif (API Windows, sans fping ni
élévation), SNMP v1, v2c et v3 authPriv, traps SNMP, vérifications SSH,
ODBC et LDAP, prétraitement JavaScript. La supervision VMware est
compilée mais pas encore validée contre un vCenter réel. L'IPMI est pris
en charge sur la série 8.0, testé sur simulateur mais pas encore sur du
vrai matériel.

## Comment

Le code reste celui de Zabbix, modifié seulement là où Windows l'exige.
Sous Unix, le proxy lance un processus par worker ; ici, chaque worker est
un thread d'un seul processus. Cette décision entraîne presque tout le
reste du portage : la mémoire partagée devient de la mémoire de tas, les
verrous passent sur les primitives de synchronisation Windows, l'IPC
interne passe des sockets Unix au TCP en boucle locale, et le tampon
SQLite tourne en mode WAL pour que les threads de synchronisation ne se
bloquent pas entre eux.

Le dépôt ne copie pas Zabbix. Comme un paquet de distribution, il contient
la version amont épinglée, les fichiers ajoutés et une série de patchs,
un par sujet. Lire `patches/` suffit pour savoir exactement ce que le
portage change.

## La preuve

La CI GitHub Actions construit le proxy et le teste sur Windows Server
2022 et 2025 : installation, démarrage et arrêt du service, mise à jour,
collecte de bout en bout contre un serveur de test, et le proxy complet
sous AddressSanitizer. Un workflow hebdomadaire vérifie chaque nouvelle
version amont, pour qu'un changement cassant apparaisse avant le jour de
la release.
