// Contrat des correctifs locaux de Yjs (`correctifs/@y+y+….patch`, posés par
// `patch-package` à l'installation ; règles de la v2, § 4.5 ; docs/v2-veille.md,
// « Correctifs locaux d'une fondation »). Chaque test échoue sans son correctif :
// il dit à la fois que le correctif est posé et, à une montée de version, qu'il
// faut le relire (le fichier du correctif porte le numéro de version).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as Y from '@y/y'

/** Un document reçoit ces mises à jour dans l'ordre ; écrit-il encore ensuite ? */
function recevoir(suite) {
  const d = new Y.Doc()
  let emises = 0
  d.on('update', () => emises++)
  for (const u of suite) Y.applyUpdate(d, u)
  const vecteur = Y.encodeStateVector(d)
  const avant = emises
  d.get('x').insert(0, 'x')
  return { vecteur, ecrit: emises > avant }
}

// Perte silencieuse du 03/12/2026 (« PUCA Atelier 2 ») : le texte principal a un
// trou (une frappe restée du côté des suggestions), le paragraphe est supprimé,
// puis ramassé ; un onglet qui reçoit le texte avant les suggestions lève une
// exception en fin de transaction et n'émet plus rien : tout ce qui est tapé
// ensuite reste dans l'onglet. Corrigé par l'auteur de Yjs sur sa branche
// principale (commit ee37f0a, 16/11/2026, « BlockSet.exclude: re-read the last
// struct after splitting »), pas encore publié : le correctif est son code.
test('Yjs : un texte à trous reçu avant ses suggestions ne rend pas le document muet', () => {
  const sugg = new Y.Doc()
  const maj = []
  sugg.on('update', (u) => maj.push(u))
  const racine = sugg.get('doc')
  const p = new Y.Node('p')
  racine.insert(0, [p]) // 0 : le paragraphe
  p.insert(0, 'aaaa') // 1 : dans le texte
  p.insert(0, 'bb') // 2 : resté du côté des suggestions
  p.insert(6, 'cccc') // 3 : dans le texte
  p.insert(10, 'dd') // 4 : resté du côté des suggestions
  const complet = Y.encodeStateAsUpdate(sugg)
  racine.delete(0, 1) // 5 : le paragraphe est supprimé
  // Le texte principal : ce que l'afficheur des suggestions y recopie.
  const gardes = Y.mergeContentIds([0, 1, 3].map((i) => Y.createContentIdsFromUpdate(maj[i])))
  const texte = new Y.Doc()
  Y.applyUpdate(texte, Y.intersectUpdateWithContentIds(complet, gardes))
  Y.applyUpdate(texte, maj[5])
  const uTexte = Y.encodeStateAsUpdate(texte)
  const uSugg = Y.encodeStateAsUpdate(sugg)
  const a = recevoir([uTexte, uSugg])
  const b = recevoir([uSugg, uTexte])
  assert.ok(a.ecrit, 'texte puis suggestions : le document émet encore')
  assert.ok(b.ecrit, 'suggestions puis texte : le document émet encore')
  assert.deepEqual(a.vecteur, b.vecteur, 'le même état dans les deux ordres')
})

// Le filet (correctif de notre main, à proposer en amont) : une exception pendant
// le nettoyage d'une transaction, quelle qu'en soit la cause, ne doit pas laisser
// la file des transactions pleine, sinon plus aucune mise à jour n'est émise.
test('Yjs : une exception pendant le nettoyage d’une transaction ne rend pas le document muet', () => {
  const d = new Y.Doc()
  let emises = 0
  d.on('update', () => emises++)
  let casse = true
  d.on('afterTransactionCleanup', () => {
    if (!casse) return
    casse = false
    throw new Error('panne simulée')
  })
  assert.throws(() => d.get('x').insert(0, 'a'), /panne simulée/)
  const avant = emises
  d.get('x').insert(0, 'b')
  assert.ok(emises > avant, 'l’écriture suivante est émise')
})

/** Un texte de base, son document de suggestions et l'afficheur qui les relie. */
function proposer(contenu = 'ab', formes = []) {
  const base = new Y.Doc()
  const p = new Y.Node('p')
  base.get('doc').insert(0, [p])
  p.insert(0, contenu)
  for (const f of formes) p.format(...f)
  const sugg = new Y.Doc({ isSuggestionDoc: true })
  Y.applyUpdate(sugg, Y.encodeStateAsUpdate(base))
  const rendu = Y.createDiffRenderer(base, sugg)
  const q = sugg.get('doc').get(0)
  const element = (texte) => {
    for (let i = q._start; i; i = i.right) if (!i.deleted && i.content.str === texte) return i
  }
  return { base, sugg, rendu, q, element, texte: () => base.get('doc').get(0).toString() }
}

