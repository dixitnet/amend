// L'enregistrement vu par l'application (adaptateur Yjs, 03/12/2026) : `en-retard` quand le
// serveur ne confirme pas une modification dans le délai de `@y/websocket`, `en-panne` quand une
// transaction de Yjs ne finit pas son nettoyage (sa mise à jour n'est pas émise). Protège les
// montées de `@y/websocket` (`syncStatus`, événement `sync-status`) et de Yjs (événements
// `beforeTransaction` et `afterTransactionCleanup`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as attendre } from 'node:timers/promises'
import { ouvrirDocument } from '../../adaptateurs/yjs/index.js'

const ouvrir = () =>
  ouvrirDocument({
    url: 'ws://127.0.0.1:1',
    api: 'http://127.0.0.1:1/collaboration',
    docId: 'essai',
    personne: { id: 'p', nom: 'Paule', couleur: 'red' },
    suggestions: true,
  })

/** Fait dire au fournisseur l'état que `@y/websocket` calcule lui-même en ligne. */
function annoncer(fournisseur, etat) {
  Object.defineProperty(fournisseur, 'syncStatus', { configurable: true, get: () => etat })
  fournisseur.emit('sync-status', [etat])
}

// À relire à chaque montée de `@y/websocket` : ce test épingle les champs, pas leur sens (`status`
// vaut « red » quand, connecté, une modification locale attend sa confirmation depuis plus de
// `acceptableConnectionDelay` ; lu dans son code, version 4.0.0-rc.5).
test('enregistrement : le fournisseur expose bien ce qu’on lit de lui', () => {
  const session = ouvrir()
  const e = session.contexte.fournisseur.syncStatus
  for (const champ of ['connected', 'localUpdatesSynced', 'status']) assert.ok(champ in e, champ)
  session.fermer()
})

test('enregistrement : « en retard » quand le serveur, connecté, ne confirme pas ; puis « enregistré »', () => {
  const session = ouvrir()
  const recus = []
  const cesser = session.surEnregistrement((etat) => recus.push(etat))
  assert.deepEqual(recus, ['enregistre'])
  const f = session.contexte.suggestions.fournisseur
  annoncer(f, { connected: true, localUpdatesSynced: false, status: 'yellow' })
  assert.deepEqual(recus, ['enregistre'], 'dans le délai : rien')
  annoncer(f, { connected: true, localUpdatesSynced: false, status: 'red' })
  assert.deepEqual(recus, ['enregistre', 'en-retard'])
  annoncer(f, { connected: false, localUpdatesSynced: false, status: 'red' })
  assert.deepEqual(recus.at(-1), 'enregistre', 'hors connexion, c’est l’état de la connexion qui parle')
  annoncer(f, { connected: true, localUpdatesSynced: true, status: 'green' })
  cesser()
  annoncer(f, { connected: true, localUpdatesSynced: false, status: 'red' })
  assert.deepEqual(recus, ['enregistre', 'en-retard', 'enregistre'])
  session.fermer()
})

test('enregistrement : « en panne », pour de bon, quand une transaction ne finit pas son nettoyage', async () => {
  const session = ouvrir()
  const { doc } = session.contexte
  // Une panne pendant le nettoyage : l'événement de fin n'atteint pas l'adaptateur.
  let casse = false
  doc.on('afterTransactionCleanup', () => {
    if (casse) throw new Error('panne simulée')
  })
  const recus = []
  session.surEnregistrement((etat) => recus.push(etat))
  doc.get('x').insert(0, 'a')
  await attendre(5)
  assert.deepEqual(recus, ['enregistre'], 'une transaction ordinaire')
  casse = true
  assert.throws(() => doc.get('x').insert(0, 'b'), /panne simulée/)
  await attendre(5)
  casse = false
  doc.get('x').insert(0, 'c')
  await attendre(5)
  assert.deepEqual(recus, ['enregistre', 'en-panne'])
  // La modification perdue n'est en attente nulle part : les fournisseurs peuvent redevenir « verts », mais la page
  // ne doit pas se recharger seule avant que la personne ait copié son texte (audit complet du 27/12/2026).
  const vert = { connected: true, localUpdatesSynced: true, status: 'green' }
  annoncer(session.contexte.fournisseur, vert)
  annoncer(session.contexte.suggestions.fournisseur, vert)
  assert.equal(session.toutEstEnregistre(), false, 'en panne')
  session.fermer()
})

// `status` vaut « green » quand la connexion est établie, la première synchronisation reçue et chaque
// modification locale confirmée par le serveur (`unconfirmedUpdates` vide ; lu dans son code, 4.0.0-rc.5).
test('tout est enregistré : seulement quand le texte et les suggestions sont « verts » (garde du rechargement, 14/12/2026)', () => {
  const session = ouvrir()
  assert.equal(session.toutEstEnregistre(), false, 'pas encore connecté')
  const vert = { connected: true, localUpdatesSynced: true, status: 'green' }
  annoncer(session.contexte.fournisseur, vert)
  annoncer(session.contexte.suggestions.fournisseur, { connected: true, localUpdatesSynced: false, status: 'yellow' })
  assert.equal(session.toutEstEnregistre(), false, 'une suggestion pas encore confirmée')
  annoncer(session.contexte.suggestions.fournisseur, vert)
  assert.equal(session.toutEstEnregistre(), true)
  session.fermer()
})

// Le texte d'abord (04/12/2026) : reçue avant le texte, la branche des suggestions fige l'éditeur
// sur un document à corrections en attente (veille). Elle ne se connecte qu'une fois le texte reçu.
test('ouverture : la branche des suggestions ne se connecte qu’après la réception du texte', () => {
  const session = ouvrir()
  const { fournisseur, suggestions } = session.contexte
  assert.equal(fournisseur.shouldConnect, true)
  assert.equal(suggestions.fournisseur.shouldConnect, false, 'pas avant le texte')
  fournisseur.emit('sync', [false])
  assert.equal(suggestions.fournisseur.shouldConnect, false, 'une perte de synchronisation ne compte pas')
  fournisseur.emit('sync', [true])
  assert.equal(suggestions.fournisseur.shouldConnect, true, 'le texte reçu : elle se connecte')
  session.fermer()
})
