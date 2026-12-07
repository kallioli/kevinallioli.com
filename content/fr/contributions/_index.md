---
translationKey: "contributions"
title: "Contributions"
description: "Le registre de mes changements en amont d'OpenStack, avec leur numéro Gerrit, leur état et un lien vers chaque revue."
note: "Ce registre est régénéré depuis l'API Gerrit d'OpenDev par un script du dépôt. Il liste tout : les changements mergés, ceux en revue, et ceux qui ont été abandonnés. Un correctif abandonné veut souvent dire qu'on avait mal posé le problème, ou qu'une meilleure solution existait déjà. C'est une information, pas une tache."
heading: "Registre des contributions OpenStack"
highlightsTitle: "Points marquants"
highlights:
  - key: "sécurité"
    changes: [1002877, 1002891, 1005130]
  - key: "modernisation"
    changes: [1002869, 1002871, 1012534]
  - key: "openstacksdk"
    changes: [984963]
---

Je contribue à OpenStack sous le compte Gerrit `kallioli`. C'est récent :
l'essentiel de ce qui suit date d'août 2026. « Contributeur upstream
Horizon et openstacksdk » est exact ; rien de plus ne le serait, et tout
est vérifiable en un clic.

L'essentiel porte sur Horizon, le tableau de bord d'OpenStack :
modernisation de la base de code (Python 3.14, Django 6.0) et une série de
correctifs de sécurité, portant surtout sur l'échappement de contenu et sur
la confiance accordée au Referer en WebSSO.

L'état de chacun est dans le tableau plus bas, pas dans cette phrase : il
change au rythme des revues, et un texte qui le recopie est un texte qui
finit par mentir.
