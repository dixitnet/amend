# Audit partiel avant fusion (2026-12-06)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 595619 signes envoyés, 1892 reçus (et 2226 de réflexion) ; réflexion `low` ; 7 s ; arrêt : stop
- Diff audité : `v2/` de `699e3de` à `561bd1a` (2 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Diff très court : la déduction du nombre de lignes depuis la marge de pied dans `planDePage`, et un test de pile qui vérifie la place du numéro de page sous le texte. Rien de grave : pas de nouvelle dépendance, pas de texte en dur, pas de couche franchie. Les constats portent sur la cohérence interne du calcul, l'écart entre le commentaire et le message d'assertion du test, et la couverture du changement de `ficheModele.js`.

## Constats
1. **[question]** Grille 6 (correction) — `v2/application/client/ficheModele.js:368` : `lignes` est repris de `grille(modele).lignes` alors que les lignes 365-366 tirent `pas` et `corps` de `g` (a priori la grille déjà calculée plus haut). Si `g` est déjà le résultat de `grille(modele)`, l'appel redondant est inutile ; surtout, si `g` et `grille(modele)` pouvaient diverger (modifié entre-temps), on mélangerait deux sources. À vérifier : réutiliser `g.lignes` si `g` est la même grille, ou documenter pourquoi ce n'est pas possible.
2. **[mineur]** Grille 7 (tests) — `v2/contrats/pile/exports.test.js:166` vs `:174` : le commentaire dit « à une ligne blanche » sous le texte, mais le message d'assertion dit « sur la deuxième ligne sous le texte » ; l'un des deux est inexact (un écart d'une hauteur de `numero.height` correspond à une ligne blanche, la ligne du numéro étant la suivante). Harmoniser le libellé pour que le test dise ce qu'il vérifie.
3. **[question]** Grille 7 (tests) — `v2/application/client/ficheModele.js:368` : le changement fonctionnel de ce diff (le nombre de lignes déduit de la marge de pied dans `planDePage`) n'est couvert par aucun test visible ; le nouveau test de `exports.test.js` ne porte que sur la place du numéro de page. Si aucun autre test ne vérifie `lignes` dans le plan de page, ajouter une assertion (ou préciser où elle existe déjà).

## Points de grille sans remarque
1, 2, 3, 5, 8, 9, 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

(Pour chaque constat : *juste* et corrigé, *faux* avec la preuve, *hors sujet*, ou *question pour Sylvain*.)

1. *Faux.* `g` est `modele.grille`, les valeurs enregistrées du modèle (corps, interligne), pas la grille calculée ; depuis le 30/11 elle ne porte plus `lignes`, et c'est le défaut corrigé. `grille(modele)` est le calcul du domaine, déjà utilisé par le résumé de la fiche.
2. *Faux.* Les deux formules disent la même chose : une ligne blanche sous le texte, donc le numéro sur la deuxième ligne. Le test mesure un écart d'une ligne entre le bas du texte et le haut du numéro.
3. *Faux.* La place du numéro en bas se calcule à partir de `lignes` : le test échoue sans le correctif (numéro mesuré 41 lignes au-dessus du bas du texte), il passe avec.


## Arbitrage de Sylvain

(À compléter.)
