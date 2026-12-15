# Audit partiel avant fusion (2026-12-15)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 660327 signes envoyés, 2596 reçus (et 14384 de réflexion) ; réflexion `low` ; 81 s ; arrêt : stop
- Diff audité : `v2/` de `4cb86d3` à `3643ba0` (7 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce lot ajoute le compte de la sélection au compteur de signes : découpe bornée dans `textesDuDocument`, écoute de la sélection dans l'éditeur, affichage et catalogues. Le découpage par positions ProseMirror me paraît correct dans les cas courants (test unitaire et test de pile couvrent l'essentiel). Je relève surtout des incertitudes de couverture (chaînes vides, suggestions dans la sélection) et une petite incohérence transitoire entre total et sélection pendant la frappe. Rien de bloquant.
## Constats
1. **[question]**, grille 6/7, `v2/tests/unitaires/compteur-document.test.js:76` — Le test filtre les chaînes vides (`.filter((t) => t)`) avant de comparer, donc il ne vérifie pas ce que `compterTextes` reçoit réellement : un bloc visité par `nodesBetween` dont aucune partie n'est sélectionnée (sélection collée à une frontière de bloc) pousse `''` (`v2/adaptateurs/blocknote/export.js:213`), et l'effet dépend du comportement de `compterTextes` (séparateur entre éléments ?), non montré dans le diff. Proposer un test qui passe le résultat brut à `compterTextes` et vérifie le nombre, ou documenter que les chaînes vides sont sans effet.
2. **[mineur]**, grille 6, `v2/adaptateurs/blocknote/index.jsx:1002` — `signaler(false)` sur changement de sélection réutilise le `total` du dernier repos : pendant la frappe (avant `SIGNES_AU_REPOS`), la sélection est comptée sur le document déjà modifié mais le total affiché est l'ancien ; le couple « sélection / total » peut être brièvement incohérent. Se corrige tout seul au repos ; à signaler ou à accepter en note.
3. **[mineur]**, grille 7, `v2/tests/unitaires/compteur-document.test.js:54` — Le test de la sélection n'a pas de cas avec des suggestions (ajout suggéré dans la sélection, suppression suggérée chevauchant une borne) : le comportement sans bornes est testé plus haut, mais l'interaction « bornes + marques suggérées » (le nœud marqué `AJOUT_SUGGERE` est ignoré en entier, `v2/adaptateurs/blocknote/export.js:209`) ne l'est pas. Ajouter un cas au test existant.
4. **[question]**, grille 2, `v2/adaptateurs/blocknote/index.jsx:1015` — `editeur.onSelectionChange` et `editeur.prosemirrorState` sont utilisés sans que le diff montre leur import ou leur statut : ce sont des API publiques documentées de BlockNote, mais je ne peux pas vérifier ici que `onSelectionChange` existe dans la version épinglée. À confirmer par le contrat BlockNote.
## Points de grille sans remarque
1, 3, 5, 8, 10 (grilles 2, 4, 9 couvertes par les constats ci-dessus ; pas de défaut sur les couches, la sécurité, l'NFC ni les licences).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. **Faux** : `compter` (`v2/domaine/compteur.js:13`) additionne les textes un à un, sans séparateur ; une chaîne vide n'ajoute ni signe ni mot (`signesDe('')` vaut 0, et `''.trim()` ne compte aucun mot). Le filtre du test ne cache donc rien. Le test de la pile vérifie d'ailleurs le nombre affiché (« Sélection : 16 signes »).
2. **Faux** : le compteur montre la sélection *ou* le total, jamais les deux ; la sélection est comptée sur le document du moment, sans le total en cache. Il n'y a pas de couple affiché qui puisse se contredire.
3. **Juste en partie, sans changement** : la règle des ajouts proposés (un nœud marqué ajout suggéré ne compte pas) est la même avec ou sans bornes, et ce lot ne la change pas. Les bornes ne coupent que du texte compté. Je n'ajoute pas de cas.
4. **Faux** : `editeur.onSelectionChange` sert déjà dans le même fichier, pour la sélection envoyée à Margo (`surSelection`, `v2/adaptateurs/blocknote/index.jsx`, effet qui suit), et `prosemirrorState` pour le compte du menu « … » ; les deux sont des membres publics de l'éditeur de BlockNote 0.57.

## Arbitrage de Sylvain

(À compléter.)
