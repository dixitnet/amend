# Audit partiel avant fusion (2026-12-17)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 793771 signes envoyés, 2840 reçus (et 9412 de réflexion) ; réflexion `low` ; 54 s ; arrêt : stop
- Diff audité : `v2/` de `bc271ee` à `3b6db72` (12 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Lot de design et d'application pour le format S (étape 1 du 17/12/2026) : les tiroirs reprennent les volets de L, la présence réduite, le compte sous l'avatar, les cibles tactiles de 44 px et les zones réservées de l'iPhone. L'ensemble est cohérent avec les décisions notées dans l'ADR 0008 et bien testé (nouveaux contrats de pile pour les tiroirs, la présence, les cibles). Quelques points à éclaircir : la condition d'affichage du volet droit au format S, le bandeau collant face aux zones réservées, et deux détails de simplicité.

## Constats
1. **[question]** Grille 6 (correction), `v2/application/client/Edition.jsx:794` — l'ancien code n'affichait le volet droit du format S que si des onglets étaient présents (`ongletsPresents.length && (suggestions || peutMargo || listeFils || avecNotes)`) ; le nouveau rend le bouton dès que `avecVoletDroit` est vrai. Si `avecVoletDroit` (défini hors diff) a une sémantique différente, le bouton du volet droit pourrait apparaître au format S sans contenu derrière. À vérifier, et aligner si besoin.
2. **[question]** Grille 6 (correction), `v2/design/feuilles/tactile.css:41` et `v2/design/feuilles/telephone.css:10` — `.amend-cadre-s` reçoit un `padding-top` de zone réservée, mais le bandeau reste `position: sticky; top: 0` : si le conteneur de défilement est la page, le bandeau collera au bord haut du viewport et remontera dans la zone de l'encoche en défilant. Le test `css.telephone.cadre` mesure-t-il ce cas ? À vérifier sur un vrai iPhone ou un viewport simulé avec `safe-area-inset-top` non nul.
3. **[mineur]** Grille 4 (simplicité), `v2/application/client/Edition.jsx:769` — `if (formatS) setVolet(null)` dans le clic sur une personne de la présence : au format S, la présence réduite vit dans le bandeau, pas dans un tiroir ; fermer le volet n'a pas d'effet utile ici (contrairement au titre du plan, ligne 786, où le tiroir recouvre le texte). Proposer de retirer cette ligne.
4. **[mineur]** Grille 7 (tests), `v2/contrats/pile/telephone.test.js:402` — le test de présence vérifie que le menu s'ouvre et se ferme, mais pas que « Aller au curseur de Edith » fait défiler le texte jusqu'à son curseur, qui est le comportement annoncé par le libellé du menu. Ajouter une assertion sur la position de défilement (comme le font les tests du plan).
5. **[question]** Grille 9 (traductions), `v2/design/composants/Coquille.jsx:334` — le « +n » de la présence réduite est assemblé en dur (`` `+${reste}` ``) dans un composant de présentation. Il est décoratif (groupe `aria-hidden`, bouton nommé par `presence.libelle` traduit), mais la règle 26 veut que les nombres passent par `Intl` ; confirmer que ce compteur symbolique est bien hors de cette règle, sinon le faire formatter côté application et le passer en prop.

## Points de grille sans remarque
1, 2, 3, 5, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Faux (écart voulu).** `avecVoletDroit` (`relecture || avecNotes || historiqueAffiche`) est la condition du bouton en L et M ; l'étape 1 aligne le format S sur elle. Le volet n'est jamais vide : sans suggestions, l'onglet Corrections montre son texte d'invitation (`TexteDeVolet`), comme en L ; en Lire sans notes, pas de bouton (vérifié par le test « en Lire … pas de volet de droite »).
2. **Faux.** La page du format S ne défile pas : `.amend-cadre-s` est fixe à la hauteur de la zone visible et seul `main` défile (`css.telephone.cadre`, montage de Docs) ; le bandeau est hors de `main`, donc au-dessous du `padding-top` de la zone réservée. Le `sticky` ne joue plus (gardé, sans effet). Chromium ne simule pas d'encoche non nulle : contrôle réel sur l'iPhone de Sylvain en préproduction ou à la mise en ligne.
3. **Juste, corrigé.** Le bandeau est sous le voile quand un tiroir est ouvert : la ligne ne servait à rien, retirée.
4. **Hors sujet pour ce lot.** « Aller au curseur » est le comportement de L, déjà testé dans `interface.test.js` (« Aller au curseur de Carla », « … de Bruno ») ; le format S n'ajoute que le menu qui l'appelle, vérifié par le nouveau test.
5. **Hors sujet pour l'instant.** Le « +n » est décoratif (groupe `aria-hidden`, bouton nommé par un texte traduit) ; en français et en anglais, les deux langues préparées, l'entier s'écrit de même. À reprendre avec `Intl` si une langue à autres chiffres arrive.

## Arbitrage de Sylvain

(À compléter.)
