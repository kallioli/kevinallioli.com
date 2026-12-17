---
title: "Donner OpenStack à un assistant IA sans lui donner les clés"
date: 2026-12-14
draft: true
description: "1 800 opérations d'API exposées en six outils, des jetons limités et une confirmation obligatoire pour tout ce qui détruit : ce que j'ai retenu en construisant un serveur MCP pour OpenStack."
pillar: "IA appliquée"
tags: ["mcp", "openstack", "ia", "sécurité", "api"]
---

Le [Model Context Protocol](https://modelcontextprotocol.io) (MCP) permet à
un assistant comme Claude d'appeler des outils externes. Brancher un
assistant sur un cloud OpenStack est donc techniquement simple. La vraie
question est ailleurs : comment lui donner accès à toute l'API sans lui
donner les moyens de tout casser.

J'ai construit deux serveurs MCP sur ce principe, l'un pour OpenStack,
l'autre pour l'API Infomaniak (voir la page [Serveurs MCP](/projets/serveurs-mcp/)).
Cet article parle surtout du premier.

> Projets non officiels, sans lien avec l'OpenInfra Foundation ni avec
> Infomaniak.

## Le problème des 1 800 outils

L'approche naïve consiste à créer un outil MCP par opération d'API. Pour
OpenStack, cela représente environ 1 800 opérations réparties sur 13
services : Nova, Neutron, Cinder, Glance, Keystone, Swift, Octavia,
Designate, Placement, Manila, Magnum, Heat et Barbican. Aucun assistant ne
travaille bien avec 1 800 outils dans son contexte : il les confond, et la
liste à elle seule consomme une grande partie de la fenêtre.

Le serveur expose donc **six outils**, et c'est l'assistant qui cherche
l'opération dont il a besoin :

| Outil | Rôle |
|---|---|
| `openstack_list_clouds` | Connexions disponibles, avec identité, rôles, projets et régions |
| `openstack_list_services` | Services couverts et nombre d'opérations |
| `openstack_search_operations` | Recherche plein texte dans le catalogue d'opérations |
| `openstack_describe_operation` | Paramètres, schéma, plage de microversions et risques d'une opération |
| `openstack_get` | Lectures (GET, HEAD), sans effet de bord |
| `openstack_request` | Écritures (POST, PUT, PATCH, DELETE), absent en mode lecture seule |

L'assistant cherche, lit la description, puis appelle. Chaque appel est
validé contre le catalogue avant de partir vers le cloud.

### D'où vient le catalogue

Le catalogue n'est pas écrit à la main. Il est compilé à partir des
spécifications OpenAPI que génère le codegenerator d'OpenStack, livrées
avec le SDK Rust d'OpenStack, téléchargées à un commit épinglé. Heat et
Barbican n'ont pas encore de spécification amont : leurs opérations sont
décrites à la main et marquées comme telles.

## Séparer lire et écrire

Couper les lectures (`openstack_get`) des écritures (`openstack_request`)
n'est pas qu'une question de lisibilité. Un client MCP peut approuver
automatiquement un outil et demander confirmation pour un autre. Avec deux
outils distincts, on peut laisser l'assistant lire librement et garder la
main sur tout ce qui modifie quelque chose. En mode lecture seule, l'outil
d'écriture n'est même pas proposé.

## Confirmer tout ce qui détruit

Certaines opérations exigent une confirmation explicite de l'utilisateur,
quel que soit le réglage du client :

- tous les `DELETE` ;
- les actions destructrices des points `…/action` : rebuild, evacuate,
  force delete, reset state, migrate, retype, unmanage, revert ;
- l'abandon d'une pile Heat ;
- la lecture du contenu d'un secret Barbican.

Quand le client prend en charge l'*elicitation* MCP, le serveur pose la
question directement à l'utilisateur. Sinon, l'appel est refusé tant que
l'assistant n'a pas obtenu l'accord de l'utilisateur et ne réessaie pas
avec `confirm: true`. Dans les deux cas, ce n'est pas l'assistant qui
décide seul.

## Limiter ce que chaque jeton peut faire

L'accès passe par des jetons MCP créés dans le portail d'administration.
Chacun peut être restreint :

- en lecture seule ;
- à une liste de services ;
- à une liste d'adresses IP ;
- dans le temps, avec une date d'expiration.

Pour les clients qui ne savent pas envoyer d'en-tête (claude.ai, Claude
Desktop), le serveur propose une connexion OAuth via le fournisseur
d'identité de l'entreprise, avec des règles par utilisateur, adresse ou
domaine. Avec la fédération Keystone, chacun agit alors sous sa propre
identité OpenStack.

Et par-dessus tout cela, **les politiques Keystone continuent de
s'appliquer**. Le serveur MCP n'ajoute jamais de droit : il ne peut que
restreindre ce que l'identité OpenStack sous-jacente permet déjà. Utiliser
un *application credential* dédié, limité au strict nécessaire, reste la
première protection.

## Faire le travail de Keystone à la place de l'assistant

Une bonne partie de la valeur est ailleurs que dans la sécurité. Le serveur
gère ce qu'un assistant ferait mal :

- l'authentification (mot de passe ou application credential) et le cache
  des jetons jusqu'à leur expiration ;
- les points d'accès lus dans le catalogue de services, par région et par
  interface ;
- les microversions : une opération introduite après la version de base
  reçoit automatiquement sa version minimale, et un appel à une opération
  retirée est refusé avant d'atteindre le cloud ;
- plusieurs clouds, projets et régions derrière un seul serveur, choisis à
  chaque appel (« liste les serveurs du projet staging »).

## À retenir

- Exposer une API entière par quelques outils génériques et une recherche
  fonctionne mieux qu'un outil par opération.
- Séparer lecture et écriture en deux outils permet de laisser l'assistant
  lire seul et de garder la main sur le reste.
- Les opérations destructrices demandent une confirmation humaine, imposée
  par le serveur et non laissée à la bonne volonté de l'assistant.
- Le serveur ne fait que restreindre. Les droits réels restent ceux de
  l'identité OpenStack et des politiques Keystone.

Le code est sur
[github.com/kallioli/openstack-mcp-server](https://github.com/kallioli/openstack-mcp-server),
en image conteneur amd64 et arm64.
