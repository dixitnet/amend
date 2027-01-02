# Dossier envoyé à la contre-expertise : quel suivi, sur quel Yjs ?

Un éditeur de texte collaboratif pour auteurs et éditeurs, auto-hébergé, tenu par une très petite équipe. Ce qu'on cherche : **rustique et pérenne**, moins d'exceptions et de contournements.

## Les montages

- **Suivi actuel** (« deux documents ») : BlockNote 0.57.1, Yjs 14 (`@y/y` 14.0.0-rc.29), `@y/prosemirror` 2.0.0-15, serveur `@y/hub` 0.10.1. Les corrections vivent dans une seconde branche ; `DiffRenderer` de Yjs les affiche. Nos ajouts : 7 correctifs dans les paquets (environ 210 lignes modifiées), environ 1 130 lignes chez nous, dont deux extensions qui refusent des gestes (fusionner ou supprimer à cheval sur deux paragraphes, mettre en gras, insérer une note en mode Corriger).
- **Plan B** (« marques dans le texte ») : un seul document ; ajouts et suppressions sont des marques, avec `@handlewithcare/prosemirror-suggest-changes` (MIT, un mainteneur principal, dernière version publiée 0.1.8). Sa version de développement (04/08/2026, jamais publiée) remplace les signes invisibles des coupures par des marques sur les blocs. Un correcteur doit pouvoir écrire dans le texte : garantie de confiance, acceptée par le propriétaire du projet.
- Le plan B existe sur **Yjs 14** ou sur **Yjs 13** (yjs 13.6, y-prosemirror 1.3.7). L'éditeur Docs de l'État français est sur Yjs 13 dans la page et `@y/hub` + Yjs 14 au serveur, sans suivi des modifications.

