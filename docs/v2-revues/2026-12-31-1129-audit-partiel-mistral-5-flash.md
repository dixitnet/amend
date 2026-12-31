# Audit partiel avant fusion (2026-12-31)

- Auditeur : Mistral, modèle `mistral-5-flash` ; consommation : 567829 signes envoyés, 3345 reçus (et 126703 de réflexion) ; réflexion `low` ; 286 s ; arrêt : stop
- Diff audité : `v2/` de `74440ef` à `b089fe9` (55 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le défaut le plus certain concerne les tests : le nouveau choix de mode produit des `menuitemradio`, que les scénarios recherchent encore comme des `menuitem`.  
La temporisation d’annulation fait également avancer la correction affichée sans nécessairement amener le texte à son passage.  
Rien de nouveau à signaler sur les droits serveur, les exports/NFC ou les licences ; la construction du menu d’actions reste à vérifier.

## Constats
A1. **[important] Point 7 — Tests — `v2/design/composants/PageEditionS.jsx:38`, `v2/design/composants/Coquille.jsx:157`, `v2/contrats/pile/telephone.test.js:39`, `v2/exploitation/campagne/gestes.mjs:70`**  
`ChoixDuMode` renseigne toujours `coche`, donc `ElementsDeMenu` pose `role="menuitemradio"` ; or `passerEn` et la campagne chercheront des `menuitem`, qui ne correspondent pas à ce rôle. Ces parcours échoueront ou attendront un élément inexistant : utiliser `getByRole('menuitemradio')` dans le test et dans `choisirMode`/`modesOfferts` (`v2/exploitation/campagne/gestes.mjs:91`).

A2. **[important] Point 6 — Correction — `v2/application/client/decisions.js:65`, `v2/application/client/Edition.jsx:599`, `v2/application/client/Edition.jsx:601`**  
Quand le minuteur applique seul la décision, `correctionS` passe à la suivante, mais l’effet qui appelle `suggestions.montrer` ne dépend que de `volet` et `feuilleCorrections.vue`, inchangés : la carte avance sans que le texte aille au nouveau passage. Déclencher aussi ce déplacement à la fin du minuteur, ou faire dépendre l’effet de l’identité de `correctionS`, et vérifier ce déplacement dans le test de temporisation.

A3. **[question] Point 6 — Correction — `v2/application/client/Edition.jsx:1105`, `v2/application/client/Edition.jsx:1110`, `v2/design/composants/PageEditionS.jsx:82`**  
`action('lien')` et `action('dupliquer')` sont insérés sans garde, puis `ActionsEnFeuille` déréférence directement `a.cle` et `a.surClic`. Si l’une de ces actions est absente pour un rôle, ouvrir « … » plante sur `undefined` ; la construction de `actions`, hors diff, ne permet pas de trancher. Confirmer leur présence pour tous les rôles, sinon filtrer les entrées absentes comme déjà fait pour `supprimer`.

A4. **[mineur] Point 6 — Correction — `v2/adaptateurs/blocknote/index.jsx:1270`, `v2/adaptateurs/blocknote/index.jsx:1271`, `v2/adaptateurs/blocknote/index.jsx:1274`**  
L’état « marque déjà montrée » est une chaîne formée du bloc et de `textContent` : deux corrections ou fils distincts, dans le même bloc et portant le même texte, sont confondus, et le premier appui sur le second peut ouvrir l’écriture au lieu de le montrer. Utiliser un identifiant stable de suggestion/fil, ou à défaut comparer aussi l’élément et sa position, avec un cas de test à textes identiques.

A5. **[mineur] Points 7 et 9 — Tests et traductions — `v2/contrats/pile/affichage.test.js:63`, `v2/contrats/pile/affichage.test.js:67`**  
Pour exempter les dates produites par `Intl`, le contrôle de pseudo-langue ignore désormais tout le contenu des éléments `<time>` : une phrase française en dur placée dans l’un d’eux ne sera plus détectée. Restreindre l’exemption aux dates effectivement produites par `jourDe`, par exemple avec un attribut dédié ou une comparaison à leur valeur `Intl` attendue.

## Points de grille sans remarque
1, 2, 3, 4, 5, 8, 10

## Citations vérifiées par le script

- A1 : citations valides
- A2 : citations valides
- A3 : citations valides
- A4 : citations valides
- A5 : citations valides

## Réponse de Claude

Portée : tout le lot du format S (déjà en ligne, relu une première fois par GLM-5.3) et le correctif de Yjs du jour.

- A1. *Faux* pour les essais, *juste* sur un autre point. `Menu.Item` de Mantine impose `role="menuitem"` après nos propriétés : les essais trouvent bien leurs éléments (ils passent). Mais notre `menuitemradio` est donc sans effet, et un lecteur d'écran n'annonce pas le mode ou le rôle choisi, marqué seulement par la coche. Mineur, antérieur à ce lot ; Mantine a `Menu.RadioItem` pour cela : lot de design proposé à Sylvain.
- A2. *Faux* : la correction décidée quitte la liste, et le texte va à la suivante, dès l'appui (`decider` appelle `allerALaCorrection`). À la fin du délai, `correctionS` ne change pas. Ne pas faire défiler le texte à chaque changement de la liste est voulu (réponse 5 de l'audit précédent).
- A3. *Faux* : « lien » et « dupliquer » sont dans `actions` sans condition, quel que soit le rôle.
- A4. *Juste*, laissé : il faut deux marques de même texte dans le même paragraphe, touchées l'une après l'autre ; la conséquence est que l'écriture s'ouvre un appui trop tôt.
- A5. *Juste*, laissé : un seul élément `time` existe, rempli par `jourDe` ; un attribut de plus ne servirait qu'au contrôle.

L'auditeur n'a rien relevé sur le correctif de Yjs. Le défaut des deux corrections parties ensemble, antérieur au lot, n'avait été vu par aucun audit : il a été trouvé par le signalement de Sylvain.

## Arbitrage de Sylvain

(À compléter.)
