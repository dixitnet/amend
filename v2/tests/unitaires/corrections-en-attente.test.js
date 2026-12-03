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

test('corrections en attente : une trace morte de l’ancien correctif ne laisse rien à arbitrer, même à la réouverture', () => {
  const { texte, cote, correctrice, de, afficheur, enAttente } = monter()
  assert.equal(enAttente(), true, 'la correction attend')
  // Une trace morte, comme les laissait l'ancien correctif : ajoutée contre la correction puis
  // effacée du seul côté des suggestions, la recopie de l'afficheur étant retenue.
  const fin = de(cote).toString().length
  const origines = afficheur.suggestionOrigins
  afficheur.suggestionOrigins = []
  de(cote).insert(fin, 'X')
  de(cote).delete(fin, 1)
  afficheur.suggestionOrigins = origines
  assert.equal(enAttente(), true, 'elle attend toujours')
  // La correction acceptée, il ne reste que la trace : l'afficheur la compte encore, pas nous.
  Y.applyUpdate(texte, Y.encodeStateAsUpdate(correctrice))
  assert.equal(afficheur.attributed.isEmpty(), false, 'l’afficheur compte encore la trace')
  assert.equal(enAttente(), false, 'plus rien à arbitrer, malgré la trace')
  // À la réouverture du document (documents et afficheur neufs), de même.
  const texte2 = new Y.Doc()
  const cote2 = new Y.Doc({ isSuggestionDoc: true })
  const afficheur2 = Y.createDiffRenderer(texte2, cote2)
  Y.applyUpdate(texte2, Y.encodeStateAsUpdate(texte))
  Y.applyUpdate(cote2, Y.encodeStateAsUpdate(cote))
  assert.equal(afficheur2.attributed.isEmpty(), false, 'la trace est toujours là')
  assert.equal(correctionsEnAttente({ suggestions: { doc: cote2 } }, afficheur2), false)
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
