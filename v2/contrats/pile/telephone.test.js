// T5 : le format S (téléphone, vertical) dans un vrai navigateur, d'après la
// maquette validée (docs/v2-format-S.md), refait le 31/12/2026 (Sylvain, « 1 a 8 »,
// docs/v2-maquettes/telephone-appli) : accueil, barre basse, feuille, bandeau, lecture à l'ouverture,
// modification d'un appui, « Terminer », plan, menu « … », partage plein
// écran, titre modifiable, listes empilées.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { preparerServices, construireClient, demarrerPile } from '../../exploitation/dev/pile.mjs'
import { lancerNavigateur, docTest, ouvrir as ouvrirSur, attendreTexte, attendre, panneau } from './outils.mjs'

let pile, nav
/** Un téléphone en portrait (taille d'un iPhone 13). */
const TELEPHONE = { viewport: { width: 390, height: 844 }, hasTouch: true }
const ouvrir = (nom, docId, o = {}) => ouvrirSur(nav, pile.url, nom, docId, { ...o, contexte: TELEPHONE })

before(async () => {
  preparerServices()
  construireClient()
  pile = await demarrerPile({ port: 4380, portCollab: 4480 })
  nav = await lancerNavigateur()
})
after(async () => {
  await nav?.close()
  await pile?.arreter()
})

/** Un outil de la barre basse, et la feuille qu'il ouvre. */
const outil = (page, nom) =>
  page.getByRole('navigation', { name: 'Outils du document' }).getByRole('button', { name: nom })
const feuille = (page, nom) => page.getByRole('dialog', { name: nom, exact: true })
/** Le menu « … », en feuille ; et une de ses actions. */
const ouvrirMenu = async (page) => {
  await page.getByRole('button', { name: 'Autres actions' }).click()
  await feuille(page, 'Autres actions').waitFor()
}
const action = (page, nom) => feuille(page, 'Autres actions').getByRole('button', { name: nom, exact: true })
const passerEn = async (page, mode) => {
  await page.getByRole('button', { name: /^Mode : / }).click()
  await page.getByRole('menuitemradio', { name: mode, exact: true }).click()
}
/** Attend qu'un passage soit dans le texte. */
const attendrePassage = (page, passage) =>
  page.locator('.bn-editor').getByText(passage).first().waitFor({ timeout: 10000 })
const modifiable = (page) => page.evaluate(() => document.querySelector('.bn-editor')?.contentEditable === 'true')

test('format S : bandeau, mode Éditer sans clavier à l’ouverture, un appui pour modifier, « Terminer » ferme le clavier', async () => {
  const doc = docTest('s-lecture')
  const p = await ouvrir('Paule', doc)
  await p.getByRole('button', { name: 'Retour aux documents' }).waitFor()
  await p.getByRole('button', { name: 'Autres actions' }).waitFor()
  assert.equal(await p.getByRole('button', { name: 'Historique' }).count(), 0, 'pas d’historique sur téléphone (Docs)')
  assert.equal(await modifiable(p), false, 'sans clavier à l’ouverture')
  assert.equal(await p.locator('[data-amend-lecture]').count(), 0, 'le mode est Éditer, pas Lire')
  await p.click('.bn-editor')
  assert.equal(await modifiable(p), true, 'un appui passe en modification')
  await p.getByRole('button', { name: 'Terminer' }).waitFor()
  await p.keyboard.type('Écrit sur téléphone.')
  await attendreTexte(p, 'Écrit sur téléphone.')
  // Un second appui, au milieu du texte : le curseur va à l'endroit touché.
  await p.getByRole('button', { name: 'Terminer' }).click()
  const boite = await p.locator('.bn-inline-content').first().boundingBox()
  await p.mouse.click(boite.x + 3, boite.y + boite.height / 2)
  await p.keyboard.type('X')
  await attendreTexte(p, 'XÉcrit sur téléphone.')
  await p.getByRole('button', { name: 'Terminer' }).click()
  assert.equal(await modifiable(p), false, '« Terminer » ferme le clavier')
  assert.equal(await p.locator('[data-amend-lecture]').count(), 0, 'sans changer de mode : toujours Éditer')
  await p.getByRole('button', { name: 'Terminer' }).waitFor({ state: 'hidden' })
  await attendre(1500)
  await p.reload()
  await attendreTexte(p, 'XÉcrit sur téléphone.')
  await p.context().close()
})

test('format S : le correcteur s’ouvre en Corriger sans clavier ; un appui l’ouvre, sa frappe est une suggestion ; « Terminer » ferme le clavier', async () => {
  const doc = docTest('s-correcteur')
  // L'éditrice, sur grand écran, écrit le texte.
  const p = await ouvrirSur(nav, pile.url, 'Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Il faisait nuit.')
  const c = await ouvrir('Carla', doc, { role: 'correcteur' })
  await attendreTexte(c, 'Il faisait nuit.')
  assert.equal(await modifiable(c), false, 'sans clavier à l’ouverture')
  assert.equal(await c.locator('[data-amend-lecture]').count(), 0, 'le mode est Corriger, pas Lire')
  const boite = await c.locator('.bn-inline-content').first().boundingBox()
  await c.mouse.click(boite.x + boite.width - 2, boite.y + boite.height / 2)
  assert.equal(await modifiable(c), true, 'un appui ouvre le clavier')
  // En Corriger, la barre du bandeau n'offre pas la mise en forme : ni « Aa », ni gras, ni choix du style ;
  // elle tient dans la largeur (audit partiel du 28/11/2026).
  const barreC = c.locator('.amend-bandeau [data-amend-barre-courte]')
  await barreC.waitFor()
  await barreC.getByRole('button', { name: 'Note de bas de page' }).waitFor()
  for (const absent of ['Mise en forme', 'Gras'])
    assert.equal(await barreC.getByRole('button', { name: absent }).count(), 0, `pas de « ${absent} » en Corriger`)
  assert.equal(await barreC.locator('[data-amend-panneau-forme]').count(), 0)
  assert.ok(await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'pas de défilement de côté')
  await c.keyboard.press('End')
  await attendre(300)
  await c.keyboard.type(' Ajout')
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && !/Carla ajoute/.test(await panneau(p));) await attendre(200)
  assert.match(await panneau(p), /Carla ajoute «\s?Ajout\s?»/, 'une suggestion, chez l’éditrice')
  await c.getByRole('button', { name: 'Terminer' }).click()
  assert.equal(await modifiable(c), false, '« Terminer » ferme le clavier')
  assert.equal(await c.locator('[data-amend-lecture]').count(), 0, 'toujours Corriger')
  // Toujours Corriger : sa suggestion reste visible dans le texte (en Lire, le texte de base seul).
  await attendreTexte(c, 'Il faisait nuit. Ajout')
  await p.context().close()
  await c.context().close()
})

