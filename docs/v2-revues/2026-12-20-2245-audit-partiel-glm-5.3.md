# Audit partiel avant fusion (2026-12-20)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 763936 signes envoyés, 4043 reçus (et 7548 de réflexion) ; réflexion `low` ; 17 s ; arrêt : stop
- Diff audité : `v2/` de `14929e8` à `c581818` (13 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce lot aligne les pages publiques du site sur l'apparence de l'application : une feuille `site.css` assemblée par `exploitation/site/construire.mjs` à partir des variables Mantine produites par `design/site.js`, le thème extrait dans `design/theme.js`, et une nouvelle section « Hébergé en France » au catalogue. L'ensemble est couvert par des contrats (`site.test.js`, `design-decide.test.js`) et les réglages sont notés dans l'ADR 0008 avec l'accord de Sylvain. Les constats portent surtout sur la duplication de déclarations dans la feuille produite, une redondance de fusion de thème, et le statut de l'exception « feuille hors design/ » qui n'est écrite que dans un commentaire de test.

## Constats
1. **[mineur]** Grille 6 (correction) / 4 (simplicité), `v2/design/site.js:19` et `v2/design/site.js:25` — La déclaration `--mantine-color-scheme` est posée deux fois dans chaque bloc : une fois écrite à la main dans le gabarit (lignes 19 et 25), une fois dans les déclarations que `defaultCssVariablesResolver` renvoie (visible dans la feuille produite : `exploitation/site/site.css:4` et `:239`, `:379` et `:380`). C'est sans effet (même valeur), mais la ligne écrite à la main est redondante avec ce que Mantine produit déjà. Proposer de retirer les lignes écrites à la main du gabarit.
2. **[mineur]** Grille 4 (simplicité), `v2/design/site.js:16` — `THEME` est déjà un thème complet : `createTheme` (via `design/theme.js:8`) fusionne par construction avec le thème par défaut de Mantine. Le repasser par `mergeMantineTheme(DEFAULT_THEME, THEME)` refait une fusion déjà faite. Proposer `defaultCssVariablesResolver(THEME)` directement, à vérifier par le contrat `site.test.js`.
3. **[question]** Grille 1 (couches) / règle 17, `v2/contrats/statiques/design-decide.test.js:55` — La feuille `exploitation/site/site.css` est un élément de design (une feuille de style) vivant hors de `v2/design/`, en contradiction avec la règle 17 et le garde-fou « aucune feuille de style hors de design/ ». L'exception est décidée par Sylvain (ADR 0008, entrées `css.site.*`) et le fichier est produit depuis le design, mais elle n'est écrite que dans un commentaire de test (`design-decide.test.js:52-54`) et dans l'ADR 0010 § 7, pas dans la règle 17 ni, semble-t-il, dans le lint des frontières (non modifié dans ce diff). Question pour Claude : le lint accepte-t-il ce fichier, et l'exception mériterait-elle d'être notée dans la règle 17 plutôt que dans un commentaire de test ?
4. **[question]** Grille 1 (design) / règle 18, `v2/design/feuilles/site.css:47` — `text-wrap: balance` sur `h1, h2` est une valeur écrite directement, qui ne vient ni d'une variable de Mantine (`--mantine-heading-text-wrap` vaut `wrap`) ni d'une décision explicite de Sylvain (l'entrée `css.site.titres` dit « h1 de Mantine, h3 de Mantine », sans parler de l'équilibre des titres). Proposer de la retirer ou de la faire valider par Sylvain et noter dans la table de l'ADR 0008.
5. **[mineur]** Grille 7 (tests), `v2/contrats/statiques/site.test.js:33` — Le test vérifie que le HTML généré contient exactement un `<link>`, mais rien ne vérifie que les pages **commitées** (`exploitation/site/index.html:12`, `aide/index.html:8`) portent bien ce lien : elles sont comparées au généré par `net()`, qui ne supprime que les blancs — donc couvertes en fait. Pas de changement nécessaire ; je retire ce constat. En revanche, le message de `construire.mjs:110` dit « passer prettier ensuite sur les pages » alors que `site.css` est ignoré par prettier (`.prettierignore:6`) : cohérent, rien à faire.

## Points de grille sans remarque
2 (API publique : `defaultCssVariablesResolver`, `mergeMantineTheme` et `styles/baseline.css` sont des chemins documentés de Mantine, et l'exploitation peut tout importer), 3, 5 (sécurité : feuille servie du même origine, CSP `style-src 'self'`, échappements inchangés), 8 (les insécables restent en entités), 9 (le nouveau texte vit dans le catalogue, la page commitée est vérifiée contre lui), 10 (aucune dépendance nouvelle).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. *Juste*, corrigé : `--mantine-color-scheme` n'est plus écrit à la main, Mantine le donne déjà (une seule fois par bloc dans la feuille produite).
2. *Faux* : essayé, `defaultCssVariablesResolver(THEME)` échoue (« Cannot use 'in' operator to search for 'md' in undefined ») : `createTheme` ne fusionne pas avec le thème par défaut, c'est le fournisseur qui le fait ; la fusion reste.
3. *Question pour Sylvain*, et précision : le lint ne concerne pas ce fichier (il interdit d'importer une feuille dans le code hors du design ; `construire.mjs` n'en importe aucune, il assemble un fichier). L'exception est écrite dans le contrat qui la borne (`PRODUITES`, avec la vérification que le fichier est identique à ce que le design donne) et au journal du 20/12. La noter aussi dans la règle 17 de `docs/v2-regles-developpement.md` reviendrait à réviser une règle : à décider par Sylvain.
4. *Juste*, corrigé : `text-wrap` prend la valeur de Mantine (`--mantine-heading-text-wrap`) au lieu de `balance`, qui n'était pas décidé.
5. Retiré par l'auditeur lui-même ; rien à faire.

## Arbitrage de Sylvain

(À compléter.)
