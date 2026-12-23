# Audit partiel avant fusion (2026-12-23)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 718498 signes envoyés, 2449 reçus (et 3482 de réflexion) ; réflexion `low` ; 14 s ; arrêt : stop
- Diff audité : `v2/` de `9305487` à `96ec8ca` (8 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff corrige le recalage des images sur la grille Typst : l'ancien `amend-entier` (recalage + coupe) n'avait aucun effet car Typst retirait le blanc faible en tête de contenu d'un `figure` ; le recalage est désormais porté par le `figure` lui-même, la coupe restant sur l'image. Le changement est cohérent entre le gabarit du domaine, les cinq fichiers de référence et les tests, qui sont mis à jour en conséquence. Je ne relève aucun défaut de couche, de sécurité ou de traduction ; restent une incohérence mineure dans les données de test et deux questions sur la portée du `show figure`.

## Constats
1. **[mineur]** Grille 7 (tests), `v2/contrats/statiques/grille-en-lignes.test.js:59` — le bloc « image » du LIVRE de référence est posé en `#figure(rect(...))` nu, alors que le même fichier documente (lignes 152-154) que l'export de BlockNote écrit toujours l'image « dans un `figure`, dans un bloc qui règle son alignement ». Le test de la ligne 127 suit d'ailleurs aussi la forme nue (lignes 132-134). Proposer d'écrire ces trois occurrences sous la forme réellement produite par l'export (bloc d'alignement autour du `figure`), faute de quoi le contrat ne vérifie pas tout à fait ce qu'il annonce.
2. **[question]** Grille 6 (correction), `v2/domaine/miseEnPageLignes.js:410` — `#show figure: it => amend-recale(it)` s'applique à **tout** `figure` du document, pas seulement à ceux qui portent une image. Si l'export de BlockNote (ou une évolution future) met autre chose dans un `figure` (légende, tableau avec caption), ce contenu serait recalé à demi-ligne sans l'être ailleurs. Claude peut confirmer que l'export ne produit des `figure` que pour les images ; sinon, restreindre la règle.
3. **[question]** Grille 6, `v2/domaine/miseEnPageLignes.js:409-410` — l'image dans un `figure` reçoit maintenant les deux règles (`amend-coupe` par `show image`, `amend-recale` par `show figure`) : la coupe mesure l'image seule, le recalage mesure le `figure` complet. Si le `figure` de l'export porte un `alt` ou un alignement qui ajoute ne serait-ce qu'un point de hauteur, le seuil d'un quart de ligne (16/12/2026) s'applique à une hauteur différente de celle de l'image visible. Le test de la ligne 147 couvre le cas SVG pleine largeur ; un cas limite (image à un quart de ligne près, dans un `figure` avec alignement) confirmerait que le seuil joue sur la bonne mesure.

## Points de grille sans remarque
1, 2, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. *Juste en partie*, laissé tel quel : l'essai qui compte, celui de la coupe au quart de ligne (16/12), est écrit exactement comme l'export (bloc d'alignement, `figure`, `alt`), et l'ancien comportement y échoue (vérifié en compilant). Les deux autres essais posent un `figure` nu : le bloc d'alignement autour ne règle que `align` et n'ajoute aucune hauteur, il ne change donc pas ce qu'ils mesurent (la position sur la grille).
2. Confirmé : l'export de BlockNote (`xl-typst-exporter` 0.57.0) n'écrit `figure` que pour les images et pour la vignette d'un fichier sans aperçu (un rectangle de 3 cm), deux blocs visuels qu'on veut recaler de même ; les tableaux sont écrits nus (`#table`), et la légende n'est jamais exportée sur le bloc (`caption: ''`, `adaptateurs/blocknote/export.js`, décision du 16/11/2026). Une évolution de l'export se verrait dans les livres de référence.
3. *Faux* : un `figure` sans légende a la hauteur de son contenu (l'écart `gap` ne s'applique qu'avec une légende, et `alt` n'est pas rendu) : la coupe et le recalage mesurent la même hauteur. Le cas limite demandé est l'essai du 16/12 : une image à 2,2 lignes (coupée) et une à 2,3 lignes (gardée), dans un `figure` avec son bloc d'alignement, tombent sur 4 et 5 lignes comme attendu.

## Arbitrage de Sylvain

(À compléter.)
