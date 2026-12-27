// T5 — le back-office en fiche (Sylvain, 27/11/2026 : « Reprends le reste du back en fonction de ce design ») :
// une page sans menu, les chiffres de l'instance, puis des lignes en clair qui s'ouvrent, une à la fois.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { preparerServices, construireClient, demarrerPile, POSTGRES } from '../../exploitation/dev/pile.mjs'
import { ouvrirComptes } from '../../adaptateurs/postgres/comptes.js'
import { lancerNavigateur, attendre, confirmer, attendreEtat, attendreTexte, panneau } from './outils.mjs'

// L'administratrice de la pile : une vraie adresse (un compte de développement ou d'essai ne peut pas l'être).
const ADMIN = `ada-${Date.now().toString(36)}@exemple.fr`

let pile, nav
before(async () => {
  preparerServices()
  construireClient()
  process.env.V2_ADMINS = ADMIN
  pile = await demarrerPile({ port: 4375, portCollab: 4475 })
  nav = await lancerNavigateur()
})
after(async () => {
  await nav?.close()
  await pile?.arreter()
})

/** Ouvre une session par le lien envoyé à une adresse, comme la page le fait : rend le cookie de session. */
async function connexion(adresse) {
  // On inscrit la personne d'abord : elle est dans le back-office avant sa première connexion.
  const comptes = await ouvrirComptes(POSTGRES)
  const personne = await comptes.personneOuNouvelle(adresse)
  await comptes.definirNom(personne.id, 'Ada')
  await comptes.fermer()
  const json = { method: 'POST', headers: { 'content-type': 'application/json' } }
  await fetch(`${pile.url}/api/connexion`, { ...json, body: JSON.stringify({ courriel: adresse }) })
  for (const t0 = Date.now(); Date.now() - t0 < 8000; await attendre(200)) {
    const courriers = await (await fetch(`${pile.url}/api/dev/courriers`)).json()
    const m = courriers.reverse().find((c) => c.a === adresse)
    if (!m) continue
    const r = await fetch(`${pile.url}${new URL(m.texte.match(/https?:\/\/\S+/)[0]).pathname}`, json)
    assert.equal(r.status, 200)
    return r.headers.get('set-cookie').split(';')[0]
  }
  throw new Error(`aucun courrier pour ${adresse}`)
}

