// T5 : Margo dans un vrai navigateur (étape 8) : l'onglet Margo et le bouton
// « Corriger » pour l'éditeur, rien pour le correcteur ; sans modèle
// configuré, un message clair. Avec MARGO_ESSAI_REEL=1 (et la clé de
// Scaleway dans V2_SCALEWAY_CLE), un vrai « Corriger » avec DeepSeek : la
// correction arrive en suggestion signée « Margo (IA) ».
import { test, before, after } from 'node:test'
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
import { preparerServices, construireClient, demarrerPile } from '../../exploitation/dev/pile.mjs'
import { lancerNavigateur, docTest, ouvrir as ouvrirSur, attendreTexte, attendre, panneau } from './outils.mjs'

let pile, nav
const ouvrir = (nom, docId, o) => ouvrirSur(nav, pile.url, nom, docId, o)
const REEL = process.env.MARGO_ESSAI_REEL === '1'

// Le jeton interne de cette pile, pour poser une suggestion comme le fait le serveur de Margo.
const JETON = randomBytes(16).toString('hex')
before(async () => {
  process.env.V2_JETON_INTERNE = JETON
  preparerServices()
  construireClient()
  pile = await demarrerPile({ port: 4371, portCollab: 4471 })
  nav = await lancerNavigateur()
})
after(async () => {
  await nav?.close()
  await pile?.arreter()
})

/** Sélectionne tout le texte du premier paragraphe (la palette s'ouvre). */
async function selectionner(page) {
  await page.click('.bn-editor .bn-inline-content', { clickCount: 3 })
  await page.waitForSelector('.bn-formatting-toolbar')
}
const boutonCorriger = (page) => page.locator('.bn-formatting-toolbar button', { hasText: 'Corriger' })
const ongletMargo = (page) => page.getByRole('tab', { name: 'Margo (IA)' })

test('éditeur : onglet Margo et « Corriger » ; correcteur : ni l’un ni l’autre', async () => {
  const doc = docTest('margo-droits')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Les enfant jouent dans la cour.')
  const c = await ouvrir('Carla', doc, { role: 'correcteur' })
  await attendreTexte(c, 'Les enfant jouent dans la cour.')
  await selectionner(p)
  assert.equal(await boutonCorriger(p).count(), 1, 'le bouton est dans la palette de l’éditeur')
  await selectionner(c)
  assert.equal(await boutonCorriger(c).count(), 0, 'pas de « Corriger » pour le correcteur')
  // Le correcteur est en Corriger : ni lien ni gras dans sa palette ; l'éditrice
  // les a (Sylvain, 11/11/2026 : « le bouton ajouter un lien est encore accessible »).
  assert.equal(await c.locator('.bn-formatting-toolbar [data-test="createLink"]').count(), 0, 'pas de lien en Corriger')
  assert.equal(await c.locator('.bn-formatting-toolbar [data-test="bold"]').count(), 0, 'pas de gras en Corriger')
  assert.equal(await p.locator('.bn-formatting-toolbar [data-test="createLink"]').count(), 1, 'le lien pour l’éditrice')
  assert.equal(await p.locator('.bn-formatting-toolbar [data-test="bold"]').count(), 1, 'le gras pour l’éditrice')
  // Le volet droit est ouvert d'office (suggestions) ou s'ouvre par le bouton du bandeau.
  const ouvrirVolet = async (page) => {
    if (!(await page.getByRole('tab', { name: /^Corrections/ }).isVisible()))
      await page.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' }).click()
  }
  await ouvrirVolet(p)
  assert.equal(await ongletMargo(p).count(), 1)
  await ouvrirVolet(c)
  assert.equal(await ongletMargo(c).count(), 0, 'pas d’onglet Margo pour le correcteur')
  await p.context().close()
  await c.context().close()
})

test('« Corriger » : aucun volet ne s’ouvre, un message dit le début ; sans modèle, Margo se dit indisponible', async (t) => {
  if (REEL) return t.skip('essai réel demandé : le modèle est configuré')
  const doc = docTest('margo-indisponible')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Les enfant jouent dans la cour.')
  await selectionner(p)
  await boutonCorriger(p).click()
  await p.getByText('Margo corrige la sélection').waitFor()
  await p.getByRole('alert').filter({ hasText: 'Margo est indisponible' }).waitFor()
  // Docs : l'IA travaille dans le texte, sans panneau (Sylvain, 14/11/2026).
  assert.equal(
    await p.getByRole('tab', { name: 'Margo (IA)', selected: true }).count(),
    0,
    'aucun volet ouvert sur Margo',
  )
  // La demande est dans le fil de Margo, portée « sur la sélection ».
  await p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' }).click()
  await p.getByRole('tab', { name: 'Margo (IA)' }).click()
  await p.getByText('Corriger la sélection').waitFor()
  await p.getByText('Sur la sélection').waitFor()
  await p.context().close()
})

