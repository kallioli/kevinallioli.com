---
translationKey: "zabctl"
title: "zabctl"
type: projects
weight: 25
description: "Un client Zabbix en ligne de commande, pensé pour être piloté par des agents IA comme par des humains : commandes courtes, sortie TSV, aucun secret affiché."
status: "Actif depuis 2026 - Zabbix 6.4 à 8.0"
icons: [rust, zabbix]
tags: ["Zabbix", "Rust", "CLI", "agents IA"]
points:
  - "Supervision, opérations et administration en commandes courtes"
  - "Sortie TSV ou JSON ligne à ligne, listes plafonnées"
  - "Secrets lus sur stdin ou dans une variable, jamais affichés"
  - "Couvre toutes les commandes de zabbix-cli 3.7.1"
facts:
  - key: "code"
    value: "github.com/kallioli/zabctl"
    url: "https://github.com/kallioli/zabctl"
  - key: "licence"
    value: "MIT"
  - key: "langage"
    value: "Rust, un binaire par plateforme"
  - key: "rôle"
    value: "Auteur et mainteneur"
links:
  - label: "github.com/kallioli/zabctl"
    url: "https://github.com/kallioli/zabctl"
---

Un agent de code qui interroge Zabbix a besoin d'une sortie courte et
prévisible, pas d'une page web ni d'un JSON de plusieurs mégaoctets.
zabctl expose l'API Zabbix en commandes brèves, avec une sortie TSV et
une ligne d'en-tête, et des listes plafonnées qui préviennent sur stderr
quand la limite est atteinte.

```console
$ zabctl problems --severity high
eventid	time	sev	ack	host	problem
4211	2026-11-30T20:49:49Z	high	no	db01	Space on /var is critically low (used > 90%)
```

## Ce qu'il couvre

- **Supervision** : problèmes, événements, items, historique et tendances
  horaires, avec des résumés sur une ligne.
- **Opérations** : acquitter, commenter, fermer, changer la sévérité,
  suspendre, fenêtres de maintenance.
- **Administration** : hôtes et interfaces (agent, SNMP v1 à v3, IPMI,
  JMX), groupes, templates, macros, proxys, utilisateurs et droits,
  export et import de configuration.
- **Porte de sortie** : `zabctl call <méthode> '<json>'` atteint
  n'importe quelle méthode de l'API.

Il couvre toutes les commandes de
[zabbix-cli](https://github.com/unioslo/zabbix-cli) 3.7.1. Cible Zabbix
6.4 et plus récent (7.0 pour les proxys), développé sur 7.4 et testé sur
8.0.

## Conçu pour ne rien laisser fuiter

Les valeurs de macros, mots de passe et communautés SNMP se passent par
stdin (`-`) ou par une variable (`env:VAR`) et ne sont jamais affichés.
Les écritures en masse ont un `--dry-run`, et lier un template ou changer
des groupes n'ajoute ou ne retire que ce qui est nommé, sans jamais
remplacer une liste entière. Aucun fichier de configuration : l'URL et le
jeton viennent de l'environnement, plusieurs instances se choisissent avec
`-i`.
