// Les corrections en attente (`correctionsEnAttente`, adaptateur BlockNote) et le défaut amont
// y-prosemirror#245, que le garde-fou du mode Éditer contourne en refusant la frappe au contact
// d'une correction. Le premier test dit quand l'amont est corrigé : il échoue alors, et le
// garde-fou peut laisser passer cette frappe (docs/v2-veille.md).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as Y from '@y/y'
import { correctionsEnAttente } from '../../adaptateurs/blocknote/suggestions.js'

/** Un texte, ses suggestions, une correctrice qui ajoute « Ajout » à la fin. */
function monter() {
  const texte = new Y.Doc()
  const cote = new Y.Doc()
  const correctrice = new Y.Doc()
  const de = (d) => d.get('doc')
  de(texte).insert(0, 'Il faisait nuit.')
  const afficheur = Y.createDiffRenderer(texte, cote)
  Y.applyUpdate(cote, Y.encodeStateAsUpdate(texte))
  Y.applyUpdate(correctrice, Y.encodeStateAsUpdate(cote))
  de(correctrice).insert(16, ' Ajout')
  Y.applyUpdate(cote, Y.encodeStateAsUpdate(correctrice), 'distant')
  // Comme en « Éditer » : on écrit directement, en voyant les corrections.
  afficheur.suggestionMode = false
  const enAttente = () => correctionsEnAttente({ suggestions: { doc: cote } }, afficheur)
  return { texte, cote, correctrice, de, afficheur, enAttente }
}

test('le défaut amont (y-prosemirror#245) : la frappe contre une correction ne rejoint pas le texte', () => {
  const { texte, cote, de } = monter()
  de(cote).insert(de(cote).toString().length, 'X')
  assert.equal(de(cote).toString(), 'Il faisait nuit. AjoutX')
  assert.equal(de(texte).toString(), 'Il faisait nuit.', 'la frappe reste du côté des suggestions')
})

test('corrections en attente : une trace morte ne laisse rien à arbitrer ; la correction acceptée, plus rien', () => {
  const { texte, cote, correctrice, de, enAttente } = monter()
  assert.equal(enAttente(), true, 'la correction attend')
  // Une trace morte : ajoutée contre la correction, puis effacée, du seul côté des suggestions.
  const fin = de(cote).toString().length
  de(cote).insert(fin, 'X')
  de(cote).delete(fin, 1)
  assert.equal(enAttente(), true, 'elle attend toujours')
  Y.applyUpdate(texte, Y.encodeStateAsUpdate(correctrice))
  assert.equal(enAttente(), false, 'plus rien à arbitrer, malgré la trace')
})

test('corrections en attente : une suppression suggérée d’un passage du texte reste à arbitrer', () => {
  const { texte, cote, correctrice, de, enAttente } = monter()
  Y.applyUpdate(texte, Y.encodeStateAsUpdate(correctrice))
  assert.equal(enAttente(), false)
  de(correctrice).delete(11, 4)
  Y.applyUpdate(cote, Y.encodeStateAsUpdate(correctrice), 'distant')
  assert.equal(de(texte).toString().includes('nuit'), true, 'le texte garde le passage')
  assert.equal(enAttente(), true, 'la suppression suggérée attend')
})