test('format S : le plan liste les titres ; le menu « … » ; le partage en plein écran ; le titre se renomme', async () => {
  const doc = docTest('s-plan')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('# Chapitre un')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Du texte.')
  await p.getByRole('button', { name: 'Terminer' }).click()
  // Titres réduits comme Docs à 560 px et moins (réglage css.telephone.titres) : 1,6 rem au niveau 1.
  // (mesurée une fois la transition de BlockNote finie : sinon 25,56 px).
  // Firefox arrondit au 1/60 de pixel (25,5938 px) : comparaison à 0,05 px près.
  const taille = () =>
    p.evaluate(() =>
      parseFloat(getComputedStyle(document.querySelector("[data-content-type='heading'] .bn-inline-content")).fontSize),
    )
  const juste = (t) => Math.abs(t - 25.6) < 0.05
  for (const t0 = Date.now(); Date.now() - t0 < 3000 && !juste(await taille());) await attendre(100)
  const t = await taille()
  assert.ok(juste(t), `taille du titre : ${t} px, attendu 25,6 px`)
  await outil(p, 'Plan').click()
  const titre = feuille(p, 'Plan').getByRole('button', { name: 'Chapitre un' })
  await titre.waitFor()
  await titre.click()
  await p.getByRole('dialog').waitFor({ state: 'hidden' })
  // Menu « … » : quatre actions en grand, puis les autres (31/12/2026, point 7) ; les modes sont dans le bandeau,
  // pas d'historique (comme Docs sur téléphone).
  await ouvrirMenu(p)
  const elements = await feuille(p, 'Autres actions').getByRole('button').allInnerTexts()
  assert.deepEqual(
    elements.map((e) => e.trim()),
    ['Partager', 'Exporter', 'Rechercher', 'Favori', 'Copier le lien', 'Dupliquer', 'Supprimer'],
  )
  assert.equal(await feuille(p, 'Autres actions').getByRole('radio').count(), 3, 'trois tailles de texte')
  await action(p, 'Partager').click()
  await p.getByRole('dialog', { name: 'Partage' }).getByLabel('Adresse de courriel').waitFor()
  await p.keyboard.press('Escape')
  await p.getByRole('dialog', { name: 'Partage' }).waitFor({ state: 'hidden' })
  // Le titre, dans le bandeau, se renomme d'un appui ; sans titre, le premier titre du texte est proposé (30/12/2026).
  // (fenêtre de saisie, comme en L et M, plutôt que la boîte du navigateur).
  await p.getByTitle('Renommer').click()
  assert.equal(await p.getByRole('textbox', { name: 'Titre du document' }).inputValue(), 'Chapitre un')
  await p.getByRole('textbox', { name: 'Titre du document' }).fill('Mon livre')
  await p.getByRole('button', { name: 'Valider' }).click()
  await p.getByRole('banner').getByText('Mon livre').waitFor()
  await p.context().close()
})

test('format S : un lecteur ne passe pas en modification ; l’accueil est la liste des documents, avec « Reprendre » (31/12/2026)', async () => {
  const doc = docTest('s-lecteur')
  const p = await ouvrir('Paule', doc)
  const l = await ouvrir('Lucie', doc, { role: 'lecteur' })
  await l.click('.bn-editor')
  assert.equal(await modifiable(l), false)
  assert.equal(await l.getByRole('button', { name: 'Terminer' }).count(), 0)
  assert.equal(await l.getByTitle('Renommer').count(), 0, 'un lecteur ne renomme pas')
  // La liste des documents est un écran : on y va par le retour, on en revient par « Reprendre ».
  await p.getByRole('button', { name: 'Retour aux documents' }).click()
  await p.getByRole('heading', { level: 1, name: 'Documents' }).waitFor()
  await p.getByRole('region', { name: 'Reprendre' }).getByRole('link').click()
  await p.waitForSelector('.bn-editor')
  assert.equal(await p.evaluate(() => decodeURIComponent(location.hash.slice(1))), doc)
  await p.goBack()
  await p.getByRole('searchbox', { name: 'Rechercher un document' }).fill('zzz-introuvable')
  await p.getByRole('region', { name: 'Reprendre' }).waitFor({ state: 'detached' })
  assert.equal(await p.getByRole('region', { name: 'Dossiers' }).count(), 0, 'pendant une recherche, ses résultats')
  await p.getByRole('searchbox', { name: 'Rechercher un document' }).fill('')
  await p.getByRole('button', { name: 'Nouveau', exact: true }).click()
  await p.getByRole('menuitem', { name: 'Nouveau document' }).waitFor()
  await p.keyboard.press('Escape')
  await p.getByRole('button', { name: 'Nouvelle note', exact: true }).click()
  await p.waitForSelector('.bn-editor')
  assert.notEqual(await p.evaluate(() => decodeURIComponent(location.hash.slice(1))), doc)
  await l.context().close()
  await p.context().close()
})

test('format S : l’état de synchronisation est un picto du bandeau, les favoris et la taille du texte sont dans le menu « … »', async () => {
  const doc = docTest('s-synchro')
  const p = await ouvrir('Paule', doc)
  // Le picto dit l'état (nom accessible) ; ni étoile devant le titre, ni texte « Synchronisé » en bas de page.
  await p.getByRole('status', { name: 'Synchronisé' }).waitFor()
  assert.equal(
    await p
      .locator('header')
      .getByRole('button', { name: /favoris/ })
      .count(),
    0,
    'plus d’étoile dans le bandeau',
  )
  assert.equal(await p.getByText('Synchronisé', { exact: true }).count(), 0, 'plus de texte d’état en bas de page')
  await ouvrirMenu(p)
  // Taille du texte : 100, 150 et 200 % au format S (plus de 50 %), le menu reste ouvert.
  await feuille(p, 'Autres actions').getByText('200\u202F%', { exact: true }).click()
  const taille = () =>
    p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.bn-editor .bn-inline-content')).fontSize))
  for (const t0 = Date.now(); Date.now() - t0 < 3000 && (await taille()) < 30;) await attendre(100)
  assert.ok((await taille()) >= 30, 'le texte à 200 % est deux fois plus grand')
  // Les favoris se basculent depuis le menu ; le bouton dit s'il est actif, et ce qu'il fait.
  await action(p, 'Favori').click()
  await ouvrirMenu(p)
  assert.equal(await action(p, 'Favori').getAttribute('aria-pressed'), 'true')
  await p.context().close()
})

