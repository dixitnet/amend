# Audit partiel avant fusion (2026-12-15)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 701760 signes envoyés, 2206 reçus (et 3754 de réflexion) ; réflexion `low` ; 44 s ; arrêt : stop
- Diff audité : `v2/` de `d1bee75` à `6614e51` (4 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot ajoute le réglage décidé par Sylvain le 15/12/2026 pour la case « Rechercher un document » : variante `default` dans `reglages.js`, marges dans `coquille.css`, entrées dans la table de l'ADR 0008. La mécanique (réglage décidé, clé portée par la règle CSS, contrat) est respectée. Deux points interrogent le sélecteur CSS et l'écart sous la recherche ; rien de bloquant.

## Constats
1. **[question]**, grille 6 (correction), `v2/design/feuilles/coquille.css:152` — La règle cible `.amend-coquille-onglets .amend-volet-recherche`, mais la classe `amend-volet-recherche` est posée sur le `TextInput` de `VoletDocuments.jsx:126`, rendu dans un `Stack` après `MenuNouveau` (`v2/design/composants/VoletDocuments.jsx:121-132`), c'est-à-dire a priori dans le corps du volet, pas dans le conteneur des onglets (`css.coquille.onglets` décrit les onglets fixés en haut, contenu défilant en dessous). Si la recherche n'est pas un descendant de `.amend-coquille-onglets`, la règle ne s'applique jamais et le besoin mesuré (marges, largeur) reste non réglé. Vérifier la structure réelle du volet ; sinon cibler directement `.amend-volet-recherche` ou le conteneur du corps.
2. **[question]**, grille 6, `v2/design/feuilles/coquille.css:153` — La marge posée est `md` au-dessus et sur les côtés, `0` en dessous, alors que la table de l'ADR 0008 (`v2/adr/0008-design.md:220`) dit « à l'écart `md` sous les onglets » : si la recherche est rendue au-dessus de la liste des documents (comme le suggère le `Stack` de `VoletDocuments.jsx:121`), l'écart entre la recherche et le contenu qui suit est nul, contrairement à ce qui est annoncé. Confirmer le rendu réel et, le cas échéant, répartir les marges (`md` en bas plutôt qu'en haut, ou `md` des deux côtés).
3. **[mineur]**, grille 4 (simplicité), `v2/design/composants/VoletDocuments.jsx:128-129` — `aria-label` et `placeholder` portent le même libellé (`recherche.libelle`) : c'est redondant pour un lecteur d'écran (le `placeholder` d'un champ de recherche est déjà annoncé), sans être contraire à une règle du projet. Peut être laissé, ou allégé si un futur passage accessibilité le signale.

## Points de grille sans remarque
1, 2, 3, 5, 7, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. **Faux.** Le contenu du volet (`Tabs.Panel value="documents"`, donc `VoletDocuments`) est rendu dans le `Tabs` de classe `amend-coquille-onglets` (`v2/design/composants/Coquille.jsx:350-376`). Mesuré dans la pile (Chromium, 1440 px) : la case passe de 0–299 px à 16–283 px, exactement comme « Nouveau » et la liste des onglets.
2. **Faux.** « À l'écart `md` sous les onglets » désigne l'écart entre les onglets et la case, porté par la marge du haut. L'écart entre la case et l'arbre qui suit vient du `Stack` de Mantine (`gap` `md` par défaut), inchangé ; vu sur la capture.
3. **Hors sujet.** Code antérieur au lot, que le lot ne change pas. Le `placeholder` n'est pas un nom accessible fiable (il disparaît à la saisie) : l'`aria-label` reste nécessaire.

## Arbitrage de Sylvain

(À compléter.)
