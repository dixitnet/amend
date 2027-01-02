# Second essai du plan B : Yjs 14 ou Yjs 13, et faut-il reconstruire le suivi ? (31/12/2026)

Demande de Sylvain : approfondir le nouveau suivi, démontrer qu'il faut rester sur Yjs 14, faire contre-expertiser par Mistral. Suite de `2026-12-31-essai-plan-b.md`. Maquette hors de l'application, textes inventés, Chromium. **Rien n'a changé dans l'application.** Mesures complètes : `docs/v2-revues/2026-12-31-suivi-yjs/dossier.md` ; les deux avis de Mistral et les réponses sont dans le même dossier. Le dossier est antérieur à la découverte du premier tableau ci-dessous : sa conclusion 1 est remplacée par celle-ci.

## Réponse

1. **Rester sur Yjs 14 : démontré.** Avec Yjs 13, deux personnes qui travaillent en même temps dans un paragraphe où l'une ajoute une note de bas de page y mélangent ou doublent le texte ; si toutes deux changent son type, il disparaît. Avec Yjs 14, non. Ce n'est pas une affaire de suivi : cela arrive dans l'éditeur ordinaire. En plus, nos documents actuels ne se lisent pas avec Yjs 13.
2. **Ne pas reconstruire le suivi maintenant.** Sur le texte, le suivi actuel fait moins de fautes que le plan B. Le critère fixé avant l'essai (« si un point oblige à corriger une fondation, garder le suivi actuel ») joue contre la reconstruction.

## Ce qui départage Yjs 13 et Yjs 14

