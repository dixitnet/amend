# Audit partiel avant fusion (2026-12-31)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 441004 signes envoyés, 5604 reçus (et 23472 de réflexion) ; réflexion `low` ; 39 s ; arrêt : stop
- Diff audité : `v2/` de `ec439bb` à `b41dfae` (37 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Lot format S refait (accueil, barre basse, feuille, corrections une par une) : couches respectées, réglages tous documentés dans l'ADR 0008, traductions complètes et testées, pas de dépendance nouvelle. La logique d'annulation différée des corrections (`decisions.js`) est bien pensée mais contient un décalage d'indice à l'annulation et une mutation d'état pendant le rendu. La barre basse peut être effacée par un défilement décidé par l'application, contrairement à ce qu'annonce le code. Quelques fragilités mineures (dépendances d'effets, identification d'une marque au texte).

## Constats
1. **[important]** grille 6, `v2/application/client/Edition.jsx:993` — À l'annulation d'une décision, `allerALaCorrection(suggestions.liste.indexOf(rendue))` donne l'indice dans `suggestions.liste`, alors que le rang de la feuille est un indice dans `decisions.liste` (filtrée des corrections appliquées non encore retirées par l'éditeur, `decisions.js:60`). Les deux listes divergent tant que l'éditeur n'a pas refait sa liste au repos : la carte montrée après « Annuler » peut être une autre correction. Proposer : chercher le rang dans `decisions.liste` après l'annulation (la correction y revient), p. ex. `decisions.annuler(); allerALaCorrection(decisions.liste.indexOf(rendue))`.
2. **[important]** grille 6, `v2/design/composants/PageEditionS.jsx:110-118` — `useBarreEffacee` : `parLaPersonne` passe à `true` au premier toucher ou à la première molette et n'est jamais remis à `false`. Tout défilement ultérieur décidé par l'application (reprise de lecture `revenirAuBloc`, `suggestions.montrer`, aller à un titre), s'il dépasse le seuil, efface alors la barre basse — contrairement au commentaire de `PageEditionS.jsx:104-105` (« un défilement que l'application décide ne l'efface pas »). Proposer : remettre `parLaPersonne` à `false` après chaque événement de défilement traité, ou marquer les défilements programmatiques.
3. **[mineur]** grille 6, `v2/application/client/Edition.jsx:592` — `ouvrirCorrection` : si la correction touchée dans le texte est celle dont la décision attend (`decisions.liste` l'exclut), `indexOf` rend −1, ramené à 0 : la feuille s'ouvre sur la première correction au lieu de celle touchée. Proposer : retomber sur la correction en attente dans ce cas.
4. **[mineur]** grille 6, `v2/application/client/decisions.js:20-24` — `listeVue` / `appliquees` sont mutés pendant le rendu (effet de bord dans le corps du composant) : en Rendu concurrent ou double rendu, `appliquees` peut être remis à zéro entre deux rendus et laisser réapparaître une correction appliquée. Proposer : faire cette réinitialisation dans un `useEffect` sur `suggestions`.
5. **[mineur]** grille 6, `v2/application/client/Edition.jsx:599-601` — L'effet qui montre la correction de la feuille a pour dépendances `[volet, feuilleCorrections.vue]` mais lit `correctionS`, `formatS` et `suggestions` : cela ne marche que parce que `vue` change à chaque appel d'`allerALaCorrection` ; un appel futur qui changerait la liste sans toucher `vue` montrerait une correction périmée. Proposer : dépendre explicitement de `correctionS` (ou d'un identifiant stable).
6. **[mineur]** grille 6, `v2/adaptateurs/blocknote/index.jsx:1271-1274` — La marque touchée est identifiée par `dataset.id` + `textContent` : un texte qui change entre deux appuis (collaboration) fait traiter le second appui comme un premier (la feuille se rouvre au lieu d'écrire), et `dataset.id` absent donne la chaîne `"undefined"`. Proposer : comparer seulement l'identifiant de bloc, avec un repli si la marque a disparu.
7. **[question]** grille 2, `v2/adaptateurs/blocknote/index.jsx:104` — `MARQUES_A_MONTRER` cible les classes de rendu `.bn-suggestion-mark`, `.bn-suggestion-node`, `.bn-thread-mark`. Ces classes sont-elles une API publique de BlockNote (déjà utilisées ailleurs, p. ex. `.bn-thread-mark` dans les tests) ou un détail d'implémentation qu'une montée de version peut renommer ? Si c'est un détail, un contrat devrait le vérifier.
8. **[question]** grille 1/ADR 0008, `v2/design/composants/Feuille.jsx:27-31` — `Feuille` pose directement `--amend-feuille-hauteur` par `style.setProperty`. Le précédent `--amend-zone-hauteur` est décrit dans l'ADR comme « des mesures, pas des valeurs de design » ; ici c'est une hauteur de geste, même nature, mais l'ADR ne le dit pas pour la feuille. À faire confirmer par Sylvain ou noter dans l'ADR.
9. **[mineur]** grille 7, `v2/application/client/AccueilS.jsx:11-24` — `jourDe` (pluriel d'Intl, année conditionnelle, majuscule initiale) n'a pas de test unitaire, alors que les règles exigent des tests nombreux sur ce genre de fonction pure ; elle n'est couverte qu'indirectement. Proposer : un petit test unitaire (aujourd'hui, hier, cette année, année différente).
10. **[question]** grille 7, `v2/contrats/pile/telephone.test.js:476-482` — Le test « Aa » ne vérifie que l'attribut `inputmode`, pas que le clavier se ferme réellement (l'astuce `blur(); focus()` synchrone peut être coalescée par le navigateur). Le comportement réel n'est vérifiable que sur l'iPhone ; à noter comme limite du test, à confirmer à l'essai.
11. **[mineur]** grille 6, `v2/application/client/decisions.js:42-52` — L'effet d'application au départ s'exécute aussi au démontage immédiat (React StrictMode en développement monte/démonte une fois) : une décision qui attendrait serait appliquée d'office au premier montage. Sans conséquence en production, mais surprenant en développement ; un garde (déjà monté) l'éviterait.

## Points de grille sans remarque
2 (hors la question 7), 3, 5, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides
- 7 : citations valides
- 8 : citations valides
- 9 : citations valides
- 10 : citations valides
- 11 : citations valides

## Réponse de Claude

1. *Juste*, corrigé : le rang est compté parmi les corrections qui restent.
2. *Juste*, corrigé : le geste de la personne finit avec le défilement (200 ms de repos, réglage `barreBasse.repos`), élan compris.
3. *Juste*, corrigé autrement : la feuille ne bouge pas, puisqu'elle propose déjà d'annuler cette décision.
4. *Faux* : la remise à zéro n'a lieu que si l'éditeur a donné une nouvelle liste ; un second rendu avec la même liste ne change rien. Dans un effet, la correction traitée réapparaîtrait le temps d'un rendu.
5. *Voulu* : le texte ne doit défiler que sur un geste dans la feuille, pas à chaque changement de la liste (quelqu'un d'autre écrit).
6. *Laissé* : comparer le seul bloc ferait écrire au premier appui sur une seconde correction du même paragraphe. Si le texte change entre deux appuis, il en faut un de plus.
7. Les deux premières classes sont déjà utilisées par l'adaptateur pour le clic sur une correction ; les trois sont vérifiées dans un vrai navigateur par les essais du format S : une version de BlockNote qui les renommerait les ferait échouer.
8. *Juste*, noté dans l'ADR 0008.
9. *Juste*, corrigé : `jours.js` et son essai.
10. *Juste*, déjà dit à Sylvain : la barre sur le clavier se vérifie sur un iPhone.
11. *Faux* : au premier montage, aucune décision n'attend, il n'y a rien à appliquer.

Trouvé en plus par les essais : un clic sur une carte de commentaire ouvrait l'écriture (corrigé avant l'audit) ; les dates de l'accueil sont dans un élément `time`.

## Arbitrage de Sylvain

(À compléter.)