test('la sélection reste visible quand le focus passe dans « Votre demande » (17/11/2026)', async () => {
  const p = await ouvrir('Paule', docTest('margo-selection-gardee'))
  await p.click('.bn-editor')
  await p.keyboard.type('Un passage choisi pour la demande.')
  await selectionner(p)
  await p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' }).click()
  await p.getByRole('tab', { name: 'Margo (IA)' }).click()
  await p.getByLabel('Votre demande').click()
  const gardee = () =>
    p.evaluate(() => CSS.highlights.has('amend-selection') && CSS.highlights.get('amend-selection').size)
  await p.waitForFunction(() => CSS.highlights.has('amend-selection'))
  assert.equal(await gardee(), 1, 'la sélection est inscrite comme surlignage')
  // Le focus revient dans le texte : la sélection du navigateur reprend, plus de surlignage.
  await p.click('.bn-editor .bn-inline-content', { clickCount: 3 })
  await p.waitForFunction(() => !CSS.highlights.has('amend-selection'))
  await p.context().close()
})

test('« Corriger » : une réponse simulée de Margo, le bilan s’affiche dans un message (sans modèle réel)', async (t) => {
  if (REEL) return t.skip('essai réel demandé')
  const doc = docTest('margo-bilan')
  const p = await ouvrir('Paule', doc)
  await p.route('**/margo', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/x-ndjson',
      body: [
        { type: 'debut', blocs: [] },
        { type: 'texte', texte: 'J’ai corrigé le passage.' },
        { type: 'fin', corrections: 1, commentaires: 0, refus: 0, arret: 'longueur' },
      ]
        .map((e) => JSON.stringify(e))
        .join('\n'),
    }),
  )
  await p.click('.bn-editor')
  await p.keyboard.type('Les enfant jouent dans la cour.')
  await selectionner(p)
  await boutonCorriger(p).click()
  const messages = p.locator('.mantine-Notification-root')
  await messages.filter({ hasText: /1 correction/ }).waitFor()
  await messages.filter({ hasText: 'Réponse coupée' }).waitFor()
  await p.context().close()
})

test('Margo au travail, volet ouvert : trois points dans une bulle de Margo (Sylvain, 15/11/2026)', async (t) => {
  if (REEL) return t.skip('essai réel demandé')
  const doc = docTest('margo-points')
  const p = await ouvrir('Paule', doc)
  await p.route('**/margo', async (route) => {
    await attendre(3000)
    await route.fulfill({ status: 503, contentType: 'application/json', body: '{"code":"margo-indisponible"}' })
  })
  await p.click('.bn-editor')
  await p.keyboard.type('Les enfant jouent dans la cour.')
  await selectionner(p)
  await boutonCorriger(p).click()
  await p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' }).click()
  await p.getByRole('tab', { name: 'Margo (IA)' }).click()
  await p.locator('[role=status] .mantine-Loader-root').waitFor()
  await p.context().close()
})

test('fil de Margo en bulles : la personne à droite, Margo à gauche ; « Nouvelle conversation » dans le menu « … » (Sylvain, 15/11/2026)', async (t) => {
  if (REEL) return t.skip('essai réel demandé')
  const doc = docTest('margo-bulles')
  const p = await ouvrir('Paule', doc)
  await p.route('**/margo', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/x-ndjson',
      body: [
        { type: 'debut', blocs: [] },
        { type: 'texte', texte: 'J’ai corrigé le passage.' },
        { type: 'fin', corrections: 1, commentaires: 0, refus: 0, arret: null },
      ]
        .map((e) => JSON.stringify(e))
        .join('\n'),
    }),
  )
  await p.click('.bn-editor')
  await p.keyboard.type('Les enfant jouent dans la cour.')
  await selectionner(p)
  await boutonCorriger(p).click()
  await p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' }).click()
  await p.getByRole('tab', { name: 'Margo (IA)' }).click()
  const moi = p.locator('li').filter({ hasText: 'Corriger la sélection' }).locator('.mantine-Paper-root')
  const elle = p.locator('li').filter({ hasText: 'J’ai corrigé le passage.' }).locator('.mantine-Paper-root')
  const [a, b] = [await moi.boundingBox(), await elle.boundingBox()]
  assert.ok(a.x + a.width > b.x + b.width, 'la bulle de la personne finit plus à droite que celle de Margo')
  assert.ok(b.x < a.x, 'la bulle de Margo commence plus à gauche')
  // La portée au-dessus de la saisie (4a).
  await p.getByText('Sur la sélection').waitFor()
  await p.getByRole('region', { name: 'Margo (IA)' }).getByRole('button', { name: 'Autres actions' }).click()
  await p.getByRole('menuitem', { name: 'Nouvelle conversation' }).click()
  await p.getByText('Demandez à Margo').waitFor()
  await p.context().close()
})

