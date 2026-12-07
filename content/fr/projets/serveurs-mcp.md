---
translationKey: "mcp-servers"
title: "Serveurs MCP pour OpenStack et Infomaniak"
type: projects
weight: 30
description: "Deux serveurs Model Context Protocol qui donnent aux assistants IA un accès encadré aux API OpenStack et Infomaniak, avec un portail d'administration."
status: "Actif depuis 2026 - projets non officiels"
icons: [openstack, claude]
points:
  - "Environ 1 800 opérations par serveur, exposées en six outils"
  - "Jetons limités, lecture seule, liste d'IP, expiration"
  - "Confirmation explicite des actions destructives"
  - "Une image conteneur amd64 et arm64, état en SQLite"
facts:
  - key: "openstack"
    value: "github.com/kallioli/openstack-mcp-server"
    url: "https://github.com/kallioli/openstack-mcp-server"
  - key: "infomaniak"
    value: "github.com/kallioli/infomaniak-mcp-server"
    url: "https://github.com/kallioli/infomaniak-mcp-server"
  - key: "licence"
    value: "MIT"
  - key: "pile"
    value: "TypeScript, une image conteneur amd64 et arm64, SQLite"
  - key: "rôle"
    value: "Auteur et mainteneur"
links:
  - label: "openstack-mcp-server"
    url: "https://github.com/kallioli/openstack-mcp-server"
  - label: "infomaniak-mcp-server"
    url: "https://github.com/kallioli/infomaniak-mcp-server"
---

Un assistant IA devient utile en exploitation quand il peut lire l'état
réel de l'infrastructure, et dangereux quand il peut la modifier sans
garde-fou. Ces deux serveurs MCP cherchent le bon point entre les deux.

## Ce qu'ils font

**OpenStack.** Environ 1 800 opérations sur 13 services (Nova, Neutron,
Cinder, Glance, Keystone, Swift, Octavia, Designate, Placement, Manila,
Magnum, Heat, Barbican), plusieurs clouds et projets sur un même serveur.
L'authentification Keystone, le cache des jetons, le catalogue de services
et les microversions sont gérés par le serveur.

**Infomaniak.** Environ 1 800 opérations de l'API Infomaniak : domaines
et DNS, hébergement, kDrive, mail, kSuite, Public Cloud, Swiss Backup.
Plusieurs comptes et organisations sur un même serveur.

Dans les deux cas, six outils seulement côté assistant plutôt qu'un outil
par point d'API, et chaque appel est validé contre le catalogue.

## Les garde-fous

Jetons MCP avec mode lecture seule, services autorisés, liste d'adresses
IP et date d'expiration. Connexion OAuth par fournisseur d'identité, avec
des règles par utilisateur, adresse ou domaine. Les suppressions et les
actions destructives demandent une confirmation explicite de
l'utilisateur ; côté OpenStack, les politiques Keystone s'appliquent en
plus de tout le reste.

Un portail d'administration web, en français et en anglais, guide la
première installation et permet ensuite de tout gérer sans redémarrage.

Projets non officiels, sans lien avec l'OpenInfra Foundation ni avec
Infomaniak.
