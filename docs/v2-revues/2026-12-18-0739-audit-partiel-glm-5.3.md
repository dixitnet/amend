# Audit partiel avant fusion (2026-12-18)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 678429 signes envoyés, 3049 reçus (et 9044 de réflexion) ; réflexion `low` ; 21 s ; arrêt : stop
- Diff audité : `v2/` de `230b72d` à `4157fd1` (5 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot adapte l'extension « limites du suivi » au retrait de la proposition de mise en forme en mode Corriger (18/12/2026) et neutralise le lien automatique de BlockNote sur la frappe des autres, avec des tests de pile et un test unitaire. L'architecture est respectée (les imports de fondations dans `contrats/` sont permis par le graphe). Les principaux points à examiner sont la robustesse du mécanisme `suiteDistante`, qui repose sur un ordonnancement précis entre transaction distante, transaction locale et mise à jour de la vue, et l'absence de test unitaire des nouvelles fonctions purement testables.

## Constats
1. **[question]**, grille 6, `v2/extensions/limites-du-suivi/index.js:149` et `v2/extensions/limites-du-suivi/index.js:170` — le blocage du lien automatique distant repose sur `apresDistant` remis à zéro par `view.update` : si BlockNote dispatch sa transaction de lien automatique de façon asynchrone, après la mise à jour de la vue (ou si la vue ne se met pas à jour entre deux transactions), la transaction ne satisfait plus `tr.before === apresDistant` et le lien passe. Proposer une vérification du comportement réel de dispatch de BlockNote (ou un test de pile qui force ce séquencement) pour trancher.
2. **[important]**, grille 7, `v2/tests/unitaires/limites-du-suivi.test.js:70` — `suiteDistante` et l'enchaînement du `filterTransaction` (l'ordre collaboration → suite distante → actif → suppression → forme) ne sont couverts que par les tests de pile, lents et dépendants du navigateur ; `suiteDistante` est une fonction pure testable sans éditeur. Ajouter un test unitaire de `suiteDistante` (marques de forme seules vs mélangées) et, si possible, de l'ordre des branches.
3. **[mineur]**, grille 7, `v2/contrats/pile/relecture.test.js:1444` et `v2/contrats/pile/relecture.test.js:1479` — `attendre(2000)` et `attendre(1500)` sont des attentes arbitraires : le test peut échouer sur une machine lente ou passer à côté d'un défaut sur une machine rapide. Remplacer par une attente conditionnelle (comme la boucle de la ligne 1501, d'ailleurs déjà utilisée dans ce même fichier).
4. **[question]**, grille 6, `v2/extensions/limites-du-suivi/index.js:173` — en mode Corriger, une mise en forme posée sans sélection est écartée silencieusement (`return false` sans `non(MISE_EN_FORME)`), ce qui est voulu pour le lien automatique, mais toute voie future sans raccourci et sans sélection disparaîtrait sans message pour la personne. Confirmer que ce silence est un choix, ou le noter dans le commentaire.
5. **[mineur]**, grille 2, `v2/extensions/limites-du-suivi/index.js:131` — `formesDuSchema` ajoute `'link'` en dur aux noms du `styleSchema` : si BlockNote expose déjà le style « link » dans `styleSchema` (ce qui est probable), l'entrée est dupliquée sans effet, mais si le nom de la marque diverge du nom du style, le lien ne serait pas couvert. Vérifier une fois dans un contrat que le nom de la marque du lien figure bien dans l'ensemble construit.

## Points de grille sans remarque
1, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Faux.** Le lien automatique de BlockNote est un `appendTransaction` (`src/extensions/tiptap-extensions/Link/helpers/autolink.ts`) : ProseMirror l'appelle dans `applyTransaction`, de façon synchrone, et filtre la transaction ajoutée avant de rendre la main ; la vue n'est mise à jour qu'ensuite (`prosemirror-state`, `applyTransaction`, lu). Le test de pile « ni chez l'éditrice qui reçoit la frappe » le vérifie dans le vrai séquencement.
2. **Juste, corrigé.** Test unitaire de `suiteDistante` ajouté (lien seul, lien et frappe, commentaire, transaction vide). L'ordre des branches reste couvert par la pile (quatre tests du 18/12).
3. **Hors sujet pour l'essentiel.** L'attente de 2 s laisse le serveur enregistrer le texte avant que le test le lise par l'API interne ; celle de 1,5 s précède une vérification d'absence (pas de lien chez l'éditrice), qu'aucune attente conditionnelle ne peut remplacer. Même usage que le reste du fichier.
4. **Juste, précisé.** Le silence est voulu (le lien automatique suit la frappe ; un message à chaque espace serait faux) ; le commentaire le dit maintenant, avec la limite.
5. **Faux.** Dans BlockNote, le lien n'est pas un style mais un contenu en ligne, porté par la marque `link` ; elle n'est pas dans `styleSchema`, d'où son ajout. Le test de pile du collage vérifie que le lien est bien refusé.

## Arbitrage de Sylvain

(À compléter.)