test('format S : un zoom mémorisé à 50 % (autre format) est ramené à 100 %, le palier le plus proche', async () => {
  const doc = docTest('s-zoom-memorise')
  const p = await ouvrir('Paule', doc)
  await p.evaluate(() => localStorage.setItem('amend.zoom', '50'))
  await p.reload()
  await ouvrirMenu(p)
  assert.equal(await feuille(p, 'Autres actions').getByRole('radio', { checked: true }).getAttribute('value'), '100')
  assert.equal(await p.locator('[data-amend-zoom]').first().getAttribute('data-amend-zoom'), '100')
})

test('format S : sans réseau (mode avion), le picto passe à « Hors ligne », puis revient à « Synchronisé »', async () => {
  const doc = docTest('s-avion')
  const p = await ouvrir('Paule', doc)
  await p.getByRole('status', { name: 'Synchronisé' }).waitFor()
  await p.context().setOffline(true)
  await p.getByRole('status', { name: 'Hors ligne' }).waitFor()
  await p.context().setOffline(false)
  await p.getByRole('status', { name: 'Synchronisé' }).waitFor({ timeout: 30000 })
})

test('format S : un serveur qui ne répond pas, au-delà de 10 secondes, est annoncé « Hors ligne »', async () => {
  const doc = docTest('s-serveur-muet')
  const p = await ouvrir('Paule', doc)
  await p.getByRole('status', { name: 'Synchronisé' }).waitFor()
  // Le réseau est là, mais le serveur de collaboration ne répond plus : les connexions sont refusées.
  let muet = true
  await p.routeWebSocket(/.*/, (ws) => (muet ? ws.close() : ws.connectToServer()))
  await p.reload()
  await p.getByRole('status', { name: 'Synchronisation…' }).waitFor()
  // Avant le délai, le picto dit encore « Synchronisation… » ; après, « Hors ligne ».
  assert.equal(await p.getByRole('status', { name: 'Hors ligne' }).count(), 0, 'pas avant le délai')
  await p.getByRole('status', { name: 'Hors ligne' }).waitFor({ timeout: 20000 })
  // L'onglet ne s'est jamais connecté : la ligne des alertes le dit quand même, avec le picto (14/12/2026).
  const alerte = p.locator('.amend-ligne-alertes').getByText('Hors ligne : vos modifications sont gardées')
  await alerte.waitFor()
  // Le serveur revient : le fournisseur se reconnecte, le picto repasse à « Synchronisé ».
  muet = false
  await p.getByRole('status', { name: 'Synchronisé' }).waitFor({ timeout: 60000 })
  await alerte.waitFor({ state: 'hidden' })
})

test('format S : pendant qu’on écrit, la barre de mise en forme prend la place du titre dans le bandeau ; « Aa » déplie les styles ; la page tient dans la zone visible (28/11/2026)', async () => {
  const doc = docTest('s-barre-bandeau')
  const p = await ouvrir('Paule', doc)
  const bandeau = p.locator('.amend-bandeau')
  const barre = bandeau.locator('[data-amend-barre-courte]')
  // Sans écrire : le bandeau du document, sans barre.
  await bandeau.getByRole('button', { name: 'Retour aux documents' }).waitFor()
  assert.equal(await barre.count(), 0, 'pas de barre tant qu’on n’écrit pas')
  // On écrit : la barre à la place du titre, la coche « Terminer » ; plus de palette flottante.
  await p.click('.bn-editor')
  await p.keyboard.type('Une ville se refait sur elle-même.')
  await barre.waitFor()
  await bandeau.getByRole('button', { name: 'Terminer' }).waitFor()
  assert.equal(
    await bandeau.getByRole('button', { name: 'Retour aux documents' }).count(),
    0,
    'le titre a laissé sa place',
  )
  for (const bouton of ['Mise en forme', 'Surligner', 'Note de bas de page'])
    await barre.getByRole('button', { name: bouton }).waitFor()
  assert.equal(await p.locator('.bn-mobile-formatting-toolbar').count(), 0, 'pas de barre flottante')
  if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE })
  // « Aa » déplie les styles de paragraphe et le reste ; « Titre 1 » change le bloc du curseur, la barre reste.
  await barre.getByRole('button', { name: 'Mise en forme' }).click()
  const panneau = bandeau.locator('[data-amend-panneau-forme]')
  // Cinq styles d'abord ; les autres derrière « Plus… » (31/12/2026, point 7).
  for (const style of ['Texte', 'Titre 1', 'Titre 2', 'Citation', 'Liste'])
    await panneau.getByRole('button', { name: style, exact: true }).waitFor()
  assert.equal(await panneau.getByRole('button', { name: 'Titre 3', exact: true }).count(), 0)
  await panneau.getByRole('button', { name: 'Plus…', exact: true }).click()
  await panneau.getByRole('button', { name: 'Titre 3', exact: true }).waitFor()
  await panneau.getByRole('button', { name: 'Moins', exact: true }).click()
  await panneau.getByRole('button', { name: 'Exposant' }).waitFor()
  if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE.replace('.png', '-panneau.png') })
  await panneau.getByRole('button', { name: 'Titre 1', exact: true }).click()
  await p.locator('.bn-editor h1', { hasText: 'Une ville se refait' }).waitFor()
  await panneau.getByRole('button', { name: 'Texte', exact: true }).click()
  await p.locator('.bn-editor h1', { hasText: 'Une ville se refait' }).waitFor({ state: 'hidden' })
  // La page tient dans la zone visible : elle ne défile pas, et le cadre suit le clavier (zone visible simulée).
  const cadres = await p.evaluate(() => {
    const zone = window.visualViewport
    const cadre = document.querySelector('.amend-cadre-s')
    const lire = () => {
      const r = cadre.getBoundingClientRect()
      return [Math.round(r.top), Math.round(r.height)]
    }
    const pageFixe = document.documentElement.scrollHeight <= innerHeight
    Object.defineProperty(zone, 'offsetTop', { get: () => 120, configurable: true })
    Object.defineProperty(zone, 'height', { get: () => 400, configurable: true })
    zone.dispatchEvent(new Event('scroll'))
    const ouvert = lire()
    delete zone.offsetTop
    delete zone.height
    zone.dispatchEvent(new Event('scroll'))
    return { pageFixe, ouvert, ferme: lire(), ecran: innerHeight }
  })
  assert.equal(cadres.pageFixe, true, 'la page ne défile pas')
  assert.deepEqual(cadres.ouvert, [120, 400], 'le cadre prend la zone visible, clavier ouvert')
  assert.deepEqual(cadres.ferme, [0, cadres.ecran], 'puis tout l’écran')
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'pas de défilement de côté')
  // Hors ligne, l'état revient dans le bandeau d'écriture, à côté de la coche ; synchronisé, rien (30/11/2026).
  assert.equal(await bandeau.getByRole('status').count(), 0, 'synchronisé : pas d’état pendant qu’on écrit')
  await p.context().setOffline(true)
  await bandeau.getByRole('status', { name: 'Hors ligne' }).waitFor()
  await barre.waitFor()
  const [etat, coche] = await Promise.all([
    bandeau.getByRole('status', { name: 'Hors ligne' }).boundingBox(),
    bandeau.getByRole('button', { name: 'Terminer' }).boundingBox(),
  ])
  assert.ok(etat.x < coche.x && etat.x + etat.width <= coche.x + 1, 'l’état, juste avant la coche')
  await p.context().setOffline(false)
  await bandeau.getByRole('status').waitFor({ state: 'detached', timeout: 30000 })
  // « Terminer » : le bandeau du document revient.
  await bandeau.getByRole('button', { name: 'Terminer' }).click()
  await barre.waitFor({ state: 'hidden' })
  await bandeau.getByRole('button', { name: 'Retour aux documents' }).waitFor()
  await p.context().close()
})