test('essai réel (MARGO_ESSAI_REEL=1) : « Corriger » pose une suggestion signée Margo (IA)', async (t) => {
  if (!REEL) return t.skip('essai réel non demandé (MARGO_ESSAI_REEL=1)')
  const doc = docTest('margo-reel')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Les enfant jouent dans la cour.')
  await attendre(1500)
  await selectionner(p)
  await boutonCorriger(p).click()
  await p.getByText(/1 correction/).waitFor({ timeout: 120000 })
  await p.getByRole('tab', { name: /^Corrections/ }).click()
  // Yjs garde les lettres communes : « enfant » → « enfants » est un ajout de « s ».
  const ligne = p.getByText(/Margo \(IA\) (ajoute|remplace)/)
  try {
    await ligne.waitFor({ timeout: 20000 })
  } finally {
    console.log(await p.evaluate(() => document.querySelector('aside')?.innerText.replace(/\n+/g, ' / ')))
  }
  // L'auteur et le contenu de la ligne (A10 de l'audit) : Margo ajoute le « s » manquant.
  assert.match(await ligne.first().innerText(), /^Margo \(IA\) ajoute «\s?s\s?»$/)
  await p.context().close()
})

test('blocs entiers (30/11/2026) : Margo ajoute un intertitre ; l’éditrice l’accepte, il entre dans le texte avec son type', async (t) => {
  if (REEL) return t.skip('essai réel demandé')
  const { clientCollaboration } = await import('../../adaptateurs/yhub/client.js')
  const { lireBlocs, suggererBlocs } = await import('../../adaptateurs/blocknote/serveur.js')
  const interne = clientCollaboration({ url: `${pile.collab}/collaboration`, jeton: JETON })
  const doc = docTest('margo-blocs')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Premier paragraphe.')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Second paragraphe.')
  let texte = null
  for (const t0 = Date.now(); Date.now() - t0 < 15000; await attendre(300)) {
    texte = await interne.lireTexte(doc).catch(() => null)
    if (texte && lireBlocs(texte).some((b) => b.content?.[0]?.text === 'Second paragraphe.')) break
  }
  const premier = lireBlocs(texte).find((b) => b.content?.[0]?.text === 'Premier paragraphe.')
  // L'ajout, posé comme le fait le serveur : en suggestion, au nom de Margo.
  const { resultats, mise } = suggererBlocs(texte, await interne.lireSuggestions(doc), [
    { apres: premier.id, blocs: [{ type: 'heading', props: { level: 2 }, content: 'Un intertitre de Margo' }] },
  ])
  assert.deepEqual(resultats, ['posee'])
  await interne.ecrireSuggestions(doc, mise)
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && !/Margo \(IA\) ajoute/.test(await panneau(p));)
    await attendre(200)
  assert.match(await panneau(p), /Margo \(IA\) ajoute «\s?Un intertitre de Margo\s?»/, 'une carte, signée Margo')
  await p
    .getByRole('button', { name: /^Accepter\s*:/ })
    .first()
    .click()
  let apres = []
  for (const t0 = Date.now(); Date.now() - t0 < 10000; await attendre(300)) {
    apres = lireBlocs(await interne.lireTexte(doc)).map((b) => `${b.type}:${b.content?.[0]?.text ?? ''}`)
    if (apres.includes('heading:Un intertitre de Margo')) break
  }
  assert.deepEqual(
    apres.filter((x) => x !== 'paragraph:'),
    ['paragraph:Premier paragraphe.', 'heading:Un intertitre de Margo', 'paragraph:Second paragraphe.'],
  )
  await p.context().close()
})

