// T5 : comptes et partage dans un vrai navigateur (étape 6a) : créer un
// document, inviter une adresse nouvelle, entrer d'un clic par le courrier,
// choisir son nom, arriver avec le bon rôle ; lien de partage ; suppression ;
// dossiers personnels et Partagé avec moi (étape 6c).
// Les courriers sont lus par la route de développement (pas de clé Mailgun).
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { preparerServices, construireClient, demarrerPile } from '../../exploitation/dev/pile.mjs'
import { dateDuJour } from '../../domaine/index.js'
import {
  lancerNavigateur,
  ouvrir as ouvrirSur,
  attendre,
  attendreEtat,
  confirmer,
  voletDocuments,
  boutonNouveau,
  nouveauDocument,
  menuDe,
  attendreMode,
  partager,
} from './outils.mjs'

let pile, nav
before(async () => {
  preparerServices()
  construireClient()
  pile = await demarrerPile({ port: 4390, portCollab: 4490 })
  nav = await lancerNavigateur()
})
after(async () => {
  await nav?.close()
  await pile?.arreter()
})

/** Le dernier lien envoyé à une adresse (chemin seulement). */
async function lienPour(adresse) {
  for (const t0 = Date.now(); Date.now() - t0 < 8000; await attendre(200)) {
    const courriers = await (await fetch(`${pile.url}/api/dev/courriers`)).json()
    const m = courriers.reverse().find((c) => c.a === adresse)
    if (m) return new URL(m.texte.match(/https?:\/\/\S+/)[0]).pathname
  }
  throw new Error(`aucun courrier pour ${adresse}`)
}

test('créer un document, inviter une adresse nouvelle : elle entre d’un clic, choisit son nom, arrive en correctrice', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-attente-${Date.now().toString(36)}`)
  const docId = await nouveauDocument(p)
  assert.match(docId, /^[0-9a-f-]{36}$/, 'identifiant aléatoire')
  await partager(p)
  const adresse = `carla-${randomUUID().slice(0, 8)}@exemple.fr`
  await p.getByLabel('Adresse de courriel').fill(adresse)
  await p.getByLabel('Rôle', { exact: true }).first().click()
  await p.getByRole('option', { name: 'correcteur' }).click()
  await p.getByRole('button', { name: 'Inviter' }).click()
  await p.getByText(`Invitation envoyée à ${adresse}.`).waitFor()
  // L'invitation partie, l'adresse ne reste pas dans le champ (Sylvain, 23/12/2026).
  await p.waitForFunction(() => document.querySelector('input[name="courriel"]').value === '')
  // Refusée, elle y reste, pour la corriger.
  const refusee = `refus-${randomUUID().slice(0, 8)}@exemple.fr`
  const route = '**/api/documents/*/acces'
  await p.route(route, (r) =>
    r.request().method() === 'POST' ? r.fulfill({ status: 500, json: { code: 'interne' } }) : r.continue(),
  )
  await p.getByLabel('Adresse de courriel').fill(refusee)
  await p.getByRole('button', { name: 'Inviter' }).click()
  await p.getByText(/Une erreur est survenue.*interne/).waitFor()
  assert.equal(await p.getByLabel('Adresse de courriel').inputValue(), refusee)
  await p.unroute(route)

  const ctx = await nav.newContext({ locale: 'fr-FR' })
  const c = await ctx.newPage()
  await c.goto(`${pile.url}${await lienPour(adresse)}`)
  await c.getByLabel('Votre nom').fill('Carla')
  await c.getByRole('button', { name: 'Continuer' }).click()
  await c.waitForSelector('.bn-editor')
  await attendreEtat(c, 'connecte')
  await attendreMode(c, 'Corriger') // arrivée en correctrice
  assert.equal(new URL(c.url()).hash, `#${docId}`)
  // Le lien ne sert qu'une fois ; rouvert par une personne déjà connectée, il ne mène pas à une
  // impasse : elle arrive sur son dernier document (18/11/2026). Sans session, voir pannes.test.js.
  await c.goto(`${pile.url}${await lienPour(adresse)}`)
  await c.waitForSelector('.bn-editor')
  assert.equal(new URL(c.url()).hash, `#${docId}`, 'le dernier document ouvert')
  await ctx.close()
  await p.context().close()
})