test('format S : le mode, visible dans le bandeau ; en Lire, le texte seul : un appui n’ouvre pas le clavier, la barre basse n’a que le plan', async () => {
  const doc = docTest('s-lire-choisi')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Du texte.')
  await p.getByRole('button', { name: 'Terminer' }).click()
  await outil(p, /^Corrections/).waitFor()
  assert.equal((await p.getByRole('button', { name: /^Mode : / }).innerText()).trim(), 'Éditer')
  await passerEn(p, 'Lire')
  await p.locator('[data-amend-lecture]').waitFor()
  // Le choix en cours s'annonce aux lecteurs d'écran (31/12/2026).
  await p.getByRole('button', { name: /^Mode : / }).click()
  assert.equal(await p.getByRole('menuitemradio', { name: 'Lire', checked: true }).count(), 1)
  assert.equal(await p.getByRole('menuitemradio', { checked: false }).count(), 2)
  await p.keyboard.press('Escape')
  await outil(p, 'Plan').waitFor()
  assert.equal(await outil(p, /^Corrections/).count(), 0, 'pas de corrections en Lire')
  await p.click('.bn-editor')
  assert.equal(await modifiable(p), false, 'un appui n’ouvre pas le clavier en Lire')
  await passerEn(p, 'Éditer')
  await outil(p, /^Corrections/).waitFor()
  await p.context().close()
})

test('format S : pas de poignées de bloc, marges de 10 px (Sylvain, 09/11/2026, maintenu le 14/11/2026)', async () => {
  const p = await ouvrir('Paule', docTest('s-poignees'))
  await p.locator('.bn-editor').waitFor()
  const mesure = await p.evaluate(() => {
    const sonde = document.createElement('div')
    sonde.className = 'bn-side-menu'
    document.querySelector('.bn-container').appendChild(sonde)
    const affichage = getComputedStyle(sonde).display
    sonde.remove()
    return { affichage, marge: getComputedStyle(document.querySelector('.bn-editor')).paddingLeft }
  })
  assert.equal(mesure.affichage, 'none', 'poignées masquées')
  assert.equal(mesure.marge, '10px', 'marges de 10 px')
  await p.context().close()
})

test('format S : la feuille du bas prend sa place sous le texte, sans le recouvrir ; poignée, glissement, Échap (31/12/2026, point 4)', async () => {
  const p = await ouvrir('Paule', docTest('s-feuille'))
  await outil(p, 'Margo (IA)').click()
  const margo = feuille(p, 'Margo (IA)')
  await margo.getByRole('textbox', { name: 'Votre demande' }).waitFor()
  await attendre(400)
  const boite = async () => {
    const [f, m] = await Promise.all([margo.boundingBox(), p.locator('main').boundingBox()])
    return { haut: Math.round(f.y), hauteur: Math.round(f.height), basDuTexte: Math.round(m.y + m.height) }
  }
  const basse = await boite()
  assert.equal(basse.basDuTexte, basse.haut, 'le texte s’arrête où la feuille commence')
  assert.ok(basse.hauteur <= 844 / 2 + 1, `la moitié de la page au plus (${basse.hauteur} px)`)
  await margo.getByRole('button', { name: 'Agrandir la feuille' }).click()
  await attendre(200)
  assert.ok((await boite()).hauteur > 700, 'agrandie d’un appui')
  await margo.getByRole('button', { name: 'Réduire la feuille' }).click()
  await attendre(200)
  assert.equal((await boite()).hauteur, basse.hauteur)
  // Un glissement vers le haut agrandit, vers le bas ferme.
  const glisser = async (dy) => {
    const g = await margo.getByRole('button', { name: /la feuille$/ }).boundingBox()
    const [x, y] = [g.x + g.width / 2, g.y + g.height / 2]
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x, y + dy / 2)
    await p.mouse.move(x, y + dy)
    await p.mouse.up()
    await attendre(300)
  }
  await glisser(-300)
  assert.ok((await boite()).hauteur > 700, 'agrandie d’un glissement')
  await glisser(500)
  await margo.waitFor({ state: 'detached' })
  // Échap ferme, et rend le foyer au bouton de la barre.
  await outil(p, 'Plan').click()
  await feuille(p, 'Plan').waitFor()
  await p.keyboard.press('Escape')
  await feuille(p, 'Plan').waitFor({ state: 'detached' })
  assert.ok(await outil(p, 'Plan').evaluate((b) => b === document.activeElement), 'le foyer revient à la barre')
  await p.context().close()
})

