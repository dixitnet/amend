# Audit partiel avant fusion (2026-12-09)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 665030 signes envoyés, 3154 reçus (et 9307 de réflexion) ; réflexion `low` ; 22 s ; arrêt : stop
- Diff audité : `v2/` de `f4db553` à `1342e2f` (19 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce lot rétablit la liste à cocher de BlockNote (renoncement n° 8 levé le 09/12/2026) : schéma, export Typst avec case dessinée, réglages de design, garde en mode Corriger et tests. L'ensemble respecte le graphe des couches (le domaine reçoit `cases` en données simples, comme `surlignage`), l'API publique de BlockNote et la règle des traductions. Les constats portent surtout sur des chemins de repli et des cas non couverts par les tests.

## Constats
1. **[mineur]** Grille 4 (simplicité), `v2/domaine/miseEnPageLignes.js:41` — Le repli `sym.ballot` quand `cases` est absent n'a aucun appelant en production : `exports.js:60` passe toujours `CASES_DU_LIVRE`, et le PDF se compose dans le navigateur. C'est une option « au cas où », testée pour elle-même (`grille-en-lignes.test.js:544`). Proposer de la retirer (et de ne tester que le cas réel), ou de documenter l'appelant qui la justifie.
2. **[question]** Grille 7 (tests), `v2/contrats/statiques/livre-de-reference.test.js:77-78` — Deux blocs de plus dans `LIVRE` peuvent changer la pagination ; le diff met à jour les `.typ` de référence mais pas les `.json` (pages, dimensions). Le test compare-t-il au `.json` régénéré (`MAJ_REFERENCE=1`) ? À vérifier, sinon le contrat échouera ou validera une référence périmée.
3. **[question]** Grille 6 (correction), `v2/adaptateurs/blocknote/export.js:336` — Les enfants d'une ligne à cocher peuvent être d'autres lignes à cocher (imbrication native de BlockNote) ; la récursivité produirait alors un `#list` dans le contenu d'un `#list`, et le test ne couvre que des enfants paragraphes (`grille-en-lignes.test.js:531`). Vérifier l'alignement et le rendu d'une liste imbriquée, ou l'empêcher/documenter.
4. **[mineur]** Grille 7 (tests), `v2/contrats/pile/editeur.test.js:782` — L'assertion « en Corriger, la case ne bouge pas » repose sur `attendre(800)` : une attente fixe, fragile (lenteur de machine) et sans garantie (rien ne prouve que 800 ms suffisent toujours). Proposer une attente sur une condition (absence de changement après un événement déterminé) ou un délai plus défensif assumé.
5. **[question]** Grille 6 (correction), `v2/adaptateurs/blocknote/index.jsx:785-788` — Le garde-fou n'intercepte que l'événement `click` : la touche Espace sur une case cochée au clavier émet normalement un `click`, donc elle serait couverte, mais ce n'est pas testé, et un autre chemin (script, accessibility API) passerait. Le droit reste protégé côté serveur (le correcteur ne peut pas écrire la base), donc c'est cosmétique — confirmer que le clavier est bien arrêté, ou l'ajouter au test.
6. **[question]** Grille 1 (couches), `v2/design/reglagesLivre.js:1019`, `v2/domaine/miseEnPageLignes.js:40`, `v2/application/client/exports.js:60` — Le lot touche adaptateurs, application, design, domaine et contrats, ce que la règle 5 veut éviter ; le précédent du surlignage (26/11/2026) a suivi le même tracé et les valeurs sont bien des décisions notées dans l'ADR 0008. Si ce tracé est le modèle admis pour « un bloc de plus », une note dans les règles éviterait de le redire à chaque audit.

## Points de grille sans remarque
2, 3, 5, 8, 9, 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides

## Réponse de Claude

1. *Faux*, gardé. Le repli n'est pas « au cas où » : `gabaritTypst` est appelé sans `cases` par de nombreux contrats (grille, modèles) et doit toujours produire une source qui compile si une liste à cocher arrive ; c'est le même principe que `surlignage` (couleur absente → surlignage par défaut). Le repli tient en une ligne et utilise les signes de Typst.
2. *Faux*. Les `.json` n'ont pas changé parce que le nombre de pages et le format n'ont pas changé : le contrat les compare bien (`livre-de-reference.test.js:144`), régénérés avec `MAJ_REFERENCE=1`, et il passe.
3. *Juste*, et la vérification a trouvé un vrai défaut : une case dans une liste imbriquée faisait sortir la suite de la grille des lignes (la boîte descendait sous la ligne de base et grandissait l'interligne). Corrigé dans le domaine : la case est posée par `place` dans une boîte sans hauteur, même dessin, même position (rendu vérifié sur le livre de référence) ; le contrat de la grille couvre maintenant une ligne à cocher imbriquée.
4. *Juste en partie*, gardé. C'est une assertion d'absence : il faut un délai ; 800 ms est la valeur déjà employée ailleurs dans la pile, et la propagation positive juste avant (chez l'autre) se fait bien plus vite. Pas de changement.
5. *Juste*, ajouté au test : la touche Espace sur la case en « Corriger » ne la change pas. Le droit reste tenu par le serveur, comme le dit l'avis.
6. *Question pour Sylvain*, déjà tranchée : un lot de mise en page peut toucher domaine, application et design, avec un commit par couche (Sylvain, 06/12/2026). Pas de note de plus.

## Arbitrage de Sylvain

(À compléter.)