Deux vrais éditeurs BlockNote, **sans suivi**, gestes faits avant d'avoir reçu ceux de l'autre (au même instant, ou l'un hors ligne). Texte de départ : « Le vent soufflait sur la ville endormie. » ; ⁿ marque la note.

| Les deux gestes | Yjs 13 (avec ou sans le détour de Docs) | Yjs 14 (tel quel, corrigé, ou celui de l'application) |
| --- | --- | --- |
| Une note après « soufflait » ; « encore » ajouté plus loin | Le vent soufflait**core en**ⁿ sur la ville endormie. | juste |
| Une note ; un mot effacé plus loin | l'effacement est perdu | juste |
| Une note ; du gras plus loin | le gras est perdu | juste |
| Deux notes à deux endroits | Le vent ⁿsoufflait sur la ville endormie.**ⁿville endormie.** | juste |
| Deux sauts de ligne | texte doublé, comme pour les notes | juste |
| Les deux changent le paragraphe en liste | **le paragraphe disparaît** | le paragraphe est en double |
| L'un le change en titre, l'autre en liste | **le paragraphe disparaît** | le paragraphe est en double, un de chaque |
| L'un le change en liste, l'autre y ajoute ou y efface un mot | la modification du second est perdue | pareil |

Cause : l'adaptateur de Yjs 13 range le texte d'un paragraphe dans des morceaux séparés, un de chaque côté d'une note ou d'un saut de ligne ; ajouter une note déplace la suite du texte. Yjs 14 garde le paragraphe d'un seul tenant.

Confirmé au hasard, avec le nouveau suivi, en gestes simultanés de structure : sur 200 tirages, **17 perdent ou coupent un mot du texte de départ avec Yjs 13, aucun avec Yjs 14**.

Les trois dernières lignes du tableau valent pour l'application en ligne : changer le type d'un paragraphe pendant qu'un autre y travaille peut le doubler ou perdre la frappe de l'autre. Limite des fondations, rare, à connaître.

## Yjs 13 et Yjs 14 avec le nouveau suivi

| | Yjs 13 | Yjs 14 |
| --- | --- | --- |
| Tel quel | inutilisable : 94 tirages de structure sur 100 finissent avec des écrans différents | insuffisant : 60 sur 100 gardent des corrections après « tout accepter » |
| Remis d'aplomb par | le détour de Docs, étendu : environ 35 lignes chez nous | un correctif de 4 lignes dans `@y/y` |
| Fautes ensuite, chacun recevant tout avant d'agir | les mêmes, à une près | les mêmes, à une près |
| Fautes ensuite, gestes simultanés | notes, sauts de ligne et changements de type abîment le texte (ci-dessus) | aucun mot de départ perdu en 200 tirages (corrections parfois mal posées : 8 sur 100, contre 9) |
| Texte simple, sans note ni changement de type (4 802 paires, Yjs seul) | identiques | identiques |
| Ouvrir un livre (600 000 signes, 1 000 corrections) | 0,11 s | 0,32 s (suivi actuel : 0,66 s) |
| Vrai y/hub : direct, auteurs, historique, retour à une version | oui | oui |
| Margo propose depuis le serveur | oui | oui |
| **Nos documents actuels** | **illisibles** : à réécrire un par un, historique laissé dans l'ancien | repris sur place, 200 sur 200, historique gardé |
| Panneau des versions de BlockNote | à réécrire chez nous | fourni |
| Amont | Yjs stable ; son adaptateur sans sortie depuis 18 mois | encore en préversion, une sortie par mois |
| Changer d'avis ensuite | un document de Yjs 13 se lit avec Yjs 14 | l'inverse est faux |

## Le nouveau suivi contre l'actuel

| Tirages en faute sur 100, chacun recevant tout avant d'agir | Actuel | Plan B, version publiée | Plan B, version à venir |
| --- | --- | --- | --- |
| Texte : tout refuser ne rend pas le départ | 0 | 10 | 1 |
| Texte : signe invisible laissé dans le texte accepté | 0 | 19 | 0 |
| Texte : mot doublé (deux personnes coupent le même paragraphe) | 3 | 2 | 2 |
| Structure : tout refuser ne rend pas le départ | 0 | 19 | 7 |
| Structure : l'éditeur lève une erreur | 0 | 0 | 7 |
| Structure : frappe sans effet, ou mot doublé | 8 et 7 | 0 | 0 |
| Gestes de structure sans effet, sur environ 600 | 237 | 49 | 42 |

- Le suivi actuel **se trompe moins, et permet moins** : fusionner, supprimer à cheval sur deux paragraphes, mettre en gras ou ajouter une note en Corriger y sont refusés. Le plan B les accepte presque tous.
- Il est plus lourd : 7 correctifs dans les paquets et environ 1 130 lignes chez nous. Le plan B sur Yjs 14 en demanderait un seul, de 4 lignes, plus une bibliothèque de 2 200 lignes à embarquer tant que sa version à venir n'est pas publiée.
- Quand tout le monde agit au même instant, le plan B laisse 2 à 4 % des textes de départ altérés ; l'actuel, aucun, parce que le texte est à part.
- Téléphone, simulé : un mot déjà en place, remplacé pendant une composition, se double **dans les deux suivis** (« soufflasouffla »). Les cinq autres gestes sont justes. À vérifier sur un vrai téléphone.

## Ce qui rouvrirait le sujet

1. La bibliothèque publie sa version à marques de blocs **et** Yjs corrige le défaut de 4 lignes.
2. Une montée de `@y/y` casse nos correctifs, ou un défaut perd du texte sans correctif possible.
3. Les gestes refusés en Corriger deviennent une vraie gêne à l'usage.

## Non essayé

Vrai téléphone, WebKit, Firefox, tableaux et images, longue séance, documents réels.

## Annexe : les deux corrections trouvées (non envoyées en amont)

**Yjs 14**, `src/ynode.js`, `toDelta` : un bloc à la fois marqué et modifié dans la même transaction perd sa marque à l'écran, chez tous, jusqu'à la réouverture ; toujours présent en rc.31. Avant les deux `d.modify(...type.toDelta(optsAll))` des branches « retain » :

```js
d.useFormats(changedFormats)
usingChangedFormats = true
```

**`prosemirror-suggest-changes`**, version de développement du 04/08/2026, `replaceStep.ts` : couper deux fois un paragraphe perd la première limite proposée. À la fin de la boucle qui pose `blockBoundarySuggestion` :

```js
if (insertFromBlockBoundarySuggestion && $insertedTo.depth >= d)
  trackedTransaction.addNodeMark($insertedTo.before(d), blockBoundarySuggestion.create(insertFromBlockBoundarySuggestion))
```

Avec elle, « tout refuser ne rend pas le départ » passe de 11 à 1 sur 100 (texte).