test('back-office : la fiche se lit fermée, une ligne s’ouvre à la fois, #/admin/modeles ouvre les modèles', async () => {
  const ctx = await nav.newContext({ locale: 'fr-FR' })
  const [nom, valeur] = (await connexion(ADMIN)).split('=')
  await ctx.addCookies([{ name: nom, value: valeur, url: pile.url }])
  const page = await ctx.newPage()
  await page.goto(`${pile.url}/#/admin`)
  await page.getByRole('heading', { name: 'Administration', level: 1 }).waitFor()
  // Plus de menu de rubriques ; quatre rubriques, dix lignes, chacune avec son résumé.
  assert.equal(await page.getByRole('navigation').count(), 0)
  for (const rubrique of ['Les personnes', 'L’instance', 'Les livres', 'Système'])
    await page.getByRole('heading', { name: rubrique, level: 2 }).waitFor()
  const ligne = (motif) => page.getByRole('button', { name: motif })
  for (const motif of [
    /^Personnes et activité\s*\d[\d\s]* comptes? · \S+/,
    /^IA \(Margo\)\s*\S+/,
    /^Document de bienvenue\s*\S+/,
    /^Connecteur Claude\s*\S+/,
    /^Modèles de mise en page\s*\d+ modèles? · par défaut.: \S+/,
    /^Polices\s*\d+ familles, \d+ proposées · /,
    /^Images\s*analyse des images orphelines/,
    /^Version\s*\S+/,
    /^Mémoire sur sept jours\s*serveur.: \d+/,
    /^Journal des sept derniers jours\s*\S+/,
  ])
    await ligne(motif).waitFor()
  // Les chiffres de l'instance, en cartes.
  for (const chiffre of ['Comptes', 'Documents', 'Équipes', 'Comptes d’essai et de développement'])
    await page.getByText(chiffre, { exact: true }).first().waitFor()
  // Le plafond de Margo (02/12/2026) : 5 000 000 signes par défaut, dans la rubrique IA.
  await ligne(/^IA \(Margo\)\s*.+plafond.: 5\s000\s000 signes/).click()
  const plafond = page.getByRole('textbox', { name: 'Plafond de Margo (signes lus par personne et par jour)' })
  assert.match(await plafond.inputValue(), /^5\s000\s000$/)
  await ligne(/^IA \(Margo\)/).click()
  // Plus de rubrique Apparence : une seule couleur, le vermillon (13/12/2026).
  assert.equal(await ligne(/^Apparence/).count(), 0)
  await ligne(/^Modèles de mise en page/).click()
  await page.getByRole('button', { name: 'Nouveau modèle' }).waitFor()
  // La liste des modèles, à deux niveaux : le nom, qui ouvre la fiche, puis format, police et usage en clair.
  await page.getByRole('button', { name: 'Nouveau modèle' }).click()
  const nomDuModele = `Fiche ${Date.now().toString(36)}`
  await page.getByRole('textbox', { name: 'Nom du modèle' }).fill(nomDuModele)
  await page.getByRole('button', { name: 'Créer' }).click()
  await page.getByRole('link', { name: nomDuModele }).waitFor()
  await page
    .getByText(/210 × 297 mm · EB Garamond · aucun document/)
    .first()
    .waitFor()
  await ligne(/^Modèles de mise en page\s*\d+ modèles · par défaut/).waitFor()
  // Les polices : la famille, puis son usage.
  await ligne(/^Polices/).click()
  await page.getByRole('rowheader', { name: /^EB Garamond/ }).waitFor()
  // Supprimer une police demande confirmation, dans la rubrique même (audit complet du 27/12/2026 : la fenêtre
  // ne paraissait qu'en ouvrant une autre rubrique).
  await page.route('**/api/admin/polices', async (route) => {
    const r = await route.fetch()
    const d = await r.json()
    const f = { id: 'essai', style: 'normal', fichier: 'Essai.ttf', octets: 1000 }
    await route.fulfill({
      response: r,
      json: { ...d, familles: [{ famille: 'Essai', actif: true, modeles: [], manquants: [], fichiers: [f] }] },
    })
  })
  await page.reload()
  await ligne(/^Polices/).click()
  await page
    .getByRole('row', { name: /^Essai/ })
    .getByRole('button', { name: /Supprimer/ })
    .first()
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Annuler' }).click()
  await page.unroute('**/api/admin/polices')
  // Les personnes (02/12/2026) : l'administratrice y est, active aujourd'hui ; la recherche filtre.
  await ligne(/^Personnes et activité/).click()
  const tableau = page.getByRole('table').filter({ has: page.getByRole('columnheader', { name: 'Dernière activité' }) })
  await tableau.getByText(ADMIN, { exact: true }).waitFor()
  const recherche = page.getByRole('searchbox', { name: 'Chercher par adresse ou par nom' })
  await recherche.fill('personne-qui-n-existe-pas')
  await page.getByText('Aucun compte ne correspond.').waitFor()
  await recherche.fill(ADMIN.slice(0, 8).toUpperCase())
  await tableau.getByText(ADMIN, { exact: true }).waitFor()
  // Au-delà de 200 comptes, l'écran n'en montre qu'une partie, et le dit : on en crée assez (base vide en CI).
  const comptes = await ouvrirComptes(POSTGRES)
  const marque = Date.now().toString(36)
  for (let i = 0; i < 201; i++) await comptes.personneOuNouvelle(`foule-${marque}-${i}@exemple.fr`)
  await comptes.fermer()
  await page.reload()
  await ligne(/^Personnes et activité/).click()
  await recherche.fill('')
  await page.getByText(/^\d[\d\s]* comptes affichés sur \d[\d\s]*/).waitFor()
  // Au format S, la fiche tient dans la largeur.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(300)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'pas de défilement de côté')
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE, fullPage: true })
  await page.setViewportSize({ width: 1280, height: 900 })
  // L'adresse des modèles ouvre leur ligne.
  await page.goto(`${pile.url}/#/admin/modeles`)
  await page.reload()
  await page.getByRole('link', { name: nomDuModele }).waitFor()
  if (process.env.CAPTURE)
    await page.screenshot({ path: process.env.CAPTURE.replace('.png', '-L.png'), fullPage: true })
  // Ménage : le modèle créé pour l'essai est supprimé.
  await page.getByRole('button', { name: `Actions pour « ${nomDuModele} »` }).click()
  await page.getByRole('menuitem', { name: 'Supprimer' }).click()
  await confirmer(page)
  await page.getByRole('link', { name: nomDuModele }).waitFor({ state: 'detached' })
  await ctx.close()
})

test('le menu du compte ouvre l’administration dans un nouvel onglet (Sylvain, 14/12/2026)', async () => {
  const ctx = await nav.newContext({ locale: 'fr-FR' })
  const [nom, valeur] = (await connexion(ADMIN)).split('=')
  await ctx.addCookies([{ name: nom, value: valeur, url: pile.url }])
  const page = await ctx.newPage()
  await page.goto(`${pile.url}/`)
  await page.getByRole('button', { name: 'Compte' }).click()
  const [onglet] = await Promise.all([
    ctx.waitForEvent('page'),
    page.getByRole('menuitem', { name: 'Administration' }).click(),
  ])
  await onglet.getByRole('heading', { name: 'Administration', level: 1 }).waitFor()
  assert.notEqual(new URL(page.url()).hash, '#/admin', 'l’onglet de départ reste où il était')
  await ctx.close()
})

