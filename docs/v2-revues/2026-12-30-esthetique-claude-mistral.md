# Améliorations esthétiques : Claude et Mistral 5 Flash, propositions comparées (30/12/2026)

À la demande de Sylvain : « pas de révolution mais des ajustements et un travail des détails, plutôt moins que plus ». Mêmes 24 captures (texte et noms inventés) pour les deux ; Claude a écrit sa liste avant de lire celle de Mistral, et Mistral n'a pas vu celle de Claude. Maquette « après » faite par une feuille de style posée sur l'application réelle en essai, sans toucher au code. Rien n'est décidé ni développé.

## Liste retenue

| N° | Ajustement | Vu par |
| --- | --- | --- |
| 1 | Bandeau : les avatars passent sous « Éditer, Corriger, Lire » ou sous « … » à plusieurs personnes ; ils gardent leur place, la proposition de titre cède la sienne | les deux |
| 2 | Onglets du volet droit entiers (« Corre… », « Com… », « Marg… ») : pictos de 24 à 18 px, marges resserrées ; la pastille du bandeau masquée quand le volet est ouvert | les deux ; pastille : Claude |
| 3 | Nombre de signes sur une ligne à lui (28 px), hors du texte qu'il coupe | les deux |
| 4 | Appel de note à la couleur de l'interface (décidé, mais bleu à l'écran : il prend la couleur du thème de BlockNote) et sans écarter la ligne | Claude |
| 5 | Carte de correction : nom, passage, boutons ; vert du texte d'« Accepter » plus foncé (3,8:1 mesuré, 4,5:1 requis) ; boutons à 44 px au doigt (30 px mesurés) | les deux ; contraste et doigt : Mistral |
| 6 | Fenêtres : titre en graisse 600, « Annuler » puis l'action, à droite | les deux |
| 7 | Une seule façon de montrer la ligne active ou choisie (plan, documents, historique) : fond clair, coins arrondis, marges du volet | les deux ; plan : Claude |
| 8 | Pictos d'interface de 24 à 18 px (menus) et 20 px (bandeau), trait de 2 à 1,75 | Claude |
| 9 | Menus et Mon compte : 50 et 150 % alignés sur 100 % ; menu « Nouveau » à la largeur de son bouton ; Mon compte avant les pages légales ; page Mon compte avec une marge en haut, texte secondaire plus foncé (3,3:1 mesuré), suppression en rouge | les deux |
| 10 | « Rechercher et remplacer » sur une ligne quand la place le permet | les deux |
| 11 | Une personne, un seul aspect : même couleur dans le bandeau et le partage, initiales dans les commentaires, étiquette du curseur dans la police de l'interface | Claude |

## Vérifications de Claude

- Contrastes mesurés sur les captures : « Accepter » 3,8:1 en clair (insuffisant), « Refuser » 4,5:1 ; en sombre 10:1 et 12:1 ; « Nouveau » 5,2:1. La crainte de Mistral pour le thème sombre (son point 8) ne vaut que pour la citation (3,6:1 ; 4,3:1 en clair).
- Cibles au doigt : le bandeau et les onglets font déjà 44 px (`tactile.css`, zone de toucher étendue) ; les boutons des cartes, non (30 px).
- Docs : la fenêtre d'export met aussi ses boutons à droite (`rightActions`, `ModalExport.tsx`).

## Écarté

- Blanc au-dessus des titres réduit (Mistral 5) : déjà discuté, aspect du texte et non de l'interface.
- Volet élargi à 320 ou 336 px (Mistral 2) : inutile avec des pictos plus petits, et pris sur le texte.
- Soulignement retiré des cartes (Mistral 3) : c'est le signe de l'ajout, le même que dans le texte.
- Barre de mise en forme masquée pendant un commentaire (Mistral 6) : comportement de BlockNote.
- Couleurs, rayons et marges chiffrés hors de l'échelle de Mantine (Mistral 3, 7, 8, 9).
- Descriptions du menu « / » (Mistral C) : à traiter avec le menu raccourci, proposé et non lancé.
- Fond gris du texte dans la carte d'une note (Mistral C) : c'est le champ de saisie, modifiable sur place.

