# Audit partiel avant fusion (2026-12-21)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 808075 signes envoyés, 2517 reçus (et 13763 de réflexion) ; réflexion `low` ; 60 s ; arrêt : stop
- Diff audité : `v2/` de `e1740d1` à `b0d3d5c` (57 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitré par Sylvain le 21/12/2026.

## Avis de l'auditeur

## Synthèse
Ce diff corrige les constats de l'audit complet du 21/12/2026 (fuite d'écoute, transactions, courses, scripts d'exploitation) avec des tests neufs et nombreux, et respecte globalement le graphe des couches. Les points à éclaircir concernent surtout deux exports retirés sans qu'on puisse vérifier les usages, et des tests qui portent sur des fichiers hors du diff. Rien de bloquant sur la sécurité ou les frontières de couches.

## Constats

**A1** — **[question]**, grille 6, `v2/application/client/commun.js:64` : `seDeconnecter` perd son `export` (`-export async function` → `+async function`) alors que la fonction reste définie. Si un autre module l'importe encore, c'est une rupture ; si plus rien ne l'importe, c'est du code mort à retirer (grille 4). Vérifier les imports et, selon le cas, rétablir l'export ou supprimer la fonction.

**A2** — **[question]**, grille 7, `v2/tests/unitaires/deploiement.test.js:100` et `v2/tests/unitaires/deploiement.test.js:114` : les deux tests nouveaux vérifient des motifs (`mktemp -t amend-maj-sortie`, `chmod 600` des fichiers d'état) dans `script` et `installeur`, c'est-à-dire des fichiers de `deploy/auto` qui ne figurent pas dans ce diff de `v2/`. Si ces fichiers n'ont pas été modifiés dans le même changement, les tests échouent ; si oui, la modification aurait dû accompagner le diff. À confirmer.

**A3** — **[mineur]**, grille 4, `v2/contrats/pile/outils.mjs:211` : `menuDuBandeau` passe d'exporté à privé. `partager` l'utilise en interne, mais tout autre test qui l'importait casserait. Même vérification que A1 : soit c'était du code mort (bien retiré), soit il manque un appelant.

**A4** — **[mineur]**, grille 6, `v2/design/familleCss.js:8` : `JSON.stringify` échappe comme CSS pour `"` et `\`, mais pas pour les caractères de contrôle (JSON écrit `\n`, que CSS lit comme un « n » littéral, pas un saut de ligne). Un nom de famille de police avec un tel caractère fausserait la mesure. Cas pathologique (nom lu dans un fichier de police envoyé) : filtrer ces caractères ou les rejeter à l'envoi suffirait.

**A5** — **[mineur]**, grille 9, `v2/application/client/voletDocuments.jsx:89` : chaque équipe injoignable affiche son propre message d'erreur ; une panne générale du serveur (toutes les vues d'équipes en échec) empile autant de notifications identiques dans leur motif. Un seul message (ou une seule par panne) serait plus sobre ; c'est un choix d'interface à confirmer avec Sylvain.

## Points de grille sans remarque
1, 2, 3, 5, 8, 10

## Citations vérifiées par le script

- A1 : citations valides
- A2 : citations valides
- A3 : citations valides
- A4 : citations valides
- A5 : citations valides

## Réponse de Claude

- **A1. Faux.** `seDeconnecter` sert dans son propre module (`application/client/commun.js:81`, `const sortir = seDeconnecter`) et aucun autre ne l'importe (`npx knip` le signalait comme export sans lecteur ; il ne signale plus rien). Le retrait du seul mot `export` est la correction voulue (audit complet, Garde-fous 4).
- **A2. Faux.** `deploy/auto/maj.sh` et `deploy/auto/installer.sh` ont été modifiés dans le même lot (commit `efd8a56`) ; l'audit partiel ne lit que `v2/`. `tests/unitaires/deploiement.test.js` passe (7 sur 7).
- **A3. Faux.** Même cas que A1 : `menuDuBandeau` ne sert qu'à `partager` et à la fonction voisine du même fichier (`contrats/pile/outils.mjs:215`, 221) ; les tests de pile qui passent par eux sont verts (`comptes` 13, `relecture` 35).
- **A4. Faux.** Un nom de famille lu dans un fichier de police est débarrassé de tout caractère de commande et de tout invisible avant d'être gardé (`domaine/polices.js:61`, `TOUS_INVISIBLES`) : `\n` et ses voisins n'arrivent jamais à `familleCss`.
- **A5. Juste, gravité très faible ; non corrigé.** Plusieurs équipes illisibles à la fois donnent un message chacune (`application/client/voletDocuments.jsx:89`). Le cas suppose que la liste des documents réponde et que plusieurs vues d'équipe échouent ensemble ; quand le serveur est en panne, c'est la liste elle-même qui échoue, avec son message unique. Chaque message nomme son équipe, ce qui reste utile ; rien à changer tant que le cas n'est pas observé.

## Arbitrage de Sylvain

21/12/2026 : « on passe » (rien de plus à faire).
