# Audit partiel avant fusion (2026-12-13)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 791505 signes envoyés, 2596 reçus (et 8562 de réflexion) ; réflexion `low` ; 14 s ; arrêt : stop
- Diff audité : `v2/` de `122d30b` à `a35859a` (16 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Lot « mise à jour graphique du 13/12/2026 » : réglages Mantine décidés et consignés dans l'ADR 0008, refonte du volet gauche (menu « Nouveau » en tête, onglets en sélecteur, volets teintés), et hoisting des fenêtres du volet Documents hors des onglets. L'ensemble est cohérent avec les décisions citées et les tests sont mis à jour en conséquence. Deux points retiennent l'attention : le lot touche à la fois le design et l'application (règle 20), et un bloc CSS nouveau ne porte pas la clé de réglage qu'exige l'ADR 0008.

## Constats
1. **[important]** Grille 1 (couches, lot unique) — `v2/application/client/Edition.jsx:838`, `v2/application/client/voletDocuments.jsx:591`, `v2/design/reglages.js:17`. Ce lot de design touche aussi `application/client/` (déplacement du menu « Nouveau », éclatement de `contenu` en `liste`/`nouveau`/`fenetres`) et `contrats/`, contrairement à la règle 20 (« un lot de design ne touche que `v2/design/` ») et à la règle 5. Le hoisting des fenêtres est un vrai changement technique (un tiroir fermé ne doit plus emporter les fenêtres), pas un réglage d'apparence : proposer de le redécouper en deux lots, ou de faire noter l'écart par Sylvain comme le prévoient les règles.
2. **[important]** Grille 7 (contrats) / règle 18 — `v2/design/feuilles/coquille.css:56`. Le bloc des onglets en sélecteur (lignes 56-81) n'a pas de ligne `/* réglage : css.coquille.onglets */`, alors que l'ADR 0008 exige que « chaque règle porte la clé du réglage » et que le contrat statique `design-decide.test.js` le vérifie. Si le contrat passe, c'est qu'il ne vérifie pas ce qu'il annonce ; sinon il aurait dû échouer. Ajouter la clé au-dessus du bloc.
3. **[question]** Grille 6 (correction) — `v2/contrats/pile/outils.mjs:136`. `boutonNouveau` cherche le bouton dans `.mantine-AppShell-navbar`, qui n'existe qu'aux formats L et M ; au format S le menu est dans le tiroir (`PageEditionS.jsx:30`). `pannes.test.js:70` l'utilise après avoir cliqué un onglet « Documents » : si ce parcours est au format S, le sélecteur ne trouvera rien. À vérifier selon le format réel du test.
4. **[question]** Grille 4 (simplicité) — `v2/design/reglages.js:28`. `Tabs: { defaultProps: { variant: 'pills' } }` (idem `Menu.shadow`, `TextInput/Textarea/Select.variant`) s'applique à **tous** les composants de l'application, alors que la décision ne vise que « les onglets des volets ». Si d'autres `Tabs` existent ailleurs, leur apparence change sans décision. Confirmer qu'aucun autre emploi n'est concerné, sinon cibler le réglage.

## Points de grille sans remarque
2, 3, 5, 6, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. **Faux.** La règle est « un lot = une couche » au sens d'un commit par couche, et chaque couche a son commit : design (`a4a7ea4`, `a35859a`), application (`b4a5639` : menu « Nouveau » sorti de la liste, fenêtres hors de la liste), tests (`bbcfce4`), journal (`3760356`). Aucun commit de design ne touche `application/`, et inversement. Les fenêtres sorties de la liste sont bien un changement technique : il est dans le commit de la couche application, rendu nécessaire par le design (le menu « Nouveau » au-dessus des onglets ouvrait des fenêtres rangées dans un onglet replié).
2. **Faux.** La clé est posée en tête de la section, `coquille.css:49` (`/* réglage : css.coquille.onglets */`), et vaut pour les règles qui suivent jusqu'à la clé suivante, comme partout dans les feuilles. Le contrat vérifie la présence de chaque clé dans les feuilles, pas une clé par sélecteur.
3. **Faux.** `pannes.test.js` ouvre la page avec le contexte par défaut de `ouvrir` (format L, 1280 px de large) : la barre de gauche (`.mantine-AppShell-navbar`) existe, et le test passe dans la pile (147 tests, aucun échec). Au format S, `telephone.test.js` cherche le bouton dans le tiroir, sans passer par `boutonNouveau`.
4. **Vérifié, sans changement.** Les seuls `Tabs` de l'application sont ceux des volets (`Coquille.jsx:343`, `Coquille.jsx:442`, `PageEditionS.jsx:33`). L'ombre `md` des menus et les champs « filled » sont décidés pour toute l'application (Sylvain, 13/12/2026, ADR 0008), pas pour les seuls volets.

## Arbitrage de Sylvain

(À compléter.)
