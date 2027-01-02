# Audit partiel avant fusion (2027-01-02)

- Auditeur : Mistral, modèle `mistral-5-flash` ; consommation : 214190 signes envoyés, 3313 reçus (et 56622 de réflexion) ; réflexion `low` ; 104 s ; arrêt : stop
- Diff audité : `v2/` de `1fe50f5` à `1ecf683` (10 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot respecte globalement le graphe des couches, les catalogues de traduction et l’absence de nouvelle dépendance.  
La numérotation CSS comporte un cas de suppression en tableau qui fausse les compteurs, tandis que le test principal ne contrôle pas les valeurs affichées.  
Des retraits non arbitrés, les imbrications profondes et plusieurs assertions fragiles complètent les réserves.

## Constats
1. **A1 — [important] Point 6, correction** — `v2/design/feuilles/editeur.css:168`, `v2/design/feuilles/editeur.css:202`  
   Pour une cellule `td > p` autre que la première, proposée à la suppression, le sélecteur d’incrément est plus spécifique que celui qui pose `counter-increment: none` : la cellule invisible continue donc d’avancer le compteur et décale les numéros suivants. Aligner les spécificités et ajouter un cas de suppression portant sur une cellule ou un tableau.

2. **A2 — [important] Point 7, tests** — `v2/contrats/pile/numeros.test.js:33`, `v2/contrats/pile/numeros.test.js:42`, `v2/contrats/pile/numeros.test.js:54`  
   `numerotes` ne lit aucune valeur de compteur : il compare seulement les textes des éléments dont le pseudo-élément incrémente de un. Un mauvais `counter-reset`, un contenu affiché au mauvais endroit ou une position erronée peuvent donc passer malgré le titre « ceux de Margo » ; ajouter une vérification du rendu des valeurs, par capture de référence ou instrumentation adaptée.

3. **A3 — [important] Point 1, couches/design** — `v2/design/feuilles/editeur.css:155`, `v2/design/feuilles/editeur.css:159`, `v2/adr/0008-design.md:300`  
   La feuille introduit notamment des retraits de 24 px par niveau, sans que ces valeurs figurent dans la décision `css.editeur.numeros`. Les soumettre à Sylvain et compléter l’ADR, ou réutiliser les variables de BlockNote si elles fournissent déjà ces mesures.

4. **A4 — [mineur] Point 6, correction** — `v2/design/feuilles/editeur.css:158`, `v2/design/feuilles/editeur.css:164`  
   Le retrait n’est calculé que jusqu’à quatre groupes imbriqués ; au-delà, `--amend-retrait` est simplement hérité et le numéro ne suit plus l’indentation du bloc. Prévoir une règle récursive relative au niveau parent, ou gérer explicitement une limite, avec un test plus profond.

5. **A5 — [mineur] Point 7, tests** — `v2/contrats/pile/numeros.test.js:87`  
   `avant.includes('')` ne prouve pas que la ligne vide est comptée : les autres cellules vides du tableau inséré produisent également des chaînes vides. Vérifier la position de cette ligne dans la séquence attendue, dans un cas isolé de la table.

6. **A6 — [mineur] Point 7, tests** — `v2/contrats/pile/numeros.test.js:75`, `v2/contrats/pile/numeros.test.js:76`  
   L’attente fixe de 700 ms après « /tableau » rend le test dépendant de la vitesse de la machine. Attendre l’ouverture du menu ou la visibilité de l’élément « tableau » avant d’appuyer sur Entrée.

7. **A7 — [mineur] Point 7, tests** — `v2/contrats/pile/numeros.test.js:106`, `v2/contrats/pile/numeros.test.js:110`  
   Le test annonçant que la poignée couvre le numéro vérifie seulement que son fond n’est pas transparent, sans contrôler le recouvrement géométrique ou visuel. Ajouter une vérification de position/rendering ou une capture de référence.

## Points de grille sans remarque
2, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides
- 7 : citations valides

## Réponse de Claude

1. **A1 — juste, corrigé.** Un tableau proposé à la suppression faisait encore avancer le compteur. Le cas est ajouté au test. Deux défauts voisins corrigés au passage : les cellules d'en-tête (`th`) et un second paragraphe dans la première cellule n'étaient pas comptés.
2. **A2 — juste en partie.** Le navigateur ne donne pas la valeur d'un compteur CSS, et le dépôt n'a pas de captures de référence. Le test compare la suite des blocs comptés à celle de Margo et vérifie désormais que le compte part de zéro ; les valeurs et la place ont été vues sur captures (Mac et iPad).
3. **A3 — juste, corrigé.** Ce sont les mesures de BlockNote, pas des valeurs nouvelles ; l'ADR et la feuille le disent.
4. **A4 — juste, laissé.** Au-delà de quatre niveaux de liste, le numéro reste exact mais se décale vers la droite. Cas rare, noté dans la feuille et l'ADR.
5. **A5 — juste, corrigé** : la suite attendue est vérifiée en entier, ligne vide comprise.
6. **A6 — juste, corrigé** : le test attend l'ouverture du menu.
7. **A7 — juste, laissé** : le recouvrement a été vu sur captures.

## Arbitrage de Sylvain

(À compléter.)
