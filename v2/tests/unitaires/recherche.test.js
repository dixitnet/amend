// Rechercher et remplacer (extensions/recherche) : ce qui se trouve dans un texte qui porte des corrections.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Schema } from 'prosemirror-model'
import { occurrences } from '../../extensions/recherche/index.js'

const schema = new Schema({
  nodes: {
    doc: { content: 'block+', marks: '_' },
    paragraph: { group: 'block', content: 'inline*', marks: '_' },
    text: { group: 'inline' },
    note: { group: 'inline', inline: true },
  },
  marks: { 'y-attributed-insert': {}, 'y-attributed-delete': {}, bold: {} },
})
const marque = (nom) => schema.marks[nom].create()
const [INS, DEL, GRAS] = ['y-attributed-insert', 'y-attributed-delete', 'bold'].map(marque)
const t = (texte, ...marques) => schema.text(texte, marques)
const doc = (...blocs) =>
  schema.node(
    'doc',
    null,
    blocs.map((b) => (Array.isArray(b) ? schema.node('paragraph', null, b) : b)),
  )
const textes = (d, terme) => occurrences(d, terme).map((o) => d.textBetween(o.de, o.a))

test('sans casse, d’un bloc à l’autre, à travers une mise en forme ; sans chevauchement', () => {
  const d = doc([t('Jeanne dort. '), t('Jea', GRAS), t('nne part.')], [t('jeanne revient')])
  assert.deepEqual(textes(d, 'JEANNE'), ['Jeanne', 'Jeanne', 'jeanne'])
  assert.equal(occurrences(doc([t('aaaa')]), 'aa').length, 2)
  assert.deepEqual(occurrences(d, ''), [])
  assert.deepEqual(occurrences(d, 'Paul'), [])
})

test('l’apostrophe et l’espace tapées trouvent la courbe et l’insécable ; les accents comptent', () => {
  const d = doc([t('L’été, dit-il\u202F: «\u00A0oui\u00A0»')])
  assert.deepEqual(textes(d, "l'été"), ['L’été'])
  assert.deepEqual(textes(d, 'il :'), ['il\u202F:'])
  assert.deepEqual(textes(d, 'ete'), [])
  assert.deepEqual(textes(d, 'e\u0301te\u0301'), ['été'], 'un terme décomposé se trouve aussi')
})

test('le texte proposé à la suppression ne compte pas ; ce qui l’enjambe est trouvé, mais marqué', () => {
  const d = doc([t('un '), t('chat', DEL), t('chien', INS), t(' noir')])
  assert.deepEqual(occurrences(d, 'chat'), [])
  assert.deepEqual(occurrences(d, 'chien'), [{ de: 8, a: 13, coupee: false }])
  assert.deepEqual(occurrences(d, 'un chien'), [{ de: 1, a: 13, coupee: true }])
  assert.deepEqual(occurrences(doc(schema.node('paragraph', null, [t('perdu')], [DEL]), [t('ici')]), 'perdu'), [])
})

test('un appel de note arrête une occurrence', () => {
  const d = doc([t('mot'), schema.node('note'), t('suite mot')])
  assert.deepEqual(occurrences(d, 'motsuite'), [])
  assert.deepEqual(occurrences(d, 'mot'), [
    { de: 1, a: 4, coupee: false },
    { de: 11, a: 14, coupee: false },
  ])
})
