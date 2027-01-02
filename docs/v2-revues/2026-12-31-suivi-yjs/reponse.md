# Réponse à la contre-expertise de Mistral (31/12/2026)

L'avis est dans `avis-mistral.md`, le dossier qu'il a lu dans `dossier.md` (laissé tel qu'envoyé). Bilan : Mistral ne renverse aucune des deux conclusions (« tient sous conditions », « tient provisoirement », confiance moyenne), mais il oblige à en corriger deux phrases, et sa critique du banc a mené au fait décisif (second avis, plus bas).

| Point | Réponse |
| --- | --- |
| A. Yjs 13 est stable, 13+ n'a aucun correctif de paquet, il ouvre plus vite ; si le corpus est petit, une seule migration peut valoir mieux que des correctifs à porter | **Juste au moment de l'avis**, c'était le meilleur argument pour 13. Le fait nouveau l'écarte : Mistral le retire lui-même dans son second avis |
| B1. « Mot perdu » compte des frappes jamais entrées, et excuse une perte survenue pendant un geste local | **Juste.** La première moitié était dite dans le dossier. La seconde vaut surtout pour les tirages avec décisions ; sans décision, « texte de départ altéré » et « tout refuser » attrapent la perte d'un mot de départ |
| B2. La comparaison des écrans garde les identifiants des corrections | **Juste, revérifié** sans eux (60 tirages, structure) : mêmes résultats, 56 pour 13, 1 pour 13+, 0 pour 14+. Le reste est exact : on compare le document affiché par l'éditeur, pas les pixels |
| B3. Comparaison inégale, le suivi actuel refuse des gestes | **Juste pour la structure**, et dit dans le dossier. Le compte exact est de 237 gestes sans effet sur 602, contre 42 sur 579 pour 14+n. **Pas pour le texte** : 12 contre 8, à peu près la même exposition, et c'est là que porte la conclusion |
| B4. « Choc » n'est pas le système réel ; peu de passages ; « poids » non défini | **Juste.** Le poids est celui de l'état Yjs encodé (deux documents pour le suivi actuel). Les écarts de durée dont on se sert vont du simple au double ou plus, et sont stables d'un passage à l'autre |
| B5. Le détour de 13+ est lui aussi un contournement | **Juste.** Il faut lire : 13+ a un contournement chez nous, 14+ un correctif dans un paquet |
| B6. L'illisibilité vient-elle de Yjs ou de l'adaptateur ? | **Précisé** : Yjs 13 charge le document, c'est `y-prosemirror` 1 qui ne sait pas lire sa forme. Il n'existe pas d'adaptateur Yjs 13 pour cette forme. L'effet pour nous est le même |
| B7. 82 repères perdus sur 200 à la reprise | **Juste, à surveiller.** Les commentaires suivent (ce sont des marques du texte), mais des signes sont réécrits, donc attribués à qui fait la reprise |
| C1. « Aucun défaut ne disparaîtrait » est trop large : la lenteur à l'ouverture reste | **Juste, corrigé** dans le rapport |
| C2. « Le plus juste » est peu démontré | **Resserré** : le plus juste **sur le texte**, dans ce banc |
| C2. Une version publiée ne suffira pas à rouvrir | **Retenu** : nos limites de blocs resteraient à écrire, et les 7 exceptions à comprendre |
| D3. Retour à une version avec le vrai y/hub | **Fait après l'avis** : réussi avec 13+ comme avec 14+, chez les quatre personnes, réouverture comprise. **Cela retire un argument à Yjs 14** : seul le panneau des versions de BlockNote serait à réécrire, pas la fonction du serveur |
| D1, D4, D5. Documents réels, vrai téléphone, WebKit, Firefox, longue session | Non faits. Le téléphone attend Sylvain (page d'essai) ; le reste n'a de sens que si l'on rouvre le sujet |

## Second avis, sur le fait nouveau (`avis-mistral-2.md`)

Fait nouveau : sans aucun suivi, des gestes simultanés autour d'une note, d'un saut de ligne ou d'un changement de type abîment le texte avec Yjs 13, pas avec Yjs 14. Mistral : « corrupter du texte sans suivi est disqualifiant pour un remplacement à court terme », conclusion 1 **renforcée**, confiance assez forte.

| Point | Réponse |
| --- | --- |
| Le script contourne le vrai plugin | **Juste, refait dans deux vrais éditeurs BlockNote**, dans les deux ordres de fusion, en cinq montages dont celui de l'application : mêmes résultats pour les notes, les sauts de ligne et Yjs 13 |
| Yjs 14 rend parfois un paragraphe vide | **Artefact du script** : dans les vrais éditeurs, le paragraphe est doublé, avec son texte |
| `lire` ignore le gras | **Corrigé** dans les vrais éditeurs : le gras de l'autre est perdu avec Yjs 13, gardé avec Yjs 14 |
| Yjs 14 perd aussi des modifications (changement de type) | **Juste**, noté dans le rapport : cela concerne l'application en ligne |
| Yjs 14 n'est pas une fondation pérenne démontrée | **Juste** : il reste en préversion. L'essai montre qu'il vaut mieux que 13 pour nous, pas qu'il est sans risque |