test('invitation en attente : « Renvoyer » envoie un nouveau courrier avec un nouveau lien (18/11/2026)', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-renvoi-${Date.now().toString(36)}`)
  await nouveauDocument(p)
  await partager(p)
  const adresse = `relance-${randomUUID().slice(0, 8)}@exemple.fr`
  await p.getByLabel('Adresse de courriel').fill(adresse)
  await p.getByRole('button', { name: 'Inviter' }).click()
  await p.getByText(`Invitation envoyée à ${adresse}.`).waitFor()
  const premier = await lienPour(adresse)
  // Dans le menu de la ligne, comme dans Docs (Sylvain, 14/12/2026).
  await p.getByRole('button', { name: new RegExp(`^\\S+, invitation de ${adresse}$`) }).click()
  await p.getByRole('menuitem', { name: 'Renvoyer l’invitation' }).click()
  await p.getByText(`Invitation renvoyée à ${adresse}.`).waitFor()
  for (const t0 = Date.now(); Date.now() - t0 < 8000 && (await lienPour(adresse)) === premier; await attendre(200));
  assert.notEqual(await lienPour(adresse), premier, 'un nouveau lien est parti')
  await p.context().close()
})

test('fenêtre de partage (14/12/2026) : « Annuler l’invitation » au bas du menu de la ligne ; « OK » ferme la fenêtre', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-annule-${Date.now().toString(36)}`)
  await nouveauDocument(p)
  await partager(p)
  const adresse = `annule-${randomUUID().slice(0, 8)}@exemple.fr`
  await p.getByLabel('Adresse de courriel').fill(adresse)
  await p.getByRole('button', { name: 'Inviter' }).click()
  await p.getByText(`Invitation envoyée à ${adresse}.`).waitFor()
  await p.getByText('Invitations en attente').waitFor()
  await p.getByRole('button', { name: new RegExp(`^\\S+, invitation de ${adresse}$`) }).click()
  await p.getByRole('menuitem', { name: 'Annuler l’invitation' }).waitFor()
  const options = await p.getByRole('menuitem').allInnerTexts()
  assert.equal(options.at(-1).trim(), 'Annuler l’invitation', 'dernière option du menu')
  await p.getByRole('menuitem', { name: 'Annuler l’invitation' }).click()
  await p.getByRole('button', { name: new RegExp(`^\\S+, invitation de ${adresse}$`) }).waitFor({ state: 'detached' })
  assert.equal(await p.getByText('Invitations en attente').count(), 0, 'le groupe disparaît')
  await p.getByRole('button', { name: 'Copier le lien' }).waitFor()
  await p.getByRole('button', { name: 'OK', exact: true }).click()
  await p.getByRole('dialog').waitFor({ state: 'detached' })
  await p.context().close()
})

test('lien de partage : une personne connectée qui a l’adresse entre comme lectrice ; lien fermé, plus rien', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-attente-${Date.now().toString(36)}`)
  const docId = await nouveauDocument(p)
  await partager(p)
  await p.getByLabel('Accès par le lien', { exact: true }).first().click()
  await p.getByRole('option', { name: 'lecteur' }).click()
  // La valeur affichée est celle que le serveur rend après l'enregistrement.
  const lien = p.getByLabel('Accès par le lien', { exact: true }).first()
  for (const t0 = Date.now(); Date.now() - t0 < 8000 && (await lien.inputValue()) !== 'lecteur'; await attendre(200));
  assert.equal(await lien.inputValue(), 'lecteur')

  const ctx = await nav.newContext({ locale: 'fr-FR' })
  const l = await ctx.newPage()
  await l.goto(`${pile.url}/#${docId}`)
  await l.fill('input[name=nom]', 'Léa')
  await l.click('button[type=submit]')
  await l.waitForSelector('.bn-editor')
  assert.equal(await l.getByText('Lecture seule').count(), 1)
  await p.getByLabel('Accès par le lien', { exact: true }).first().click()
  await p.getByRole('option', { name: 'Personne (lien fermé)' }).click()
  await attendre(500)
  await l.reload()
  await l.getByText('Ce document n’existe pas').waitFor()
  await ctx.close()
  await p.context().close()
})