test('tableau : une correction de Margo dans une cellule s’affiche dans la cellule et dans le volet ; « Corriger » envoie le tableau (19/11/2026)', async (t) => {
  if (REEL) return t.skip('essai réel demandé')
  const { clientCollaboration } = await import('../../adaptateurs/yhub/client.js')
  const { blocsATexteDe, suggererRemplacements } = await import('../../adaptateurs/blocknote/serveur.js')
  const interne = clientCollaboration({ url: `${pile.collab}/collaboration`, jeton: JETON })
  const doc = docTest('margo-tableau')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Avant le tableau.')
  await p.keyboard.press('Enter')
  await p.keyboard.type('/tableau')
  await p.locator('.bn-suggestion-menu-item').first().waitFor()
  await p.keyboard.press('Enter')
  await p.locator('.bn-editor table').waitFor()
  await p.keyboard.type('Les enfant')
  // Le serveur lit le document dans y/hub : on attend que la cellule y soit.
  let cellule = null
  let texte = null
  for (const t0 = Date.now(); Date.now() - t0 < 15000 && !cellule; await attendre(300)) {
    texte = await interne.lireTexte(doc).catch(() => null)
    cellule = texte ? blocsATexteDe(texte).find((b) => b.type === 'tableCell' && b.texte === 'Les enfant') : null
  }
  assert.ok(cellule, 'la cellule est une unité de texte pour Margo')
  assert.match(cellule.id, /\/1\.1$/, 'adressée « tableau/1.1 »')
  // La correction, posée comme le fait le serveur : en suggestion, au nom de Margo.
  const { resultats, mise } = suggererRemplacements(texte, await interne.lireSuggestions(doc), [
    { blocId: cellule.id, debut: 4, fin: 10, apres: 'enfants' },
  ])
  assert.deepEqual(resultats, ['posee'])
  await interne.ecrireSuggestions(doc, mise)
  // Dans le navigateur : la cellule montre la correction, le volet la liste.
  await p.locator('.bn-editor table').getByText('enfants').waitFor({ timeout: 15000 })
  // Le volet ne cite que ce qui change : le « s » ajouté, signé Margo.
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && !/Margo/.test(await panneau(p));) await attendre(200)
  assert.match(await panneau(p), /Margo \(IA\) ajoute «\s?s\s?»/, 'la suggestion est dans le volet, signée Margo')
  // « Corriger » sur une sélection dans le tableau : la demande porte le tableau.
  let envoye = null
  await p.route('**/margo', (route) => {
    envoye = route.request().postDataJSON()
    return route.fulfill({ status: 503, contentType: 'application/json', body: '{"code":"margo-indisponible"}' })
  })
  const idTableau = await p.locator('.bn-editor table').evaluate((e) => e.closest('[data-id]').getAttribute('data-id'))
  await p.locator('.bn-editor table td, .bn-editor table th').nth(1).click()
  await p.keyboard.type('jouent')
  await p.keyboard.press('Shift+Home')
  await boutonCorriger(p).click()
  for (const t0 = Date.now(); Date.now() - t0 < 5000 && !envoye;) await attendre(100)
  assert.deepEqual(envoye?.selection, { de: idTableau, a: idTableau }, 'la sélection envoyée est le tableau')
  // « Tout accepter » traite aussi la correction posée dans la cellule (24/11/2026).
  await p.getByRole('tab', { name: /Corrections/ }).click()
  await p.getByRole('button', { name: 'Tout accepter' }).click()
  await attendre(5000)
  const restesTableau = await p.evaluate(() => ({
    cartes: document.querySelectorAll('.amend-suggestions-liste > li').length,
    marques: [...document.querySelectorAll('.bn-editor ins, .bn-editor del')].map(
      (e) => `${e.tagName} « ${e.textContent} »`,
    ),
  }))
  assert.deepEqual(restesTableau, { cartes: 0, marques: [] })
  await p.context().close()
})

