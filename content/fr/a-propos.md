---
translationKey: "about"
title: "À propos"
description: "Architecte Cloud & DevOps à Genève. Treize ans d'infrastructure, cinq ans d'OpenStack à plus de 5 000 serveurs, des images cloud signées et de l'outillage open source."
---

Je suis architecte Cloud & DevOps. Depuis treize ans je conçois, construis
et exploite de l'infrastructure, et pendant cinq de ces années j'ai fait
tourner des clouds OpenStack de plus de 5 000 serveurs. J'aime porter un
projet de bout en bout : comprendre le besoin, concevoir, automatiser,
puis exploiter ce qu'on a construit.

## Ce que je fais

**Exploiter OpenStack à grande échelle.** Nova, Neutron, Cinder, Keystone,
Placement, et ce qui les porte : la base de données, la file de messages,
le stockage. Les montées de version en production, les incidents de
niveau 3, ceux qui n'ont pas de page de documentation, et les signaux
faibles qui les précèdent.

**Automatiser.** Ansible, OpenTofu et Terraform pour des clusters
multi-cloud, GitLab CI et GitHub Actions pour les chaînes de build et de
déploiement. La réversibilité se pose avant la migration, pas après.

**Construire les images système.** La couche que presque personne ne
regarde et dont tout le reste hérite. Builds reproductibles, signature,
tests de démarrage automatisés. C'est le sujet d'[Open Image
Cloud](/projets/open-image-cloud/).

**Faire tourner le reste du parc.** Proxmox, VMware et Hyper-V côté
virtualisation ; Zabbix, Grafana et Prometheus côté supervision ;
Microsoft 365, Exchange hybride, Entra ID et Windows Server côté
entreprise. Un client ne vit presque jamais sur une seule technologie.

**Relier l'IA à l'exploitation.** J'écris des serveurs MCP open source qui
donnent aux assistants IA un accès encadré aux API d'infrastructure :
jetons à périmètre limité, mode lecture seule, confirmation explicite des
actions destructives. L'agent fait gagner du temps, il ne décide pas seul.

**Transmettre.** J'ai créé la certification Public Cloud Foundational
d'Infomaniak ainsi que des vidéos de démonstration. Je conçois et anime
des formations AWS, Docker, OpenStack, DevOps et Linux.

## Le parcours

Je suis aujourd'hui ingénieur Cloud et Services Managés chez Cheops
Technology Switzerland, à Plan-les-Ouates : migrations vers Microsoft 365,
environnements VMware et Windows Server, gestion des accès à privilèges.

Avant cela, pendant cinq ans chez Infomaniak, comme Solutions Architect et
Cloud Expert, j'ai exploité et fait évoluer des environnements OpenStack de
plus de 5 000 serveurs. Montées de version, scale-up, incidents de niveau
3, clusters multi-cloud pilotés sous Terraform et Ansible. À cette
échelle, la documentation officielle décrit la procédure ; elle ne décrit
pas ce qui arrive quand la procédure rencontre l'existant. C'est cet écart
qui m'intéresse. J'y ai aussi conçu les images système sur lesquelles ces
machines démarrent.

En parallèle, depuis 2017, je mène sous le nom StackOps une activité
d'ingénieur système indépendant : une plateforme de supervision Zabbix,
une infrastructure interne auto-hébergée, des formations.

Avant Genève, j'ai été architecte technique à Paris, chez ANEO puis
Arismore : cloud privé OpenStack, projets AWS, études de portabilité et de
réversibilité, en mission chez Médiamétrie, La Poste et Monoprix.

## Ce que je publie

[Open Image Cloud](/projets/open-image-cloud/) publie plus de trente
images cloud pour OpenStack et Proxmox : distributions Linux, FreeBSD,
Talos, Flatcar, OPNsense et images de service OpenStack. Elles sont
construites de façon reproductible sur GitHub Actions, signées avec cosign
en mode keyless, et livrées avec leur provenance. Vous pouvez vérifier ce
que vous démarrez sans avoir à me faire confiance.

Le [proxy Zabbix pour Windows](/projets/zabbix-proxy-windows/) porte un
composant prévu pour Unix en service Windows natif, avec sa chaîne de
tests et son installeur MSI.

Les [serveurs MCP](/projets/serveurs-mcp/) pour OpenStack et pour l'API
Infomaniak relient les assistants IA à l'infrastructure, avec un portail
d'administration pour décider qui peut faire quoi.

## En amont

Corriger un problème chez soi le règle une fois ; le corriger en amont le
règle pour tout le monde. Je contribue à OpenStack sous le compte Gerrit
`kallioli` depuis 2026 : modernisation (Python 3.14, Django 6.0) et
correctifs de sécurité sur Horizon, et sur openstacksdk.

Le [registre des contributions](/contributions/) le dit tel quel : les
changements mergés, ceux en revue, ceux qui ont été abandonnés, avec le
lien vers chaque revue.

## Ce que je crois

La souveraineté ne se décrète pas, elle se vérifie. Une infrastructure
qu'on ne sait pas reconstruire depuis la source n'est pas souveraine, quel
que soit le pays du datacentre. La géographie du datacentre est une
condition ; elle n'a jamais été une preuve.

## En dehors

Un homelab qui me sert de laboratoire de R&D, des modèles d'IA exécutés en
local, l'impression 3D (Prusa MK4S et Bambu Lab, multi-matériaux, modèles
personnalisés) et la course à pied, en ancien marathonien.

## Écrire

Par courriel : [kevin@etik.com](mailto:kevin@etik.com).
Le code est sur [GitHub](https://github.com/kallioli), les revues sur
[Gerrit](https://review.opendev.org/q/owner:kallioli), le parcours sur
[LinkedIn](https://www.linkedin.com/in/kevin-allioli).