test('volet Documents : « Ouvrir dans un nouvel onglet » est la première option du menu « … » et ouvre le document (Sylvain, 15/11/2026)', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-onglet-${Date.now().toString(36)}`)
  const docId = await nouveauDocument(p)
  await menuDe(p, { id: docId })
  const premier = p.getByRole('menuitem').first()
  assert.equal((await premier.innerText()).trim(), 'Ouvrir dans un nouvel onglet', 'première option')
  const [onglet] = await Promise.all([p.context().waitForEvent('page'), premier.click()])
  await onglet.waitForLoadState('domcontentloaded')
  assert.equal(decodeURIComponent(new URL(onglet.url()).hash.slice(1)), docId, 'le même document')
  await onglet.close()
  await p.context().close()
})

test('suppression : le propriétaire supprime ; le document disparaît du volet', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-attente-${Date.now().toString(36)}`)
  const docId = await nouveauDocument(p)
  // « Annuler » : rien ne se passe (10/11/2026).
  await p.getByRole('button', { name: 'Autres actions' }).click()
  await p.getByRole('menuitem', { name: 'Supprimer' }).click()
  await p.getByRole('dialog').getByRole('button', { name: 'Annuler' }).click()
  await p.getByRole('dialog').waitFor({ state: 'detached' })
  await p.waitForSelector('.bn-editor')
  await p.getByRole('button', { name: 'Autres actions' }).click()
  await p.getByRole('menuitem', { name: 'Supprimer' }).click()
  await confirmer(p)
  // Plus de page « Mes documents » : l'accueil ouvre un autre document.
  await p.waitForFunction((d) => location.hash && decodeURIComponent(location.hash.slice(1)) !== d, docId)
  await p.waitForSelector('.bn-editor')
  const volet = await voletDocuments(p)
  await volet.getByRole('button', { name: 'Mes documents', exact: true }).waitFor()
  assert.equal(await volet.locator(`a[href="#${docId}"]`).count(), 0)
  await p.context().close()
})

