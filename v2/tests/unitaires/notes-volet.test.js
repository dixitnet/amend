// L'onglet « Notes » (06/12/2026) : écrire une note désignée par son rang, seulement si elle porte encore le
// texte qu'on a lu (une autre personne a pu ajouter, retirer ou modifier une note entre-temps).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ecrireLaNote, identifierNotes } from '../../adaptateurs/blocknote/notes.js'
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
  assert.equal(ecrireLaNote(e, 1, { texte: 'Deuxième.' }, 'Deuxième, corrigée.'), true)
  assert.deepEqual(e.gestes, [['attribut', 11, 'texte', 'Deuxième, corrigée.']])
})

test('écrire une note : vide, elle est retirée ; inchangée, rien n’est écrit', () => {
  const e = editeur(['Première.', 'Deuxième.'])
  assert.equal(ecrireLaNote(e, 0, { texte: 'Première.' }, ''), true)
  assert.deepEqual(e.gestes, [['retrait', 5, 6]])
  assert.equal(ecrireLaNote(e, 1, { texte: 'Deuxième.' }, 'Deuxième.'), true)
  assert.equal(e.gestes.length, 1)
})

test('écrire une note : rien n’est écrit quand la note de ce rang n’est plus celle qu’on a lue', () => {
  // Une note ajoutée avant, par une autre personne : le rang 1 désigne maintenant une autre note.
  const e = editeur(['Nouvelle.', 'Première.', 'Deuxième.'])
  assert.equal(ecrireLaNote(e, 1, { texte: 'Deuxième.' }, 'Corrigée.'), false)
  // Un rang qui n'existe plus.
  assert.equal(ecrireLaNote(e, 7, { texte: 'Deuxième.' }, 'Corrigée.'), false)
  assert.deepEqual(e.gestes, [])
})

test('écrire une note : deux notes au même texte, l’une retirée entre-temps : rien n’est écrit (audit complet du 27/12/2026)', () => {
  const lue = { texte: 'Ibid.', double: true, nombre: 3 }
  const e = editeur(['Ibid.', 'Autre.'])
  assert.equal(ecrireLaNote(e, 0, lue, 'Ibid., p. 12.'), false)
  assert.deepEqual(e.gestes, [])
  // Le nombre de notes n'a pas changé : le rang suffit.
  assert.equal(ecrireLaNote(editeur(['Ibid.', 'Ibid.', 'Autre.']), 1, lue, 'Ibid., p. 12.'), true)
})

test('l’identité d’une note la suit quand son texte change, ou quand une autre est ajoutée ou retirée avant elle', () => {
  const lire = (avant, textes) =>
    identifierNotes(
      avant,
      textes.map((texte) => ({ texte, etat: null })),
    )
  const cles = (l) => l.map((n) => n.cle)
  const a = lire([], ['Un', 'Deux', 'Trois'])
  assert.equal(new Set(cles(a)).size, 3)
  const modifiee = lire(a, ['Un', 'Deux, revue', 'Trois'])
  assert.deepEqual(cles(modifiee), cles(a))
  const ajoutee = lire(modifiee, ['Zéro', 'Un', 'Deux, revue', 'Trois'])
  assert.deepEqual(cles(ajoutee).slice(1), cles(a))
  assert.equal(new Set(cles(ajoutee)).size, 4)
  const retiree = lire(ajoutee, ['Zéro', 'Deux, revue', 'Trois'])
  assert.deepEqual(cles(retiree), [cles(ajoutee)[0], cles(a)[1], cles(a)[2]])
  // Plusieurs changements à la fois : les notes de même texte gardent la leur, aucune n'est donnée deux fois.
  const melee = lire(a, ['Neuve', 'Un', 'Deux', 'Autre', 'Fin'])
  assert.deepEqual(cles(melee).slice(1, 3), cles(a).slice(0, 2))
  assert.equal(new Set(cles(melee)).size, 5)
  assert.deepEqual(
    lire([], ['Ibid.', 'Un', 'Ibid.']).map((n) => n.double),
    [true, false, true],
  )
})