// Corrections qu'on ne peut pas accepter (« PP Jardin », 14/12/2026) : accepter une
// correction seule n'envoie pas au texte de base ce à quoi elle s'accroche (ici la
// fin d'un commentaire posé pendant la proposition) ; la mise à jour reste en
// attente, invisible, et bloque les suivantes. Correctif de notre main, à proposer
// en amont : `collectDependencies` dans `Renderer.js`.
test('Yjs : accepter une correction accrochée à un commentaire proposé l’intègre au texte', () => {
  const { base, rendu, q, element, texte } = proposer()
  q.format(0, 1, { comment: { id: 'c1' } })
  q.insert(1, 'Z')
  const z = element('Z')
  rendu.acceptChanges(z.id, z.id)
  assert.equal(base.store.pendingStructs, null, 'rien en attente')
  assert.equal(texte(), '<p>aZb</p>', 'la frappe acceptée, le commentaire reste proposé')
})

test('Yjs : une acceptation débloque ce qui attend déjà dans le texte de base', () => {
  const { base, sugg, rendu, q, element, texte } = proposer()
  q.format(0, 1, { comment: { id: 'c1' } })
  q.insert(1, 'Z')
  q.insert(3, 'W')
  // Ce qu'a laissé une acceptation sans le correctif : « Z » seul, en attente.
  const z = element('Z')
  const ids = Y.createIdSet()
  ids.add(z.id.client, z.id.clock, 1)
  Y.applyUpdate(base, Y.intersectUpdateWithContentIds(Y.encodeStateAsUpdate(sugg), Y.createContentIds(ids)))
  assert.notEqual(base.store.pendingStructs, null, 'le cas de départ : « Z » en attente')
  const w = element('W')
  rendu.acceptChanges(w.id, w.id)
  assert.equal(base.store.pendingStructs, null, 'plus rien en attente')
  assert.equal(texte(), '<p>aZbW</p>')
})

// B10 (14/11/2026) : la proposition suit un texte du même auteur (même identifiant
// Yjs), fusionné avec lui en un seul élément ; la collecte s'arrêtait sur la partie
// déjà acceptée, au début de cet élément, et n'envoyait rien. Correctif de notre
// main : `collectSuggestedChanges`, `Renderer.js`.
test('Yjs : accepter une proposition fusionnée avec le texte de son auteur l’intègre au texte', () => {
  const { base, sugg, rendu, q, texte } = proposer()
  sugg.clientID = base.clientID // la même personne : son texte, puis sa proposition
  q.insert(2, 'Z')
  const e = q._start
  assert.equal(e.content.str, 'abZ', 'le cas : un seul élément')
  const z = Y.createID(e.id.client, e.id.clock + 2)
  rendu.acceptChanges(z, z)
  assert.equal(texte(), '<p>abZ</p>')
})

// yjs#842 (31/12/2026) : une correction juste avant une mise en forme du texte (gras, passage commenté) emportait
// celles que ce passage contient. Correctif de notre main : `collectSuggestedChanges`, `Renderer.js`.
test('Yjs : décider une correction laisse celle du passage en gras ou commenté qui la suit', () => {
  for (const forme of [{ bold: {} }, { 'comment--1': { id: '1' } }])
    for (const geste of ['acceptChanges', 'rejectChanges']) {
      const { sugg, rendu, q, element, texte } = proposer('un mot dit', [[3, 3, forme]])
      q.insert(3, 'X')
      q.insert(6, 'Z')
      rendu[geste](element('X').id)
      const attendu = geste === 'acceptChanges' ? 'un Xmot dit' : 'un mot dit'
      assert.equal(texte().replace(/<[^>]*>/g, ''), attendu, 'la première seule')
      assert.match(sugg.get('doc').get(0).toString(), /moZt/, 'la seconde reste proposée')
      assert.equal(rendu.attributed.isEmpty(), false)
    }
})

// « Je valide une modif et deux sont passées » (Sylvain, 31/12/2026) : deux corrections séparées d'un seul signe.
// La plage finit sur ce signe, non proposé ; notre correctif précédent ne s'y arrêtait pas et prenait la suivante.
test('Yjs : accepter ou refuser une correction laisse la suivante, à un signe de là', () => {
  for (const geste of ['acceptChanges', 'rejectChanges']) {
    const { sugg, rendu, q, element, texte } = proposer()
    q.insert(1, 'X') // aXb
    q.insert(3, 'Z') // aXbZ : « b » seul entre les deux
    rendu[geste](element('X').id, element('b').id)
    assert.equal(texte(), geste === 'acceptChanges' ? '<p>aXb</p>' : '<p>ab</p>', 'la première seule')
    assert.match(sugg.get('doc').get(0).toString(), /bZ/, 'la seconde reste proposée')
    assert.equal(rendu.attributed.isEmpty(), false)
  }
})