test('Mes documents (01/12/2026) : son menu « … » crée un document ou un dossier ; le « Nouveau » du haut crée toujours à sa racine', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-mes-${Date.now().toString(36)}`)
  const nom = `Dossier ${randomUUID().slice(0, 4)}`
  // Un dossier, et un document dedans, que l'on ouvre.
  await boutonNouveau(p).click()
  await p.getByRole('menuitem', { name: 'Nouveau dossier' }).click()
  await p.getByRole('textbox', { name: 'Nom du dossier' }).fill(nom)
  await p.getByRole('button', { name: 'Valider' }).click()
  await (await voletDocuments(p)).getByRole('button', { name: nom, exact: true }).waitFor()
  await menuDe(p, { nom })
  let avant = p.url()
  await p.getByRole('menuitem', { name: 'Nouveau document' }).click()
  await p.waitForFunction((a) => location.href !== a, avant)
  const dossier = (await voletDocuments(p))
    .locator('div:has(> div > button)', { has: p.getByRole('button', { name: nom, exact: true }) })
    .last()
  const dansLeDossier = decodeURIComponent(new URL(p.url()).hash.slice(1))
  await dossier.locator(`a[href="#${dansLeDossier}"]`).waitFor()
  // Le document du dossier est ouvert : « Nouveau document » du haut crée quand même à la racine de Mes documents.
  avant = p.url()
  await boutonNouveau(p).click()
  await p.getByRole('menuitem', { name: 'Nouveau document' }).click()
  await p.waitForFunction((a) => location.href !== a, avant)
  const aLaRacine = decodeURIComponent(new URL(p.url()).hash.slice(1))
  await (await voletDocuments(p)).locator(`a[href="#${aLaRacine}"]`).first().waitFor()
  assert.equal(await dossier.locator(`a[href="#${aLaRacine}"]`).count(), 0, 'pas dans le dossier du document ouvert')
  // Le menu « … » de Mes documents : un document, un dossier.
  await (await voletDocuments(p)).getByRole('button', { name: 'Actions sur « Mes documents »' }).click()
  await p.getByRole('menuitem', { name: 'Nouveau dossier' }).waitFor()
  avant = p.url()
  await p.getByRole('menuitem', { name: 'Nouveau document' }).click()
  await p.waitForFunction((a) => location.href !== a, avant)
  const parLeMenu = decodeURIComponent(new URL(p.url()).hash.slice(1))
  await (await voletDocuments(p)).locator(`a[href="#${parLeMenu}"]`).first().waitFor()
  assert.equal(await dossier.locator(`a[href="#${parLeMenu}"]`).count(), 0)
  // Et un dossier, par le même menu.
  const second = `Second ${randomUUID().slice(0, 4)}`
  await (await voletDocuments(p)).getByRole('button', { name: 'Actions sur « Mes documents »' }).click()
  await p.getByRole('menuitem', { name: 'Nouveau dossier' }).click()
  await p.getByRole('textbox', { name: 'Nom du dossier' }).fill(second)
  await p.getByRole('button', { name: 'Valider' }).click()
  await (await voletDocuments(p)).getByRole('button', { name: second, exact: true }).waitFor()
  await p.context().close()
})

test('dossiers (volet) : créer, y créer un document, le déplacer à la racine, supprimer le dossier vide', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-attente-${Date.now().toString(36)}`)
  const nom = `Livres ${randomUUID().slice(0, 4)}`
  await boutonNouveau(p).click()
  await p.getByRole('menuitem', { name: 'Nouveau dossier' }).click()
  await p.getByRole('textbox', { name: 'Nom du dossier' }).fill(nom)
  await p.getByRole('button', { name: 'Valider' }).click()
  await (await voletDocuments(p)).getByRole('button', { name: nom, exact: true }).waitFor()
  // Un document dans le dossier, par son menu.
  await menuDe(p, { nom })
  const avant = p.url()
  await p.getByRole('menuitem', { name: 'Nouveau document' }).click()
  await p.waitForFunction((a) => location.href !== a, avant)
  await p.waitForSelector('.bn-editor')
  const docId = decodeURIComponent(new URL(p.url()).hash.slice(1))
  const dossier = (await voletDocuments(p))
    .locator('div:has(> div > button)', { has: p.getByRole('button', { name: nom, exact: true }) })
    .last()
  await dossier.locator(`a[href="#${docId}"]`).waitFor()
  // Déplacé à la racine de Mes documents.
  await menuDe(p, { id: docId })
  await p.getByRole('menuitem', { name: 'Déplacer…' }).click()
  await p.getByRole('dialog').getByLabel('Destination').click()
  await p.getByRole('option', { name: 'Mes documents', exact: true }).click()
  await p.getByRole('dialog').getByRole('button', { name: 'Valider' }).click()
  for (const t0 = Date.now(); Date.now() - t0 < 5000; await attendre(100))
    if (!(await dossier.locator(`a[href="#${docId}"]`).count())) break
  assert.equal(await dossier.locator(`a[href="#${docId}"]`).count(), 0, 'plus dans le dossier')
  await (await voletDocuments(p)).locator(`a[href="#${docId}"]`).first().waitFor()
  // Le dossier vide se supprime.
  await menuDe(p, { nom })
  await p.getByRole('menuitem', { name: 'Supprimer' }).click()
  await confirmer(p)
  await (await voletDocuments(p)).getByRole('button', { name: nom, exact: true }).waitFor({ state: 'detached' })
  await p.context().close()
})

