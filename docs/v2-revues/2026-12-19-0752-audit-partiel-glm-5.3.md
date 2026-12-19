# Audit partiel avant fusion (2026-12-19)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 668983 signes envoyés, 2474 reçus (et 6378 de réflexion) ; réflexion `low` ; 12 s ; arrêt : stop
- Diff audité : `v2/` de `02ee002` à `dfc02bc` (5 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot est petit et cohérent : les styles Titre, Sous-titre et Légende d'un Word deviennent nos blocs via le `styleMap` de mammoth, et l'extension des titres relit le marqueur `data-amend-bloc` au collage et à l'import. Le respect des couches et de l'API publique est bon, les tests couvrent le changement aux deux niveaux (unitaire et pile). Je relève surtout des points de robustesse mineurs sur la conversion des classes et une question sur `runsBefore`.

## Constats
1. **[mineur]** Grille 4 (simplicité), `v2/adaptateurs/word/index.js:67` — la vérification `if (bloc in BLOCS_DU_WORD)` est toujours vraie : le sélecteur `p[class^="amend-bloc-"]` (ligne 64) ne peut produire que des noms issus de `BLOCS_DU_WORD`, puisque la classe est posée par notre propre `styleMap`. C'est un garde-fou mort. Proposer de le retirer, ou de garder le sélecteur seul et poser l'attribut sans condition.
2. **[mineur]** Grille 6 (correction, cas limite), `v2/adaptateurs/word/index.js:65` — `p.className.slice(PREFIXE.length)` suppose que la classe générée est la seule et commence exactement au début. Si mammoth venait à combiner plusieurs classes sur le même paragraphe (plusieurs règles du `styleMap` appariées, ou une classe ajoutée par une autre source), `className` vaudrait « amend-bloc-titre autre » et le nom de bloc serait faux. Proposer `p.classList` et la recherche de la classe qui commence par le préfixe, ou un test du cas.
3. **[question]** Grille 2 (API publique), `v2/extensions/titres/index.js:32` — `runsBefore: ['paragraph']` : je ne peux pas vérifier dans ce dossier que `runsBefore` est un membre public documenté de `BlockConfig` de BlockNote (la règle 2 n'admet que l'API publique). Si c'est bien un point d'extension public (il semble exister pour ordonner l'analyse des blocs), le constat se lève ; sinon, c'est une dépendance à un membre non public à remplacer.
4. **[mineur]** Grille 7 (tests), `v2/tests/unitaires/importation.test.js:175` — `assert.doesNotMatch(html, /class=/)` vérifie « aucune classe ne reste » sur tout le HTML, mais la boucle de `notesEnLigne` ne retire que les classes des `p` marqués ; l'assertion passerait donc aussi pour des classes que notre code ne connaît pas, sans dire laquelle. C'est acceptable comme garde-fou, mais un échec serait difficile à diagnostiquer ; proposer de n'assertionner que l'absence de `amend-bloc-` et la présence des trois `data-amend-bloc`.

## Points de grille sans remarque
1, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

- **1 et 2 — justes**, corrigés ensemble : la classe est cherchée dans `classList` (celle qui commence par le préfixe), l'attribut est posé sans condition morte.
- **3 — faux** : `runsBefore` est un membre public de la configuration d'un bloc de BlockNote 0.57, déclaré et documenté dans ses types (`@blocknote/core`, `schema/blocks/types.d.ts` : « The blocks that this block should run before. This is used to determine the order in which blocks are parsed »), à côté de `parse`.
- **4 — juste**, corrigé : le test vérifie l'absence de la classe `amend-bloc-` et la présence des trois `data-amend-bloc`.

## Arbitrage de Sylvain

(À compléter.)
