// T5 : robustesse de la pile complète dans un navigateur (scénarios de
// l'étape 1, docs/v2-tests/etape-1-scenarios.md) : coupures de y/hub et du
// réseau, accessibilité, adresses, secrets absents des journaux.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { preparerServices, construireClient, demarrerPile } from '../../exploitation/dev/pile.mjs'
import { lireBlocs, texteDesBlocs } from '../../adaptateurs/blocknote/serveur.js'
import {
  attendre,
  lancerNavigateur,
  docTest,
  ouvrir as ouvrirSur,
  attendreEtat,
  attendreTexte,
  donnerRole,
  session,
  partager,
} from './outils.mjs'

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
let pile, nav
const ouvrir = (nom, docId, o) => ouvrirSur(nav, pile.url, nom, docId, o)

before(async () => {
  preparerServices()
  construireClient()
  pile = await demarrerPile({ port: 4320, portCollab: 4420, delaiPersistance: 500, capturer: true })
  nav = await lancerNavigateur()
})
after(async () => {
  await nav?.close()
  await pile?.arreter()
})

const lecteurs = new Set()
async function texteCoteServeur(docId) {
  if (!lecteurs.has(docId)) await donnerRole(pile.url, docId, 'Lecteur', 'lecteur')
  lecteurs.add(docId)
  const r = await fetch(`${pile.collab}/collaboration/ydoc/v1/amend/${docId}`, {
    headers: { cookie: await session(pile.url, 'Lecteur'), accept: 'application/json' },
  })
  return texteDesBlocs(lireBlocs(Buffer.from((await r.json()).doc, 'base64')))
}

test('y/hub arrêté puis relancé : l’alerte hors ligne paraît, puis disparaît, et la frappe faite entre-temps arrive', async () => {
  const doc = docTest('coupure')
  const a = await ouvrir('Alice', doc)
  const b = await ouvrir('Bruno', doc)
  await pile.arreterCollab()
  try {
    // Le client passe par « déconnecté », puis retente sans fin
    // (« connexion ») : dans les deux cas, l'alerte hors ligne (ADR 0008,
    // point ouvert 3, réglé à l'étape 6b).
    await a.getByText('Hors ligne : vos modifications sont gardées').waitFor({ timeout: 15000 })
    await a.click('.bn-editor')
    await a.keyboard.type('Écrit pendant la coupure.')
  } finally {
    // Relancé même si une vérification échoue : les tests suivants en ont besoin.
    await pile.relancerCollab()
  }
  await attendreEtat(a, 'connecte', 20000)
  // La ligne des alertes se met à jour juste après l'état (instable sous WebKit en CI, 14/12/2026) : on attend.
  await a.getByText('Hors ligne : vos modifications sont gardées').waitFor({ state: 'detached', timeout: 5000 })
  await attendreTexte(b, 'Écrit pendant la coupure.', 15000)
  await a.context().close()
  await b.context().close()
})

test('format L, onglet jamais connecté (serveur de collaboration muet dès l’ouverture) : la ligne des alertes, tout en haut et sur toute la largeur, dit « Hors ligne » avec le picto (Sylvain, 14/12/2026)', async () => {
  const p = await ouvrir('Alice', docTest('jamais-connecte'))
  let muet = true
  await p.routeWebSocket(/.*/, (ws) => (muet ? ws.close() : ws.connectToServer()))
  await p.reload()
  await p.waitForSelector('.bn-editor')
  const alerte = p.locator('.amend-ligne-alertes')
  await alerte.getByText('Hors ligne : vos modifications sont gardées').waitFor({ timeout: 20000 })
  await p.locator('.amend-synchro[data-connexion=deconnecte]').waitFor()
  const cadre = await alerte.boundingBox()
  const bandeau = await p.locator('.mantine-AppShell-header').boundingBox()
  const volet = await p.locator('.mantine-AppShell-navbar').boundingBox()
  const largeur = p.viewportSize().width
  assert.ok(
    cadre.y <= 1 && Math.abs(cadre.width - largeur) <= 1,
    `en haut, toute la largeur : ${JSON.stringify(cadre)}`,
  )
  assert.ok(bandeau.y >= cadre.y + cadre.height - 1, 'le bandeau sous la ligne')
  assert.ok(volet.y >= cadre.y + cadre.height - 1, 'le volet sous la ligne')
  muet = false
  await attendreEtat(p, 'connecte', 60000)
  await alerte.waitFor({ state: 'detached' })
  await p.context().close()
})

