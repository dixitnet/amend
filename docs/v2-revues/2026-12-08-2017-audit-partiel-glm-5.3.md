# Audit partiel avant fusion (2026-12-08)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 611083 signes envoyés, 2927 reçus (et 11457 de réflexion) ; réflexion `low` ; 37 s ; arrêt : stop
- Diff audité : `v2/` de `04970a8` à `b6f5317` (4 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff implémente le rangement des fils de commentaires orphelins parmi les résolus (décision Sylvain, 08/12/2026), avec une présentation distincte de l'état réel, des tests unitaires et de pile. Le découpage respecte les couches (adaptateur + application, permis par la règle 5) et l'API publique de ProseMirror/BlockNote semble respectée. La logique de `rangerOrphelins` (relevé, connus, comparaison par clé) est soignée et bien testée. Restent des questions sur deux points d'API et un choix sémantique sur les marques orphelines de BlockNote, plus une remarque mineure sur la fragilité des tests de pile.

## Constats
1. **[question]** Grille 2 (API publique), `v2/tests/unitaires/commentaires-orphelins.test.js:43` — le test accède à `m.auth.canUnresolveThread` : `auth` est-il un membre public du `ThreadStore` de BlockNote, ou un détail interne que nous lisons hors de son API publique (règle 2) ? Si c'est interne, le test (et la garantie qu'il apporte) repose sur un membre privé ; proposer de vérifier la documentation de BlockNote et, le cas échéant, de tester le comportement via l'UI (le test de pile le fait déjà, `relecture.test.js:684`).
2. **[question]** Grille 6 (cas limite), `v2/adaptateurs/blocknote/commentaires.js:64` et `v2/tests/unitaires/commentaires-orphelins.test.js:77` — `filsAncres` compte comme ancrée toute marque `comment`, y compris celles portant `orphan: true` (le test l'assume explicitement). Si BlockNote laisse dans le texte une marque orpheline pour un fil dont le passage a disparu, ce fil ne sera jamais rangé parmi les résolus par notre logique, contredisant la décision du 08/12/2026. Confirmer que l'attribut `orphan` de BlockNote ne peut pas coexister avec la disparition du passage tel que nous la détectons ; sinon filtrer sur `!m.attrs.orphan`.
3. **[question]** Grille 6, `v2/adaptateurs/blocknote/commentaires.js:84` — `canUnresolveThread` lit `f.orphelin`, un champ que nous ajoutons dans la copie présentée (`presenter()`, ligne 211). Si BlockNote appelle ce rappel avec son propre objet de fil (issu de son cache interne) plutôt que celui rendu par `getThread`, `f.orphelin` sera `undefined` et « Rouvrir » redeviendrait possible sur un orphelin. Vérifier dans le code de BlockNote que les rappels d'autorisation reçoivent bien l'objet du magasin.
4. **[mineur]** Grille 7 (tests), `v2/contrats/pile/relecture.test.js:637`, `v2/contrats/pile/relecture.test.js:701`, `v2/contrats/pile/relecture.test.js:705` — le test de pile s'appuie sur des attentes fixes (`attendre(600)`, `1000`, `1500`) plutôt que sur des conditions observables, ce qui le rend fragile (échecs aléatoires sur machine lente) et, pour le rechargement, dépendant d'un délai arbitraire avant le relevé au repos. Proposer d'attendre un état observable (la carte dans « Résolus ») avec un délai maximal, comme le fait déjà `attendreCartes`.

## Points de grille sans remarque
1, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

(Pour chaque constat : *juste* et corrigé, *faux* avec la preuve, *hors sujet*, ou *question pour Sylvain*.)

1. **Faux.** `auth` fait partie de l'API publique de BlockNote : `readonly auth: ThreadStoreAuth`, déclaré dans `@blocknote/core/types/src/comments/threadstore/ThreadStore.d.ts`, et c'est par lui que l'interface demande « Rouvrir » (`Comment.tsx` : `threadStore.auth.canUnresolveThread(thread)`). Le test de pile vérifie en plus l'absence du bouton.
2. **Faux.** Une marque est portée par du texte : si le passage a disparu, sa marque aussi, quel que soit son attribut `orphan`. BlockNote ne pose `orphan: true` que sur des marques encore présentes, pour un fil résolu ou supprimé (`comments.js`, fonction de mise à jour des marques). Compter toute marque est voulu : un fil vraiment résolu dont le passage est là reste « ancré » sans effet (il est déjà résolu), et filtrer sur `orphan` créerait une boucle (un fil présenté résolu verrait sa marque passer `orphan: true`, puis ne serait plus jamais vu comme ancré, même après Ctrl+Z).
3. **Faux.** Les cartes reçoivent les fils du magasin : `useThreads` (BlockNote, `useThreads.ts`) prend la table que donne `getThreads()` puis celle passée aux abonnés, c'est-à-dire la table présentée (`this.vus`), où l'orphelin porte `orphelin: true`. Vérifié dans le navigateur par le test de pile (pas de « Rouvrir » sur la carte).
4. **Juste en partie, gardé.** Les pauses suivent la convention de la suite : la sélection de ProseMirror se synchronise de façon asynchrone après un double-clic (piège noté dans `CLAUDE.md`), et les essais voisins attendent de même. Les états observables (cartes dans « Ouverts » et « Résolus ») sont attendus par `attendreCartes`, avec un délai maximal. La pause avant le rechargement laisse la suppression partir vers le serveur ; le test est passé deux fois de suite.


## Arbitrage de Sylvain

(À compléter.)
