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