test('format S : la barre basse s’efface quand on descend, revient quand on remonte ; la lecture reprend où elle s’était arrêtée (31/12/2026, points 2 et 3)', async () => {
  const doc = docTest('s-defilement')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  for (let i = 0; i < 40; i++) {
    await p.keyboard.type(`Ligne ${i}.`)
    if (i < 39) await p.keyboard.press('Enter')
  }
  await p.getByRole('button', { name: 'Terminer' }).click()
  const barre = p.locator('.amend-barre-basse')
  await barre.waitFor()
  const main = p.locator('main')
  await main.evaluate((m) => (m.scrollTop = 0))
  await attendre(200)
  await p.mouse.move(200, 400)
  await p.mouse.wheel(0, 600)
  await p.locator('.amend-barre-basse[data-effacee]').waitFor({ state: 'attached' })
  // La descente finie d'abord : sous WebKit, deux molettes rapprochées se fondent en un seul défilement.
  const position = () => main.evaluate((m) => m.scrollTop)
  const immobile = async () => {
    for (let avant = -1, y = await position(); y !== avant; y = await position()) {
      avant = y
      await attendre(300)
    }
    return position()
  }
  const bas = await immobile()
  await p.mouse.wheel(0, -100)
  const remonte = await immobile()
  assert.ok(remonte < bas, `le texte est remonté (de ${bas} à ${remonte} px)`)
  await p.locator('.amend-barre-basse:not([data-effacee])').waitFor({ timeout: 5000 })
  await attendre(600) // la position se note au repos
  const enHaut = () =>
    p.evaluate(() => {
      const y = document.querySelector('main').getBoundingClientRect().top
      return [...document.querySelectorAll('.bn-editor .bn-inline-content')]
        .find((b) => b.getBoundingClientRect().bottom > y + 8)
        .textContent.match(/\d+/)[0]
    })
  const avant = Number(await enHaut())
  assert.ok(avant > 3, `on a descendu (ligne ${avant})`)
  await p.reload()
  await attendrePassage(p, 'Ligne 39.')
  let apres
  for (const t0 = Date.now(); Date.now() - t0 < 8000 && Math.abs((apres = Number(await enHaut())) - avant) > 1;)
    await attendre(200)
  assert.ok(Math.abs(apres - avant) <= 1, `reprise à la ligne ${apres}, laissée à la ligne ${avant}`)
  await p.context().close()
})

test('format S : dans l’appli (sans barres de navigateur), la barre de mise en forme est au bas de la page, « Aa » ne demande plus de clavier (31/12/2026, point 8)', async () => {
  const p = await ouvrir('Paule', docTest('s-appli'))
  await p.addInitScript(() => {
    const vrai = window.matchMedia.bind(window)
    window.matchMedia = (q) =>
      q.includes('standalone')
        ? {
            matches: true,
            media: q,
            addEventListener() {},
            removeEventListener() {},
            addListener() {},
            removeListener() {},
          }
        : vrai(q)
  })
  await p.reload()
  await p.waitForSelector('.bn-editor')
  await p.click('.bn-editor')
  await p.keyboard.type('Une ville.')
  const barre = p.locator('.amend-barre-clavier')
  await barre.locator('[data-amend-barre-courte]').waitFor()
  await p.getByRole('button', { name: 'Retour aux documents' }).waitFor()
  const b = await barre.boundingBox()
  assert.equal(Math.round(b.y + b.height), 844, 'au bas de la zone visible')
  const clavier = () => p.evaluate(() => document.querySelector('.bn-editor').getAttribute('inputmode'))
  await barre.getByRole('button', { name: 'Mise en forme' }).click()
  assert.equal(await clavier(), 'none')
  await barre.getByRole('button', { name: 'Titre 1', exact: true }).click()
  await p.locator('.bn-editor h1', { hasText: 'Une ville' }).waitFor()
  await barre.getByRole('button', { name: 'Mise en forme' }).click()
  assert.equal(await clavier(), null, 'le clavier revient')
  await p.keyboard.type(' Neuve')
  await attendrePassage(p, 'Neuve')
  // Le clavier s'ouvre (zone visible simulée) sur une ligne du bas de l'écran : elle reste visible.
  for (let i = 0; i < 12; i++) {
    await p.keyboard.press('Enter')
    await p.keyboard.type(`Ligne ${i}`)
  }
  await p.locator('main').evaluate((m) => (m.scrollTop = 0))
  await p.evaluate(() => {
    const zone = window.visualViewport
    Object.defineProperty(zone, 'height', { get: () => 420, configurable: true })
    zone.dispatchEvent(new Event('resize'))
  })
  await attendre(400)
  const [ligne, bas] = await Promise.all([p.getByText('Ligne 11', { exact: true }).boundingBox(), barre.boundingBox()])
  assert.ok(
    ligne.y + ligne.height <= bas.y + 1,
    `la ligne qu’on écrit (${ligne.y} px) est au-dessus de la barre (${bas.y} px)`,
  )
  await barre.getByRole('button', { name: 'Terminer' }).click()
  await barre.waitFor({ state: 'detached' })
  assert.equal(await modifiable(p), false)
  await p.context().close()
})

test('format S : la présence des autres, réduite à côté du titre ; le compte sur l’accueil (Sylvain, 17/12/2026)', async () => {
  const doc = docTest('s-presence')
  const p = await ouvrir('Paule', doc)
  const e = await ouvrir('Edith', doc)
  const o = await ouvrir('Odile', doc)
  const presence = p.getByRole('banner').getByRole('button', { name: 'Personnes sur ce document' })
  await presence.waitFor()
  await p.getByRole('banner').getByText('+1').waitFor()
  await presence.click()
  await p.getByRole('menuitem', { name: 'Aller au curseur de Edith' }).waitFor()
  await p.getByRole('menuitem', { name: 'Aller au curseur de Odile' }).click()
  await p.getByRole('menuitem').first().waitFor({ state: 'hidden' })
  await p.getByRole('button', { name: 'Retour aux documents' }).click()
  await p.getByRole('button', { name: 'Mon compte' }).click()
  await p.getByRole('menuitem', { name: 'Se déconnecter' }).waitFor()
  for (const x of [p, e, o]) await x.context().close()
})

test('format S : au doigt, chaque bouton du bandeau se touche sur 44 px et les lignes des menus font 44 px (Sylvain, 17/12/2026)', async () => {
  const p = await ouvrir('Paule', docTest('s-cibles'))
  assert.ok(await p.evaluate(() => matchMedia('(pointer: coarse)').matches), 'un écran tactile')
  assert.match(
    await p.locator('meta[name=viewport]').getAttribute('content'),
    /viewport-fit=cover/,
    'la page s’étend sous les zones réservées de l’iPhone',
  )
  const ecarts = await p.evaluate(() =>
    [...document.querySelectorAll('header.amend-bandeau button, .amend-barre-basse button')].flatMap((b) => {
      const r = b.getBoundingClientRect()
      const x = r.left + r.width / 2
      const y = r.top + r.height / 2
      // Les quatre points à 21 px du centre, en largeur et en hauteur, dans l'écran.
      return [
        [x - 21, y],
        [x + 21, y],
        [x, y - 21],
        [x, y + 21],
      ]
        .filter(([u, v]) => u >= 0 && v >= 0 && u < innerWidth && v < innerHeight)
        .map(([u, v]) => document.elementFromPoint(u, v))
        .filter((t) => !t || !(b === t || b.contains(t) || t.closest('button')))
        .map(() => b.getAttribute('aria-label') || b.textContent)
    }),
  )
  assert.deepEqual(ecarts, [], 'chaque point à 21 px du centre touche un bouton')
  await ouvrirMenu(p)
  await attendre(400)
  const hauteurs = await feuille(p, 'Autres actions')
    .getByRole('button')
    .evaluateAll((l) => l.map((m) => m.getBoundingClientRect().height))
  assert.ok(hauteurs.length && hauteurs.every((h) => h >= 44), `lignes du menu : ${hauteurs}`)
  await p.context().close()
})

