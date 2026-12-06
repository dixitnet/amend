# Audit partiel avant fusion (2026-12-06)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 669443 signes envoyés, 2829 reçus (et 16935 de réflexion) ; réflexion `low` ; 36 s ; arrêt : stop
- Diff audité : `v2/` de `8d82c9a` à `e00a39d` (12 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce lot implémente les « exceptions de haut de page » du gabarit Typst (complément et demi-ligne déplacés sous un bloc premier de sa page, blanc avant gardé pour les titres qui ouvrent), l'absence de folio sur la page du titre du livre, et leur reflet dans l'aperçu de la fiche. Le cœur du changement est bien testé par mesures Typst réelles. Les réserves portent sur le découpage du lot (trois couches touchées), la trace de la décision de design dans l'ADR 0008, une possible divergence aperçu/PDF pour les briques, et un test qui ne vérifie qu'une moitié de ce qu'il annonce.

## Constats
1. **[mineur]** Grille 1 (règle 5 : un lot = une couche) — `v2/domaine/miseEnPageLignes.js:226`, `v2/application/client/ficheModele.js:298`, `v2/design/feuilles/apercu-modele.css:86`. Le même besoin touche le domaine (gabarit Typst), l'application (plan de l'aperçu) et le design (feuille et composant) : la règle 5 veut qu'un besoin qui oblige à toucher trois couches soit redécoupé (par exemple : le gabarit d'abord, l'aperçu dans un lot suivant). Proposer à Sylvain soit de valider l'écart, soit de découper les prochains lots de ce genre.
2. **[question]** Grille 1 (ADR 0008, règle 18) — `v2/design/feuilles/apercu-modele.css:85-89`. La nouvelle règle `.amend-apercu-bloc[data-titre][data-en-haut]` porte un commentaire de contexte mais pas de clé `/* réglage : css.… */`, et la table « Réglages décidés » de l'ADR 0008 ne paraît pas dans le diff pour la décision du 06/12/2026. Si le contrat statique exige une clé par règle, il faut l'ajouter (rattacher à `css.apercu.blocs` ou une nouvelle entrée) et noter la décision dans la table ; sinon, préciser pourquoi ce fichier y échappe.
3. **[question]** Grille 6 (correction) — `v2/application/client/ficheModele.js:298` et `v2/application/client/ficheModele.js:304`. Dans l'aperçu, `enHaut` vaut `ouvre || blocs.length === 0` et n'est posé que pour les titres (`mesure && enHaut`) ; or le gabarit Typst déplace aussi la demi-ligne des briques (citation, légende, bibliographie) en haut de page (couvert par `v2/contrats/statiques/grille-en-lignes.test.js:433`), et un titre non ouvrant peut être poussé en haut de page par remplissage. Si le plan de l'aperçu pagine, ces deux cas divergent du PDF. À vérifier : l'aperçu pagine-t-il, et la divergence briques est-elle acceptable comme approximation ?
4. **[mineur]** Grille 7 (test qui ne vérifie pas ce qu'il annonce) — `v2/contrats/pile/exports.test.js:197-200`. Le commentaire dit « son complément passe sous lui », mais le test ne vérifie que `paddingTop == '0px'` ; le déplacement effectif du complément vers `padding-bottom` (la règle `apercu-modele.css:88`) n'est pas contrôlé. Ajouter une assertion sur le `padding-bottom` (égal au complément attendu du style).

## Points de grille sans remarque
2, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

(Pour chaque constat : *juste* et corrigé, *faux* avec la preuve, *hors sujet*, ou *question pour Sylvain*.)

1. **Question pour Sylvain** (déjà posée pour d'autres lots de mise en page). Le besoin est un seul (le haut de page dans le PDF) ; l'aperçu de la fiche doit dire la même chose que le PDF, sinon la fiche ment le temps d'un lot. Les trois couches sont dans trois commits distincts (`d10b09f` domaine, `aa81250` application, `e98af05` design), chacun au vert. Écart assumé, à valider ou à découper autrement à l'avenir.
2. **Faux.** La règle est dans le groupe ouvert par `/* réglage : css.apercu.blocs */` (`apercu-modele.css:53`), dont la clé couvre toutes les règles jusqu'à la clé suivante (ligne 144) ; le contrat statique des réglages passe (`npm test`, 638 au vert). Elle n'introduit aucune valeur : elle déplace de haut en bas le complément déjà calculé (`--amend-complement`), sans nouveau réglage à inscrire dans l'ADR 0008.
3. **Faux pour le défaut, juste pour la limite.** L'aperçu ne pagine pas : chacune de ses trois vues est une page composée d'avance (`planDePage`). Aucune brique n'y est première de sa page (la page courante commence par un paragraphe) et aucun titre n'y est poussé en haut par remplissage. Les seuls blocs premiers de leur page sont le titre du livre et les titres qui ouvrent : ce sont ceux que `enHaut` désigne. Si une vue commençait un jour par une brique, il faudrait l'étendre ; noté ici.
4. **Juste, corrigé.** Le test de pile lit maintenant le complément calculé (`--amend-complement`, non nul) et vérifie que la marge basse du titre lui est égale, la marge haute nulle (`contrats/pile/exports.test.js`).


## Arbitrage de Sylvain

(À compléter.)
