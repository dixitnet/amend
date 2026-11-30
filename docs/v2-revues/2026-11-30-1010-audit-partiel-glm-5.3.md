# Audit partiel avant fusion (2026-11-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 522869 signes envoyés, 2523 reçus (et 5512 de réflexion) ; réflexion `low` ; 30 s ; arrêt : stop
- Diff audité : `v2/` de `2070220` à `f5c2d91` (7 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff rend noirs les filets des tableaux et retire la justification des cellules, dans le gabarit Typst (domaine), dans l'adaptateur d'export BlockNote (par remplacement regex du Typst produit) et dans les cinq livres de référence. Le changement côté domaine et tests est cohérent et tracé (décision Sylvain 30/11/2026). Les points faibles sont concentrés dans le remplacement regex de l'adaptateur : fragilité du motif, couverture test incertaine, et niveau de la solution (configuration de la fondation plutôt que retouche de sa sortie).

## Constats
1. **[question]** Grille 3 (redondance avec l'amont) et grille 6 — `v2/adaptateurs/blocknote/export.js:374`. Le remplacement `(\bstroke: [^,)]*?)\s*\+\s*luma\(\d+\)` retouche par regex le Typst produit par l'exporteur de BlockNote. La règle 6 (ordre de préférence) demande de vérifier d'abord si l'exporteur offre une option publique pour la couleur des filets de tableau ; si c'est le cas, ce contournement est au mauvais niveau. Proposer de vérifier l'API de l'exporteur (et la veille amont) avant de garder cette regex.
2. **[question]** Grille 6 (cas limite) — `v2/adaptateurs/blocknote/export.js:374`. Le motif ne reconnaît que `… + luma(entiier)` : un `stroke: luma(200)` sans épaisseur, un `luma(200, 50%)` ou une autre fonction de couleur (`rgb(...)`) laisserait un filet gris. Vérifier ce que l'exporteur de BlockNote émet réellement pour tous les cas (bordures par côté, tableaux imbriqués) et élargir ou justifier le motif.
3. **[important]** Grille 7 (tests) — `v2/adaptateurs/blocknote/export.js:374`. Le nouveau comportement de l'adaptateur (remplacement des filets) n'est couvert par aucun test visible dans le diff : les livres de référence (`v2/tests/donnees/livre-de-reference/a4.typ:95`, etc.) testent le gabarit, pas la sortie de l'adaptateur. Un contrat devrait vérifier qu'un tableau exporté par BlockNote produit bien `amend-filet` et plus aucun `luma(`.
4. **[mineur]** Grille 8 (remplacements parasites) — `v2/adaptateurs/blocknote/export.js:374`. La regex s'applique à toute la sortie Typst d'un bloc : si le texte d'un document (par exemple dans un bloc de code ou un extrait copié) contient littéralement `stroke: … + luma(…)`, il serait modifié à l'insu de l'auteur. Vérifier que l'exporteur échappe le contenu des blocs de code, sinon restreindre le remplacement à la portée des tableaux.

## Points de grille sans remarque
1 (couches), 2 (API publique), 4 (simplicité), 5 (sécurité et droits), 9 (traductions), 10 (licences).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. **Vérifié : pas d'option.** L'exporteur Typst de BlockNote écrit le filet en dur (« stroke: 0.5pt + luma(200) », `@blocknote/xl-typst-exporter`, la seule forme qu'il émet) ; ses options ne portent que sur les polices et les couleurs du texte. Reprendre le tableau entier chez nous serait plus lourd que remplacer cette couleur. Le contournement est noté dans le commentaire du code.
2. **Vérifié.** L'exporteur n'émet qu'une forme, sur une ligne à part, pour tous les tableaux (pas de filet par côté, pas de tableau imbriqué dans BlockNote). Si une montée de version la change, le test de l'adaptateur (point 3) et le livre de référence échouent.
3. **Juste en partie, test ajouté.** Le livre de référence est bien la sortie de l'adaptateur (`versTypst` sur un livre de BlockNote, comparé au signe près) ; il couvrait déjà le changement. Un test unitaire de l'adaptateur le dit maintenant explicitement : filets à `amend-filet`, plus de gris.
4. **Juste, corrigé.** Le remplacement ne vise plus que la ligne des filets d'un bloc tableau, en tête de ligne ; un texte de cellule qui l'imite reste dans sa chaîne, intact (le test le vérifie, et échouait avec la première version).

## Arbitrage de Sylvain

(À compléter.)