test('couleurs (19/11/2026) : une correction a la couleur de son auteur, sa couleur de personne ; Margo a le vert réservé ; une pastille par carte', async (t) => {
  if (REEL) return t.skip('essai réel demandé')
  const { clientCollaboration } = await import('../../adaptateurs/yhub/client.js')
  const { blocsATexteDe, suggererRemplacements } = await import('../../adaptateurs/blocknote/serveur.js')
  const interne = clientCollaboration({ url: `${pile.collab}/collaboration`, jeton: JETON })
  const doc = docTest('couleurs')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Les enfant jouent.')
  const c = await ouvrir('Carla', doc, { role: 'correcteur' })
  await attendreTexte(c, 'Les enfant jouent.')
  await c.click('.bn-editor .bn-inline-content')
  await c.keyboard.press('End')
  await c.keyboard.type(' Dehors.')
  // La correction de Margo, posée comme le fait le serveur.
  let bloc = null
  let texte = null
  for (const t0 = Date.now(); Date.now() - t0 < 15000 && !bloc; await attendre(300)) {
    texte = await interne.lireTexte(doc).catch(() => null)
    bloc = texte ? blocsATexteDe(texte).find((b) => b.texte.startsWith('Les enfant')) : null
  }
  const { mise } = suggererRemplacements(texte, await interne.lireSuggestions(doc), [
    { blocId: bloc.id, debut: 4, fin: 10, apres: 'enfants' },
  ])
  await interne.ecrireSuggestions(doc, mise)
  for (const t0 = Date.now(); Date.now() - t0 < 15000 && !/Margo[\s\S]*Carla|Carla[\s\S]*Margo/.test(await panneau(p));)
    await attendre(200)
  // La couleur d'une correction dans le texte (le trait sous un ajout), par son texte.
  const couleurDuTrait = (texteAjoute) =>
    p.evaluate((x) => {
      const marque = [...document.querySelectorAll('.bn-editor ins .bn-suggestion-mark')].find(
        (e) => e.textContent.trim() === x,
      )
      return marque ? getComputedStyle(marque).borderBottomColor : null
    }, texteAjoute)
  // Les auteurs arrivent de y/hub un peu après les corrections : on attend que Margo ait sa couleur,
  // le vert du picto d'amend.ink (nuance 8 du vert de Mantine, #2f9e44).
  const VERT = 'rgb(47, 158, 68)'
  for (const t0 = Date.now(); Date.now() - t0 < 15000 && (await couleurDuTrait('s')) !== VERT;) await attendre(300)
  const couleurs = { carla: await couleurDuTrait('Dehors.'), margo: await couleurDuTrait('s') }
  assert.equal(
    couleurs.margo,
    VERT,
    'la correction de Margo n’a pas pris le vert réservé (auteurs non reçus de y/hub ?)',
  )
  assert.ok(couleurs.carla)
  assert.notEqual(couleurs.carla, couleurs.margo, 'Margo ne se confond pas avec une personne')
  // Carla : sa couleur de personne, celle de son curseur et de son rond (même teinte de la palette).
  const { couleurAuteur } = await import('../../design/auteurs.js')
  const idCarla = await p.evaluate(
    () =>
      JSON.parse(
        [...document.querySelectorAll('.bn-editor ins')].find((e) => e.textContent.includes('Dehors')).dataset.userIds,
      )[0],
  )
  const rond = couleurAuteur(idCarla)
  // La variable de Mantine prend sa valeur là où elle est lue : BlockNote a son propre thème dans le texte,
  // le volet est dans celui de l'application (même teinte, parfois une nuance d'écart).
  const enRgb = (couleur, ou) =>
    p.evaluate(
      ([v, selecteur]) => {
        const e = document.createElement('i')
        e.style.color = v
        document.querySelector(selecteur).append(e)
        const r = getComputedStyle(e).color
        e.remove()
        return r
      },
      [couleur, ou],
    )
  assert.equal(await enRgb(rond, '.bn-container'), couleurs.carla, 'la correction de Carla a sa couleur de personne')
  // Le volet : une pastille par carte, à la couleur de l'auteur.
  const pastilles = await p
    .locator('.amend-suggestions-liste .mantine-ColorSwatch-root')
    .evaluateAll((l) =>
      l.map((e) => getComputedStyle(e.querySelector('.mantine-ColorSwatch-colorOverlay') ?? e).backgroundColor),
    )
  assert.deepEqual([...pastilles].sort(), [await enRgb(rond, '.amend-suggestions-liste'), couleurs.margo].sort())
  // Un nom d'auteur long (« Claude (connecteur) » dans un volet étroit) se raccourcit : Accepter et Refuser
  // restent dans la carte (AAP SJD Dinan, 23/12/2026 : « Refuser » sortait du volet).
  await p.evaluate(() => {
    for (const t of document.querySelectorAll(
      '.amend-suggestions-liste > li .mantine-UnstyledButton-root .mantine-Text-root',
    ))
      t.textContent = 'Claude (connecteur) pour une personne au nom vraiment très long'
  })
  const debords = await p.evaluate(() =>
    [...document.querySelectorAll('.amend-suggestions-liste > li')].map((li) => {
      const carte = li.getBoundingClientRect()
      return Math.max(...[...li.querySelectorAll('button')].map((b) => b.getBoundingClientRect().right)) - carte.right
    }),
  )
  assert.ok(debords.length && debords.every((d) => d <= 0), `boutons hors de la carte : ${debords.join(', ')}`)
  if (process.env.CAPTURE) {
    await p.screenshot({ path: `${process.env.CAPTURE}/couleurs-clair.png` })
    await p.evaluate(() => document.documentElement.setAttribute('data-mantine-color-scheme', 'dark'))
    await attendre(300)
    await p.screenshot({ path: `${process.env.CAPTURE}/couleurs-sombre.png` })
  }
  await p.context().close()
  await c.context().close()
})