test('partagé avec moi (volet) : le document apparaît ; je m’en retire', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-attente-${Date.now().toString(36)}`)
  const docId = await nouveauDocument(p)
  const b = await ouvrirSur(nav, pile.url, 'Bruno', `t5-attente-${Date.now().toString(36)}`)
  const bruno = await b.evaluate(() => fetch('/api/moi').then((r) => r.json()))
  const r = await p.evaluate(
    ([document, personne]) =>
      fetch('/api/dev/acces', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ document, personne, role: 'lecteur' }),
      }).then((x) => x.status),
    [docId, bruno.id],
  )
  assert.equal(r, 200)
  await b.reload()
  await b.waitForSelector('.bn-editor')
  const volet = await voletDocuments(b)
  await volet.getByRole('button', { name: 'Partagé avec moi' }).click()
  await volet.locator(`a[href="#${docId}"]`).waitFor()
  await menuDe(b, { id: docId })
  await b.getByRole('menuitem', { name: 'Me retirer' }).click()
  await confirmer(b)
  await volet.locator(`a[href="#${docId}"]`).waitFor({ state: 'detached' })
  await b.context().close()
  await p.context().close()
})

test('équipe (volet) : la créer, y faire entrer un document, inviter une correctrice, qui arrive sur ce document', async () => {
  const g = await ouvrirSur(nav, pile.url, 'Gaëlle', `t5-attente-${Date.now().toString(36)}`)
  const nom = `Éditions ${randomUUID().slice(0, 4)}`
  await boutonNouveau(g).click()
  await g.getByRole('menuitem', { name: 'Nouvelle équipe' }).click()
  await g.getByRole('textbox', { name: 'Nom de l’équipe' }).fill(nom)
  await g.getByRole('button', { name: 'Valider' }).click()
  await (await voletDocuments(g)).getByRole('button', { name: nom, exact: true }).waitFor()
  // Un document de Mes documents entre dans l'équipe.
  const docId = await nouveauDocument(g)
  await menuDe(g, { id: docId })
  await g.getByRole('menuitem', { name: 'Déplacer…' }).click()
  await g.getByRole('dialog').getByLabel('Destination').click()
  await g.getByRole('option', { name: new RegExp(`Équipe\\s+«\\s*${nom}\\s*»`) }).click()
  await g.getByRole('dialog').getByRole('button', { name: 'Valider' }).click()
  await confirmer(g)
  const boutonEquipe = (await voletDocuments(g)).getByRole('button', { name: nom, exact: true })
  if ((await boutonEquipe.getAttribute('aria-expanded')) !== 'true') await boutonEquipe.click()
  const equipe = (await voletDocuments(g))
    .locator('div:has(> div > button)', { has: g.getByRole('button', { name: nom, exact: true }) })
    .last()
  await equipe.locator(`a[href="#${docId}"]`).waitFor()
  // Inviter une adresse nouvelle comme correctrice, depuis la fenêtre des membres.
  await menuDe(g, { nom })
  await g.getByRole('menuitem', { name: 'Membres' }).click()
  const adresse = `carla-${randomUUID().slice(0, 8)}@exemple.fr`
  await g.getByLabel('Adresse de courriel').fill(adresse)
  await g.getByLabel('Rôle', { exact: true }).first().click()
  await g.getByRole('option', { name: 'correcteur' }).click()
  await g.getByRole('button', { name: 'Inviter' }).click()
  await g.getByText(`Invitation envoyée à ${adresse}.`).waitFor()

  const ctx = await nav.newContext({ locale: 'fr-FR' })
  const c = await ctx.newPage()
  await c.goto(`${pile.url}${await lienPour(adresse)}`)
  await c.getByLabel('Votre nom').fill('Carla')
  await c.getByRole('button', { name: 'Continuer' }).click()
  // Son seul document : celui de l'équipe, qui s'ouvre, en correctrice.
  await c.waitForFunction((d) => decodeURIComponent(location.hash.slice(1)) === d, docId)
  await attendreMode(c, 'Corriger')
  await menuDe(c, { nom })
  assert.equal(
    await c.getByRole('menuitem', { name: 'Nouveau dossier' }).count(),
    0,
    'une correctrice ne crée rien ici',
  )
  await ctx.close()
  await g.context().close()
})

test('favoris : l’étoile du bandeau met le document dans le groupe « Favoris » du volet, et l’en retire', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-attente-${Date.now().toString(36)}`)
  const docId = await nouveauDocument(p)
  await p.getByRole('button', { name: 'Ajouter aux favoris' }).click()
  await p.getByRole('button', { name: 'Retirer des favoris' }).waitFor()
  const volet = await voletDocuments(p)
  const favoris = volet
    .locator('div:has(> div > button)', { has: p.getByRole('button', { name: 'Favoris', exact: true }) })
    .last()
  await favoris.locator(`a[href="#${docId}"]`).waitFor()
  await p.getByRole('button', { name: 'Retirer des favoris' }).click()
  await p.getByRole('button', { name: 'Ajouter aux favoris' }).waitFor()
  // (D'autres favoris de Paule peuvent rester : la base de développement est commune aux essais.)
  await favoris.locator(`a[href="#${docId}"]`).waitFor({ state: 'detached' })
  await p.context().close()
})

