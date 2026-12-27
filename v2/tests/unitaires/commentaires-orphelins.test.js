// Les fils orphelins (leur passage a disparu du texte) rangés avec les résolus, pour l'affichage
// seulement (Sylvain, 08/12/2026 : « je veux à l'avenir que les commentaires orphelins ne soient plus
// dans l'onglet ouvert, mais dans résolu », puis « 1 » : sans changer leur statut).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MagasinFils, filsAncres } from '../../adaptateurs/blocknote/commentaires.js'

const fil = (id, resolved = false) => ({
  type: 'thread',
  id,
  auteur: 'moi',
  createdAt: '2026-12-08T10:00:00Z',
  updatedAt: '2026-12-08T10:00:00Z',
  resolved,
  comments: [],
})
const magasin = (fils) => {
  const m = new MagasinFils(
    { lister: async () => fils, abonner: () => () => {} },
    ['commenter', 'ecrire', 'resoudre'],
    'moi',
    false,
  )
  return m
}
const ouverts = (m) => [...m.getThreads().values()].filter((f) => !f.resolved).map((f) => f.id)

test('un fil ouvert sans ancre passe dans les résolus, sans « Rouvrir » ; il revient si son passage revient', async () => {
  const m = magasin([fil('a'), fil('b'), fil('c', true)])
  await m.recharger()
  const appels = []
  m.rappels.add((vus) => appels.push(ouverts({ getThreads: () => vus })))
  // Tant que le texte n'est pas relevé, rien n'est rangé.
  assert.deepEqual(ouverts(m), ['a', 'b'])
  m.rangerOrphelins(new Set(['a', 'b']))
  assert.deepEqual(appels, [], 'rien ne change : pas de rappel')
  // Le passage de « b » est effacé.
  m.rangerOrphelins(new Set(['a']))
  assert.deepEqual(ouverts(m), ['a'])
  const b = m.getThread('b')
  assert.equal(b.resolved, true)
  assert.equal(b.orphelin, true)
  assert.equal(m.auth.canUnresolveThread(b), false, 'pas de « Rouvrir » sur un orphelin')
  assert.equal(m.auth.canUnresolveThread(m.getThread('c')), true, 'un vrai fil résolu se rouvre')
  // Le passage revient (Ctrl+Z).
  m.rangerOrphelins(new Set(['a', 'b']))
  assert.deepEqual(ouverts(m), ['a', 'b'])
  assert.deepEqual(appels, [['a'], ['a', 'b']])
  // Le statut n'a jamais changé ; un relevé identique garde la même table (pas de rendu de trop).
  const avant = m.getThreads()
  m.rangerOrphelins(new Set(['a', 'b']))
  assert.equal(m.getThreads(), avant)
})

test('un fil créé après le relevé n’est pas un orphelin tant que son ancre n’a pas été relevée', async () => {
  const fils = [fil('a')]
  const m = magasin(fils)
  await m.recharger()
  m.rangerOrphelins(new Set(['a']))
  fils.push(fil('neuf'))
  await m.recharger()
  assert.deepEqual(ouverts(m), ['a', 'neuf'])
  // Relevé suivant : son ancre est là.
  m.rangerOrphelins(new Set(['a', 'neuf']))
  assert.deepEqual(ouverts(m), ['a', 'neuf'])
  // Texte pas encore là (nouvelle ouverture) : rien n'est rangé.
  m.rangerOrphelins(null)
  m.rangerOrphelins(new Set())
  assert.deepEqual(ouverts(m), [])
})

test('les fils ancrés d’un document : toute marque de commentaire, orpheline ou non', () => {
  const marque = (threadId, orphan = false) => ({ type: { name: 'comment' }, attrs: { threadId, orphan } })
  const noeuds = [
    { marks: [] },
    { marks: [marque('a'), { type: { name: 'bold' }, attrs: {} }] },
    { marks: [marque('b', true)] },
    { marks: [marque('a')] },
  ]
  const doc = { descendants: (f) => noeuds.forEach((n) => f(n)) }
  assert.deepEqual([...filsAncres(doc)].sort(), ['a', 'b'])
})

test('fils : une réponse partie avant une autre et arrivée après elle est écartée (audit complet du 27/12/2026)', async () => {
  const reponses = []
  const m = new MagasinFils(
    { lister: () => new Promise((r) => reponses.push(r)), abonner: () => () => {} },
    ['commenter'],
    'moi',
    false,
  )
  const demandes = [m.recharger(), m.recharger()]
  reponses[1]([fil('a'), fil('b')])
  reponses[0]([fil('a')])
  await Promise.all(demandes)
  assert.deepEqual(ouverts(m), ['a', 'b'])
})