test('« Tout accepter » ne laisse aucune correction, ni dans le volet ni dans le texte (24/11/2026)', async (t) => {
  if (REEL) return t.skip('essai réel demandé')
  const { clientCollaboration } = await import('../../adaptateurs/yhub/client.js')
  const { blocsATexteDe, suggererRemplacements } = await import('../../adaptateurs/blocknote/serveur.js')
  const interne = clientCollaboration({ url: `${pile.collab}/collaboration`, jeton: JETON })
  const doc = docTest('tout-accepter')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  const LIGNES = [
    'Les enfant jouent.',
    'Il fais beau dehors.',
    'Nous avont le temps.',
    'Elle chantes bien.',
    'Ils sont partit tôt.',
  ]
  for (let i = 0; i < LIGNES.length; i++) {
    await p.keyboard.type(LIGNES[i])
    if (i < LIGNES.length - 1) await p.keyboard.press('Enter')
  }
  // Une série de corrections de Margo (des remplacements : une suppression et un ajout chacune), posées
  // comme le fait le serveur, puis une correction d'une correctrice.
  const FAUTES = [
    ['enfant', 'enfants'],
    ['fais', 'fait'],
    ['avont', 'avons'],
    ['chantes', 'chante'],
    ['partit', 'partis'],
  ]
  let texte = null
  let blocs = []
  for (const t0 = Date.now(); Date.now() - t0 < 15000 && blocs.length < LIGNES.length; await attendre(300)) {
    texte = await interne.lireTexte(doc).catch(() => null)
    blocs = texte ? blocsATexteDe(texte).filter((b) => LIGNES.includes(b.texte)) : []
  }
  assert.equal(blocs.length, LIGNES.length)
  const demandes = blocs.map((b) => {
    const [faute, juste] = FAUTES[LIGNES.indexOf(b.texte)]
    const debut = b.texte.indexOf(faute)
    return { blocId: b.id, debut, fin: debut + faute.length, apres: juste }
  })
  const { resultats, mise } = suggererRemplacements(texte, await interne.lireSuggestions(doc), demandes)
  assert.deepEqual(
    resultats,
    demandes.map(() => 'posee'),
  )
  await interne.ecrireSuggestions(doc, mise)
  const c = await ouvrir('Carla', doc, { role: 'correcteur' })
  await attendre(2500)
  await c.click('.bn-editor .bn-inline-content >> nth=0')
  await c.keyboard.press('End')
  await c.keyboard.type(' Vraiment.')
  const cartes = p.locator('.amend-suggestions-liste > li')
  for (const t0 = Date.now(); Date.now() - t0 < 15000 && (await cartes.count()) < FAUTES.length + 1;)
    await attendre(300)
  assert.equal(await cartes.count(), FAUTES.length + 1, await panneau(p))
  // Le temps que les auteurs arrivent de y/hub et soient donnés à l'afficheur (couleurs).
  await attendre(3000)
  await p.getByRole('button', { name: 'Tout accepter' }).click()
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && (await cartes.count()) > 0;) await attendre(300)
  await attendre(4000)
  const restes = await p.evaluate(() => ({
    cartes: [...document.querySelectorAll('.amend-suggestions-liste > li')].map((e) =>
      e.innerText.replace(/\s+/g, ' '),
    ),
    marques: [...document.querySelectorAll('.bn-editor ins, .bn-editor del')].map(
      (e) => `${e.tagName} « ${e.textContent} »`,
    ),
    texte: [...document.querySelectorAll('.bn-editor .bn-inline-content')].map((e) => e.textContent),
  }))
  assert.deepEqual(
    { cartes: restes.cartes, marques: restes.marques },
    { cartes: [], marques: [] },
    JSON.stringify(restes),
  )
  // Le texte, sans l'étiquette du curseur de la correctrice.
  assert.deepEqual(
    restes.texte.slice(0, 5).map((x) => x.replace(/\u2060[^\u2060]*\u2060/g, '')),
    [
      'Les enfants jouent. Vraiment.',
      'Il fait beau dehors.',
      'Nous avons le temps.',
      'Elle chante bien.',
      'Ils sont partis tôt.',
    ],
  )
  await p.context().close()
  await c.context().close()
})

test('« Tout accepter » dans un paragraphe qui porte du gras : rien ne reste, aucune lettre ne disparaît (24/11/2026)', async (t) => {
  // Le cas de Sylvain (« Soutenance thèse ») : des corrections restaient affichées, des lettres manquaient à
  // l'écran, tout revenait au rechargement. Cause : le défaut de Yjs que règle `correctif-forme.js`.
  if (REEL) return t.skip('essai réel demandé')
  const { clientCollaboration } = await import('../../adaptateurs/yhub/client.js')
  const { blocsATexteDe, suggererRemplacements } = await import('../../adaptateurs/blocknote/serveur.js')
  const interne = clientCollaboration({ url: `${pile.collab}/collaboration`, jeton: JETON })
  const AVANT = 'on dit souvent que je suis né à Bruxelles,d’un parent européen. j’ai été conçu ailleurs, loin des ONG.'
  const APRES =
    'On dit souvent que je suis né à Bruxelles, d’un parent européen. J’ai été conçu ailleurs, près des ONG.'
  const REMPLACEMENTS = [
    ['on dit', 'On dit'],
    ['Bruxelles,d’un', 'Bruxelles, d’un'],
    ['j’ai', 'J’ai'],
    ['loin', 'près'],
  ]
  const doc = docTest('tout-accepter-gras')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.insertText(AVANT)
  // Le début du paragraphe en gras.
  await p.evaluate(() => {
    const noeud = document.querySelector('.bn-editor .bn-inline-content').firstChild
    const plage = document.createRange()
    plage.setStart(noeud, 0)
    plage.setEnd(noeud, 'on dit souvent que je suis né à Bruxelles,'.length)
    getSelection().removeAllRanges()
    getSelection().addRange(plage)
    document.dispatchEvent(new Event('selectionchange'))
  })
  await attendre(500)
  await p.keyboard.press('ControlOrMeta+b')
  await p.locator('.bn-editor .bn-inline-content strong').waitFor()
  let texte = null
  let bloc = null
  for (const t0 = Date.now(); Date.now() - t0 < 15000 && !bloc; await attendre(300)) {
    texte = await interne.lireTexte(doc).catch(() => null)
    bloc = texte ? blocsATexteDe(texte).find((b) => b.texte === AVANT) : null
  }
  assert.ok(bloc, 'le paragraphe est arrivé au serveur')
  const demandes = REMPLACEMENTS.map(([faute, juste]) => {
    const debut = AVANT.indexOf(faute)
    return { blocId: bloc.id, debut, fin: debut + faute.length, apres: juste }
  })
  const { resultats, mise } = suggererRemplacements(texte, await interne.lireSuggestions(doc), demandes)
  assert.deepEqual(
    resultats,
    demandes.map(() => 'posee'),
  )
  await interne.ecrireSuggestions(doc, mise)
  const cartes = p.locator('.amend-suggestions-liste > li')
  for (const t0 = Date.now(); Date.now() - t0 < 15000 && (await cartes.count()) === 0;) await attendre(300)
  await attendre(3000)
  assert.ok((await cartes.count()) > 0, await panneau(p))
  await p.getByRole('button', { name: 'Tout accepter' }).click()
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && (await cartes.count()) > 0;) await attendre(300)
  // Rien ne revient ensuite.
  await attendre(1000)
  const restes = await p.evaluate(() => ({
    cartes: document.querySelectorAll('.amend-suggestions-liste > li').length,
    marques: [
      ...document.querySelectorAll('.bn-editor .bn-suggestion-mark, .bn-editor [data-type="modification"]'),
    ].map((e) => e.textContent),
    texte: document.querySelector('.bn-editor .bn-inline-content').textContent,
  }))
  assert.deepEqual(restes, { cartes: 0, marques: [], texte: APRES })
  await p.context().close()
})

