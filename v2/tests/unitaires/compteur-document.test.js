// Le compteur du menu « … » lit le document affiché (ProseMirror) sans le convertir en blocs (30/11/2026) :
// il doit compter exactement comme la lecture en blocs, qui sert à Margo et au connecteur.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as Y from '@y/y'
import { ynodeToPmnode } from '@y/prosemirror'
import { blockNoteTransformer, yfragmentToBlocks } from '@blocknote/core/y'
import { ecrireBlocs, editeurSansVue } from '../../adaptateurs/blocknote/serveur.js'
import { textesDesBlocs, textesDuDocument } from '../../adaptateurs/blocknote/export.js'

test('lu sur le document ou sur les blocs, le même texte : retour à la ligne, lien, titre, liste, tableau', () => {
  const blocs = [
    { type: 'heading', props: { level: 2 }, content: 'Refaire la ville' },
    { type: 'paragraph', content: 'Une ville\nse refait.' },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Voir ', styles: {} },
        { type: 'link', href: 'https://exemple.fr', content: 'le site' },
        { type: 'text', text: ' ici.', styles: { bold: true } },
      ],
    },
    { type: 'bulletListItem', content: 'Un point', children: [{ type: 'paragraph', content: 'imbriqué' }] },
    {
      type: 'table',
      content: { type: 'tableContent', rows: [{ cells: ['Une cour', 'au soleil'] }, { cells: ['', 'fin'] }] },
    },
    // Un appel de note de bas de page : il ne compte pas (seul le texte en ligne compte).
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Une note', styles: {} },
        { type: 'note', props: { texte: 'Le texte de la note.' } },
        { type: 'text', text: ' ici.', styles: {} },
      ],
    },
    { type: 'paragraph', content: '' },
  ]
  const editeur = editeurSansVue()
  const doc = new Y.Doc()
  try {
    Y.applyUpdate(doc, ecrireBlocs(blocs))
    const fragment = doc.get('doc')
    const pm = ynodeToPmnode(fragment, editeur.pmSchema, { transformer: blockNoteTransformer })
    const attendus = textesDesBlocs(yfragmentToBlocks(editeur, fragment))
    assert.deepEqual(textesDuDocument(pm), attendus)
    assert.ok(attendus.includes('Une ville\nse refait.'), 'le retour à la ligne compte')
    assert.ok(attendus.includes('Une note ici.'), 'la note ne compte pas')
  } finally {
    doc.destroy()
  }
})

test('la sélection seule (15/12/2026) : de « ville » au milieu d’un paragraphe jusqu’au milieu du suivant', () => {
  const blocs = [
    { type: 'paragraph', content: 'Une ville\nse refait.' },
    { type: 'paragraph', content: 'Voir le site ici.' },
    { type: 'paragraph', content: 'Hors de la sélection.' },
  ]
  const editeur = editeurSansVue()
  const doc = new Y.Doc()
  try {
    Y.applyUpdate(doc, ecrireBlocs(blocs))
    const pm = ynodeToPmnode(doc.get('doc'), editeur.pmSchema, { transformer: blockNoteTransformer })
    // La position d'un passage dans le document ProseMirror.
    const position = (passage) => {
      let trouve = null
      pm.descendants((n, pos) => {
        if (trouve === null && n.isText && n.text.includes(passage)) trouve = pos + n.text.indexOf(passage)
      })
      return trouve
    }
    const de = position('ville')
    const a = position('site') + 'site'.length
    assert.deepEqual(
      textesDuDocument(pm, de, a).filter((t) => t),
      ['ville\nse refait.', 'Voir le site'],
    )
    assert.deepEqual(textesDuDocument(pm), textesDuDocument(pm, 0, pm.content.size), 'sans bornes : tout')
  } finally {
    doc.destroy()
  }
})
