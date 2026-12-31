# Audit partiel avant fusion (2026-12-31)

- Auditeur : Mistral, modèle `mistral-5-flash` ; consommation : 229549 signes envoyés, 3624 reçus (et 40491 de réflexion) ; réflexion `low` ; 80 s ; arrêt : stop
- Diff audité : `v2/` de `0202aca` à `d8d885b` (13 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; fusion demandée par Sylvain quand tout est vert (31/12/2026).

## Avis de l'auditeur

## Synthèse
Le regroupement des corrections peut franchir du contenu sûr et le compteur peut écraser des passages internes à un bloc. La phrase des cartes est assemblée hors catalogues et plusieurs boutons subsistent par carte pour les lecteurs d’écran. Les tests ne rejouent pas la décision multi-auteurs, et le diff mélange design et technique.

## Constats
1. **[grave] — 6. Correction — `v2/adaptateurs/blocknote/suggestions.js:198`, `v2/adaptateurs/blocknote/suggestions.js:212`, `v2/adaptateurs/blocknote/suggestions.js:224`**  
   `rienDeSur` examine seulement la marque du bloc ou celle de son `firstChild` : un bloc dont le premier enfant est proposé, mais dont les enfants suivants contiennent du texte sûr, est franchi. `reunir` peut alors réunir des corrections séparées par du contenu sûr et étendre la plage de la décision. Parcourir tout le contenu intermédiaire et ajouter ce cas limite aux tests.
2. **[important] — 6. Correction — `v2/adaptateurs/blocknote/suggestions.js:461`, `v2/adaptateurs/blocknote/suggestions.js:465`, `v2/adaptateurs/blocknote/suggestions.js:466`**  
   Après l’appel récursif, le premier bloc attribué force `n = avant + 1`, même si plusieurs passages séparés par du texte sûr viennent d’être comptés dans ce bloc : ils sont ramenés à un. Ne compacter que l’incrément dû au bloc voisin, sans écraser le compte interne, et tester des passages imbriqués.
3. **[important] — 9. Traductions — `v2/application/client/Edition.jsx:327`**  
   `ligne` traduit chaque partie puis assemble ces phrases avec `Intl.ListFormat`, contrairement à l’interdiction des phrases assemblées par morceaux (règle 26) ; la grammaire de l’ensemble ne figure dans aucun catalogue. Faire produire un message ICU complet à paramètres nommés, ou soumettre explicitement cette exception à Sylvain.
4. **[important] — 6. Correction — `v2/design/composants/PanneauSuggestions.jsx:126`, `v2/design/composants/PanneauSuggestions.jsx:127`**  
   Les passages suivants restent des `UnstyledButton` dans l’arbre d’accessibilité : `tabIndex={-1}` ne retire que leur tabulation, et ils n’ont pas le `aria-label` portant la phrase entière. Le commentaire annonce pourtant un seul bouton par carte. Rendre ces passages non interactifs, ou leur donner le même nom et le même comportement, et vérifier le nombre de boutons dans le test.
5. **[important] — 7. Tests — `v2/tests/unitaires/blocknote-suggestions.test.js:83`, `v2/contrats/pile/relecture.test.js:120`, `v2/tests/design/composants.test.js:898`**  
   Le cas multi-auteurs ne vérifie que la forme de la liste et le HTML ; le parcours de pile ne couvre que deux paragraphes neufs. Ajouter un Accepter/Refuser de bout en bout sur une `ensemble` de deux auteurs, ainsi qu’une comparaison du compteur et du nombre de cartes pour les cas de `reunir` et `compterSuggestions`.
6. **[important] — 1. Couches — `v2/adaptateurs/blocknote/suggestions.js:188`, `v2/application/client/Edition.jsx:327`, `v2/design/composants/ChoixDeMenu.jsx:1`**  
   Ce diff modifie ensemble les couches adaptateur, application et design, contrairement aux règles 5 et 20 imposant des lots techniques et de design séparés. Scinder le lot technique et le lot design, avec leurs tests respectifs.
7. **[mineur] — 6. Correction — `v2/adaptateurs/blocknote/suggestions.js:240`, `v2/adaptateurs/blocknote/suggestions.js:244`**  
   Le `@returns` n’énumère toujours pas le type `ensemble` et ne déclare pas la propriété `parties`, bien que le code et l’application les utilisent. Mettre à jour ce contrat JSDoc pour éviter un type documenté faux.

## Points de grille sans remarque
2, 3, 4, 5, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides
- 7 : citations valides

## Réponse de Claude

1. **Juste et corrigé.** Entre deux corrections de blocs, chaque bloc traversé doit maintenant être proposé lui-même ; un bloc en place dont seul le contenu est proposé les sépare. Test unitaire ajouté.
2. **À moitié juste, sans changement.** Le cumul remplace bien le compte interne, mais seulement pour un bloc entièrement neuf, dont tout le contenu est proposé : il n'y a pas de texte sûr dedans. Ce nombre ne sert qu'à la phrase de la fenêtre d'export en Lire.
3. **Faux.** Chaque phrase est un message complet du catalogue ; `Intl.ListFormat` énumère des phrases entières dans la langue de la personne, ce que la règle 26 demande pour les formats.
4. **Juste et corrigé.** Les passages suivants ne sont plus des boutons.
5. **Juste et corrigé** pour l'essentiel : test de pile, deux ajouts collés de deux personnes, acceptés puis refusés.
6. **Faux.** Le script montre le lot entier ; design et technique sont dans des commits séparés.
7. **Juste et corrigé.**

## Arbitrage de Sylvain

(À compléter.)