test('connecteur, document jamais rempli (15/12/2026) : « ajouter » y propose un paragraphe ; accepté, puis on tape à la suite', async () => {
  const ctx = await nav.newContext({ locale: 'fr-FR' })
  const cookie = await connexion(ADMIN)
  const [nom, valeur] = cookie.split('=')
  await ctx.addCookies([{ name: nom, value: valeur, url: pile.url }])
  const json = (methode, chemin, corps) =>
    fetch(`${pile.url}${chemin}`, {
      method: methode,
      headers: { 'content-type': 'application/json', cookie },
      body: corps === undefined ? undefined : JSON.stringify(corps),
    }).then((r) => r.json())
  const adresse = new URL((await json('POST', '/api/admin/connecteur')).adresse).pathname
  const doc = await json('POST', '/api/documents', { titre: 'TEST — document vide' })
  const r = await (
    await fetch(`${pile.url}${adresse}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'ajouter',
          arguments: {
            document: doc.id,
            ajouts: [{ apres: 0, type: 'paragraphe', texte: 'Au pays des hommes intègres.' }],
          },
        },
      }),
    })
  ).json()
  assert.equal(r.result.isError, false, r.result.content?.[0]?.text)

  const page = await ctx.newPage()
  await page.goto(`${pile.url}/#${doc.id}`)
  await page.waitForSelector('.bn-editor')
  await attendreEtat(page, 'connecte')
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && !/hommes intègres/.test(await panneau(page));)
    await attendre(200)
  assert.match(await panneau(page), /hommes intègres/)
  await page
    .getByRole('button', { name: /^Accepter\s*:/ })
    .first()
    .click()
  await attendreTexte(page, 'Au pays des hommes intègres.')
  await page.locator('.bn-inline-content', { hasText: 'Au pays des hommes intègres.' }).click()
  await page.keyboard.press('End')
  await page.keyboard.type(' Suite.')
  await attendreTexte(page, 'Au pays des hommes intègres. Suite.')
  await page.reload()
  await page.waitForSelector('.bn-editor')
  await attendreTexte(page, 'Au pays des hommes intègres. Suite.')
  await json('DELETE', '/api/admin/connecteur')
  await ctx.close()
})

test('aperçu d’un modèle : l’alinéa ne manque qu’où le PDF l’ôte ; sans césure, un bloc justifié n’est pas coupé (27/12/2026)', async () => {
  const ctx = await nav.newContext({ locale: 'fr-FR' })
  const [nom, valeur] = (await connexion(ADMIN)).split('=')
  await ctx.addCookies([{ name: nom, value: valeur, url: pile.url }])
  const page = await ctx.newPage()
  await page.goto(`${pile.url}/#/admin/modeles`)
  await page.getByRole('button', { name: 'Nouveau modèle' }).click()
  await page.getByRole('textbox', { name: 'Nom du modèle' }).fill(`Aperçu ${Date.now().toString(36)}`)
  await page.getByRole('button', { name: 'Créer' }).click()
  await page
    .getByRole('link', { name: /^Aperçu/ })
    .first()
    .click()
  await page.getByRole('button', { name: /^Citation/ }).click()
  await page.locator('.amend-apercu-bloc[data-titre]').first().waitFor()
  // Dans la page courante, chaque paragraphe du texte a son alinéa, aussi après un titre 3, 4 ou 5.
  const alineas = await page
    .locator('.amend-apercu-zone p')
    .evaluateAll((l) =>
      l.filter((p) => !p.closest('.amend-apercu-bloc')).map((p) => parseFloat(getComputedStyle(p).textIndent)),
    )
  assert.ok(alineas.length >= 5 && alineas.every((a) => a > 0), `alinéas : ${alineas}`)
  // La césure suit le modèle, et un titre n'est jamais coupé, comme dans le PDF.
  const cesures = await page.locator('.amend-apercu').evaluate((apercu) => {
    const [titre, bloc] = ['[data-titre]', ':not([data-titre])'].map((s) =>
      apercu.querySelector(`.amend-apercu-bloc${s}`),
    )
    for (const b of [titre, bloc]) b.dataset.justifie = ''
    const lire = () => [titre, bloc].map((b) => getComputedStyle(b).hyphens)
    apercu.dataset.cesure = ''
    const avec = lire()
    delete apercu.dataset.cesure
    return { avec, sans: lire() }
  })
  assert.deepEqual(cesures, { avec: ['manual', 'auto'], sans: ['manual', 'manual'] })
  await ctx.close()
})