test('format S : la pastille de nombre des corrections n’est pas rognée par la barre basse (Sylvain, 14/11/2026)', async () => {
  const doc = docTest('s-pastille')
  const p = await ouvrirSur(nav, pile.url, 'Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Il faisait nuit.')
  const c = await ouvrirSur(nav, pile.url, 'Carla', doc, { role: 'correcteur' })
  await c.locator('.bn-editor').click()
  await c.keyboard.press('End')
  await c.keyboard.type(' Ajout')
  const e = await ouvrir('Edith', doc)
  await attendreTexte(e, 'Il faisait nuit. Ajout')
  const pastille = outil(e, /^Corrections|Corrections$/).locator('.mantine-Indicator-indicator')
  await pastille.waitFor()
  assert.equal((await pastille.innerText()).trim(), '1')
  const boite = await pastille.boundingBox()
  assert.ok(boite.x + boite.width <= 390 && boite.y >= 0, 'la pastille tient dans l’écran')
  const entiere = await pastille.evaluate((el) => {
    const r = el.getBoundingClientRect()
    const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
    return el === t || el.contains(t)
  })
  assert.ok(entiere, 'la pastille est celle qui reçoit le point, aucun ancêtre ne la recouvre ni ne la rogne')
  for (const x of [p, c, e]) await x.context().close()
})

/** Ces deux essais passent par la barre mobile de BlockNote, qui n'est montée et placée que clavier
 * virtuel ouvert (`useVirtualKeyboard`) : Chromium en émulation tactile le simule, WebKit et Firefox
 * non (essai de réduire la fenêtre : la barre reste introuvable, CI du 18/11/2026). Contrôle réel :
 * iPhone (veille, 13/11/2026) et campagne WebKit. */

test('format S : « Corriger » une sélection n’ouvre aucun volet et la portée reste « sur la sélection » (Sylvain, 14/11/2026)', async () => {
  const doc = docTest('s-corriger')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Les enfant jouent dans la cour.')
  await attendre(500)
  await p.click('.bn-editor .bn-inline-content', { clickCount: 3 })
  await p.locator('button', { hasText: 'Corriger' }).first().click()
  await p.getByText('Margo corrige la sélection').waitFor()
  assert.equal(await p.getByRole('dialog').count(), 0, 'aucune feuille ouverte')
  // Pendant qu'on écrit, le bandeau porte la barre de mise en forme (28/11/2026) : « Terminer » rend le
  // bandeau du document, et la barre basse, avec Margo.
  await p.getByRole('button', { name: 'Terminer' }).click()
  await outil(p, 'Margo (IA)').click()
  await p.getByText('Sur la sélection').waitFor()
  assert.equal(await p.getByText('Sur tout le texte').count(), 0, 'la portée n’est pas « tout le texte »')
  await p.context().close()
})

test('format S : la pastille de Margo s’anime pendant qu’elle travaille, feuille fermée (Sylvain, 14/11/2026)', async () => {
  const doc = docTest('s-margo-occupe')
  const p = await ouvrir('Paule', doc)
  // Une réponse de Margo retardée : le temps de voir l'animation.
  await p.route('**/margo', async (route) => {
    await attendre(2500)
    await route.fulfill({ status: 503, contentType: 'application/json', body: '{"code":"margo-indisponible"}' })
  })
  await p.click('.bn-editor')
  await p.keyboard.type('Les enfant jouent dans la cour.')
  await attendre(500)
  await p.click('.bn-editor .bn-inline-content', { clickCount: 3 })
  await p.locator('button', { hasText: 'Corriger' }).first().click()
  // La pastille est sur la barre basse, que « Terminer » ramène (31/12/2026).
  await p.getByRole('button', { name: 'Terminer' }).click()
  const pastille = outil(p, /Margo/).locator('.mantine-Indicator-indicator')
  await pastille.waitFor()
  assert.equal(await p.getByRole('dialog').count(), 0, 'feuille fermée')
  assert.ok(
    await pastille.evaluate(
      (el) => el.hasAttribute('data-processing') || getComputedStyle(el).animationName !== 'none',
    ),
    'la pastille est animée',
  )
  await pastille.waitFor({ state: 'detached', timeout: 10000 })
  await p.getByRole('alert').filter({ hasText: 'Margo est indisponible' }).waitFor()
  await p.context().close()
})

/** Un document où Carla propose une correction à la fin de chacune des trois lignes de Paule. */
async function troisCorrections(doc) {
  const p = await ouvrirSur(nav, pile.url, 'Paule', doc)
  await p.click('.bn-editor')
  for (const i of [1, 2, 3]) {
    await p.keyboard.type(`Ligne numero ${i}.`)
    if (i < 3) await p.keyboard.press('Enter')
  }
  const c = await ouvrirSur(nav, pile.url, 'Carla', doc, { role: 'correcteur' })
  await attendrePassage(c, 'Ligne numero 3.')
  await attendre(1500)
  await c.click('.bn-editor .bn-block-content >> nth=0')
  await c.keyboard.press('Control+Home')
  for (const i of [1, 2, 3]) {
    await c.keyboard.press('End')
    await c.keyboard.type(` ajout${i}`)
    if (i < 3) await c.keyboard.press('ArrowDown')
  }
  await attendre(1500)
  const e = await ouvrir('Edith', doc)
  await attendrePassage(e, 'ajout3')
  // Le texte sans les corrections, tel qu'un lecteur le voit.
  const l = await ouvrir('Lucie', doc, { role: 'lecteur' })
  await attendrePassage(l, 'Ligne numero 3.')
  return { p, c, e, l }
}

