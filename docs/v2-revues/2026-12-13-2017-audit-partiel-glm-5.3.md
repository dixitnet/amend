# Audit partiel avant fusion (2026-12-13)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 658173 signes envoyés, 2504 reçus (et 8695 de réflexion) ; réflexion `low` ; 14 s ; arrêt : stop
- Diff audité : `v2/` de `99532b1` à `331d0c7` (8 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain rendu.

## Avis de l'auditeur

## Synthèse
Le diff porte sur la refonte du picto d'amend.ink (tuile colorée, 13/12/2026) : ADR 0008, feuille CSS, SVG de référence, favicon, composant `Marque` et tests. L'ensemble est cohérent, reste dans la couche design, et chaque nouvelle règle CSS porte bien sa clé de réglage. Les constats portent sur la table de l'ADR 0008 (colonne « Décision » inexacte pour le nouveau réglage), la justification devenue flottante de la couleur des agents, et le découpage du nom dans `Marque`, qui généralise la décision au-delà de « amend.ink ».

## Constats
1. **[mineur]** Documentation (ADR 0008, réglages décidés) — `v2/adr/0008-design.md:50`. La colonne « Décision » du nouveau réglage `css.picto.point` recopie celle de `css.picto.taille` (« option C9, taille de l'élément »), qui ne correspond pas : la décision réelle est celle du 13/12/2026, mentionnée seulement dans la colonne de valeur. La règle 3 de l'ADR exige que chaque réglage ait « sa décision » dans la table ; le contrat statique pourrait s'en satisfaire tandis que le lecteur est induit en erreur. Proposer de remplacer la colonne par « Sylvain, 13/12/2026 (mise à jour graphique : le point dans la couleur de la tuile) ». Même remarque, plus légère, pour `css.picto.couleur` (`v2/adr/0008-design.md:48`) : la décision du 13/12/2026 n'apparaît qu'en colonne de valeur.
2. **[question]** Simplicité / décisions — `v2/design/auteurs.js:22`. `COULEUR_AGENTS` reste le vert « qu'avait le picto jusqu'au 13/12/2026 » : la justification d'origine (« le vert du picto », ADR 0008, `couleurDePersonne`, 19/11/2026) disparaît avec la nouvelle tuile, et rien dans le diff ne montre une décision de Sylvain maintenant le vert des agents après ce changement. Le maintien est peut-être voulu (le vert reste « réservé aux commentaires et à Margo ») ; à confirmer, sinon à faire décider et noter dans l'ADR.
3. **[question]** Correction / cas limite — `v2/design/composants/Picto.jsx:14`. `nom.lastIndexOf('.')` colore le dernier point de n'importe quel nom d'instance, pas seulement celui d'« amend.ink » : un nom sans point passe bien (branche `nom`), mais un nom comme « éditions.exemple.fr » verrait son dernier point coloré, et un nom se terminant par un point colorerait un point final isolé. La décision dit « le point de "amend.ink" » ; si le nom est toujours « amend.ink », le code générique est une option « au cas où » ; sinon le comportement mérite d'être confirmé par Sylvain et noté.

## Points de grille sans remarque
2, 3, 5, 6, 7, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. **Juste, corrigé.** La colonne « Décision » de `css.picto.point` avait été recopiée de `css.picto.taille` ; elle porte maintenant la décision du 13/12/2026. Celle de `css.picto.couleur` aussi (piste 3, icônes en vermillon fixe ; l'ancienne décision du vert est rappelée).
2. **Question pour Sylvain.** Le vert de Margo et de Claude (`COULEUR_AGENTS`) est une décision à part (19/11/2026) ; il avait été pris parce que c'était celui du picto. Je l'ai laissé tel quel, sans nouvelle décision. Proposition : le garder (il distingue les agents des personnes et ne se confond pas avec la couleur de l'instance).
3. **Faux.** Le nom passé à `Marque` n'est pas un nom d'instance réglable : c'est la clé `application.nom`, « amend.ink » en français comme en anglais (`i18n/fr.json:3`, `i18n/en.json:3`), et le nom ne s'écrit jamais autrement (règle permanente du projet). Le découpage au dernier point reste correct si une traduction l'écrivait autrement, et un nom sans point est rendu tel quel.

## Arbitrage de Sylvain

13/12/2026 : « ok garde le vert pour Margo et Claude. le vermillon sur le reste du thème ». Constat 2 : le vert des agents est maintenu ; tout le reste de l'interface est en vermillon.
