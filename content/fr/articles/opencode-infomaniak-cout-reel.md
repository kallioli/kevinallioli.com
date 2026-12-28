---
title: "opencode sur les modèles d'Infomaniak : ce que ça coûte vraiment"
date: 2026-12-27
draft: false
description: "J'ai branché opencode sur les AI Services d'Infomaniak, comparé huit modèles sur du code testé, puis recoupé avec la facture. Le coût affiché était quatre à cinq fois trop bas."
pillar: "IA appliquée"
tags: ["ia", "opencode", "infomaniak", "llm", "agents", "couts"]
robots: "noindex, nofollow"
build:
  list: never
sitemap:
  disable: true
---

J'ai voulu faire tourner opencode, un agent de code en ligne de commande, sur
les modèles hébergés par Infomaniak. Des modèles ouverts, en Suisse, payés au
token : sur le papier, c'est exactement ce que je cherche.

Après la première session, opencode m'a affiché un coût. Et là, une question
toute bête : d'où sort ce chiffre ? L'API d'Infomaniak ne renvoie aucun prix
dans ses réponses.

Cette question m'a pris une journée. Voici ce que j'en ai tiré.

## Le chiffre affiché est une estimation locale

opencode calcule le coût lui-même. Il prend les tokens renvoyés par l'API,
dans le bloc `usage` de chaque réponse, et les multiplie par un prix au
million. Ce prix vient soit de son catalogue intégré (models.dev, en dollars),
soit du champ `cost` que vous mettez dans la config.

Autrement dit, le chiffre n'a aucun lien avec votre facture. Il est juste
aussi bon que les prix que vous lui donnez.

L'API ne donnant ni prix ni consommation exploitable, je suis allé chercher
les tarifs dans le Manager, page AI Services, et sur la grille publique. Par
million de tokens, entrée puis sortie :

| Modèle | Entrée | Sortie |
| --- | --- | --- |
| Kimi K2.6 | 0,60 € | 3,00 € |
| Qwen 3.5 397B | 0,80 € | 3,60 € |
| Gemma 4 31B | 0,20 € | 0,40 € |
| GLM 5.3 Flash | 0,10 € | 0,40 € |

## Huit modèles, une même tâche

Pour comparer, j'ai donné la même tâche à chaque modèle : trois petits modules
Python, avec 5 tests visibles. Je notais ensuite le résultat avec 33 tests
cachés, que le modèle n'avait jamais vus.

| Modèle | Tests réussis | Durée | Coût |
| --- | --- | --- | --- |
| Kimi K2.6 | 33 | 37 s | 0,059 € |
| GLM 5.3 Flash | 33 | 108 s | 0,053 € |
| Gemma 4 31B | 32 | 39 s | 0,021 € |
| Qwen 3.5 397B | 32 | 47 s | 0,078 € |
| Qwen 3.8 27B | 32 | 110 s | 0,234 € |
| Ministral 14B | 25 | coupé à 600 s | 0,483 € |
| Mistral Small 4 | 8 | coupé à 600 s | 0,018 € (sous-estimé) |
| Apertus v1.5 70B | 2 | 4 s | 0,005 € |

Ce qui m'a frappé : Gemma 4, avec 31 milliards de paramètres, fait jeu égal
avec Qwen 3.5 et ses 397 milliards. Un gros modèle n'est pas forcément
meilleur pour ce genre de tâche.

![Barres horizontales : Kimi K2.6 et GLM 5.3 Flash réussissent 33 tests sur 33, Gemma 4, Qwen 3.5 et Qwen 3.8 en réussissent 32, Ministral 14B 25, Mistral Small 4 8 et Apertus 2. Les coûts vont de 0,005 € pour Apertus à 0,483 € pour Ministral.](img/articles/opencode-infomaniak/modeles.svg "Le plus cher n'est pas le meilleur : Ministral coûte huit fois plus que Kimi pour 25 tests sur 33. Logos : Lobe Icons (MIT) et Swiss AI Initiative pour Apertus.")

Le bas du tableau mérite aussi qu'on s'y arrête :