test('format S : les corrections une par une : la suivante arrive seule, « Annuler » rend la correction sans que rien ne soit parti, la feuille fermée applique (31/12/2026, point 5)', async () => {
  const pages = await troisCorrections(docTest('s-une-par-une'))
  const { e, l } = pages
  await outil(e, /Corrections/).click()
  const f = feuille(e, 'Corrections')
  const carte = (i) => f.getByRole('group', { name: new RegExp(`ajout${i}`) })
  await f.getByText('Correction 1 sur 3').waitFor()
  await carte(1).waitFor()
  await f.getByRole('button', { name: /^Accepter/ }).click()
  await f.getByText('Correction acceptée').waitFor()
  await carte(2).waitFor()
  await f.getByText('Correction 1 sur 2').waitFor()
  // Le résultat se voit tout de suite dans le texte, chez qui décide seulement (31/12/2026).
  const passage = (i) => e.locator('.bn-suggestion-mark', { hasText: `ajout${i}` }).first()
  const fond = (i) => passage(i).evaluate((el) => getComputedStyle(el).backgroundColor)
  const trait = (i) => passage(i).evaluate((el) => getComputedStyle(el).borderBottomStyle)
  assert.equal(await fond(1), 'rgba(0, 0, 0, 0)', 'acceptée : un texte ordinaire')
  assert.deepEqual([await trait(1), await trait(2)], ['none', 'solid'], 'sans le trait')
  assert.notEqual(await fond(2), 'rgba(0, 0, 0, 0)', 'la suivante reste marquée')
  await f.getByRole('button', { name: 'Annuler', exact: true }).click()
  await carte(1).waitFor()
  assert.notEqual(await fond(1), 'rgba(0, 0, 0, 0)', 'annulée : de nouveau marquée')
  await f.getByText('Correction 1 sur 3').waitFor()
  // Annulée : passé le délai, rien n'est accepté chez les autres.
  await attendre(6000)
  assert.ok(!(await l.locator('.bn-editor').innerText()).includes('ajout1'), 'rien n’est parti')
  // Une nouvelle décision applique la précédente ; la feuille fermée, la dernière.
  await f.getByRole('button', { name: /^Accepter/ }).click()
  await carte(2).waitFor()
  await f.getByRole('button', { name: /^Refuser/ }).click()
  await f.getByText('Correction refusée').waitFor()
  await passage(2).getByText('ajout2').waitFor({ state: 'hidden', timeout: 2000 })
  await carte(3).waitFor()
  await attendrePassage(l, 'ajout1')
  await e.keyboard.press('Escape')
  await f.waitFor({ state: 'detached' })
  for (const t0 = Date.now(); Date.now() - t0 < 5000 && (await e.locator('.bn-editor').innerText()).includes('ajout2');)
    await attendre(200)
  assert.ok(!(await e.locator('.bn-editor').innerText()).includes('ajout2'), 'refusée, à la fermeture')
  // Seule, une décision part au bout de quelques secondes, sans autre geste.
  await outil(e, /Corrections/).click()
  await carte(3).waitFor()
  await f.getByRole('button', { name: /^Accepter/ }).click()
  await f.getByText('Aucune').first().waitFor()
  await attendrePassage(l, 'ajout3')
  for (const x of Object.values(pages)) await x.context().close()
})

test('format S : « Tout accepter » est dans le menu de la feuille ; toucher une correction la montre sans clavier, un second appui ouvre l’écriture (31/12/2026)', async () => {
  const pages = await troisCorrections(docTest('s-tout-accepter'))
  const { e, l } = pages
  const marque = e.locator('.bn-suggestion-mark', { hasText: 'ajout2' }).first()
  await marque.tap()
  const f = feuille(e, 'Corrections')
  await f.getByText('Correction 2 sur 3').waitFor()
  assert.equal(await modifiable(e), false, 'pas de clavier')
  await attendre(400)
  const [m, b] = await Promise.all([marque.boundingBox(), f.boundingBox()])
  assert.ok(m.y + m.height <= b.y, 'le passage se lit au-dessus de la feuille')
  await marque.tap()
  await f.waitFor({ state: 'detached' })
  assert.equal(await modifiable(e), true, 'un second appui écrit')
  await e.getByRole('button', { name: 'Terminer' }).click()
  await outil(e, /Corrections/).click()
  await f.getByRole('button', { name: 'Toutes les corrections' }).click()
  await e.getByRole('menuitem', { name: 'Tout accepter' }).click()
  for (const i of [1, 2, 3]) await attendrePassage(l, `ajout${i}`)
  for (const x of Object.values(pages)) await x.context().close()
})

test('format S : une carte de commentaire mène au passage, la feuille reste ouverte dessous (31/12/2026, point 4)', async () => {
  const doc = docTest('s-carte-cliquable')
  const p = await ouvrirSur(nav, pile.url, 'Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Il faisait nuit sur la ville.')
  await p
    .getByText('Il faisait nuit', { exact: false })
    .first()
    .dblclick({ position: { x: 100, y: 5 } })
  await p.locator('.bn-formatting-toolbar button[aria-label="Ajouter un commentaire"]').click()
  await attendre(400)
  await p.keyboard.type('Pourquoi la nuit ?')
  await p.keyboard.press('Control+Enter')
  await attendre(1500)
  const e = await ouvrir('Edith', doc)
  await e.locator('.bn-thread-mark').first().waitFor()
  // Toucher le passage commenté montre son fil, sans clavier.
  await e.locator('.bn-thread-mark').first().tap()
  const f = feuille(e, 'Commentaires')
  const fil = f.locator('.bn-thread').first()
  await fil.waitFor()
  assert.equal(await modifiable(e), false, 'pas de clavier')
  await attendre(500)
  const b = await fil.boundingBox()
  await e.mouse.click(b.x + 3, b.y + 3)
  await attendre(400)
  assert.ok(await f.isVisible(), 'la feuille reste')
  const [m, h] = await Promise.all([e.locator('.bn-thread-mark').first().boundingBox(), f.boundingBox()])
  assert.ok(m.y + m.height <= h.y, 'le passage se lit au-dessus')
  for (const x of [p, e]) await x.context().close()
})

test('format S : « Se déconnecter », sous l’avatar de l’accueil (31/12/2026), ferme la session et revient à la connexion', async () => {
  const p = await ouvrir('Paule', docTest('s-deconnexion'))
  await p.getByRole('button', { name: 'Retour aux documents' }).click()
  await p.getByRole('button', { name: 'Mon compte' }).click()
  await p.getByRole('menuitem', { name: 'Se déconnecter' }).click()
  await p.getByRole('button', { name: 'Entrer' }).waitFor()
  assert.equal(await p.locator('.bn-editor').count(), 0, 'le document n’est plus affiché')
  await p.context().close()
})

