// Extension de BlockNote (couche 3) : les blocs « Titre », « Sous-titre »,
// « Légende » et « Bibliographie » (Sylvain, 12/11/2026 ; la légende,
// 13/11/2026 ; la bibliographie, 19/11/2026), le titre du document, son
// sous-titre, la légende d'une image ou d'un tableau et une entrée de
// bibliographie, posés dans le texte. Ce ne sont pas des titres de BlockNote (`heading`) : ils restent
// hors du plan et de la table des matières, et leur rendu à l'export est le
// leur (PDF : centrés, corps du modèle ; Markdown : gras, italique). Docs n'en
// a pas.
//
// À l'écran : un paragraphe sémantique marqué `data-amend-bloc`, sans classe
// ni style (règle 19) ; l'apparence est décidée dans le design. Ce même
// paragraphe se relit en bloc (collage, import d'un Word : les styles Titre,
// Sous-titre et Légende du Word y arrivent ainsi ; Sylvain, 19/12/2026), parce
// que le schéma du livre retire ces paragraphes marqués de ceux du paragraphe
// ordinaire. Pas de `runsBefore: ['paragraph']` : le premier bloc du schéma est
// celui que prend un texte collé sans bloc, et ce doit rester le paragraphe
// (23/12/2026 : un bout de phrase collé devenait un « Titre »).
import { createBlockSpec } from '@blocknote/core'

export const TYPE_TITRE = 'titre'
export const TYPE_SOUS_TITRE = 'sousTitre'
export const TYPE_LEGENDE = 'legende'
export const TYPE_BIBLIOGRAPHIE = 'bibliographie'

const bloc = (type) =>
  createBlockSpec(
    { type, propSchema: {}, content: 'inline' },
    {
      render() {
        const p = document.createElement('p')
        p.setAttribute('data-amend-bloc', type)
        return { dom: p, contentDOM: p }
      },
      parse: (el) => (el.getAttribute('data-amend-bloc') === type ? {} : undefined),
    },
  )

export const blocTitre = bloc(TYPE_TITRE)
export const blocSousTitre = bloc(TYPE_SOUS_TITRE)
export const blocLegende = bloc(TYPE_LEGENDE)
export const blocBibliographie = bloc(TYPE_BIBLIOGRAPHIE)
