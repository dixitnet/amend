// Les limites du mode Suggérer (extensions/limites-du-suivi) : quand une
// suppression franchirait la fin d'un paragraphe (audit partiel du 11/11/2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Fragment, Schema, Slice } from 'prosemirror-model'
import { EditorState, TextSelection } from 'prosemirror-state'
import {
  barreRecopie,
  aCheval,
  fusionnerait,
  franchitUnParagraphe,
  supprimeACheval,
} from '../../extensions/limites-du-suivi/index.js'

const schema = new Schema({
  nodes: {
    doc: { content: 'block+' },
    paragraph: { group: 'block', content: 'text*' },
    image: { group: 'block' },
    text: {},
  },
})
const p = (t) => schema.node('paragraph', null, t ? [schema.text(t)] : [])
// doc : « Un » (pos 1-3), « Deux » (pos 5-9)
const doc = schema.node('doc', null, [p('Un'), p('Deux')])
const sel = (a, b = a) => EditorState.create({ doc, selection: TextSelection.create(doc, a, b) }).selection

test('à cheval : une sélection sur deux paragraphes, pas dans un seul', () => {
  assert.equal(aCheval(sel(2, 6)), true)
  assert.equal(aCheval(sel(1, 3)), false)
  assert.equal(aCheval(sel(2)), false)
})

test('fusion : Retour arrière en début, Suppr en fin ; pas au milieu', () => {
  assert.equal(fusionnerait(sel(5), 'arriere'), true, 'début du 2e')
  assert.equal(fusionnerait(sel(3), 'avant'), true, 'fin du 1er')
  assert.equal(fusionnerait(sel(2), 'arriere'), false)
  assert.equal(fusionnerait(sel(2), 'avant'), false)
  assert.equal(fusionnerait(sel(2, 6), 'avant'), true, 'sélection à cheval')
  assert.equal(fusionnerait(sel(1, 3), 'arriere'), false, 'sélection dans un paragraphe')
})

// La transaction elle-même (03/12/2026) : une saisie composée (touche morte, dictée) ne passe ni
// par les touches ni par `handleTextInput`.
const etat = () => EditorState.create({ doc })

test('transaction : remplacer ou effacer une sélection à cheval, fusionner deux paragraphes', () => {
  assert.equal(supprimeACheval(etat().tr.insertText('ô', 2, 6)), true, 'frappe composée sur une sélection à cheval')
  assert.equal(supprimeACheval(etat().tr.delete(2, 6)), true, 'effacement')
  assert.equal(supprimeACheval(etat().tr.join(4)), true, 'fusion')
  assert.equal(supprimeACheval(etat().tr.delete(3, 10)), true, 'la fin d’un paragraphe et le bloc suivant entier')
})

test('transaction : ce qui reste libre', () => {
  assert.equal(supprimeACheval(etat().tr.insertText('x', 2)), false, 'frappe')
  assert.equal(supprimeACheval(etat().tr.insertText('x', 1, 3)), false, 'remplacement dans un paragraphe')
  assert.equal(supprimeACheval(etat().tr.split(2)), false, 'couper un paragraphe')
  assert.equal(supprimeACheval(etat().tr.delete(4, 10)), false, 'retirer un bloc entier')
  assert.equal(supprimeACheval(etat().tr), false, 'rien')
  const venue = etat().tr.delete(2, 6).setMeta('y-sync-transaction', true)
  assert.equal(supprimeACheval(venue), false, 'ce qui vient de la collaboration')
  const annulee = etat().tr.join(4).setMeta('history$', { redo: false })
  assert.equal(supprimeACheval(annulee), false, 'annuler sa propre coupure de paragraphe')
})

test('étape : une mise en forme à cheval n’est pas une suppression', () => {
  assert.equal(franchitUnParagraphe({ from: 2, to: 6, mark: {} }, doc), false)
  assert.equal(franchitUnParagraphe({ from: 2, to: 6 }, doc), true)
})

test('mise en forme (18/12/2026) : poser ou retirer un lien ou un gras est une mise en forme ; écrire, ou une autre marque, non', async () => {
  const { changeUneForme } = await import('../../extensions/limites-du-suivi/index.js')
  const s = new Schema({
    nodes: schema.spec.nodes,
    marks: { bold: {}, link: { attrs: { href: {} } }, comment: {} },
  })
  const d = s.node('doc', null, [s.node('paragraph', null, [s.text('Un mot')])])
  const etat = EditorState.create({ doc: d })
  const formes = new Set(['bold', 'link'])
  assert.equal(changeUneForme(etat.tr.addMark(4, 7, s.marks.link.create({ href: 'https://x.fr/' })), formes), true)
  assert.equal(changeUneForme(etat.tr.addMark(1, 3, s.marks.bold.create()), formes), true)
  assert.equal(changeUneForme(etat.tr.addMark(1, 3, s.marks.comment.create()), formes), false, 'un commentaire')
  assert.equal(changeUneForme(etat.tr.insertText('x', 2), formes), false, 'écrire')
  const distant = etat.tr.addMark(1, 3, s.marks.bold.create()).setMeta('y-sync$', {})
  assert.equal(changeUneForme(distant, formes), false, 'ce qui vient de la collaboration')
})

test('suite d’une frappe reçue (18/12/2026) : une transaction qui ne fait que poser une mise en forme ; pas une frappe', async () => {
  const { suiteDistante } = await import('../../extensions/limites-du-suivi/index.js')
  const s = new Schema({ nodes: schema.spec.nodes, marks: { link: { attrs: { href: {} } }, comment: {} } })
  const d = s.node('doc', null, [s.node('paragraph', null, [s.text('Voir https://x.fr suite')])])
  const etat = EditorState.create({ doc: d })
  const formes = new Set(['link'])
  const lien = () => s.marks.link.create({ href: 'https://x.fr' })
  assert.equal(suiteDistante(etat.tr.addMark(6, 18, lien()), formes), true, 'le lien automatique')
  assert.equal(suiteDistante(etat.tr.addMark(6, 18, lien()).insertText('x', 2), formes), false, 'avec une frappe')
  assert.equal(suiteDistante(etat.tr.addMark(1, 3, s.marks.comment.create()), formes), false, 'un commentaire')
  assert.equal(suiteDistante(etat.tr, formes), false, 'rien')
})

test('coupure (31/12/2026) : le texte barré recopié dans le bloc neuf est à retirer ; un collage dans le paragraphe n’y touche pas', () => {
  const schema2 = new Schema({
    nodes: { doc: { content: 'p+' }, p: { content: 'text*', toDOM: () => ['p', 0] }, text: {} },
    marks: { 'y-attributed-delete': {} },
  })
  const barre = schema2.text('barré ', [schema2.mark('y-attributed-delete')])
  const doc = schema2.node('doc', null, [schema2.node('p', null, [schema2.text('un '), barre, schema2.text('fin')])])
  const etat = EditorState.create({ doc })
  const coupe = etat.tr.split(2)
  assert.deepEqual(barreRecopie([coupe], coupe.doc), [[6, 12]])
  assert.deepEqual(barreRecopie([etat.tr.split(1)], etat.tr.split(1).doc), [])
  // Un collage d'un paragraphe ouvert des deux côtés reste dans le paragraphe.
  const colle = etat.tr.replace(2, 2, new Slice(Fragment.from(schema2.node('p', null, schema2.text('XX'))), 1, 1))
  assert.equal(colle.doc.childCount, 1)
  assert.deepEqual(barreRecopie([colle], colle.doc), [])
})
