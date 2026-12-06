# amend.ink v2 : notes de bas de page (12/11/2026)

Demande de Sylvain : « trouves un moyen de les gérer en t'appuyant le plus possible sur les briques déjà utilisées » ; réponses : 1 texte simple ; 2 pas de liste des notes d'abord (plus tard, un onglet du volet de droite) ; 3 mise en forme de Typst par défaut dans le PDF ; « Ok pour le dev ».

## Docs et BlockNote

Ni Docs ni BlockNote n'ont de notes de bas de page. Docs a des éléments en ligne à attributs (mentions de personnes, liens entre documents) : c'est le montage repris.

## Ce qu'apprend l'essai du 08/11 (archive `docs/v2-archives/notes-2026-11-08/`)

La note était alors du texte riche tapé dans la phrase : Entrée, collage, clic et note vide la cassaient. Ici, on ne tape jamais dans l'appel.

## Montage

- `extensions/note/` : un élément en ligne de BlockNote sans contenu éditable, qui porte le texte de la note en attribut (`texte`). Il vit dans le document Yjs : collaboration, historique, suggestions et exports en profitent. Le numéro n'est jamais enregistré : compteur CSS à l'affichage (`css.editeur.notes`).
- Insertion : « /note » et un bouton de la palette ; la note se pose à la fin de la sélection. Un clic sur l'appel ouvre la fenêtre (lire, modifier, supprimer). Le texte est typographié et composé (NFC) à l'enregistrement ; vide, la note est retirée. La fenêtre fermée, le curseur revient dans le texte.
- Exports : `#footnote[…]` de Typst ; `[^n]` en Markdown, textes en fin de fichier.
- Relecture : ajouter ou supprimer une note sont des suggestions ordinaires, acceptées ou refusées une à une. **Le texte d'une note ne se modifie pas en Suggérer** (lecture seule ; on commente l'appel) : Yjs 14 accepte une proposition d'attribut avec « Tout accepter », mais pas seule (`acceptChanges` ne parcourt que les éléments voisins, pas les attributs) ; inscrit à la veille.

## Limites

- Texte simple (ni italique ni lien dans une note).
- ~~Margo ne relit pas les notes~~ : elle les lit et les corrige depuis le 27/11/2026 (`docs/journal-decisions.md`). Le compteur de signes du bandeau ne les compte pas (confirmé par Sylvain le 29/11/2026 ; l'outil « compter » de Margo et du connecteur les compte sur demande, option `notes`).
- Auteur d'une modification de note inconnu dans le panneau (« Quelqu'un ») : cas qui ne se produit plus en Suggérer.

## À prévoir : les notes dans le volet de droite (étude du 06/12/2026)

Demande de Sylvain : « à prévoir plus tard : un volet à droite dédié aux notes de bas de page qui n'apparaît que quand des notes sont dans le document. Étudie ça. » Rien n'est développé ; ce qui suit prépare la décision.

### Ce qui existe

- Docs et BlockNote n'ont toujours pas de notes : rien à reprendre pour le contenu. Pour le contenant, notre volet droit suit déjà Docs (`usePanelCoordination`, un seul volet à la fois à l'étroit).
- La note est un appel dans la phrase, qui porte son texte ; le numéro est calculé à l'affichage. Un clic sur l'appel ouvre une fenêtre (lire, modifier, supprimer). Aucune vue d'ensemble : on ne lit les notes qu'une à une.
- Le volet droit a trois onglets (Corrections, Commentaires, Margo), chacun présent seulement s'il a lieu d'être. En Lire, il n'y a pas de volet droit. Au format S, le volet est une feuille plein écran avec les mêmes onglets.
- Le plan du 12/11 prévoyait déjà : « pas de liste des notes d'abord (plus tard, un onglet du volet de droite) ».

### Montage proposé

Un quatrième onglet « Notes » dans le volet droit existant, présent seulement quand le document a au moins une note, avec leur nombre. Dedans : la liste des notes dans l'ordre du texte, numéro et texte. Un clic sur une note fait défiler le texte jusqu'à son appel (comme une carte de correction) ; un clic sur un appel ouvre le volet sur sa note.

- Pas de second volet à droite : il faudrait décider lequel l'emporte à l'étroit et au format S, pour un contenu qui tient dans un onglet.
- La liste se lit dans l'éditeur (adaptateur BlockNote), se met à jour à la frappe et en collaboration ; les numéros sont ceux du texte.
- Quatre couches, un lot chacune : adaptateur (liste des notes, aller à un appel), design (la liste, composants Mantine tels quels), application (l'onglet, sa présence, son nombre), traductions.

### Décisions à prendre

1. **Onglet du volet existant, ou volet à part.** Proposé : l'onglet.
2. **Modifier dans le volet, ou lire seulement.** Proposé : d'abord lire et aller à l'appel ; la modification reste dans la fenêtre actuelle, ouverte depuis la note. Modifier sur place vient ensuite si l'usage le demande.
3. **En Lire.** Aujourd'hui pas de volet droit. Les notes intéressent d'abord qui lit : proposé, le volet droit paraît en Lire avec le seul onglet « Notes », quand il y a des notes.
4. **Le clic sur un appel.** Ouvre-t-il le volet sur la note (proposé, quand le volet est disponible) ou garde-t-il la fenêtre ?
5. **Notes proposées à l'ajout ou à la suppression** (Suggérer) : les montrer dans la liste avec leur état, ou seulement les notes du texte. Proposé : les montrer, marquées, sans boutons (on les traite dans « Corrections »).
6. **Ouverture d'office.** Proposé : non ; l'onglet paraît, le volet ne s'ouvre pas seul.

### Écarté

- Les notes en marge, alignées en face de leur appel : il faut gérer les chevauchements quand plusieurs notes se suivent, et cela ne tient ni au format M à l'étroit ni au format S.
- Les notes en bas de page à l'écran : l'éditeur n'a pas de pages.

### À vérifier avant le lot

- Un document à plusieurs centaines de notes (thèse) : temps de mise à jour de la liste à la frappe.
- Le défilement vers un appel situé dans un tableau ou un bloc replié.
