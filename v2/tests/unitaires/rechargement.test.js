// Le rechargement des onglets après une mise à jour du client (10/12/2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { annoncerRechargement, clientDeLaPage, surveillerMiseAJour } from '../../application/client/rechargement.js'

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

test('prévenir : le rechargement est confié une fois par client nouveau, et marqué quand il a lieu', async () => {
  const ecouteurs = {}
  const cible = { addEventListener: (t, f) => (ecouteurs[t] = f), removeEventListener: () => {} }
  const doc = { ...cible, visibilityState: 'visible', documentElement: { outerHTML: page('A') } }
  const stock = new Map()
  const confies = []
  let recharges = 0
  let temps = 0
  surveillerMiseAJour({
    doc,
    fen: cible,
    lire: async () => ({ ok: true, text: async () => page('B') }),
    stockage: () => ({ getItem: (k) => stock.get(k) ?? null, setItem: (k, v) => stock.set(k, v) }),
    recharger: () => recharges++,
    prevenir: (r) => confies.push(r),
    maintenant: () => temps,
  })
  await ecouteurs.focus()
  temps += 60_000
  await ecouteurs.focus()
  assert.equal(confies.length, 1, 'une seule annonce pour ce client')
  assert.equal(stock.size, 0, 'rien de marqué avant le rechargement')
  confies[0]()
  assert.equal(recharges, 1)
  assert.equal(stock.get('amend-rechargee-pour'), '/assets/index-B.js')
})

function annonce({ quittable = () => true } = {}) {
  const b = { annonces: [], recharges: 0, attentes: [] }
  b.abandonner = annoncerRechargement(() => b.recharges++, {
    annoncer: (a) => b.annonces.push(a),
    quittable: () => quittable(),
    delai: 30_000,
    textes: { annonce: 'annonce', enAttente: 'en attente', maintenant: 'maintenant' },
    attendre: (f, ms) => b.attentes.push({ f, ms }),
  })
  b.ecouler = () => b.attentes.shift().f()
  return b
}

test('annonce : en info avec « Recharger maintenant », puis rechargement au délai', () => {
  const b = annonce()
  assert.deepEqual(
    b.annonces.map((a) => [a.niveau, a.texte, a.action?.libelle]),
    [['info', 'annonce', 'maintenant']],
  )
  assert.equal(b.attentes[0].ms, 30_000)
  b.ecouler()
  assert.equal(b.recharges, 1)
})

test('annonce : le bouton recharge tout de suite, et le délai ne recharge pas une seconde fois', () => {
  const b = annonce()
  b.annonces[0].action.surClic()
  assert.equal(b.recharges, 1)
  b.ecouler()
  assert.equal(b.recharges, 1)
})

test('annonce : rien de rechargé tant que la page est retenue ; l’alerte le dit, puis recharge une fois libre', () => {
  let libre = false
  const b = annonce({ quittable: () => libre })
  b.annonces[0].action.surClic()
  b.ecouler() // le délai initial, remplacé par l'attente du bouton : sans effet
  assert.equal(b.recharges, 0)
  assert.deepEqual(
    b.annonces.slice(1).map((a) => [a.niveau, a.texte, a.action]),
    [['alerte', 'en attente', undefined]],
  )
  assert.equal(b.attentes.length, 1, 'une seule attente à la fois')
  b.ecouler()
  assert.equal(b.recharges, 0)
  libre = true
  b.ecouler()
  assert.equal(b.recharges, 1)
})

test('annonce abandonnée (une version plus récente la remplace) : plus de relance ni de rechargement', () => {
  let libre = false
  const b = annonce({ quittable: () => libre })
  b.ecouler()
  assert.equal(b.attentes.length, 1)
  b.abandonner()
  libre = true
  b.ecouler()
  b.annonces[0].action.surClic()
  assert.equal(b.recharges, 0)
  assert.equal(b.annonces.length, 2, 'plus rien d’annoncé')
})
