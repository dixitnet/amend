// L'adaptateur y/hub côté serveur (adaptateurs/yhub/client.js) face à des
// réponses d'erreur, contre un faux y/hub local (audit du 10/11/2026 : seuls
// les chemins heureux étaient couverts, par la pile).
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import * as encodage from 'lib0/buffer'
import { clientCollaboration } from '../../adaptateurs/yhub/client.js'

let reponses = []
/** Les corps des réponses, dans l'ordre (aucun : corps vide). */
let corps = []
const recues = []
const faux = http.createServer((req, res) => {
  recues.push({ methode: req.method, url: req.url, jeton: req.headers['x-amend-interne'] })
  res.writeHead(reponses.shift() ?? 200)
  res.end(corps.shift())
})
await new Promise((r) => faux.listen(0, '127.0.0.1', r))
after(() => faux.close())
const client = clientCollaboration({ url: `http://127.0.0.1:${faux.address().port}/collaboration`, jeton: 'j' })

test('supprimer : les deux branches, avec le jeton interne ; une branche jamais écrite (404) n’est pas une erreur', async () => {
  recues.length = 0
  reponses = [200, 404]
  await client.supprimerDocument('doc-a')
  assert.deepEqual(
    recues.map((r) => [r.methode, /branch=(\w+)/.exec(r.url)[1], r.url.includes('hard=true'), r.jeton]),
    [
      ['DELETE', 'main', true, 'j'],
      ['DELETE', 'suggestions', true, 'j'],
    ],
  )
})

test('supprimer : un refus de y/hub, même sur la seconde branche, remonte avec le code collaboration-indisponible', async () => {
  reponses = [200, 500]
  await assert.rejects(client.supprimerDocument('doc-b'), { code: 'collaboration-indisponible' })
  reponses = [503]
  await assert.rejects(client.supprimerDocument('doc-c'), { code: 'collaboration-indisponible' })
})

test('supprimer : la seconde branche est tentée même si la première échoue ; le statut est porté par l’erreur (audit du 16/11/2026)', async () => {
  recues.length = 0
  reponses = [500, 200]
  await assert.rejects(client.supprimerDocument('doc-e'), { code: 'collaboration-indisponible', statut: 500 })
  assert.deepEqual(
    recues.map((r) => /branch=(\w+)/.exec(r.url)[1]),
    ['main', 'suggestions'],
    'les deux branches ont été appelées',
  )
})

test('lire le texte : un refus de y/hub remonte avec le code collaboration-indisponible', async () => {
  reponses = [403]
  await assert.rejects(client.lireTexte('doc-d'), { code: 'collaboration-indisponible' })
})

test('réseau coupé : le même code qu’un refus, pour que Margo et les commentaires le reconnaissent (audit du 27/12/2026)', async () => {
  const coupe = clientCollaboration({ url: 'http://127.0.0.1:1/collaboration', jeton: 'j' })
  await assert.rejects(coupe.lireTexte('doc-x'), { code: 'collaboration-indisponible' })
})

test('corbeille : suppression douce des deux branches (sans hard), restauration par la route restore-ydoc', async () => {
  recues.length = 0
  reponses = [200, 404, 200, 200]
  await client.mettreALaCorbeille('doc-e')
  await client.restaurer('doc-e')
  assert.deepEqual(
    recues.map((r) => [r.methode, r.url.split('?')[0], /branch=(\w+)/.exec(r.url)[1], r.url.includes('hard')]),
    [
      ['DELETE', '/collaboration/ydoc/v1/amend/doc-e', 'main', false],
      ['DELETE', '/collaboration/ydoc/v1/amend/doc-e', 'suggestions', false],
      ['POST', '/collaboration/restore-ydoc/v1/amend/doc-e', 'main', false],
      ['POST', '/collaboration/restore-ydoc/v1/amend/doc-e', 'suggestions', false],
    ],
  )
  reponses = [409]
  await assert.rejects(client.restaurer('doc-f'), { code: 'collaboration-indisponible' })
})

test('revoir les accès : les deux branches sont tentées même si la première échoue, puis l’erreur remonte', async () => {
  recues.length = 0
  reponses = [500, 200]
  await assert.rejects(client.revoirAcces('doc-g', 'p1'), { code: 'collaboration-indisponible', statut: 500 })
  assert.deepEqual(
    recues.map((r) => [r.methode, /branch=(\w+)/.exec(r.url)[1]]),
    [
      ['POST', 'main'],
      ['POST', 'suggestions'],
    ],
  )
  reponses = [200, 503]
  await assert.rejects(client.revoirAcces('doc-g'), { code: 'collaboration-indisponible', statut: 503 })
  // Revoir les accès ne tolère pas le 404 (seules la suppression et la corbeille le lisent « déjà fait »).
  reponses = [404, 200]
  await assert.rejects(client.revoirAcces('doc-g'), { code: 'collaboration-indisponible', statut: 404 })
  reponses = [200, 200]
  await client.revoirAcces('doc-g')
})

test('revoir les accès : la personne visée est dans l’adresse, avec la branche (audit complet du 21/12/2026)', async () => {
  recues.length = 0
  reponses = [200, 200]
  await client.revoirAcces('doc-h', 'p2')
  assert.deepEqual(
    recues.map((r) => r.url),
    [
      '/collaboration/reset-connections/v1/amend/doc-h?branch=main&personne=p2',
      '/collaboration/reset-connections/v1/amend/doc-h?branch=suggestions&personne=p2',
    ],
  )
})

test('lire : une réponse illisible, ou sans état, lève collaboration-indisponible ; un état vide se lit', async () => {
  reponses = [200]
  corps = [Buffer.from([255, 255, 255, 255])]
  await assert.rejects(client.lireTexte('doc-h'), { code: 'collaboration-indisponible' })
  reponses = [200]
  corps = [Buffer.from(encodage.encodeAny({ autre: 1 }))]
  await assert.rejects(client.lireSuggestions('doc-h'), { code: 'collaboration-indisponible' })
  reponses = [200]
  corps = [Buffer.from(encodage.encodeAny({ doc: 'pas des octets' }))]
  await assert.rejects(client.lireTexte('doc-h'), { code: 'collaboration-indisponible' })
  reponses = [200]
  corps = [Buffer.from(encodage.encodeAny({}))]
  await assert.rejects(client.copierTexte('doc-h', 'doc-i', 'p1'), { code: 'collaboration-indisponible' })
  reponses = [200]
  corps = [Buffer.from(encodage.encodeAny({ doc: new Uint8Array(2) }))]
  assert.equal((await client.lireSuggestions('doc-j')).byteLength, 2)
  corps = []
})
