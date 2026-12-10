# Audit partiel avant fusion (2026-12-10)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 624966 signes envoyés, 2529 reçus (et 8755 de réflexion) ; réflexion `low` ; 171 s ; arrêt : stop
- Diff audité : `v2/` de `ba737f6` à `5de2786` (7 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff corrige la détection des pages blanches avant une belle page : au lieu de trois conditions indépendantes sur les marques `amend-fin` / `amend-debut`, le gabarit apparie chaque fin avec chaque début (`zip`). Un test de non-régression couvre le cas du chapitre de deux pages, et les cinq livres de référence de test sont régénérés. Le changement est circonscrit au domaine et aux tests, conforme aux couches. Le point sensible est la validité de l'appariement par index entre deux listes de marques dont rien ne garantit ici l'alignement.

## Constats
1. **[question]**, grille 6, `v2/domaine/miseEnPageLignes.js:281` — L'appariement `query(<amend-fin>).zip(query(<amend-debut>))` suppose que les deux listes ont même longueur et même ordre (le commentaire l'affirme : « chaque titre qui ouvre une page pose les deux marques, dans l'ordre »). Rien dans ce fichier ne le garantit : si le premier titre du document pose un `debut` sans `fin` (pas de chapitre précédent), ou si un titre n'ouvre pas en belle page et ne pose qu'une des deux marques, `zip` tronque sur la liste courte et décale tous les couples — une page blanche réelle pourrait alors recevoir un folio, ou une page de texte passer pour blanche, silencieusement. Je propose de vérifier dans le gabarit que chaque titre ouvrant pose bien exactement une marque de chaque sorte (ou d'apparier par proximité : `d.page - f.page == 2` avec `f` le plus proche avant `d`), et d'ajouter un test avec un titre en toute première page.
2. **[mineur]**, grille 7, `v2/contrats/statiques/grille-en-lignes.test.js:560` — Le nouveau test couvre le chapitre de deux pages (folio conservé) et la page blanche avant « Trois », mais pas le cas limite qui mettrait en échec l'appariement par index décrit au constat 1 (titre en ouverture du document, chapitres consécutifs sans page blanche entre eux). Un tel test protégerait la correction contre une future refonte du placement des marques.
3. **[mineur]**, grille 6, `v2/domaine/miseEnPageLignes.js:282` — L'ancienne clause `not query(<amend-debut>).any(d => d.location().page() == p)` disparaît sans être remplacée par un équivalent. Avec des listes bien alignées elle est redondante (un `debut` sur `p` ne peut pas être le `d` du couple de `p`), mais elle protégeait aussi contre les désalignements ; sa suppression rend la correction entièrement dépendante de l'hypothèse du constat 1. À traiter avec ce dernier, pas séparément.

## Points de grille sans remarque
1, 2, 3, 4 (hors le test ci-dessus), 5, 8, 9, 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. *Faux.* Les deux marques ne sont posées qu'à un seul endroit du gabarit, `titreMesure` (`miseEnPageLignes.js`, lignes 253 à 255) : `{[#metadata(none) <amend-fin>]; pagebreak(…); [#metadata(none) <amend-debut>]; …}`, toujours ensemble et dans cet ordre, pour chaque titre qui ouvre une page (page ou belle page), y compris le premier du document ; un titre qui continue dans le fil n'en pose aucune. Aucun autre fichier (adaptateurs compris) ne les écrit. Les deux listes ont donc même longueur et même ordre par construction.
2. *Faux.* Le nouveau test couvre déjà ces cas : il commence par un titre en toute première page (« Un ») et enchaîne deux chapitres sans page blanche entre eux (« Un » sur deux pages, « Deux » en page 3), puis un avec (« Trois » après la page 4 laissée blanche).
3. *Faux*, pour la même raison que le 1 : avec des listes appariées par construction, la clause retirée était redondante.

## Arbitrage de Sylvain

(À compléter.)
