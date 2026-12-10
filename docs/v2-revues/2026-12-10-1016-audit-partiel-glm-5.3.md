# Audit partiel avant fusion (2026-12-10)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 660076 signes envoyés, 2531 reçus (et 12865 de réflexion) ; réflexion `low` ; 393 s ; arrêt : stop
- Diff audité : `v2/` de `f7d5799` à `3594e3e` (11 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot porte sur deux décisions de Sylvain du 10/12/2026 (« A » pages blanches, « B » retours à la ligne dans les titres), implémentées dans l'adaptateur d'export et le gabarit du domaine, avec contrats et livres de référence mis à jour. Le découpage respecte les couches (adaptateur BlockNote, domaine sans fondation, tests) et les décisions sont citées dans le code. Les constats portent sur des cas limites de la fonction `titre()` et une fragilité mineure de test ; rien de bloquant.
## Constats

1. **[question]**, grille 6 (cas limite), `v2/adaptateurs/blocknote/export.js:307` — Dans `titre()`, le contenu d'un lien est traité en supposant que chaque enfant a une propriété `text` (`t.text.replace(...)`) ; un enfant de lien sans `text` produirait la chaîne `"undefined"` dans l'export. Je n'ai pas pu vérifier si BlockNote autorise un contenu de lien non textuel ; à confirmer, sinon garder le traitement mais ignorer les nœuds sans `text`.

2. **[mineur]**, grille 6 (cas limite), `v2/adaptateurs/blocknote/export.js:313-315` — Si une ligne de titre ne contient que des espaces, le `trimStart`/`trimEnd` la vide et le filtre la retire : la ligne exportée est vide, et un titre entièrement blanc donne `#heading(level: n)[]`. Proposer de sauter les lignes vides après rognage (ou d'ignorer un titre sans texte utile), avec un petit test.

3. **[mineur]**, grille 6 (cas limite), `v2/adaptateurs/blocknote/export.js:313-314` — Le rognage ne s'applique qu'aux nœuds de type `text` en début et fin de ligne ; une ligne commençant ou finissant par un lien (ou un autre contenu en ligne) garde ses espaces parasites aux bornes. Étendre le rognage au premier/dernier nœud quel qu'il soit, ou l'assumer en le notant.

4. **[mineur]**, grille 7 (tests), `v2/contrats/statiques/grille-en-lignes.test.js:598` — `const [table, , chapitre] = x.split('\f')` suppose un nombre exact de pages ; si la pagination bouge, `chapitre` vaut `undefined` et l'échec (`assert.match(undefined, …)`) ne dit pas ce qui a cassé. Extraire les pages comme dans le test voisin (ligne 545) avec un message explicite.

5. **[question]**, grille 6, `v2/domaine/miseEnPageLignes.js:415` — `amend-coupure` pose une espace avant le `linebreak()` ; dans le titre composé, cela laisse une espace en fin de ligne coupée. Le test `pdftotext` (ligne 601) passe, donc l'effet est probablement nul à la composition, mais je n'en suis pas sûr pour un titre centré ou justifié ; à vérifier sur le PDF.

## Points de grille sans remarque
1, 2, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. *Faux.* Le contenu d'un lien de BlockNote n'est fait que de textes stylés (`StyledText`, type `link` : `content: StyledText[]`) ; un enfant sans `text` n'existe pas dans le schéma. Rien à changer.
2. *Hors sujet.* Un titre fait seulement d'espaces s'exportait déjà en `#heading(level: n)[…]` presque vide avant ce lot (et un titre vide en `[]`, comme le fait BlockNote) : le lot ne change pas ce cas. Une ligne vide entre deux retours à la ligne donne deux coupures, comme la personne l'a écrit.
3. *Juste, assumé.* Un titre qui commence ou finit par un lien garde l'espace écrite dans le lien : cas rare, le rognage couvre le texte ordinaire, qui est le cas du PDF vérifié. Noté, pas de code de plus.
4. *Juste et corrigé.* Le test vérifie d'abord qu'il y a au moins trois pages et affiche les pages sinon.
5. *Faux, vérifié.* Compilé deux fois, un titre 1 centré avec `amend-coupure` puis avec un simple `linebreak()` : « Nîmes, » et « quartier » ont exactement les mêmes positions (`pdftotext -bbox` : 183,217–224,713 et 173,452–231,902 dans les deux cas). Typst retire l'espace en fin de ligne ; la coupure ne décale rien.

## Arbitrage de Sylvain

(À compléter.)