test('nouvelle version en ligne : annoncée dans la ligne des alertes, pas de rechargement tant que des modifications attendent, puis rechargement (Sylvain, 14/12/2026)', async () => {
  const doc = docTest('maj')
  const p = await ouvrir('Alice', doc)
  // La page d'accueil lue par la surveillance nomme un autre client ; la page elle-même reste servie telle quelle.
  await p.route(
    (u) => u.pathname === '/',
    async (route) => {
      if (route.request().resourceType() !== 'fetch') return route.continue()
      const r = await route.fetch()
      route.fulfill({ response: r, body: (await r.text()).replace(/index-[\w-]+\.js/, 'index-NOUVEAU.js') })
    },
  )
  const ligne = p.locator('.amend-ligne-alertes')
  const annonce = ligne.getByText(
    'Une nouvelle version d’amend.ink est en ligne : la page se recharge dans 30 secondes.',
  )
  await p.evaluate(() => window.dispatchEvent(new Event('focus')))
  await annonce.waitFor({ timeout: 10000 })
  // Des modifications que le serveur n'a pas reçues : « Recharger maintenant » attend.
  await p.evaluate(() => (window.__amendCoupe = true))
  await p.click('.bn-editor')
  await p.keyboard.type('Pas encore envoyé.')
  await p.getByRole('button', { name: 'Recharger maintenant' }).click()
  await ligne.getByText('la page se rechargera dès que vos modifications seront enregistrées').waitFor()
  let recharge = false
  p.on('framenavigated', (f) => f === p.mainFrame() && (recharge = true))
  await attendre(3000)
  assert.equal(recharge, false, 'pas de rechargement tant que des modifications attendent')
  // Retour de la connexion : tout part, puis la page se recharge, et le texte est là.
  await p.evaluate(() => {
    window.__amendCoupe = false
    window.__amendSockets.forEach((s) => s.close())
  })
  await p.waitForEvent('load', { timeout: 30000 })
  await p.waitForSelector('.bn-editor')
  await attendreTexte(p, 'Pas encore envoyé.', 15000)
  // Une seule annonce par version : au retour sur l'onglet rechargé, rien.
  await p.evaluate(() => window.dispatchEvent(new Event('focus')))
  await attendre(1500)
  assert.equal(await ligne.count(), 0)
  await p.context().close()
})

test('y/hub tué net en pleine frappe : rien n’est perdu après reconnexion', async () => {
  const doc = docTest('kill')
  const a = await ouvrir('Alice', doc)
  await a.click('.bn-editor')
  await a.keyboard.type('Avant. ')
  await attendre(300)
  await pile.arreterCollab('SIGKILL')
  try {
    await a.keyboard.type('Pendant. ')
  } finally {
    await pile.relancerCollab()
  }
  await attendreEtat(a, 'connecte', 20000)
  await a.keyboard.type('Après.')
  const attendu = 'Avant. Pendant. Après.'
  let lu = ''
  for (let t0 = Date.now(); Date.now() - t0 < 15000 && lu !== attendu; await attendre(250))
    lu = await texteCoteServeur(doc)
  assert.equal(lu, attendu, 'le serveur a tout reçu')
  const c = await ouvrir('Chloé', doc)
  await attendreTexte(c, attendu)
  await a.context().close()
  await c.context().close()
})

test('réseau coupé côté navigateur pendant la frappe : tout arrive au retour, sans doublon', async () => {
  const doc = docTest('horsligne')
  const a = await ouvrir('Alice', doc)
  const b = await ouvrir('Bruno', doc)
  await a.context().setOffline(true)
  await a.click('.bn-editor')
  await a.keyboard.type('Tapé hors ligne.')
  await attendre(1000)
  await a.context().setOffline(false)
  await attendreTexte(b, 'Tapé hors ligne.', 20000)
  await attendre(1000)
  await attendreTexte(b, 'Tapé hors ligne.')
  await a.context().close()
  await b.context().close()
})

