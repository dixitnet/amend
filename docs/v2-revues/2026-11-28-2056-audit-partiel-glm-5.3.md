# Audit partiel avant fusion (2026-11-28)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 556637 signes envoyés, 1989 reçus (et 10018 de réflexion) ; réflexion `low` ; 15 s ; arrêt : stop
- Diff audité : `v2/` de `6708cb5` à `ba9f1cf` (5 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff remplace le suivi du bandeau par le montage « cadre fixe » de Docs (position « dans le bandeau »), avec ADR, feuille, composant et test mis à jour de façon cohérente. Le respect des couches et des traductions est bon ; la couverture de test suit le changement. Deux points légers : une écriture directe de styles DOM dans le design sans exception notée comme celle de `css.telephone.palette`, et une assertion de test dont la portée mérite d'être précisée.

## Constats
1. **[question]** Grille 1/9 (design, ADR 0008) — `v2/design/composants/PageEssaiClavier.jsx:63` et `:64` : l'effet écrit des styles en direct (`el.style.setProperty('--amend-zone-haut'…)`, `--amend-zone-hauteur`), et la feuille `v2/design/feuilles/essai-clavier.css:53-54` consomme ces variables. L'ADR 0008 interdit tout attribut `style` dans `v2/design/` ; le précédent d'écriture de variable à l'exécution (`--amend-bandeau-hauteur`, `PageEditionS.jsx`) est une **exception assumée et notée** par Sylvain (`css.telephone.palette`), ce qui n'est pas le cas ici. Ce sont des mesures à l'exécution, pas des valeurs de design, mais l'exception devrait être inscrite dans la table de l'ADR 0008 pour que le contrat statique et le lint restent cohérents. Proposer à Sylvain de la noter, comme pour `css.telephone.palette`.
2. **[mineur]** Grille 7 (tests) — `v2/contrats/pile/essai-clavier.test.js:100` : `pageFixe: document.documentElement.scrollHeight <= innerHeight` est trivialement vrai dès que le cadre est en `position: fixed` (le corps de la page est vide), donc l'assertion de la ligne 105 ne distingue pas ce montage d'un cadre mal réglé qui déborderait ; ce sont `texteDefile` et `bandeauImmobile` qui portent la vérification. Suggestion : mesurer plutôt que le corps ne défile pas (`documentElement.scrollTop` reste 0 après `texte.scrollTop = 200`), pour que le libellé « la page tient dans la zone visible » soit réellement éprouvé.

## Points de grille sans remarque
2, 3, 4, 5, 6, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides

## Réponse de Claude

1. **Juste sur la trace, corrigé.** Ce sont bien des mesures à l'exécution (la hauteur et le haut de la zone visible), pas des valeurs de design, et le lint les accepte (aucun attribut `style` en JSX, aucune valeur écrite en dur). La ligne `css.essaiClavier.cadre` de l'ADR 0008 nomme maintenant les deux variables et leur nature, comme pour `--amend-bandeau-hauteur`. La décision vient de la demande de Sylvain du 28/11/2026, citée dans la ligne.
2. **Faux.** La mesure n'est pas triviale : dans les deux autres positions, la page défile et `scrollHeight` dépasse la hauteur de l'écran ; elle ne devient vraie que parce que le cadre est fixe, ce qui est précisément ce qu'on veut constater. `documentElement.scrollTop` resterait à 0 dans tous les montages après un `texte.scrollTop = 200`, et ne prouverait rien. Les deux autres mesures (le texte défile, le bandeau ne bouge pas) complètent.

## Arbitrage de Sylvain

(À compléter.)
