# Audit partiel avant fusion (2026-12-31)

- Auditeur : Mistral, modèle `mistral-5-flash` ; consommation : 219223 signes envoyés, 3758 reçus (et 82164 de réflexion) ; réflexion `low` ; 163 s ; arrêt : stop
- Diff audité : `v2/` de `b11c9ec` à `71a8272` (11 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Trois défauts certains : des classes interdites dans l’extension, un lint qui ouvre tout `prosemirror-view` au lieu des seules décorations, et un lockfile non actualisé.  
Les cas `format`/`attrs` et les nœuds non inline demandent une clarification, tandis que les tests ne vérifient pas tout le rendu annoncé.  
Le découpage design/technique de ce diff en lots reste également à confirmer.

## Constats
A1. **[important]**, point 1 — `v2/extensions/decision-visible/index.js:13`, `v2/extensions/decision-visible/index.js:14`, `v2/design/feuilles/editeur.css:180`  
L’extension pose les classes `amend-decision-reste` et `amend-decision-part`, alors que la règle 19 interdit aux extensions de poser des classes, même pour leur apparence. Proposer des attributs sémantiques `data-…` avec des sélecteurs d’attribut dans le design, ou faire réviser explicitement la règle si les décorations ne le permettent pas.

A2. **[important]**, point 1 — `v2/eslint.config.js:27`, `v2/tests/unitaires/frontieres.test.js:50`, `v2/tests/unitaires/frontieres.test.js:53`  
La liste blanche autorise tout le module `prosemirror-view` dans les extensions, alors que la règle 1 ne l’autorise que « pour les décorations seulement » ; `EditorView` ou une autre API du module passe donc désormais le lint. Restreindre les imports nommés aux décorations et rétablir un test refusant `EditorView`.

A3. **[important]**, point 6 — `v2/package.json:38`, `v2/contrats/statiques/une-seule-copie-prosemirror.test.js:21`  
La dépendance directe `prosemirror-view` est ajoutée sans modification de `v2/package-lock.json` dans le diff ; en l’état, `npm ci` peut refuser l’installation pour désynchronisation entre manifeste et verrou. Actualiser et committer le lockfile, puis vérifier que la version retenue satisfait toujours le contrat d’unicité.

A4. **[question]**, point 6 — `v2/extensions/decision-visible/index.js:22`, `v2/extensions/decision-visible/index.js:43`, `v2/tests/unitaires/decision-visible.test.js:38`  
Pour un nœud non inline portant `format` ou `attrs`, `devenir(..., 'accepter')` rend `RESTE`, mais la branche non inline ne traite que `PART` : sans marque sur ses descendants, aucune décoration n’est produite. Si BlockNote pose ces marques sur des blocs, l’aperçu accepté y est absent ; le vérifier sur un éditeur réel et ajouter ce cas au contrat.

A5. **[question]**, point 6 — `v2/extensions/decision-visible/index.js:21`, `v2/adr/0008-design.md:66`, `v2/tests/unitaires/decision-visible.test.js:48`  
Le refus d’un `format` ou d’un `attrs` ne montre volontairement aucun résultat, et le test fige cette exception, alors que l’ADR annonce le résultat immédiat d’une correction acceptée ou refusée sans la mentionner. Faire arbitrer Sylvain : documenter ce renoncement ou revoir le comportement.

A6. **[mineur]**, point 7 — `v2/tests/unitaires/decision-visible.test.js:45`, `v2/tests/unitaires/decision-visible.test.js:47`, `v2/contrats/pile/telephone.test.js:693`  
Le test unitaire annonce que « la marque s’efface », mais vérifie seulement qu’une décoration `reste` est renvoyée ; le test de pile ne contrôle ensuite que `backgroundColor`, pas la disparition du trait ou du barré. Renommer le test ou ajouter des assertions sur `borderBottom` et `textDecoration` dans l’éditeur réel.

A7. **[question]**, point 1 — `v2/adaptateurs/blocknote/index.jsx:624`, `v2/application/client/decisions.js:70`, `v2/design/feuilles/editeur.css:177`  
Si ce diff correspond à un seul lot, il mêle extension, application et design, contrairement aux règles 5 et 20 qui imposent des lots de design et de technique séparés. Confirmer qu’il agrège plusieurs lots déjà distincts, sinon redécouper le changement.

## Points de grille sans remarque
2, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- A1 : citations valides
- A2 : citations valides
- A3 : citations valides
- A4 : citations valides
- A5 : citations valides
- A6 : citations valides
- A7 : citations valides

## Réponse de Claude

- A1. *Juste*, corrigé : l'extension pose un attribut `data-amend-decision` (`reste` ou `part`), et la feuille du design s'y accroche.
- A2. *Juste*, corrigé : le lint ne laisse passer que `Decoration` et `DecorationSet`, en import statique ; `EditorView` et l'import dynamique sont refusés, et l'essai le vérifie.
- A3. *Faux* : `v2/package-lock.json` est modifié dans le même commit ; l'outil d'audit l'écarte de ce qu'il envoie. Le contrat d'unicité, qui lit ce fichier, passe.
- A4. *Faux* : la liste des corrections ne relève les mises en forme que sur du texte, et les textes de notes modifiés que sur l'appel de note, qui est dans la ligne. Aucune carte ne porte sur un bloc marqué ainsi, donc aucune décision à montrer.
- A5. *Juste*, l'exception est notée dans l'ADR 0008. Elle figurait déjà dans le journal et a été dite à Sylvain.
- A6. *Juste*, corrigé : l'essai de la pile vérifie aussi la disparition du trait.
- A7. Le diff réunit deux commits, un de design et un technique, comme le demande la règle 20. Les corrections de cet audit renomment l'accroche entre les deux couches : elles tiennent dans un commit commun.

## Arbitrage de Sylvain

(À compléter.)