Variantes mesurées :
- `13` : Yjs 13 tel quel. `13+` : avec le détour de Docs étendu au suivi (les marques des blocs recopiées dans un attribut, environ 35 lignes chez nous, aucun correctif de paquet).
- `14` : Yjs 14 tel quel. `14+` : avec un correctif de 4 lignes dans `@y/y` (un bloc à la fois marqué et modifié dans une même transaction perd sa marque à l'écran ; défaut toujours présent en rc.31).
- `n` : version de développement de la bibliothèque, plus environ 20 lignes chez nous (limites de blocs décidées à part, coupure double).

## Mesures

Maquette hors de l'application, Chromium, textes inventés. Trois personnes (une éditrice, deux correcteurs), 100 tirages d'environ 6 gestes par case. « Suite » : chacun reçoit tout avant d'agir. « Choc » : réseau capricieux, gestes simultanés. Nombre de tirages en faute, sur 100.

| | 13 | 13+ | 14 | 14+ | 13+n | 14+n | actuel |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Suite, texte : tout refuser ne rend pas le départ | 10 | 10 | 10 | 10 | 1 | 1 | 0 |
| Suite, texte : signe invisible après « tout accepter » | 19 | 19 | 19 | 19 | 0 | 0 | 0 |
| Suite, texte : écrans différents | 6 | 0 | 0 | 0 | 0 | 0 | 0 |
| Suite, texte : mot doublé | 2 | 2 | 2 | 2 | 2 | 2 | 3 |
| Suite, structure : écrans différents | 94 | 1 | 0 | 0 | 1 | 0 | 0 |
| Suite, structure : tout refuser ne rend pas le départ | 90 | 19 | 19 | 19 | 7 | 7 | 0 |
| Suite, structure : tout accepter laisse des corrections | 0 | 3 | 60 | 3 | 0 | 0 | 0 |
| Suite, structure : exception | 0 | 0 | 2 | 0 | 7 | 7 | 0 |
| Suite, structure : mot perdu / doublé | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 8 / 7 |
| Choc, texte : texte de départ altéré | 3 | 4 | 2 | 2 | 3 | 3 | 0 |
| Choc, texte : mot perdu / doublé | 2 / 2 | 1 / 2 | 1 / 2 | 1 / 2 | 2 / 2 | 1 / 2 | 0 / 5 |
| Choc, structure : texte de départ altéré | 9 | 9 | 8 | 8 | 9 | 8 | 0 |
| Choc, structure : mot perdu / doublé | 15 / 5 | 15 / 6 | 6 / 6 | 6 / 6 | 12 / 6 | 6 / 6 | 13 / 9 |

À lire avec trois réserves. Le suivi actuel refuse beaucoup de gestes de structure (dans « suite, structure » : 47 fusions, 51 suppressions à cheval, 36 mises en gras, 42 notes sans effet ; plan B : 12, 11, 13, 0) : il se trompe moins aussi parce qu'il permet moins. Ses « mots perdus » en « suite » sont au nombre de 8, autant que les frappes restées sans effet (5 ajouts, 3 remplacements) : le mot n'entre pas, il ne disparaît pas après coup. Un seul des deux garde-fous de l'application était branché, sans effet sur les correcteurs. Le texte de base du suivi actuel ne peut pas être altéré par construction : il est dans l'autre document.

Au niveau de Yjs seul, 4 802 paires de gestes simultanés : résultats **identiques** entre 13 et 14.

**Livre entier** (600 000 signes, 1 000 corrections, millisecondes, médiane de deux passages) :

| | 13+ | 14+ | 14+n | actuel |
| --- | --- | --- | --- | --- |
| Ouvrir | 108 | 317 | 315 | 655 |
| Une frappe en Corriger | 4,3 | 4,8 | 5,5 | 6,2 |
| Recevoir une correction | 9,2 | 3,0 | 3,4 | 2,8 |
| Dresser la liste des corrections | 0,2 | 0,3 | 0,2 | 10,5 |
| Accepter une correction | 2,9 | 4,8 | 5,2 | 11,3 |
| Tout accepter | 144 | 337 | 387 | 204 |
| Poids (Ko) | 928 | 981 | 981 | 1 737 |

**y/hub réel** (notre serveur, `@y/hub` 0.10.1) : 13+ et 14+ marchent tous deux : synchronisation à trois, réouverture, journal d'activité, auteurs connus du serveur. Le retour à une version antérieure n'a pas été essayé.

**L'IA qui propose depuis le serveur** : possible des deux côtés, fusion juste avec une frappe simultanée ; sur 1 000 paragraphes, 93 ms (13) et 341 ms (14).

**Reprise des documents existants**, écrits avec Yjs 14 :
- vers le plan B sur Yjs 14, dans le **même** document : 200 sur 200 justes, corrections comprises ; historique conservé ; une position repère prise dans le dernier paragraphe survit dans 118 cas sur 200 (les commentaires, eux, sont des marques du texte) ;
- vers Yjs 13 : un document écrit par Yjs 14 et `@y/prosemirror` 2 est **illisible** par yjs 13 et y-prosemirror 1 (le texte est directement dans l'élément, au lieu d'un nœud de texte ; la lecture échoue). Il faut réécrire chaque document dans un document neuf : l'historique et les auteurs par passage restent dans l'ancien ;
- dans l'autre sens, un document écrit par Yjs 13 **se lit** avec Yjs 14.

**Téléphone** (simulé) : une composition qui remplace un mot déjà en place donne « soufflasouffla » avec le plan B **et** avec le suivi actuel ; les cinq autres gestes sont justes.

## L'amont (31/12/2026)

- yjs 13 : 13.6.33 (23/09/2026), stable, maintenance régulière. y-prosemirror 1.3.7 : dernière sortie le 03/07/2025.
- `@y/y` : rc.31 (14/12/2026), toujours en préversion, une sortie par mois environ. `@y/prosemirror` 2.0.0-15 (11/10/2026), préversion.
- BlockNote 0.59.0 (22/12/2026) garde les deux chemins, `/yjs` (13) et `/y` (14) ; ses derniers commits corrigent encore le second. Le stockage des versions pour y/hub n'existe que du côté 14.

## Le critère fixé avant l'essai

« Si l'un des quatre points (y/hub, livre, IA, téléphone) oblige à corriger une fondation, garder le suivi actuel. »

## La conclusion proposée, à attaquer

1. **Rester sur Yjs 14.** Non parce qu'il se comporte mieux (à montage égal, 13+ et 14+ font jeu égal, et 13 ouvre un livre trois fois plus vite), mais parce que (a) nos documents sont déjà en Yjs 14 et ne se lisent pas en 13 ; (b) revenir coûterait la réécriture de chaque document, l'historique d'avant et le panneau des versions ; (c) aucun défaut mesuré ne disparaîtrait qui ne disparaisse aussi avec un correctif de 4 lignes en 14.
2. **Ne pas reconstruire le suivi maintenant.** Sur le texte, le suivi actuel est le plus juste. Le plan B permet plus de gestes et demande moins de correctifs, mais il n'est bon qu'avec une version non publiée de la bibliothèque et une correction de fondation : le critère fixé d'avance n'est pas rempli.
3. **Rouvrir** quand la bibliothèque publiera ses marques de blocs et quand le défaut de 4 lignes sera corrigé en amont ; ou plus tôt si une montée de `@y/y` casse nos correctifs.

## Ce qui n'a pas été essayé

WebKit et Firefox, un vrai téléphone, le retour à une version antérieure avec le plan B, les tableaux et les images, une longue session de travail, des documents réels.