test('supprimer son compte (lots du 11/11/2026) : par le menu du compte, l’aperçu, la confirmation par l’adresse', async () => {
  const nom = `Sacha ${randomUUID().slice(0, 6)}`
  const page = await ouvrirSur(nav, pile.url, nom, `t5-compte-${Date.now().toString(36)}`)
  // Un document ouvert note sa visite, et la note encore quand on y revient (le résumé du matin, 30/12/2026).
  const visite = page.waitForResponse((r) => /\/api\/documents\/[^/]+\/visite$/.test(r.url()))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  assert.equal((await visite).status(), 200)
  await page.getByRole('button', { name: 'Compte' }).click()
  // Mon compte (30/12/2026) : le résumé du matin, reçu sauf refus ; le choix tient à la réouverture.
  await page.getByRole('menuitem', { name: 'Mon compte' }).click()
  const resume = page.getByRole('switch', { name: 'Recevoir le résumé du matin par courriel' })
  await resume.waitFor()
  assert.equal(await resume.isChecked(), true)
  const note = page.waitForResponse((r) => r.url().endsWith('/api/moi/resume') && r.request().method() === 'PUT')
  await resume.click()
  assert.equal((await note).status(), 200)
  await page.reload()
  await resume.waitFor()
  assert.equal(await resume.isChecked(), false)
  await page.getByRole('button', { name: 'Supprimer mon compte' }).click()
  await page.getByRole('heading', { name: 'Supprimer mon compte' }).waitFor()
  // Le document qu'elle vient de créer, qu'elle porte seule, sera supprimé.
  await page.getByText('Supprimés définitivement', { exact: false }).waitFor()
  const courriel = `${Buffer.from(nom.toLowerCase()).toString('hex')}@dev.amend.invalid`
  await page.getByLabel('Pour confirmer, tapez l’adresse de votre compte').fill(courriel)
  await page.getByRole('button', { name: 'Supprimer mon compte définitivement' }).click()
  await page.waitForFunction(() => location.hash === '')
  const statut = await page.evaluate(async () => (await fetch('/api/moi')).status)
  assert.equal(statut, 401, 'plus de session')
  await page.context().close()
})

