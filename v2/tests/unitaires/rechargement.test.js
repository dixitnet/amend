// Le rechargement des onglets après une mise à jour du client (10/12/2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clientDeLaPage, surveillerMiseAJour } from '../../application/client/rechargement.js'

const page = (empreinte) =>
  `<!doctype html><html><head><script type="module" crossorigin src="/assets/index-${empreinte}.js"></script></head></html>`

function banc({ servie = page('B'), visible = 'visible', html = page('A'), reponse } = {}) {
  const ecouteurs = {}
  const cible = { addEventListener: (t, f) => (ecouteurs[t] = f), removeEventListener: (t) => delete ecouteurs[t] }
  const doc = { ...cible, visibilityState: visible, documentElement: { outerHTML: html } }
  const stock = new Map()
  const b = { recharges: 0, lectures: 0, temps: 0, ecouteurs }
  b.arreter = surveillerMiseAJour({
    doc,
    fen: cible,
    lire: async () => (b.lectures++, reponse ? reponse() : { ok: true, text: async () => servie }),
    stockage: () => ({ getItem: (k) => stock.get(k) ?? null, setItem: (k, v) => stock.set(k, v) }),
    recharger: () => b.recharges++,
    maintenant: () => b.temps,
  })
  return b
}

test('le fichier du client se lit dans la page ; sans lui, rien', () => {
  assert.equal(clientDeLaPage(page('Abc_1')), '/assets/index-Abc_1.js')
  assert.equal(clientDeLaPage('<script type="module" src="/@vite/client"></script>'), null)
  const b = banc({ html: '<html></html>' })
  assert.deepEqual(Object.keys(b.ecouteurs), [], 'en développement, aucune surveillance')
})

test('un autre client servi : rechargement au retour sur l’onglet, une seule fois pour ce client', async () => {
  const b = banc()
  await b.ecouteurs.focus()
  assert.equal(b.recharges, 1)
  b.temps += 60_000
  await b.ecouteurs.visibilitychange()
  assert.equal(b.recharges, 1, 'pas de boucle si la page et le client divergent')
})

test('le même client : rien ; au plus une lecture par minute ; rien dans un onglet caché', async () => {
  const b = banc({ servie: page('A') })
  await b.ecouteurs.focus()
  await b.ecouteurs.visibilitychange()
  assert.equal(b.lectures, 1)
  assert.equal(b.recharges, 0)
  const cache = banc({ visible: 'hidden' })
  await cache.ecouteurs.visibilitychange()
  assert.equal(cache.lectures, 0)
  b.arreter()
  assert.deepEqual(Object.keys(b.ecouteurs), [])
})

test('lecture en échec (réponse en erreur, hors ligne) : rien, et l’on réessaie au retour suivant', async () => {
  for (const reponse of [() => ({ ok: false }), () => Promise.reject(new TypeError('hors ligne'))]) {
    const b = banc({ reponse })
    await b.ecouteurs.focus()
    assert.equal(b.recharges, 0)
    b.temps += 60_000
    await b.ecouteurs.focus()
    assert.equal(b.lectures, 2)
  }
})
