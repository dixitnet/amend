# Audit partiel avant fusion (2026-12-21)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 680706 signes envoyés, 2209 reçus (et 2524 de réflexion) ; réflexion `low` ; 27 s ; arrêt : stop
- Diff audité : `v2/` de `815f1b1` à `6fbe201` (3 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff ne touche que les textes des pages publiques (confidentialité, mentions légales) : remplacement des blocs « à relire » par du texte définitif, retrait de la mention d'Anthropic comme hébergeur possible de Margo. Les modifications sont cohérentes entre le catalogue `i18n/site/fr.json` et les pages HTML, et la typographie (espaces insécables, français) est respectée. Deux points méritent une vérification : l'exactitude du retrait d'Anthropic, et la relation entre le catalogue et les HTML (générés ou maintenus à la main).

## Constats

1. **[question]**, grille 5 (sécurité et droits) — `v2/exploitation/site/confidentialite.html:62`, `v2/i18n/site/fr.json:276`. La mention « Scaleway, à Paris, **ou Anthropic, selon le modèle choisi pour Margo** » devient « Scaleway, à Paris » seul. Si Margo peut effectivement être servi par un modèle Anthropic (le choix du modèle revient à Sylvain, cf. § 6 des règles pour le rélecteur), un sous-traitant disparaît de la politique de confidentialité sans décision visible dans les pièces fournies. Proposer de confirmer avec Sylvain que Margo n'utilise jamais Anthropic, et de noter la décision ; sinon rétablir la mention.

2. **[question]**, grille 4 (simplicité) / 9 — `v2/i18n/site/fr.json:193` et `v2/exploitation/site/mentions-legales.html:30`. Le même texte existe en deux endroits, modifiés en parallèle dans ce diff. L'ADR 0010 dit que les pages sont « produites par `exploitation/site/construire.mjs` » à partir de `v2/i18n/site/` : si les HTML sont des sorties générées, les éditer à la main sera écrasé à la prochaine construction (et le diff aurait dû ne toucher que le catalogue) ; s'ils sont maintenus à la main, le contenu est dupliqué et divergera. Vérifier lequel des deux est la source et n'éditer que lui.

3. **[mineur]**, grille 4 (code mort) — `v2/i18n/site/fr.json:293`. La clé `aRelire` disparaît du catalogue au profit de `p`. Si `construire.mjs` (ou un test) sait encore rendre `aRelire` avec son marqueur « [À relire] », ce code est maintenant mort ; le retirer en même temps que la dernière occurrence, ou le garder seulement si d'autres pages l'utilisent encore.

## Points de grille sans remarque
1, 2, 3, 6, 7, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. **Faux : décision de Sylvain**, le 21/12/2026 (« ok sauf la mention à anthropic, supprimer »), notée au journal le même jour. Le modèle de Margo en production est celui de Scaleway (`MODELE_PAR_DEFAUT`, `adaptateurs/ia/index.js`) ; les modèles d'Anthropic restent proposés dans le back-office (décision du 20/12), et le journal note qu'en choisir un rendrait ce texte inexact.
2. **Faux.** Le catalogue est la source : les pages sont produites par `node exploitation/site/construire.mjs`, puis passées à prettier, et `contrats/statiques/site.test.js` vérifie que chaque page commitée est celle du catalogue. Les deux fichiers changent ensemble parce que la page produite est commitée (Caddy la sert telle quelle).
3. **Faux.** La marque sert encore : l'aide en a plusieurs (`"aRelire"` dans `i18n/site/fr.json`, section `aide`) et son avertissement de tête ; `blocDe` (`exploitation/site/construire.mjs`) la rend toujours.

## Arbitrage de Sylvain

(À compléter.)