- **Apertus** écrit ses appels d'outils sous forme de texte au lieu de les
  exécuter. Dans opencode, il est inutilisable.
- **Mistral Small 4** a délégué le travail à un sous-agent qui s'est bloqué.
  Puis il a annoncé « tâche terminée, tests réussis », alors que les tests
  échouaient.
- **Ministral 14B** a tourné en rond pendant dix minutes, et il a fini le plus
  cher du comparatif.

## Un projet plus sérieux

Trois petits modules, c'est un peu court. J'ai donc testé sur un projet plus
gros : un gestionnaire de tâches en ligne de commande, avec SQLite, un langage
de filtres, des tâches récurrentes, de l'import et de l'export. Notation sur
70 tests cachés, avec un plafond de 2 € et un arrêt automatique s'il était
atteint.

L'idée était de comparer deux façons de travailler : un petit modèle qui fait
tout, ou un petit modèle qui planifie et un plus gros qui construit.

| Configuration | Tests réussis | Durée | Coût |
| --- | --- | --- | --- |
| Gemma seul (plan et construction) | 59 | 2 min 26 s | 0,06 € |
| Gemma planifie, Kimi construit | 65 | 8 min 29 s | 1,14 € |

La différence ne vient pas que du modèle, elle vient de la méthode. Kimi a
écrit 69 tests à lui et a bouclé jusqu'à ce qu'ils passent. Gemma s'est
arrêté dès que les trois tests visibles passaient.

Kimi n'est pas parfait pour autant : son import JSON plante dès qu'une tâche a
des étiquettes. Il ne sait donc pas relire son propre export.

Autre détail qui coûte : dès sa première étape, Kimi a réfléchi jusqu'à la
limite de 32 000 tokens de raisonnement, sans produire une ligne. opencode a
coupé, et cette étape seule m'a coûté environ 10 centimes. Le raisonnement est
facturé comme de la sortie, au prix fort.

## Le piège du modèle qui n'a jamais tourné

Mon premier essai du combo n'a pas testé le combo.

Je passais de l'agent `plan` à l'agent `build` dans la même session. Sauf
qu'opencode a gardé le modèle de la session : Gemma a tout fait, Kimi n'a
jamais tourné. Je l'ai repéré uniquement parce que le prix par étape ne
collait pas avec les tarifs de Kimi.

La correction est simple : déclarer un modèle explicite sur chaque agent.
Sans ça, le modèle qui travaille n'est pas forcément celui que vous croyez.

## La vraie découverte : le cache

En fin de journée, j'ai recoupé mes chiffres avec la facture du Manager. Et
rien ne collait.

Un agent de code renvoie toute la conversation à chaque étape. La plupart de
ces tokens sont relus depuis le cache.

