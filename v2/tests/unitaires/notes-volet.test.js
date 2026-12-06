// L'onglet « Notes » (06/12/2026) : écrire une note désignée par son rang, seulement si elle porte encore le
// texte qu'on a lu (une autre personne a pu ajouter, retirer ou modifier une note entre-temps).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ecrireLaNote } from '../../adaptateurs/blocknote/notes.js'
import { TYPE_NOTE } from '../../extensions/note/index.js'

/** Un éditeur réduit à ce que `ecrireLaNote` lit : un document à plat, texte et notes, et ses transactions. */
function editeur(textes) {
  const noeuds = textes.flatMap((texte, i) => [
    { type: { name: 'text' }, attrs: {}, nodeSize: 5, pos: i * 6 },
    { type: { name: TYPE_NOTE }, attrs: { texte }, nodeSize: 1, pos: i * 6 + 5 },
  ])
  const gestes = []
  return {
    gestes,
    prosemirrorState: { doc: { descendants: (f) => noeuds.forEach((n) => f(n, n.pos)) } },
    transact: (f) =>
      f({
        setNodeAttribute: (pos, nom, valeur) => gestes.push(['attribut', pos, nom, valeur]),
        delete: (de, a) => gestes.push(['retrait', de, a]),
      }),
  }
}

test('écrire une note : celle de ce rang, si elle porte le texte lu', () => {
  const e = editeur(['Première.', 'Deuxième.', 'Troisième.'])
  assert.equal(ecrireLaNote(e, 1, 'Deuxième.', 'Deuxième, corrigée.'), true)
  assert.deepEqual(e.gestes, [['attribut', 11, 'texte', 'Deuxième, corrigée.']])
})

test('écrire une note : vide, elle est retirée ; inchangée, rien n’est écrit', () => {
  const e = editeur(['Première.', 'Deuxième.'])
  assert.equal(ecrireLaNote(e, 0, 'Première.', ''), true)
  assert.deepEqual(e.gestes, [['retrait', 5, 6]])
  assert.equal(ecrireLaNote(e, 1, 'Deuxième.', 'Deuxième.'), true)
  assert.equal(e.gestes.length, 1)
})

test('écrire une note : rien n’est écrit quand la note de ce rang n’est plus celle qu’on a lue', () => {
  // Une note ajoutée avant, par une autre personne : le rang 1 désigne maintenant une autre note.
  const e = editeur(['Nouvelle.', 'Première.', 'Deuxième.'])
  assert.equal(ecrireLaNote(e, 1, 'Deuxième.', 'Corrigée.'), false)
  // Un rang qui n'existe plus.
  assert.equal(ecrireLaNote(e, 7, 'Deuxième.', 'Corrigée.'), false)
  assert.deepEqual(e.gestes, [])
})
