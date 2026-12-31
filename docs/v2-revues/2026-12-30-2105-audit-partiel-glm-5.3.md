# Audit partiel avant fusion (2026-12-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 296632 signes envoyés, 3295 reçus (et 13789 de réflexion) ; réflexion `low` ; 32 s ; arrêt : stop
- Diff audité : `v2/` de `b4a8b0b` à `eb5d0ff` (20 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Lot esthétique du 30/12/2026, conforme aux décisions de Sylvain notées dans l'ADR 0008 : la table des réglages et `reglages.js` évoluent ensemble (retraits de `partage.avatar`, `partage.pied`, `suggestions.entete` des deux côtés), et les tests de pile couvrent les nouveaux comportements (bandeau, onglets, compteur, pastille du volet). Restent quelques points de détail : une valeur de design non décidée dans le SVG des avatars, un picto « nouvelOnglet » dont l'existence n'est pas établie dans le diff, une nuance d'avatar qui ne correspond pas à la couleur des agents, et des cibles tactiles qui changent le dessin des boutons contrairement à ce qu'annonce le réglage.

## Constats

**A1 — [mineur]**, grille 1 (design hors des réglages décidés), `v2/design/auteurs.js:37` — Le SVG de `avatarEnImage` fixe `font-family="sans-serif"`, une valeur de design (police) qui ne figure ni dans `REGLAGES.avatarEnImage` ni dans la table de l'ADR 0008 (`avatarEnImage.nuance/fond/corps/graisse` seulement). L'ADR 0008 exige que toute valeur soit une décision de Sylvain. Proposer : ajouter une entrée `avatarEnImage.police` à faire décider (ou justifier dans la table que la police de l'avatar est celle du système, décision prise).

**A2 — [question]**, grille 6 (correction), `v2/application/client/commun.js:139` — Le picto des liens légaux passe de `'lien'` à `'nouvelOnglet'`, mais le diff de `v2/design/pictos.jsx` n'ajoute ni ce rôle à `PICTOS` ni d'icône Tabler en import ; si le rôle n'existe pas déjà dans la partie non montrée du fichier, `PictoDe` rend `null` silencieusement et le menu perd son picto. À vérifier : que `nouvelOnglet` est bien défini dans `design/pictos.jsx` (sinon l'ajouter).

**A3 — [question]**, grille 6 (cas limite), `v2/design/auteurs.js:35` — Pour un agent (Margo, Claude), `couleur` vaut `COULEUR_AGENTS` = `var(--mantine-color-green-8)` ; la regex en tire la famille `green` et l'avatar prend la nuance 7 (`REGLAGES.avatarEnImage.nuance`), soit un vert différent de celui du curseur et du rond de présence de la même personne. Est-ce voulu (le réglage dit « la nuance 7 de sa couleur ») ou faut-il prendre la nuance portée par la variable ? À trancher avec Sylvain.

**A4 — [mineur]**, grille 1 (conformité au réglage décidé), `v2/design/feuilles/tactile.css:26` — Les boutons du volet des corrections reçoivent `min-width: 44px; min-height: 44px` sur le bouton lui-même, alors que le réglage `css.tactile.cibles` (ADR 0008) pose « la zone de toucher s'étend autour d'eux sans changer leur dessin » (comme le fait le `::after` de la présence, ligne 20-24). Ici le dessin change (boutons `xs` visuellement agrandis). Proposer : soit étendre la zone par un pseudo-élément comme ailleurs, soit faire entériner par Sylvain l'élargissement du bouton lui-même dans la table.

**A5 — [mineur]**, grille 7 (lisibilité des tests), `v2/contrats/pile/interface.test.js:334` et `v2/contrats/pile/interface.test.js:346` — La variable `autres` (les pages des trois collaborateurs) est masquée par une variable locale `autres` (les boîtes du bandeau) dans le `evaluate` ; le test fonctionne mais se relit mal, et une confusion future entre les deux serait facile. Renommer la variable interne (par ex. `freres`).

## Points de grille sans remarque
2, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- A1 : citations valides
- A2 : citations valides
- A3 : citations valides
- A4 : citations valides
- A5 : citations valides

## Réponse de Claude

- **A1 : juste, documenté.** Une image SVG n'a pas accès aux polices de la page : la police du système est la seule possible. Écrit dans `reglages.js` et à la ligne `avatarEnImage.graisse` de l'ADR 0008.
- **A2 : faux.** Le rôle `nouvelOnglet` existe déjà dans `design/pictos.jsx` (« Ouvrir dans un nouvel onglet », menu des documents) ; vu aussi sur les captures.
- **A3 : juste, corrigé.** L'avatar prend la nuance portée par la variable (8 pour les agents), 7 seulement pour `filled` ; test ajouté.
- **A4 : voulu.** Le passage des boutons des cartes de 30 à 44 px au toucher est le point 5 de la liste acceptée par Sylvain ; la ligne `css.tactile.cibles` de l'ADR le dit. Une zone étendue sans changer le dessin ferait se chevaucher les zones de deux boutons voisins.
- **A5 : juste, corrigé** (variable renommée).

## Arbitrage de Sylvain

(À compléter.)
