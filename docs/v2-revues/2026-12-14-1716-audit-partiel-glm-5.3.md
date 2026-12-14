# Audit partiel avant fusion (2026-12-14)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 645302 signes envoyés, 2751 reçus (et 6374 de réflexion) ; réflexion `low` ; 38 s ; arrêt : stop
- Diff audité : `v2/` de `f943b96` à `221ff9c` (14 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot ajoute la liste des blocs sans texte (image, séparateur) aux suggestions, ouvre l'administration dans un nouvel onglet, et pose deux correctifs de fondation documentés par l'ADR 0012 (déjà fournie dans le dossier, donc non couverts par la grille des couches). L'ensemble est conforme aux règles et aux décisions de Sylvain ; les traductions et tests accompagnent le changement. Je relève surtout des points mineurs : une référence interne fausse dans l'ADR, une couverture de test partielle sur le nouveau code, et une question sur les noms de types passés tels quels à la traduction.

## Constats
1. **[mineur]** Documentation — `v2/adr/0012-correctifs-de-fondation.md:33` : la phrase « La condition de la section suivante est donc atteinte » renvoie à une section qui n'existe pas après ce paragraphe (la condition « quelques lignes » est dans « Ce qui ferait revenir dessus », qui précède). Corriger en « de la section précédente » ou reformuler.
2. **[mineur]** Tests — `v2/tests/unitaires/blocknote-suggestions.test.js:153` : le nouveau test ne couvre que le bloc `divider` ; ni l'image, ni le saut de page, ni le repli `auteurDuNoeud` (ligne 191 de `suggestions.js`, quand `userIds` est absent) ne sont essayés. Ajouter au moins un cas sans `userIds` pour couvrir la branche de repli de l'auteur.
3. **[question]** Traductions — `v2/adaptateurs/blocknote/suggestions.js:190` et `v2/i18n/fr.json:168` : `objet` reçoit le nom de type interne de BlockNote (`n.type.name`) et le `select` ICU n'en liste que quatre (`image`, `divider`, `pageBreak`, `tableDesMatieres`) ; tout autre type de bloc feuille tomberait sur « un élément ». Je ne peux pas vérifier ici que ces quatre noms sont exactement ceux du schéma en vigueur (le nom du bloc table des matières notamment) : à confirmer, sinon une carte dirait « un élément » pour un bloc connu.
4. **[mineur]** Simplicité — `v2/adaptateurs/blocknote/suggestions.js:181` : le prédicat `marqueDe` est défini pour le nouveau code des objets, tandis que le parcours des textes (ligne 205) continue d'écrire la même condition en ligne (`n.marks.some((x) => …)`). Unifier les deux écritures réduirait la redondance, sans urgence.
5. **[question]** Tests — `v2/contrats/pile/relecture.test.js:578` : le test dé-todoïsé vérifie bien l'attente du texte chez la lectrice, mais je ne peux pas vérifier depuis le diff que `propositionEntreEditrices('editrice-propose-a', { texteDe: 'Paule' })` fait bien proposer par la même personne que celle qui a écrit le texte voisin (le cœur du cas B10). Si l'aide ne le garantit pas, le test ne vérifie pas ce qu'il annonce.

## Points de grille sans remarque
1, 2, 3 (les correctifs de fondation sont couverts par l'ADR 0012 et la règle 4.5), 5, 6, 8, 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Juste**, corrigé : « la section précédente (« Ce qui ferait revenir dessus ») ».
2. **Juste en partie**, corrigé : un cas sans `userIds` ni table des auteurs est ajouté (la ligne reste, auteur `null`). L'image et le saut de page suivent le même chemin que le séparateur (tout bloc feuille) ; ils ont été vus dans le navigateur sur la copie de « PP Jardin » (cartes « ajoute une image », « ajoute un saut de page »).
3. **Faux** : les quatre noms sont ceux du schéma (`v2/adaptateurs/blocknote/schema.js` : `divider`, `image`, `tableDesMatieres` ; `pageBreak` par `withPageBreak`), et vus à l'écran pour trois d'entre eux. Tout autre bloc feuille dit « un élément » : voulu.
4. **Hors sujet** pour ce lot : le parcours des textes cherche aussi les notes et le type de la marque ; pas de changement sans besoin.
5. **Faux** : avec `texteDe: 'Paule'`, `premiere` (Paule) tape le texte et la même page propose (`p = premiere`) ; le diagnostic du 14/12 a vu dans le navigateur le texte et la proposition sous le même identifiant Yjs, fusionnés en un élément : c'est le cœur de B10. Le test échoue sans le correctif (vu le 14/12, avant la condition de `collectSuggestedChanges`).

## Arbitrage de Sylvain

(À compléter.)
