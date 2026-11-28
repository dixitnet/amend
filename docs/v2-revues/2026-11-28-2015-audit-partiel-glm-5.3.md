# Audit partiel avant fusion (2026-11-28)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 548011 signes envoyés, 2566 reçus (et 4980 de réflexion) ; réflexion `low` ; 10 s ; arrêt : stop
- Diff audité : `v2/` de `6db9400` à `3c97f7a` (4 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce lot ajoute le suivi de la zone visible (clavier ouvert, Safari) au bandeau de la page d'essai du clavier, avec une règle CSS cléée sur un réglage décidé, un effet React dans le design et un test de pile. L'ensemble respecte les couches et l'ADR 0008 (variable mesurée à l'exécution, pas une valeur de design, comme l'exception `css.telephone.palette`). Les constats portent surtout sur la robustesse du test et un effet de bord possible du `transform` permanent.

## Constats
1. **[question]** Grille 7 (tests), `v2/contrats/pile/essai-clavier.test.js:93` — Le test suppose que la position « barre dans le bandeau » est active au moment de la vérification (l'effet de `PageEssaiClavier.jsx:53` ne s'abonne que si `barreDansLeBandeau` est vrai). Si la page d'essai démarre sur une autre des trois positions, ou si un test précédent a changé le choix, le bandeau ne bouge pas et l'assertion `decalage === 120` échoue sans que le code soit en cause. Vérifier que le test sélectionne explicitement la position « bandeau » avant les lignes 93-101, ou l'y ajouter.
2. **[mineur]** Grille 7 (tests), `v2/contrats/pile/essai-clavier.test.js:97` — Après le `delete` de la propriété simulée et le second `scroll` (lignes 97-98), le test ne vérifie pas que le bandeau revient à sa place (transform à 0) : le nettoyage du comportement n'est pas couvert. Ajouter une lecture de la matrice après le retour à zéro.
3. **[mineur]** Grille 6 (correction), `v2/design/feuilles/essai-clavier.css:45` — La règle applique `transform: translateY(...)` au bandeau dans tous les cas (même quand la barre n'y est pas, avec 0 px par défaut). Un `transform` crée un contexte d'empilement permanent : sur cette page d'essai, les palettes flottantes de BlockNote (`css.editeur.palettes`, calées sur l'AppShell) pourraient passer derrière ou devant le bandeau selon l'ordre d'empilement. Restreindre la règle à l'état « barre dans le bandeau » (un attribut `data-…` déjà posé par le composant, par exemple) ou vérifier visuellement que rien ne change.
4. **[question]** Grille 7 (tests), `v2/contrats/pile/essai-clavier.test.js:94` — `Object.defineProperty(window.visualViewport, 'offsetTop', …)` puis `delete` : ce masquage de la propriété native fonctionne dans Chromium, mais la fragilité multi-navigateurs (Firefox, WebKit, où la suite semble aussi tourner d'après le commentaire ligne 106) n'est pas établie ici. Si la suite tourne sur plusieurs moteurs, vérifier que ce passage y passe ; sinon le noter dans le test.

## Points de grille sans remarque
1, 2, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. **Faux.** La position « Dans le bandeau, clavier ouvert » est celle par défaut, et le test le vérifie avant ce passage (`isChecked()` sur ce bouton radio, plus haut dans le même test) ; il n'y a qu'un test dans le fichier, sur une page neuve. La barre est d'ailleurs utilisée dans le bandeau juste avant (« Citation »).
2. **Juste, corrigé.** Le test lit maintenant la position deux fois : 120 pendant le glissement, 0 une fois la zone visible revenue.
3. **Faux.** Le bandeau est déjà un contexte d'empilement (`position: sticky` et `z-index`, `css.telephone.bandeau`) : le `transform` à 0 n'en crée pas de nouveau, et l'ordre avec les palettes de BlockNote ne change pas. Il fait aussi du bandeau le repère des descendants en position fixe, mais il n'en contient aucun (la barre et son panneau y sont dans le flux).
4. **Hors sujet pour l'audit, vérifié ailleurs.** La suite tourne sur Chromium, Firefox et WebKit dans le workflow « v2 » de GitHub avant toute fusion : c'est lui qui tranche. La propriété simulée est posée sur l'objet lui-même (elle masque l'accesseur du prototype), ce que les trois moteurs acceptent en principe ; un échec se verra là.

## Arbitrage de Sylvain

(À compléter.)