## Liste de Claude, avant lecture de Mistral
1. Bandeau : les avatars passent SOUS le sélecteur (24 sombre) et sous « … » (23 iPad) ; collés au sélecteur (4 px au lieu de 12) ailleurs. Défaut.
2. Onglets du volet droit : « Corre… », « Com… », « Marg… ». Pictos 24 -> 18, marges resserrées : libellé entier.
3. Pictos d'interface 24 px trait 2, noirs, à côté d'un texte de 14 px : 18 px partout (menus, onglets, bandeau 20).
4. Plan et Documents : ligne active rectangulaire, pleine largeur, collée aux onglets (0 px), niveau 1 décalé (12 px) du niveau 2 (16 px). Coins, marges md, même départ.
5. Fenêtres : titre plus maigre que les étiquettes ; boutons à gauche ou à droite, Annuler avant ou après. Titre 600, boutons à droite, Annuler puis action.
6. Pastilles : total 3 dans le bandeau en plus de 2 et 1 dans les onglets, volet ouvert. Retirer celle du bandeau quand le volet est ouvert.
7. Carte de correction : nom, passage, boutons (aujourd'hui les boutons séparent le nom du passage).
8. Compteur de signes posé sur le texte : coupe un mot (« illisib »).
9. Mon compte : page collée en haut ; marges et largeur de la connexion ; Supprimer en rouge discret.
10. Menus : 50 % et 150 % non alignés avec 100 % ; menu du compte commence par les pages légales, picto « lien ».
11. Historique : version choisie en aplat rouge plein -> fond clair + bord, comme commentaires et corrections.
12. Une personne = une couleur et des initiales : Carla rose dans le bandeau, bleue dans Partage ; picto gris dans Commentaires ; étiquette du curseur en police du livre, noire.
13. Appel de note bleu et ligne plus haute (61 px au lieu de 57).
14. Barre de recherche : « Tout remplacer » seul à la ligne.
15. Textes fautifs du menu « / » (BlockNote) : « Liste Numérotée », « deuxième niveau Utilisé ».

## Consigne donnée à Mistral

> Une application d'écriture et de relecture à plusieurs, pour auteurs et éditeurs français (essais, romans). Elle est complète et en service. Voici 24 captures (texte et noms inventés) : ordinateur (1360 × 850), tablette, téléphone, clair et sombre.
> 
> Mission : que l'application ait vraiment l'apparence d'un produit professionnel fini. **Pas de révolution : des ajustements, un travail du détail. Plutôt moins que plus** : retirer, aligner, calmer, avant d'ajouter.
> 
> Cadre
> - Les composants sont ceux de Mantine 9 et de BlockNote. On règle leurs options et leurs variables (tailles, espacements, rayons, graisses, gris, variantes) ; on ne les réécrit pas.
> - La couleur d'accent (vermillon), la police d'interface (Inter), les trois volets et l'emplacement général des fonctions sont décidés.
> - Pas de nouvelle fonction, pas de texte d'aide en plus, pas d'illustration, pas d'animation décorative.
> - Accessibilité : contrastes AA, cibles tactiles de 44 px sur téléphone.
> 
> Ta réponse
> A. En deux phrases : ce qui trahit encore le « pas fini ».
> B. Douze ajustements au plus, classés par effet décroissant. Pour chacun : la capture et l'endroit exact ; ce que tu vois (décris-le précisément, mesures estimées comprises) ; le réglage proposé, chiffré (de tant à tant) ; pourquoi l'œil y gagne ; le risque. Regroupe ce qui relève d'une même règle.
> C. Ce que tu retirerais purement et simplement.
> D. Ce qui est déjà juste et qu'il ne faut surtout pas toucher.
> E. Les trois ajustements à faire si l'on n'en fait que trois.
> Ne cite que ce que tu vois réellement ; dis-le quand tu n'es pas sûr d'une mesure.

## Réponse de Mistral (premier envoi, coupé au point 2)

*Repère de mesure : les dimensions de l’existant sont estimées sur les images, dont l’échelle varie ; les réglages proposés sont en px CSS. Sans les codes hexadécimaux, je signale les contrastes comme suspects, non comme des ratios mesurés. Tout cela doit passer par les props/variables Mantine et le thème BlockNote.*

#### A. Ce qui trahit encore le « pas fini »

Ce sont d’abord des défauts objectifs : contrôles qui se chevauchent en 23/24, onglets coupés en plein mot, compteur posé sur le manuscrit et calques de commentaire/mise en forme empilés. L’écran 20, encore anglais avec son bloc de développement, et le titre de « Mon compte » collé au bord en 18 achèvent l’impression de composants laissés à leurs réglages par défaut.

#### B. Douze ajustements, par effet décroissant

##### 1. Supprimer les collisions de la barre supérieure — captures 23 et 24
- **Vu :** en 23, l’avatar **CP** empiète sur le groupe « … » et « Utiliser « La traver… » » est coupé ; en 24, **CP/TC** passent visuellement sous le sélecteur **Éditer/Corriger/Lire**. Les avatars font environ 40–44 px image et certains intervalles tombent à zéro.
- **Réglage :** passer l’en-tête à une grille `minmax(0, 1fr) auto`, avec **gap 0–4 → 16 px** ; `min-width: 0` à gauche, cluster droit `flex: none`. Actions : **40 px** sur ordinateur, **44 px** au pointeur grossier, espacement **8 px**. Seuls le titre et « Utiliser… » peuvent être tronqués, jamais les controls entre eux. Vérifier à 360, 768, 1024 et 1360 px, ainsi qu’à 200 % de zoom.
- **Gain / risque :** l’en-tête redevient une ligne construite plutôt qu’un empilement. **Risque :** « Utiliser… » sera tronqué plus tôt ; il faut assumer cette troncature plutôt que réduire les cibles.

##### 2. Ne plus tronquer les onglets du volet droit — captures 05, 06, 08, 16, 22, 23, 24
- **Vu :** le onglet sélectionné affiche **« Corre… », « Com… » ou « Marg… »**, tandis que « Notes » tient entièrement en 07. Les quatre onglets semblent recevoir des largeurs presque égales, environ 70–90 px image, quelle que soit leur contenu. Sur téléphone en 22, le tiroir occupe environ **76 %** de la largeur.
- **Réglage :** `Tabs.List grow={false}` ; onglet sélectionné `flex: 0 0 auto`, `white-space: nowrap` ; onglets icônes **40 px** sur ordinateur et **44 px** au tactile. Padding horizontal **12 → 8 px

## Réponse de Mistral (suite)

*Mesures estimées sur les images, à convertir en px CSS ; contrastes à vérifier avec les valeurs réelles des variables Mantine/BlockNote.*

**2. Onglets du volet droit — 05, 06, 08, 16, 22–24.**  
**Vu :** l’onglet actif affiche « Corre… », « Com… » ou « Marg… », alors que « Notes » tient en 07 ; le rail fait environ 300 px image sur ordinateur.  
**Réglage :** rail de **300 à 320–336 px**, padding **16 → 12 px**, `Tabs.List grow={false}`, onglet actif en `max-content` sans ellipse, padding horizontal **8 px**, autres onglets **36 px**, gap **4 px** ; **44 px** au tactile.  
**Gain / risque :** des libellés lisibles sans réduire la police. Le manuscrit perd 20–36 px de large ; vérifier notamment 1024 px.

**3. Cartes de correction — 02, 05, 16, 22–24.**  
**Vu :** « Accepter/Refuser » précède le texte à examiner ; le soulignement continu de celui-ci évoque un lien. Les boutons pastel verts/rouges, répétés six fois à l’écran, sont suspects pour AA.  
**Réglage :** auteur, puis texte, puis actions avec **12 px** de recul ; carte padding **16 px**, boutons **36 px** de haut sur ordinateur et **44 px** au tactile. Retirer le soulignement dans la carte, conserver le barré des suppressions. Utiliser des textes sémantiques foncés sur fonds très pâles — par exemple **#176B3A/#E7F5EC** et **#9B2C2C/#FDECEC**, à valider.  
**Gain / risque :** on lit la correction avant de décider, avec moins de confettis colorés. Risque : actions trop effacées ; garder « Accepter » en graisse 600.

**4. Cibles téléphone — 21 et 22.**  
**Vu :** les pastilles CP/…/IC, les onglets et les boutons Accepter/Refuser paraissent sous **44 px CSS**, mais l’échelle de la capture ne permet pas de le garantir.  
**Réglage :** sur pointeur grossier, `min-width/min-height: 44px` pour chaque `ActionIcon`, `Button` et onglet ; gaps **8 px**, padding du tiroir **16 px**, largeur `min(92vw, 380px)`. Badges conservés à **16–18 px**, sans agrandir leur cible fictive.  
**Gain / risque :** moins d’activations accidentelles. À 320 px, tronquer « Sans titre » plutôt que rétrécir les contrôles.

**5. Rythme vertical du manuscrit — 19, 21 et 23.**  
**Vu :** avant « Le port », le blanc atteint environ **90 px image** en 19 et paraît encore plus important en 21 ; il écrase la hiérarchie au lieu de la structurer.  
**Réglage :** via les variables BlockNote, titres H2 à `margin: 40px 0 16px` sur ordinateur, **32/12 px** sur téléphone ; H1 `margin-bottom: 24 px`, paragraphes **16 px**. Ne changer ni corps, ni interligne, ni graisses.  
**Gain / risque :** davantage de texte visible et des transitions plus régulières. Risque : titres trop proches du texte ; conserver alors **48 px** au-dessus des H2.

**6. Calques flottants — surtout 03, avec 02.**  
**Vu :** le composeur de commentaire recouvre la barre de mise en forme ; l’infobulle « Ajouter un commentaire » se superpose également à celle-ci.  
**Réglage :** à l’ouverture du composeur, masquer la barre flottante et son infobulle ; composeur `width: min(560px, 100% - 32px)`, padding **16 px**, rayon **12 px**, actions à **12 px** du texte. Rétablir la barre à la fermeture.  
**Gain / risque :** une seule tâche flottante à la fois. Risque assumé : mise en forme momentanément indisponible pendant le commentaire.

**7. États sélectionnés — 02, 09, 15 et 24.**  
**Vu :** « Version actuelle » en 15 est un grand bloc vermillon saturé avec métadonnées rose pâle ; les lignes actives du plan et des documents utilisent un autre rose plein.  
**Réglage :** fond d’accent à **8 %**, bordure **1 px** à **35 %**, texte principal neutre en graisse 600, métadonnées gris 600 ; padding **12 px**, rayon **8 px**. Appliquer la même recette aux lignes latérales, clair et sombre.  
**Gain / risque :** une seule langage de sélection et moins de concurrence avec « Nouveau ». Risque : sélection moins immédiate, compensée par bordure et graisse.

**8. Contraste du thème sombre — 24.**  
**Vu :** le blanc sur l’orange vif de « Nouveau », la citation, le compteur et plusieurs métadonnées semblent fragiles ; sans codes hexadécimaux, je ne peux pas affirmer un échec AA.  
**Réglage :** mesurer tous les couples ; viser **4,5:1** pour le texte normal et **3:1** pour icônes et limites. À titre d’exemple à tester : texte **#1F2022** sur accent **#F15A40**, ou vermillon assombri avec texte blanc ; secondaire **#A8ADB5** sur **#242625**.  
**Gain / risque :** lisibilité sans éclaircir toutes les surfaces. Risque : bouton à texte foncé surprenant ; la variante assombrie est préférable si la marque l’impose.

**9. Fenêtres modales — 04, 12 et 13.**  
**Vu :** en 04, « Enregistrer » précède « Annuler », contrairement à 12 ; les paddings et titres varient. Les listes de 12/13 affichent un double chevron vertical très fin.  
**Réglage :** padding commun **24 px**, titre **18 px/600**, champs espacés de **16 px**, pied à **24 px**, actions alignées à droite : annulation puis action principale, gap **8 px**, hauteur **40 px**. `Select` avec un seul chevron de **16 px**.  
**Gain / risque :** comportement prévisible d’une fenêtre à l’autre. Risque minime de changement d’habitude.

**10. Page « Mon compte » — 18.**  
**Vu :** le titre est pratiquement collé au bord supérieur ; la colonne est centrée mais sans respiration verticale. « Supprimer mon compte » ressemble à une action neutre.  
**Réglage :** padding de page **48 px 24 px**, colonne `max-width: 720px`, titre **28 px/600** avec **24 px** abaixo ; description **14/20 px**, gris 600, `max-width: 65ch` ; actions à **24 px**, hauteur **40 px**. Suppression en texte rouge 700, sans fond plein.  
**Gain / risque :** une vraie page plutôt qu’un formulaire posé en haut. Sur téléphone : padding **24/16 px** et cibles **44 px**.

**11. Recherche et remplacement — 14.**  
**Vu :** « Tout remplacer » est orphelin à gauche sur la seconde ligne, tandis que la croix de fermeture est seule à l’extrême droite ; les contrôles désactivés sont très pâles.  
**Réglage :** grille de deux lignes avec gap **8–12 px** : recherche, précédente/suivante et fermeture **40 px** sur la première ; remplacement et ses deux actions alignés à droite sur la seconde. Padding **12 px**, fermeture **44 px** au tactile, textes secondaires gris 600.  
**Gain / risque :** balayage plus clair et fermeture visible. Risque : hauteur quasi identique, donc gain surtout visuel.

**12. Alignement des menus — 10, 11, 16 et 17.**  
**Vu :** le menu « Nouveau » est décalé d’environ **36 px image** par rapport à son bouton ; en 11, « 100 % » est décalé par la coche alors que 50/150 % ne le sont pas.  
**Réglage :** éléments de **36 px** minimum (**44 px** au tactile), padding **8/12 px**, emplacement d’icône fixe de **24 px**, gap **12 px**, raccourcis alignés à droite. Réserver la place de la coche pour tous les zooms ; aligner le menu 10 sur le bord gauche de « Nouveau », à **8 px** below.  
**Gain / risque :** des colonnes nettes. Risque : libellés légèrement plus espacés.

#### C. À retirer purement et simplement

- **Les descriptions secondaires du menu « / » en 16** : elles se répètent, occupent deux à trois lignes et semblent parfois concaténées. Garder icônes, noms et raccourcis. *Risque : moins de_guidance pour les nouveaux utilisateurs.*
- **Le fond gris imbriqué dans la carte « Notes » en 07** : conserver le numéro et le texte sur le fond blanc de la carte, sans second conteneur.

#### D. Déjà juste : ne pas toucher

La distinction **Inter pour l’interface / serif pour le manuscrit**, la mesure et l’interligne du texte, ainsi que les tailles de titres sont réussies. Conserver les trois volets et l’emplacement des modes, le vermillon de « Nouveau » hors correction de contraste, la citation à filet vertical, les listes, l’appel de note et le filtre **Ouverts/Résolus**.

#### E. Si l’on ne fait que trois ajustements

1. **Le point 1** : supprimer les collisions de l’en-tête.  
2. **Le point 3** : réordonner et calmer les cartes de correction, avec contrastes validés.  
3. **Le point 4** : garantir les cibles de **44 px** sur téléphone.
