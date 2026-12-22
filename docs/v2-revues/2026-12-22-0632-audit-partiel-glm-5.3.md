# Audit partiel avant fusion (2026-12-22)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 790016 signes envoyés, 2990 reçus (et 11512 de réflexion) ; réflexion `low` ; 19 s ; arrêt : stop
- Diff audité : `v2/` de `4c60a8b` à `e201aa1` (11 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce lot reprend la page d'accueil publique sur le modèle de la v1, avec un bandeau à la marque, un exemple de suggestions et de nouveaux réglages tous inscrits dans l'ADR 0008. L'ensemble respecte les couches (l'exploitation peut importer le design), les réglages portent leur clé, et le contrat statique vérifie que les pages commitées sont bien celles du catalogue. Restent quelques points de détail sur les traductions (un signe en dur, des phrases assemblées) et une question d'accessibilité sur l'exemple.

## Constats
1. **[mineur]** Traductions (règle 23), `v2/exploitation/site/construire.mjs:107` (et sa copie `v2/exploitation/site/index.html:88`) : la flèche « → » du lien « En savoir plus » est écrite en dur dans le code, hors catalogue, alors que tout texte destiné à une personne passe par `v2/i18n/site/`. Proposer de mettre la flèche dans la clé `plus` du catalogue (ou dans une clé dédiée), pour qu'une traduction puisse s'en passer ou la remplacer.
2. **[mineur]** Traductions (règle 26, phrase assemblée), `v2/exploitation/site/construire.mjs:86-87` et `v2/i18n/site/fr.json:28-30` : « Claire propose » est recomposée de `e.personne` + `e.propose`, et « Accepter » / « Refuser » sont des clés isolées ; en anglais, « proposes » et l'accord des noms ne se colleront pas aussi simplement. L'exemple étant décoratif (`aria-hidden`), l'impact est faible, mais la règle vaut « à aucune couche » ; proposer des phrases complètes dans le catalogue (par exemple une clé paramétrée `{nom} propose`), ou noter l'exception à l'ADR 0009.
3. **[question]** Accessibilité / design, `v2/exploitation/site/construire.mjs:95` et `v2/exploitation/site/index.html:50` : la figure d'exemple porte `aria-hidden="true"` alors qu'elle contient un vrai texte (la phrase corrigée, les noms, les libellés des boutons) ; les lecteurs d'écran n'entendent rien de l'illustration du produit. Le commentaire dit « le texte autour dit déjà tout » — est-ce un choix posé (alors le noter) ou un oubli ? Une alternative serait un `alt`/description courte.
4. **[question]** Design / fidélité au picto, `v2/exploitation/site/aide/index.html:22` (idem dans les trois autres pages et `construire.mjs:58`) : le SVG inline contient un `stroke="currentColor"` à l'intérieur du groupe blanc, qui hérite du vermillon de `.amend-picto` — je ne peux pas vérifier que c'est bien le contenu du fichier de référence `design/picto/amend-ink.svg` (l'ADR dit que le fichier est la référence et qu'on n'en change aucune valeur). Si le fichier de référence porte la même marque, tout va bien ; sinon, le « tiré tel quel » du commentaire est inexact. À vérifier par comparaison directe.

## Points de grille sans remarque
1 (couches), 2 (API publique), 3 (redondance), 5 (sécurité), 6 (correction), 7 (tests : le contrat « l'accueil commité est celui du catalogue » couvre le changement), 8 (NFC et typographie : espaces fines et insécables correctes dans le catalogue), 10 (licences : aucune dépendance nouvelle).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. *Juste*, corrigé : la flèche est dans la clé `accueil.plus` (« En savoir plus → »), plus rien en dur dans `construire.mjs`.
2. *Juste*, corrigé : la clé `accueil.exemple.propose` est une phrase entière, « {nom} propose », où `construire.mjs` place le nom en gras ; le test du catalogue garde la marque `{nom}` comme `{contact}`. « Accepter » et « Refuser » sont des libellés de bouton, pas des morceaux de phrase.
3. Choix posé, comme sur l'accueil de la v1 : l'exemple est une illustration, le titre et le chapeau disent ce qu'il montre, et le lire (« Le quartier bien souvent le plus souvent… », puis des boutons qui ne font rien) dérouterait. Le commentaire de `construire.mjs` le dit désormais explicitement.
4. *Faux* : le dessin est lu tel quel dans le fichier de référence (`const DESSIN = lire(new URL('../../design/picto/amend-ink.svg', ICI))`, `construire.mjs`), qui porte lui-même `stroke="currentColor"` sur la nervure de la plume, exactement comme le composant `Picto.jsx` de l'application.

## Arbitrage de Sylvain

(À compléter.)
