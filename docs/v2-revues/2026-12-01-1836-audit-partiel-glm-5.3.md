# Audit partiel avant fusion (2026-12-01)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 550759 signes envoyés, 1864 reçus (et 3328 de réflexion) ; réflexion `low` ; 17 s ; arrêt : stop
- Diff audité : `v2/` de `fd3cd6c` à `576928e` (2 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff applique une décision de Sylvain du 01/12/2026 (création toujours à la racine de Mes documents) et l'accompagne d'un test de pile. Le changement est propre, localisé à la couche application, sans texte en dur ni atteinte aux frontières. Deux remarques de test et une question sur l'exhaustivité du menu « … » des autres lieux.

## Constats
1. **[mineur]** Grille 7 (tests), `v2/contrats/pile/comptes.test.js:149` et `v2/contrats/pile/comptes.test.js:177` — Le titre du test annonce que le menu « … » de Mes documents « crée un document **ou un dossier** », mais seule la création de document y est exercée ; l'entrée « Nouveau dossier » du menu est attendue (`waitFor`, ligne 177) sans jamais être cliquée, et la création de dossier n'est testée que par le bouton « Nouveau » du haut (ligne 154). Proposer de cliquer aussi l'entrée du menu (ou de revoir le titre du test).
2. **[question]** Grille 6 (correction), `v2/application/client/voletDocuments.jsx:176` et `v2/application/client/voletDocuments.jsx:539` — Le commentaire dit que la création « ailleurs » se fait « par le menu "…" du lieu (Mes documents, **une équipe, un dossier**) », mais le diff ne pose `actions` que sur l'entrée « Mes documents ». Les équipes et dossiers ont-ils déjà leur menu « … » avec « Nouveau document » (via `arbreEspace` ou le code existant) ? Si non, le comportement annoncé est incomplet ; si oui, rien à faire.
3. **[mineur]** Grille 7 (tests), `v2/contrats/pile/comptes.test.js:163` — Le sélecteur `div:has(> div > button)` pour repérer le conteneur du dossier est fragile (il dépend de la structure d'imbrication des composants de présentation, qu'un lot de design peut changer sans que la logique bouge). Proposer un repère plus stable (un `data-…` ou un rôle) posé par le composant technique.

## Points de grille sans remarque
1, 2, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. **Juste, corrigé.** Le test crée aussi un dossier par le menu « … » de Mes documents.
2. **Faux.** Les équipes et les dossiers ont déjà leur menu « … » avec « Nouveau document » et « Nouveau dossier » (`actionsEquipe` et `actionsDossier`, `voletDocuments.jsx`) ; seul Mes documents n'en avait pas.
3. **Hors sujet.** Le même repère sert déjà au test des dossiers et à l'outil `menuDe` des tests de pile ; le remplacer serait un lot à part, pour tous ces tests à la fois.

## Arbitrage de Sylvain

(À compléter.)
