// La décision qui attend, montrée dans le texte (extensions/decision-visible, 31/12/2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Schema } from 'prosemirror-model'
import { decorationsDe } from '../../extensions/decision-visible/index.js'

const marques = 'y-attributed-insert y-attributed-delete y-attributed-format'
const schema = new Schema({
  nodes: {
    doc: { content: 'paragraph+', marks: marques },
    paragraph: { content: 'text*' },
    text: {},
  },
  marks: { 'y-attributed-insert': {}, 'y-attributed-delete': {}, 'y-attributed-format': {} },
})
const [ins, del, fmt] = ['insert', 'delete', 'format'].map((n) => schema.marks[`y-attributed-${n}`].create())
const t = (texte, ...m) => schema.text(texte, m)
const p = (contenu, ...m) => schema.node('paragraph', null, contenu, m)
const vues = (doc, geste, debut, fin) =>
  decorationsDe(doc, { geste, debut, fin }).map((d) => [
    doc.textBetween(d.from, d.to),
    (d.type.attrs.class ?? '').replace('amend-decision-', ''),
  ])

test('un remplacement : accepté, l’ancien part ; refusé, le nouveau part ; la correction voisine garde ses marques', () => {
  const doc = schema.node('doc', null, [p([t('Il fait '), t('nuit', del), t('jour', ins), t(' ici '), t('donc', ins)])])
  assert.deepEqual(vues(doc, 'accepter', 9, 17), [
    ['nuit', 'part'],
    ['jour', 'reste'],
  ])
  assert.deepEqual(vues(doc, 'refuser', 9, 17), [
    ['nuit', 'reste'],
    ['jour', 'part'],
  ])
  assert.deepEqual(decorationsDe(doc, null), [])
})

test('un paragraphe proposé : refusé, il est caché en entier ; accepté, son texte reste', () => {
  const doc = schema.node('doc', null, [p([t('Un.')]), p([t('Neuf.', ins)], ins)])
  assert.deepEqual(vues(doc, 'refuser', 5, 12), [['Neuf.', 'part']])
  assert.equal(decorationsDe(doc, { geste: 'refuser', debut: 5, fin: 12 })[0].from, 5, 'le bloc, pas son texte')
  assert.deepEqual(vues(doc, 'accepter', 5, 12), [['Neuf.', 'reste']])
})

test('une mise en forme : acceptée, la marque s’efface ; refusée, l’ancien état n’est pas connu, rien ne change', () => {
  const doc = schema.node('doc', null, [p([t('un lien', fmt)])])
  assert.deepEqual(vues(doc, 'accepter', 1, 8), [['un lien', 'reste']])
  assert.deepEqual(vues(doc, 'refuser', 1, 8), [])
})