test('« Nouvelle note » : un document daté du jour dans le dossier « Notes », créé une seule fois', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Nora', `t5-note-${Date.now().toString(36)}`)
  const ids = []
  for (let i = 0; i < 2; i++) {
    const avant = p.url()
    await boutonNouveau(p).click()
    // L'ordre du menu : document, import (18/12/2026), note, dossier, équipe.
    await p.getByRole('menuitem', { name: 'Nouvelle note' }).waitFor()
    assert.deepEqual(await p.getByRole('menuitem').allInnerTexts(), [
      'Nouveau document',
      'Importer',
      'Nouvelle note',
      'Nouveau dossier',
      'Nouvelle équipe',
    ])
    await p.getByRole('menuitem', { name: 'Nouvelle note' }).click()
    await p.waitForFunction((a) => location.href !== a, avant)
    await p.waitForSelector('.bn-editor')
    ids.push(decodeURIComponent(new URL(p.url()).hash.slice(1)))
  }
  const liste = await p.evaluate(() => fetch('/api/documents').then((r) => r.json()))
  const notes = liste.dossiers.filter((d) => d.nom === 'Notes' && !d.parent)
  assert.equal(notes.length, 1, 'un seul dossier « Notes »')
  for (const id of ids) {
    const d = liste.documents.find((x) => x.id === id)
    assert.equal(d.titre, dateDuJour(), 'titré de la date du jour')
    assert.equal(d.dossier, notes[0].id, 'rangé dans « Notes »')
  }
  await p.context().close()
})

test('partage (27/12/2026) : un double envoi n’invite qu’une fois ; le menu d’une personne dit son rôle', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-double-${Date.now().toString(36)}`)
  await nouveauDocument(p)
  await partager(p)
  let envois = 0
  await p.route('**/acces', async (route) => {
    if (route.request().method() === 'POST') {
      envois++
      await attendre(500)
    }
    await route.continue()
  })
  const adresse = `double-${randomUUID().slice(0, 8)}@exemple.fr`
  const champ = p.getByLabel('Adresse de courriel')
  await champ.fill(adresse)
  await champ.evaluate((c) => (c.form.requestSubmit(), c.form.requestSubmit()))
  await attendre(100)
  await champ.evaluate((c) => c.form.requestSubmit())
  await p.getByText(`Invitation envoyée à ${adresse}.`).waitFor()
  assert.equal(envois, 1)
  await p.getByRole('button', { name: /^propriétaire, rôle de Paule/ }).waitFor()
  await p.context().close()
})

test('un nom refusé garde la fenêtre et le texte tapé ; une déconnexion refusée se dit, sans recharger (27/12/2026)', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Paule', `t5-refus-${Date.now().toString(36)}`)
  await nouveauDocument(p)
  await p.getByRole('tab', { name: 'Documents' }).click()
  await p.getByRole('button', { name: 'Nouveau', exact: true }).click()
  await p.getByRole('menuitem', { name: 'Nouveau dossier' }).click()
  const nom = p.getByRole('dialog').getByRole('textbox')
  await nom.fill('x'.repeat(200))
  await p.getByRole('button', { name: 'Valider' }).click()
  await p.locator('.mantine-Notification-root').first().waitFor()
  await attendre(400)
  assert.equal(await nom.inputValue(), 'x'.repeat(200))
  await nom.fill('Court')
  await p.getByRole('button', { name: 'Valider' }).click()
  await p.getByRole('dialog').waitFor({ state: 'detached' })

  await p.evaluate(() => {
    window.__memePage = true
    sessionStorage.setItem('amend2.margo.x.y', '[]')
  })
  const sortir = async () => {
    await p.getByRole('button', { name: 'Compte', exact: false }).first().click()
    await p.getByRole('menuitem', { name: 'Se déconnecter' }).click()
  }
  const messages = await p.locator('.mantine-Notification-root').count()
  await p.route('**/api/deconnexion', (route) => route.fulfill({ status: 500, json: { code: 'erreur-interne' } }))
  await sortir()
  await p.waitForFunction((n) => document.querySelectorAll('.mantine-Notification-root').length > n, messages)
  await attendre(500)
  assert.equal(await p.evaluate(() => window.__memePage), true, 'la page n’est pas rechargée')
  await p.unroute('**/api/deconnexion')
  await sortir()
  await p.waitForSelector('input[name=nom]')
  assert.equal(await p.evaluate(() => sessionStorage.getItem('amend2.margo.x.y')), null, 'fils de Margo effacés')
  await p.context().close()
})