test('notes de bas de page proposées (27/11/2026) : une carte chacune, acceptées ou refusées une à une ; une note corrigée est un remplacement', async (t) => {
  if (REEL) return t.skip('essai réel demandé')
  const { clientCollaboration } = await import('../../adaptateurs/yhub/client.js')
  const { blocsATexteDe, suggererNotes } = await import('../../adaptateurs/blocknote/serveur.js')
  const interne = clientCollaboration({ url: `${pile.collab}/collaboration`, jeton: JETON })
  const doc = docTest('notes-proposees')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  // Une note de l'éditrice, puis deux paragraphes sans note.
  await p.keyboard.type('Un fait établi')
  await p.keyboard.type('/note')
  await p.waitForSelector('.bn-suggestion-menu-item')
  await p.keyboard.press('Enter')
  await p.getByRole('dialog').getByRole('textbox', { name: 'Texte de la note' }).fill('Sourse A.')
  await p.getByRole('dialog').getByRole('button', { name: 'Enregistrer' }).click()
  await attendre(500)
  await p.keyboard.type('.')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Un autre fait.')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Un troisième.')
  let texte = null
  let blocs = []
  for (
    const t0 = Date.now();
    Date.now() - t0 < 15000 && !(blocs.length === 3 && blocs[0].notes.length);
    await attendre(300)
  ) {
    texte = await interne.lireTexte(doc).catch(() => null)
    blocs = texte ? blocsATexteDe(texte) : []
  }
  assert.equal(blocs[0]?.notes[0]?.texte, 'Sourse A.', 'la note est arrivée au serveur')
  // Posées comme le font les outils de Margo et de Claude : une note corrigée, deux ajoutées.
  const { resultats, mise } = suggererNotes(texte, await interne.lireSuggestions(doc), [
    { op: 'remplacer', blocId: blocs[0].id, decalage: blocs[0].notes[0].i, texte: 'Source A.' },
    { op: 'ajouter', blocId: blocs[1].id, decalage: blocs[1].texte.length - 1, texte: 'Note gardée.' },
    { op: 'ajouter', blocId: blocs[2].id, decalage: blocs[2].texte.length - 1, texte: 'Note refusée.' },
  ])
  assert.deepEqual(resultats, ['posee', 'posee', 'posee'])
  await interne.ecrireSuggestions(doc, mise)
  const cartes = p.locator('.amend-suggestions-liste > li')
  for (const t0 = Date.now(); Date.now() - t0 < 15000 && (await cartes.count()) < 3;) await attendre(300)
  assert.equal(await cartes.count(), 3, await panneau(p))
  assert.match(await panneau(p), /remplace «\s?Sourse A\.\s?» par «\s?Source A\.\s?»/)
  assert.match(await panneau(p), /ajoute une note\s?: «\s?Note gardée\.\s?»/)
  // Une à une : la dernière refusée, la première acceptée, la deuxième reste à arbitrer.
  await cartes
    .nth(2)
    .getByRole('button', { name: /^Refuser/ })
    .click()
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && (await cartes.count()) > 2;) await attendre(300)
  await cartes
    .first()
    .getByRole('button', { name: /^Accepter/ })
    .click()
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && (await cartes.count()) > 1;) await attendre(300)
  assert.equal(await cartes.count(), 1)
  assert.match(await panneau(p), /Note gardée/)
  await attendre(1500)
  // Le texte principal : la note corrigée ; ni la note refusée, ni celle qui attend.
  assert.deepEqual(
    blocsATexteDe(await interne.lireTexte(doc)).map((b) => b.notes.map((n) => n.texte)),
    [['Source A.'], [], []],
  )
  await p.context().close()
})

