# Audit partiel avant fusion (2026-12-06)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 618769 signes envoyés, 2468 reçus (et 8539 de réflexion) ; réflexion `low` ; 15 s ; arrêt : stop
- Diff audité : `v2/` de `c871b4e` à `d3f448d` (8 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot fait passer les tableaux Typst d'un « entier ou coupé » à « toujours coupable », avec recalage sur la grille, et ajoute la césure dans les cellules selon le réglage du modèle. Les tests unitaires et de contrat sont mis à jour en conséquence, ainsi que les cinq gabarits de référence. L'ensemble est cohérent et couvert ; je relève surtout un commentaire devenu faux, une sortie peut-être morte, et une affirmation de test que je n'ai pas pu vérifier entièrement.
## Constats
1. **[mineur]**, grille 4 (simplicité, code mort), `v2/domaine/miseEnPageLignes.js:340` — Le commentaire décrivant `amend-entier` dit encore « Un bloc : une ligne de blanc comprise, le complément réparti autour », mais depuis ce lot plus aucun appelant n'utilise `blanc: 1` (l'image passe `blanc: 0`, le tableau n'appelle plus `amend-entier`) : le paramètre `blanc` et sa valeur par défaut sont morts, et le commentaire décrit un cas qui n'existe plus. Proposer de mettre le commentaire à jour et de retirer le paramètre (ou le garder seulement si un appel manquant m'échappe).
2. **[question]**, grille 4, `v2/domaine/miseEnPageLignes.js:200` — `hauteurTexte` n'est plus déstructuré ici et le test unitaire qui s'en servait est retiré (`v2/tests/unitaires/miseEnPageLignes.test.js:176`). Je ne vois plus d'usage dans ce diff ; si rien d'autre ne le consomme, la sortie `hauteurTexte` de `grilleEnLignes` est du code mort. À vérifier dans le reste du dépôt avant retrait.
3. **[question]**, grille 7 (test qui ne vérifie pas ce qu'il annonce), `v2/contrats/statiques/grille-en-lignes.test.js:278` — Le commentaire réécrit affirme que le tableau court « n'est pas coupé », et les marqueurs `<court-debut>`/`<court-fin>` existent (ligne 279), mais la partie visible du `controle` (lignes 281-283 et suivantes, hors diff) ne montre pas d'assertion « même page » pour ces marqueurs. Si le contrôle ne l'asserte pas, le commentaire promet plus que le test ne vérifie ; sinon, rien à faire.
4. **[mineur]**, grille 7, `v2/tests/unitaires/miseEnPageLignes.test.js:178` — `assert.doesNotMatch(g, /amend-entier\(corps\)/)` passe seulement parce que la définition s'écrit `amend-entier(corps, blanc…)` (virgule) ; l'intention (« le tableau n'est plus enveloppé par amend-entier ») serait plus lisible en cherchant `amend-entier(it)` ou l'absence de `layout(size =>` dans `amend-tableau`. Cosmétique, à la discrétion de Claude.
## Points de grille sans remarque
1, 2, 3, 5, 6, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

(Pour chaque constat : *juste* et corrigé, *faux* avec la preuve, *hors sujet*, ou *question pour Sylvain*.)

1. *Juste, corrigé.* `amend-entier` ne sert plus qu'aux images : ses paramètres `blanc` et `haut` sont retirés, son commentaire refait, le contrat de la grille l'appelle sans eux.
2. *Faux.* `hauteurTexte` reste une sortie de `grilleEnLignes`, lue par le test unitaire de la grille (`assert.equal(g.hauteurTexte, 462)`) et utilisée dans la fonction pour la marge de pied ; seul le gabarit n'en a plus besoin.
3. *Faux.* L'assertion existe, dans le contrôle du même test : `query(<court-debut>)…page() == query(<court-fin>)…page()`, message « un tableau court est coupé ».
4. *Juste, corrigé.* Le test dit maintenant que `amend-tableau` ne mesure plus (`doesNotMatch /amend-tableau\(corps\) = layout/`).


## Arbitrage de Sylvain

(À compléter.)