![Histogramme des 38 étapes de Kimi : à chaque étape, la part relue depuis le cache grandit, de 7 000 tokens à la première étape à plus de 61 000 à la dernière, tandis que les nouveaux tokens d'entrée restent faibles. Au total, 1,48 million de tokens relus.](img/articles/opencode-infomaniak/cache-par-etape.svg "À chaque appel d'outil, l'agent renvoie tout l'historique. La part neuve est minuscule.")

Chez beaucoup de fournisseurs, ces tokens
coûtent beaucoup moins cher que l'entrée normale. La grille publique
d'Infomaniak n'en dit rien, alors j'ai testé les deux hypothèses :

| Hypothèse | Total du jour |
| --- | --- |
| Cache gratuit | environ 0,50 € |
| Cache au prix de l'entrée | environ 2,20 € |
| Facturé (Manager) | 2,394 € |

C'est la seconde qui colle. Sur ma facture, les tokens relus depuis le cache
sont comptés au prix plein de l'entrée.

Conséquence : opencode m'affichait un coût quatre à cinq fois trop bas. Sur le
gros projet, 1,5 million de tokens relus représentent près de 80 % de la
facture de Kimi.

![Deux barres : opencode estimait 0,25 € pour la phase de construction de Kimi, la facture réelle est de 1,14 €, dont 0,89 € de cache, soit 78 %, 0,21 € de sortie et de raisonnement, et 0,04 € d'entrée.](img/articles/opencode-infomaniak/facture.svg "Même session, deux chiffres : l'estimation d'opencode et ce qui est vraiment facturé.")

Pour un agent de code, le prix du cache compte donc plus que le prix au token.

## Ma config

Voici la config que j'utilise maintenant. Les prix sont en euros, et le cache
est déclaré au prix de l'entrée pour que l'estimation colle à la facture.
Gemma planifie, Kimi construit, et GLM 5.3 Flash sert de petit modèle pour les
tâches annexes (titres de session, résumés).

```json
{
  "$schema": "https://opencode.ai/config.json",
  "provider": {
    "infomaniak": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "Infomaniak AI",
      "options": {
        "baseURL": "https://api.infomaniak.com/2/ai/<PRODUCT_ID>/openai/v1",
        "apiKey": "{env:INFOMANIAK_AI_TOKEN}"
      },
      "models": {
        "moonshotai/Kimi-K2.6": {
          "name": "Kimi K2.6",
          "cost": { "input": 0.60, "output": 3.00, "cache_read": 0.60 },
          "limit": { "context": 256000, "output": 32000 }
        },
        "google/gemma-4-31B-it": {
          "name": "Gemma 4 31B",
          "cost": { "input": 0.20, "output": 0.40, "cache_read": 0.20 },
          "limit": { "context": 100000, "output": 32000 }
        },
        "zai-org/GLM-5.3-Flash": {
          "name": "GLM 5.3 Flash",
          "tool_call": true,
          "cost": { "input": 0.10, "output": 0.40, "cache_read": 0.10 },
          "limit": { "context": 400000, "output": 16384 }
        }
      }
    }
  },
  "model": "infomaniak/moonshotai/Kimi-K2.6",
  "small_model": "infomaniak/zai-org/GLM-5.3-Flash",
  "agent": {
    "plan": { "model": "infomaniak/google/gemma-4-31B-it" },
    "build": { "model": "infomaniak/moonshotai/Kimi-K2.6" }
  }
}
```

## Les commandes utiles

```bash
# Lister les modèles vus par opencode (vérifie aussi que la config se charge)
opencode models

# Lancer une tâche sans interface, avec une sortie exploitable par un script
opencode run --standalone --auto --format json \
  -m infomaniak/moonshotai/Kimi-K2.6 "Lis README.md et fais les tâches"

# Enchaîner plan puis construction dans la même session
opencode run --standalone --auto --format json --agent plan "Fais un plan"
opencode run --standalone --auto --format json --agent build \
  --session <id_de_session> "Implémente le plan"
```

La sortie `--format json` donne, à chaque étape, les tokens d'entrée, de
sortie, de raisonnement et de cache. C'est ce qui permet de recalculer le coût
soi-même, et de couper le processus quand un plafond est atteint.

## Ce que je retiens

- Le coût affiché par un outil comme opencode est une estimation. Il faut le
  recouper avec la facture au moins une fois.
- Pour un agent de code, le cache pèse plus lourd que le prix au token.
  Sessions courtes, et petit modèle pour le travail simple.
- Déclarez un modèle explicite par agent, sinon vous ne savez pas qui
  travaille vraiment.
- La taille ne fait pas tout : Gemma 4 vaut Qwen 3.5 sur une petite tâche,
  pour un quart du prix.
- Un modèle qui annonce « tests réussis » doit être vérifié. Les tests cachés
  sont là pour ça.

J'ai aussi fait mes propres erreurs en route. Ma première notation
automatique était fausse : l'option `-I` de Python empêchait d'importer le code
à noter, et tous les modèles apparaissaient en échec. J'avais aussi annoncé
« quelques centimes » pour un comparatif qui a coûté près d'un euro.

Les limites, pour être honnête : une seule tâche par test, un seul passage par
modèle, et l'utilité de la phase de plan n'a pas été mesurée à part. Ce sont
des tendances, pas un benchmark.

Coût total de la journée de tests : environ 2,36 €.
