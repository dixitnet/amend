# Audit partiel avant fusion (2026-12-14)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 728687 signes envoyés, 2663 reçus (et 6496 de réflexion) ; réflexion `low` ; 40 s ; arrêt : stop
- Diff audité : `v2/` de `cb39c2c` à `3d4bfb5` (12 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce lot redessine la fenêtre de partage au dessin de Docs (ADR 0008, 14/12/2026) : lignes avec avatar et menu, groupes titrés, pied « Copier le lien » / « OK ». L'ensemble respecte la séparation design/technique et les traductions ICU ; les réglages sont bien inscrits dans la table de l'ADR 0008. Je relève un écart entre la valeur écrite dans l'ADR (10 rem) et le code (7 rem), une doute sur la prop `color: 'initials'` de Mantine, et deux points de couverture de tests à confirmer.

## Constats
1. **[important]** Grille 6 (correction) / documentation — `v2/design/feuilles/coquille.css:309`, `v2/adr/0008-design.md:217`. La table de l'ADR 0008 (`css.partage.lignes`) fixe « rôle large de 10 rem », mais la grille du code est `1fr 7rem auto`. L'ADR dit que le fichier de réglages et la table concordent (contrat statique) ; ici la valeur réelle diverge de la décision écrite. Corriger l'un ou l'autre (vérifier avec Sylvain laquelle est voulue).
2. **[question]** Grille 6 — `v2/design/composants/PanneauPartage.jsx:17` avec `v2/design/reglages.js:91`. `Avatar color: 'initials'` : je ne suis pas certain que Mantine accepte cette valeur (ses couleurs sont celles du thème) ; Docs calcule la couleur depuis le nom dans son propre `UserAvatar`. Si Mantine ignore la valeur, l'avatar retombe sur son défaut silencieusement. À vérifier sur un rendu réel.
3. **[mineur]** Grille 7 (tests) — `v2/application/client/Membres.jsx:29-34`, `v2/design/composants/PanneauPartage.jsx:114-121`. Le panneau des membres d'une équipe passe aussi au nouveau dessin (menu par ligne, sans « Renvoyer »), mais le diff n'ajoute aucun test pour ce contexte ; seuls les parcours document (partage) sont couverts (`v2/contrats/pile/comptes.test.js:95-115`). Vérifier qu'un test existant couvre Membres, sinon en ajouter un.
4. **[mineur]** Grille 9 (traductions) — `v2/application/client/Partage.jsx:88-89`. Les retours du copiage reprennent les clés `telephone.lienCopie` / `telephone.lienNonCopie`, hors du groupe `partage` et nommées pour le téléphone, alors que le bouton apparaît à tous les formats. Vérifier que `lienNonCopie` accepte bien le paramètre `{lien}` et envisager de déplacer ces clés vers `partage`.
5. **[mineur]** Grille 6 (cas limite) — `v2/design/composants/PanneauPartage.jsx:128-129`. Le groupe « Partagé avec N personnes » s'affiche même si `acces` est vide (« Partagé avec 0 personne »). Si le propriétaire est toujours dans la liste ce cas ne survient pas ; sinon, masquer le groupe comme celui des invitations (ligne 101).

## Points de grille sans remarque
1 (couches), 2 (API publique), 3 (redondance), 5 (sécurité), 8 (exports), 10 (licences).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Juste**, corrigé dans l'ADR : 7 rem est la valeur voulue. 10 rem, écrit d'abord, laissait au champ de courriel une colonne si étroite que son libellé passait à la ligne et décalait la rangée (vu sur la capture du format L) ; la table dit maintenant 7 rem et pourquoi.
2. **Faux** : Mantine (9.7.5 ici) accepte `color="initials"` sur `Avatar`, qui tire alors la couleur du nom. La capture le montre : Alice en bleu, Carla en orange, l'invitation en gris (`avatarInvitation`).
3. **Faux** : la fenêtre des membres est parcourue par le test « équipe (volet) : la créer, … inviter une correctrice » (`v2/contrats/pile/comptes.test.js:288`), qui y invite par la même rangée ; il passe dans la pile complète.
4. **Juste en partie, sans changement** : `telephone.lienNonCopie` prend bien `{lien}` (« Le lien n'a pas pu être copié : {lien} »). Ce sont exprès les mêmes clés que « Copier le lien » du menu « … », pour un message identique ; les déplacer serait un renommage sans effet, à faire le jour où le groupe `telephone` sera revu.
5. **Faux** : le propriétaire figure toujours dans `acces` (le serveur refuse de retirer le dernier propriétaire, `dernier-proprietaire` dans `v2/application/serveur/comptes-acces.js`, et la capture montre « Partagé avec 2 personnes » avec Alice) ; la liste n'est jamais vide.

## Arbitrage de Sylvain

(À compléter.)
