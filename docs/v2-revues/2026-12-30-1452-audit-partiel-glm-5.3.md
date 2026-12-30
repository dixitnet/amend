# Audit partiel avant fusion (2026-12-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 860124 signes envoyés, 3826 reçus (et 8873 de réflexion) ; réflexion `low` ; 46 s ; arrêt : stop
- Diff audité : `v2/` de `166311f` à `eb27d72` (12 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Lot de design cohérent avec la séparation design/technique : composants de présentation purs, réglages ajoutés dans `reglages.js` et la table de l'ADR 0008, feuilles portant leurs clés. Le principal écart est une collision de clé dans la table de l'ADR 0008 (`css.coquille.recherche` existe déjà avec un autre sens). Quelques points de correction et d'accessibilité méritent vérification, et aucun test n'accompagne les nouveaux comportements (focus repris, barre de recherche).

## Constats

**A1** — **[important]**, grille 1/20 (ADR et contrat statique), `v2/adr/0008-design.md:244` et `v2/adr/0008-design.md:249` — La clé `css.coquille.recherche` est désormais portée par deux réglages distincts : la nouvelle barre « Rechercher et remplacer » (ligne 244) et l'ancienne case « Rechercher un document » du volet gauche (ligne 249). Le contrat statique `contrats/statiques/design-decide.test.js` vérifie la concordance des clés ; une clé en double rend la table ambiguë et peut faire échouer ou tromper le contrat. Proposer un renommage (par ex. `css.coquille.barreRecherche`) avec l'accord de Sylvain, ou fusionner les entrées.

**A2** — **[important]**, grille 7, `v2/design/composants/PanneauSuggestions.jsx:57` — Le nouveau comportement « une correction traitée, la suivante reprend le focus » (effet sur `cles`/`active`, lignes 55-64) n'a aucun test dans le diff ; c'est pourtant une logique d'interaction non triviale (garde `aReprendre`, condition sur le focus courant). Proposer un test de composant couvrant : accepter une carte → focus sur la carte suivante ; dernière carte acceptée → rien ; focus déjà pris ailleurs → pas de vol de focus.

**A3** — **[mineur]**, grille 6, `v2/design/composants/PanneauSuggestions.jsx:59` — Si la dernière suggestion est traitée, la liste se vide, `active` devient nul et l'effet retourne avant de remettre `aReprendre.current` à zéro : la valeur reste en attente. Elle sera écrasée au prochain clic, donc sans effet visible aujourd'hui, mais c'est un état résiduel fragile. Vider la référence dans tous les cas.

**A4** — **[mineur]**, grille 22 (accessibilité), `v2/design/composants/Modeles.jsx:64` — L'avertissement « le fichier ne contiendra pas les corrections en attente » est un `Text` sans rôle, alors que `message` juste dessous a `role="status"` : il ne sera pas annoncé aux lecteurs d'écran, alors qu'il prévient d'une perte. Lui donner `role="alert"` ou `status`.

**A5** — **[mineur]**, grille 4, `v2/design/composants/Coquille.jsx:277` — Le bouton de proposition de titre porte à la fois `title={propositionTitre.libelle}` et le même texte en contenu : une infobulle qui répète le libellé visible, sans apport. Retirer l'attribut `title`.

**A6** — **[question]**, grille 9, `v2/design/composants/BarreRecherche.jsx:12` — `rang` est une chaîne déjà formée (« 2 sur 7 ») fournie par l'application. Si celle-ci l'assemble par morceaux ou formate le nombre à la main, cela contredit la règle 26 (paramètres nommés, pluriel, `Intl`). À vérifier dans le code applicatif qui n'est pas dans ce diff.

**A7** — **[question]**, grille 6, `v2/design/composants/PageEditionS.jsx:187` — Au format S, `barreRecherche` est rendu avant `<main>` hors de tout conteneur flexible (la règle `flex` de `coquille.css:254` ne s'applique qu'au-dessus de 48 em) : la barre réduit-elle bien la hauteur du texte, ou le fait-elle déborder du cadre de hauteur fixe décrit lignes 93-96 ? À vérifier sur un écran étroit.

**A8** — **[question]**, grille 6, `v2/design/composants/BarreRecherche.jsx:56` — Entrée dans le champ de remplacement déclenche « remplacer un » sans aller au résultat suivant, contrairement au champ de recherche. Comment Docs se comporte-t-il ici (règle 0 des six vérifications) ? À confirmer avant de figer.

## Points de grille sans remarque
2, 3, 5, 8, 10

## Citations vérifiées par le script

- A1 : citations valides
- A2 : citations valides
- A3 : citations valides
- A4 : citations valides
- A5 : citations valides
- A6 : citations valides
- A7 : citations valides
- A8 : citations valides

## Réponse de Claude

- A1 : *juste*, corrigé : le réglage de la barre s'appelle `css.coquille.barreRecherche`.
- A2 : *juste* en partie : le focus qui passe à la correction suivante est couvert par `contrats/pile/recherche.test.js`, hors de ce diff.
- A3 : *juste*, corrigé : la référence est vidée dans tous les cas.
- A4 : *faux* : le texte est dans la fenêtre dès son ouverture, il se lit avec elle ; une zone d'état n'annonce que ce qui change.
- A5 : *faux* : l'infobulle donne le titre entier quand le bouton le coupe par « … ».
- A6 : *faux* : clé `recherche.rang`, paramètres nommés et nombres au format de la langue.
- A7 : *faux* : `.amend-cadre-s` est une colonne flexible, `main` prend ce qui reste ; vu sur une capture à 390 px.
- A8 : *faux* : un remplacement passe à l'occurrence suivante.

## Arbitrage de Sylvain

(À compléter.)
