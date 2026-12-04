// La question de la collaboration à notre serveur : un refus n'est pas une panne (comme Docs).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { creerDemande } from '../../application/collab/demander.js'

async function avecServeur(repondre, f) {
  const serveur = createServer(repondre)
  await new Promise((r) => serveur.listen(0, '127.0.0.1', () => r(undefined)))
  const { port } = /** @type {import('node:net').AddressInfo} */ (serveur.address())
  const [erreur, lignes] = [console.error, /** @type {string[]} */ ([])]
  console.error = (...a) => lignes.push(a.join(' '))
  try {
    await f(`http://127.0.0.1:${port}`, lignes)
  } finally {
    console.error = erreur
    serveur.closeAllConnections()
    await new Promise((r) => serveur.close(() => r(undefined)))
  }
}

test('collaboration : une réponse du serveur est rendue, un refus (401, 403, 404) vaut null', async () => {
  await avecServeur(
    (q, r) => {
      const statut = Number(q.url?.slice(1))
      r.writeHead(statut, { 'content-type': 'application/json' }).end(JSON.stringify({ id: 'p', vu: q.headers.cookie }))
    },
    async (url, lignes) => {
      const demander = creerDemande({ delai: 2000 })
      assert.deepEqual(await demander(`${url}/200`, { cookie: 'c=1' }), { id: 'p', vu: 'c=1' })
      for (const refus of [401, 403, 404]) assert.equal(await demander(`${url}/${refus}`, {}), null, String(refus))
      assert.deepEqual(lignes, [], 'un refus n’est pas journalisé comme une panne')
    },
  )
})

test('collaboration : une erreur du serveur (500, 502, 429) est une panne, pas un refus', async () => {
  await avecServeur(
    (q, r) => r.writeHead(Number(q.url?.slice(1))).end('secret@exemple.fr'),
    async (url, lignes) => {
      const demander = creerDemande({ delai: 2000 })
      for (const statut of [500, 502, 429])
        await assert.rejects(demander(`${url}/${statut}`, {}), /serveur indisponible/, String(statut))
      assert.deepEqual(
        lignes,
        [500, 502, 429].map((s) => `[collab] le serveur répond ${s}`),
        'journal sans donnée',
      )
    },
  )
})

test('collaboration : un serveur qui ne répond pas dans le délai, ou injoignable, est une panne', async () => {
  await avecServeur(
    () => {},
    async (url, lignes) => {
      await assert.rejects(creerDemande({ delai: 100 })(`${url}/lent`, {}), /serveur indisponible/)
      assert.deepEqual(lignes, ['[collab] serveur injoignable (TimeoutError)'])
    },
  )
  const [erreur, lignes] = [console.error, /** @type {string[]} */ ([])]
  console.error = (...a) => lignes.push(a.join(' '))
  try {
    await assert.rejects(creerDemande({ delai: 1000 })('http://127.0.0.1:1/api/moi', {}), /serveur indisponible/)
  } finally {
    console.error = erreur
  }
  assert.match(lignes[0], /^\[collab\] serveur injoignable \(/)
})
