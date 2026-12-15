# Audit partiel avant fusion (2026-12-15)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 655800 signes envoyés, 2665 reçus (et 5388 de réflexion) ; réflexion `low` ; 52 s ; arrêt : stop
- Diff audité : `v2/` de `2d7259d` à `a43d417` (4 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff ajoute une fonction `amorcerTexte` dans l'adaptateur BlockNote serveur, appelée par l'outil « ajouter » de Margo pour donner une structure aux documents jamais remplis, avec deux tests (service et pile). Le placement en couches est correct et le besoin est couvert. Je relève surtout une écriture dans le texte effectuée avant la vérification des droits et avant la validation complète des ajouts, une valeur de retour calculée mais jamais utilisée, et une condition de course possible sur document vide.

## Constats
1. **[important]** Sécurité et droits — `v2/application/serveur/margo.js:700-701` : l'amorce est écrite dans le texte (`collaboration.ecrireTexte`) avant `lireEtat` (ligne 702), donc avant toute vérification que l'auteur de l'appel a le droit d'écrire ce document. Si y/hub refuse ensuite, l'ordre est inversé ; si l'outil est appelé par un lecteur sur un document vide, on tente une écriture au nom de `auteur` sans contrôle préalable de notre serveur. Proposer de déplacer l'amorce après `lireEtat` (et après validation des ajouts).
2. **[important]** Correction — `v2/application/serveur/margo.js:700-706` : l'amorce est posée avant la boucle qui construit `motifs` ; si tous les ajouts sont invalides (types inconnus), la fonction rend une erreur mais le texte a déjà été modifié (un paragraphe vide écrit, attribué à l'auteur). Effet de bord sur appel échoué. Même remède : n'écrire qu'une fois les ajouts validés.
3. **[mineur]** Simplicité — `v2/adaptateurs/blocknote/serveur.js:78` : `amorcerTexte` calcule et retourne `texte` (`Y.mergeUpdates`, coûteux) qu'aucun appelant n'utilise (`margo.js:701` ne prend que `mise`). Option « au cas où » contraire à la sobriété ; proposer de ne retourner que `mise`, ou de justifier l'usage.
4. **[question]** Correction (condition de course) — `v2/application/serveur/margo.js:700-701` : entre `lireTexte` et `ecrireTexte`, une autre écriture (frappe d'une personne, second appel concurrent de l'outil) peut remplir le texte ; la mise d'amorce s'appliquera quand même et ajoutera un paragraphe vide en tête. y/hub fusionne les mises, donc pas de perte, mais un paragraphe vide parasite est possible. À mesurer ou à documenter comme acceptable.
5. **[question]** Tests — `v2/contrats/pile/administration.test.js:152` : le test utilise `connexion(ADMIN)` sans que le diff montre son import (seule la ligne d'import de `outils.mjs` change, ligne 7) ; si `connexion` n'est pas déjà importée dans ce fichier, le test ne passe pas. À vérifier hors diff.

## Points de grille sans remarque
1 (couches), 2 (API publique), 3 (redondance amont), 8 (exports), 9 (traductions), 10 (licences).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Faux sur les droits, juste sur l'ordre** : les droits sont vérifiés avant tout appel d'outil (`v2/application/serveur/connecteur.js:155-156` : lire, puis la capacité `suggerer` pour « ajouter » ; Margo, de même, n'est ouverte qu'avec cette capacité). Un lecteur n'atteint jamais `ajouter`. L'amorce est désormais écrite après la lecture et la validation des ajouts (point 2). À noter pour Sylvain : un correcteur, qui ne peut que proposer, fait ainsi écrire dans le texte le paragraphe vide d'un document jamais rempli ; c'est le paragraphe que l'éditeur affiche déjà, sans contenu.
2. **Juste**, corrigé : l'amorce n'est écrite que s'il reste au moins un ajout à poser, juste avant la pose. Le test de service le vérifie (un ajout de type inconnu sur un document vide le laisse sans structure).
3. **Juste**, corrigé par le même déplacement : le texte rendu par `amorcerTexte` sert maintenant à poser les blocs, sans relire le document.
4. **Question, acceptée** : une première frappe dans la même fraction de seconde laisserait un paragraphe vide en tête, sans perte. Sylvain a retenu cette solution en connaissant ce cas (« 2 », 15/12/2026) ; c'est noté au journal.
5. **Faux** : `connexion` est définie dans le fichier même (`v2/contrats/pile/administration.test.js`, au début), et le test passe dans la pile.

## Arbitrage de Sylvain

(À compléter.)