test('page de connexion : au milieu de l’écran, sans défilement de côté ; titres plus petits au format S, colonne étroite au format L (21/11/2026)', async () => {
  const relever = async (contexte) => {
    const ctx = await nav.newContext({ ...contexte, locale: 'fr-FR' })
    const page = await ctx.newPage()
    await page.goto(pile.url)
    const titre = page.getByRole('heading', { name: 'Connexion', exact: true })
    await titre.waitFor()
    const r = await page.evaluate(() => {
      const cadre = document.querySelector('.amend-connexion')
      const b = cadre.getBoundingClientRect()
      const pile = cadre.firstElementChild.getBoundingClientRect()
      const marque = [...cadre.querySelectorAll('h1')].find((h) => h.textContent.includes('amend.ink'))
      // En développement comme en ligne, la page porte la marque (sur l'entrée par un nom, ou sur le lien).
      if (!marque) throw new Error('la marque « amend.ink » est absente de la page de connexion')
      return {
        defileDeCote: document.documentElement.scrollWidth > innerWidth,
        largeur: Math.round(b.width),
        ecran: innerWidth,
        // Le contenu est à égale distance du haut et du bas, ou plus haut que l'écran (alors il défile).
        dessus: Math.round(pile.top - b.top),
        marge: Math.round(cadre.firstElementChild.getBoundingClientRect().left - b.left),
        dessous: Math.round(b.bottom - pile.bottom),
        marque: parseFloat(getComputedStyle(marque).fontSize),
      }
    })
    r.titre = await titre.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    await ctx.close()
    return r
  }
  const s = await relever(TELEPHONE)
  const l = await relever({ viewport: { width: 1280, height: 800 } })
  for (const r of [s, l]) {
    assert.equal(r.defileDeCote, false)
    assert.ok(Math.abs(r.dessus - r.dessous) <= 1, `centré en hauteur (${r.dessus} / ${r.dessous})`)
    assert.ok(r.dessus >= 30, 'une marge en haut')
  }
  assert.ok(s.marque < l.marque && s.titre < l.titre, `titres plus petits au format S (${JSON.stringify([s, l])})`)
  assert.equal(s.largeur, s.ecran, 'toute la largeur du téléphone')
  assert.equal(s.marge, 16, 'sans toucher les bords (Sylvain, 31/12/2026, « Et 11 »)')
  assert.ok(l.largeur <= 600, `une colonne étroite sur grand écran (${l.largeur} px)`)
})

test('format S : aucun champ de saisie sous 16 px, pour que Safari sur iPhone n’agrandisse pas la page (24/11/2026)', async () => {
  // Les champs visibles où l'on tape, avec la taille de leur texte.
  const petits = (page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('input, textarea, select, [contenteditable="true"]')]
        .filter((e) => !['checkbox', 'radio', 'hidden', 'file', 'range', 'color'].includes(e.type))
        .filter((e) => e.getClientRects().length)
        .map((e) => ({
          nom: e.getAttribute('aria-label') || e.labels?.[0]?.textContent || e.tagName,
          taille: parseFloat(getComputedStyle(e).fontSize),
        }))
        .filter((c) => c.taille < 16),
    )
  const vus = []
  const controler = async (page, ecran, minimum = 1) => {
    const nombre = await page
      .locator('input:visible, textarea:visible, select:visible, [contenteditable="true"]:visible')
      .count()
    assert.ok(nombre >= minimum, `${ecran} : au moins ${minimum} champ(s) à l’écran`)
    assert.deepEqual(await petits(page), [], ecran)
    vus.push(ecran)
  }
  // La page de connexion.
  const contexte = await nav.newContext(TELEPHONE)
  const connexion = await contexte.newPage()
  await connexion.goto(pile.url)
  await connexion.locator('input').first().waitFor()
  await controler(connexion, 'connexion')
  await contexte.close()
  // Le document : texte, titre, Margo, recherche de documents, partage.
  const p = await ouvrir('Paule', docTest('s-champs'))
  await p.click('.bn-editor')
  await p.keyboard.type('Un texte.')
  await controler(p, 'texte du document')
  await p.getByRole('button', { name: 'Terminer' }).click()
  await p.getByTitle('Renommer').click()
  await p.getByRole('textbox', { name: /Titre du document/ }).waitFor()
  await controler(p, 'titre')
  await p.keyboard.press('Escape')
  await outil(p, 'Margo (IA)').click()
  await p.getByRole('textbox', { name: 'Votre demande' }).waitFor()
  await controler(p, 'Margo')
  await p.keyboard.press('Escape')
  await p.getByRole('dialog').waitFor({ state: 'hidden' })
  await p.getByRole('button', { name: 'Retour aux documents' }).click()
  await p.getByRole('searchbox', { name: 'Rechercher un document' }).waitFor()
  await controler(p, 'documents')
  await p.goBack()
  await p.waitForSelector('.bn-editor')
  await ouvrirMenu(p)
  await action(p, 'Partager').click()
  await p.getByRole('textbox', { name: /Adresse de courriel/ }).waitFor()
  await controler(p, 'partage', 2)
  assert.equal(vus.length, 6)
  await p.context().close()
})

test('format S (27/12/2026) : le titre du document est un titre de page, tronqué sur une ligne ; toucher un appel de note n’ouvre pas le clavier', async () => {
  const doc = docTest('s-note')
  const l = await ouvrirSur(nav, pile.url, 'Quentin', doc)
  await l.click('.bn-editor')
  await l.keyboard.type('La ville')
  await l.keyboard.type('/note')
  await l.waitForSelector('.bn-suggestion-menu-item')
  await l.keyboard.press('Enter')
  await l.getByRole('dialog').getByRole('textbox', { name: 'Texte de la note' }).fill('Voir Dupont.')
  await l.getByRole('dialog').getByRole('button', { name: 'Enregistrer' }).click()
  await attendre(500)
  await l.context().close()
  const p = await ouvrir('Paule', doc)
  await attendreTexte(p, 'La ville')
  const h1 = p.getByRole('heading', { level: 1 }).first()
  await h1.waitFor()
  const style = await h1.evaluate((h) => {
    const s = h.querySelector('span')
    s.textContent = 'Un titre très long '.repeat(10)
    const c = getComputedStyle(s)
    return {
      graisse: c.fontWeight,
      lignes: Math.round(s.getBoundingClientRect().height / parseFloat(c.lineHeight)),
      tronque: s.scrollWidth > s.clientWidth,
      page: document.documentElement.scrollWidth <= innerWidth,
    }
  })
  assert.deepEqual(style, { graisse: '400', lignes: 1, tronque: true, page: true })
  await p.locator('.bn-editor [data-amend-note]').tap()
  await attendre(400)
  assert.equal(await modifiable(p), false, 'le texte ne passe pas en modification')
  await p.context().close()
})
