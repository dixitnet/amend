# Essai de la zone refusée autour d'une correction (04/12/2026)

Demande de Sylvain (04/12/2026, « Essai de 5 », puis « 4 pour vérifier », puis « Go ») : après le retrait de `correctif-245.js`, le garde-fou du mode Éditer (`v2/extensions/garde-suggestions`) refusait tout ajout du début d'une correction au signe qui suit sa fin. Peut-on réduire cette zone sans que la frappe soit absorbée par la correction (y-prosemirror#245) ?

## Comment Docs le fait

Docs (`suitenumerique/docs`) n'a pas de suggestions : rien à comparer.

## Montage

Pile locale, Chromium. Le cas 3 du garde-fou débranché le temps de l'essai (non commité). Paule (éditrice) écrit un paragraphe, Carla (correctrice) y pose une correction, Paule fait un geste à une position donnée ; un document neuf par geste. Le curseur est posé exactement, par une sélection dans la page (les flèches comptent le bord d'une correction pour un pas, ce qui avait faussé les positions de l'essai du 12/11/2026). On relève le texte principal et les suggestions tels que le serveur les a.

## 1. Une lettre à chaque position (41 documents)

| Correction de Carla                     | La lettre est absorbée                         | La lettre va dans le texte                                            |
| --------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------- |
| ajout au milieu (« donc »)              | du début à la fin de l'ajout, bornes comprises | avant l'ajout, et dès le signe qui suit sa fin                        |
| ajout en fin de paragraphe (« Ajout »)  | du début à la fin de l'ajout                   | avant l'ajout                                                         |
| ajout en début de paragraphe (« Hier ») | du début à la fin de l'ajout                   | dès le signe qui suit sa fin                                          |
| suppression (« nuit »)                  | jamais                                         | partout ; à l'intérieur du passage, elle le coupe en deux corrections |

La cause est structurelle : une lettre n'est absorbée que si l'un de ses deux voisins, dans Yjs, est un signe de l'ajout proposé.

## 2. Les autres gestes aux positions à libérer (38 documents)

Positions : un signe après la fin d'un ajout (au milieu et en début de paragraphe), bord gauche et bord droit d'une suppression, un signe après une suppression. Gestes : une lettre, un collage de texte brut, un collage en gras, un collage d'un lien, un mot tapé vite, une saisie composée (« ^ » puis « o », par les outils de Chromium).

Résultat, partout : dans le texte principal, la correction de Carla intacte, « ô » sans « ^ », aucune erreur dans la console.

## 3. Décision (Sylvain, 04/12/2026, « Go »)

Le garde-fou refuse un ajout : dans un ajout proposé, bornes comprises ; à l'intérieur d'un passage proposé à la suppression. Il laisse libres le signe qui suit un ajout et les deux bords d'une suppression.

## Limites

Un seul navigateur, un passage par geste et par position. Non mesurés : les ajouts qui ne sont ni frappe ni collage en ligne (note de bas de page), un remplacement (suppression et ajout accolés : la zone y est celle de l'ajout, plus l'intérieur de la suppression).