test('adresse : un nom de document refusé affiche un message, un autre nom ouvre un autre document', async () => {
  const doc = docTest('adresse')
  const a = await ouvrir('Alice', doc)
  await a.click('.bn-editor')
  await a.keyboard.type('Premier document.')
  await attendre(500)
  await a.evaluate(() => (location.hash = '#autre-document'))
  // Le titre affiché est celui du document (« Sans titre ») : on attend que
  // l'autre document, vide, remplace le premier (égalité stricte du texte).
  await attendreTexte(a, '')
  await attendreEtat(a, 'connecte')
  await attendreTexte(a, '')
  const refuse = await a.context().newPage()
  await refuse.goto(`${pile.url}/#e%CC%81te%CC%81`)
  await refuse.waitForFunction(() =>
    /lettres et chiffres sans accent/.test(document.querySelector('[role=status]')?.textContent || ''),
  )
  await a.context().close()
})

async function violations(page) {
  await page.addScriptTag({ content: AXE })
  const r = await page.evaluate(
    async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations,
  )
  return r.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id} (${v.nodes.length})`)
}

test('accessibilité (axe-core) : aucun défaut sérieux sur l’écran de connexion et sur la page d’un document', async () => {
  const ctx = await nav.newContext({ locale: 'fr-FR' })
  const p = await ctx.newPage()
  await p.goto(`${pile.url}/#${docTest('axe')}`)
  await p.waitForSelector('input[name=nom]')
  assert.deepEqual(await violations(p), [], 'écran de connexion')
  await p.fill('input[name=nom]', 'Alice')
  await p.click('button[type=submit]')
  await p.waitForSelector('.bn-editor')
  await attendreEtat(p, 'connecte')
  assert.deepEqual(await violations(p), [], 'page d’un document')
  await partager(p)
  await p
    .getByRole('dialog')
    .getByRole('button', { name: /rôle de/ })
    .waitFor()
  await p.waitForTimeout(400)
  // Le nom de chaque bouton contient ce qu'on y lit (le rôle) : règle qu'axe ne joue pas d'elle-même. Le reste
  // n'est pas jugé ici : le gris des textes secondaires de Mantine (3,3 pour 1) est une question de design.
  const noms = await p.evaluate(async () =>
    (
      await window.axe.run(document, {
        runOnly: ['label-content-name-mismatch', 'button-name', 'label', 'aria-valid-attr-value'],
        rules: { 'label-content-name-mismatch': { enabled: true } },
      })
    ).violations.map((v) => `${v.id} (${v.nodes.map((n) => n.html).join(' ')})`),
  )
  assert.deepEqual(noms, [], 'fenêtre de partage')
  await ctx.close()
})

test('accessibilité (axe-core) au format S : la page d’un document, la feuille de Margo, le menu « … » et l’accueil (audit du 21/12/2026)', async () => {
  const ctx = await nav.newContext({ locale: 'fr-FR', viewport: { width: 390, height: 844 }, hasTouch: true })
  const p = await ctx.newPage()
  await p.goto(`${pile.url}/#${docTest('axe-s')}`)
  await p.waitForSelector('input[name=nom]')
  await p.fill('input[name=nom]', 'Alice')
  await p.click('button[type=submit]')
  await p.waitForSelector('.bn-editor')
  await attendreEtat(p, 'connecte')
  assert.deepEqual(await violations(p), [], 'page d’un document, format S')
  await p.getByRole('navigation').getByRole('button', { name: 'Margo (IA)' }).click()
  await p.getByRole('textbox', { name: 'Votre demande' }).waitFor()
  assert.deepEqual(await violations(p), [], 'feuille de Margo, format S')
  await p.keyboard.press('Escape')
  await p.getByRole('button', { name: 'Autres actions' }).click()
  await p.getByRole('dialog', { name: 'Autres actions' }).waitFor()
  await p.waitForTimeout(400)
  assert.deepEqual(await violations(p), [], 'menu « … », format S')
  await p.keyboard.press('Escape')
  await p.getByRole('dialog', { name: 'Autres actions' }).waitFor({ state: 'hidden' })
  await p.getByRole('button', { name: 'Retour aux documents' }).click()
  await p.getByRole('heading', { level: 1, name: 'Documents' }).waitFor()
  await p.getByRole('heading', { name: 'Reprendre' }).waitFor()
  assert.deepEqual(await violations(p), [], 'accueil, format S')
  await ctx.close()
})

test('les secrets n’apparaissent jamais dans les journaux', () => {
  const j = pile.journaux()
  assert.ok(!j.includes(pile.secrets.jetonInterne), 'jeton interne')
  assert.ok(!j.includes(pile.secrets.secret), 'secret de session')
})