// 03/12/2026 : `@y/prosemirror` défaisait en silence ce qu'on tapait, en Éditer, dans un bloc proposé à la
// suppression (« applyDelta failed - reverting »). 04/12/2026 : la suppression d'un paragraphe entier n'a
// pas de carte (la refuser à l'unité l'appliquait) ; « Tout refuser » la défait. La suppression est posée
// par le serveur : plus aucun geste de l'interface ne la produit.
test('paragraphe proposé à la suppression : la frappe y est refusée et dite ; pas de carte ; « Tout refuser » le garde', async (t) => {
  if (REEL) return t.skip('essai réel demandé')
  const Y = await import('@y/y')
  const { clientCollaboration } = await import('../../adaptateurs/yhub/client.js')
  const { lireBlocs } = await import('../../adaptateurs/blocknote/serveur.js')
  const interne = clientCollaboration({ url: `${pile.collab}/collaboration`, jeton: JETON })
  const doc = docTest('bloc-supprime')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Premier paragraphe.')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Second paragraphe.')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Dernier paragraphe.')
  let texte = null
  for (const t0 = Date.now(); Date.now() - t0 < 15000; await attendre(300)) {
    texte = await interne.lireTexte(doc).catch(() => null)
    if (texte && lireBlocs(texte).some((b) => b.content?.[0]?.text === 'Dernier paragraphe.')) break
  }
  // Le deuxième bloc, supprimé dans les suggestions seulement.
  const d = new Y.Doc({ isSuggestionDoc: true })
  const suggestions = await interne.lireSuggestions(doc)
  if (suggestions?.length) Y.applyUpdate(d, suggestions)
  Y.applyUpdate(d, texte)
  const avant = Y.encodeStateVector(d)
  d.get('doc').get(0).delete(1, 1)
  await interne.ecrireSuggestions(doc, Y.encodeStateAsUpdate(d, avant))
  d.destroy()
  const barre = p.locator('.bn-editor .bn-suggestion-node .bn-block-content')
  await barre.first().waitFor({ timeout: 10000 })
  // Pas de carte pour cette suppression ; le volet dit comment la traiter.
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && !/Tout refuser/.test(await panneau(p));) await attendre(200)
  const volet = await panneau(p)
  assert.match(volet, /ne s’affichent pas dans la liste/)
  assert.doesNotMatch(volet, /supprime «/)
  // La frappe dans le bloc : refusée, et dite.
  await barre.first().click()
  await attendre(400)
  await p.keyboard.type('FRAPPE', { delay: 30 })
  await p.getByText('toucherait une correction en attente').first().waitFor()
  assert.ok(!(await p.locator('.bn-editor').textContent()).includes('FRAPPE'), 'rien n’est écrit dans le bloc')
  // Ailleurs, la frappe passe.
  await p.locator('.bn-editor').getByText('Premier paragraphe.').click()
  await p.keyboard.press('End')
  await attendre(1200)
  await p.keyboard.type(' Suite.')
  await p.locator('.bn-editor').getByText('Premier paragraphe. Suite.').waitFor()
  // « Tout refuser » : le paragraphe reste au texte, sans marque.
  await p.getByRole('button', { name: 'Tout refuser' }).click()
  await p.locator('.bn-editor .bn-suggestion-node').first().waitFor({ state: 'detached', timeout: 10000 })
  let blocs = []
  for (const t0 = Date.now(); Date.now() - t0 < 8000; await attendre(300)) {
    blocs = lireBlocs(await interne.lireTexte(doc)).map((b) => b.content?.[0]?.text ?? '')
    if (blocs.length === 3) break
  }
  assert.deepEqual(blocs, ['Premier paragraphe. Suite.', 'Second paragraphe.', 'Dernier paragraphe.'])
  await p.context().close()
})

test('« Nouvelle conversation » pendant que Margo répond : la demande s’arrête, sans message d’erreur (27/12/2026)', async (t) => {
  if (REEL) return t.skip('essai réel demandé')
  const p = await ouvrir('Paule', docTest('margo-abandon'))
  // Un flux ouvert qui n'en finit pas, comme pendant que Margo réfléchit.
  await p.evaluate(() => {
    const vrai = window.fetch
    window.fetch = (adresse, o) => {
      if (!String(adresse).endsWith('/margo')) return vrai(adresse, o)
      const corps = new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode('{"type":"debut","blocs":[]}\n'))
          o.signal.addEventListener('abort', () => c.error(new DOMException('abandon', 'AbortError')))
        },
      })
      return Promise.resolve(new Response(corps, { status: 200 }))
    }
  })
  await p.click('.bn-editor')
  await p.keyboard.type('Du texte.')
  await p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' }).click()
  await p.getByRole('tab', { name: 'Margo (IA)' }).click()
  const demande = p.getByRole('textbox', { name: 'Votre demande' })
  await demande.fill('Que penses-tu du texte ?')
  await demande.press('Enter')
  await p.locator('[role=status] .mantine-Loader-root').waitFor()
  await p.getByRole('region', { name: 'Margo (IA)' }).getByRole('button', { name: 'Autres actions' }).click()
  await p.getByRole('menuitem', { name: 'Nouvelle conversation' }).click()
  await p.getByText('Demandez à Margo').waitFor()
  await attendre(400)
  assert.equal(await p.getByText(/Une erreur est survenue/).count(), 0)
  await p.context().close()
})
