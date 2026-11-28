// T5 — la page d'essai du clavier (Sylvain, 28/11/2026, docs/v2-format-S-clavier-etude.md) : `#/essai/clavier`,
// un éditeur seul avec la barre de mise en forme courte. La barre fixe du téléphone ne se montre qu'avec un vrai
// clavier tactile : ici, on vérifie la page et le contenu de la barre (flottante, sur une sélection), dont « Aa ».
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { preparerServices, construireClient, demarrerPile } from '../../exploitation/dev/pile.mjs'
import { lancerNavigateur, session } from './outils.mjs'

let pile, nav
before(async () => {
  preparerServices()
  construireClient()
  pile = await demarrerPile({ port: 4376, portCollab: 4476 })
  nav = await lancerNavigateur()
})
after(async () => {
  await nav?.close()
  await pile?.arreter()
})

test('page d’essai du clavier : le bandeau d’un document clavier fermé, la barre de mise en forme à sa place quand on écrit', async () => {
  const ctx = await nav.newContext({ locale: 'fr-FR', viewport: { width: 390, height: 844 } })
  const [nom, valeur] = (await session(pile.url, 'Essai Clavier')).split('=')
  await ctx.addCookies([{ name: nom, value: valeur, url: pile.url }])
  const page = await ctx.newPage()
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(String(e)))
  await page.goto(`${pile.url}/#/essai/clavier`)
  const bandeau = page.locator('.amend-bandeau')
  const editeur = page.locator('.bn-editor')
  const barre = bandeau.locator('[data-amend-barre-courte]')
  const terminer = bandeau.getByRole('button', { name: 'Terminer' })
  // Clavier fermé : le bandeau d'un document (volet gauche, état, titre, « … », volet droit), sans barre ni coche.
  const bandeauDeTitre = async () => {
    await bandeau.getByText('Essai du clavier', { exact: true }).waitFor()
    for (const bouton of ['Plan et documents', 'Autres actions', 'Relecture'])
      await bandeau.getByRole('button', { name: bouton }).waitFor()
    await bandeau.getByRole('status').waitFor()
    assert.equal(await barre.count(), 0, 'pas de barre tant qu’on n’écrit pas')
    assert.equal(await terminer.count(), 0, 'pas de coche non plus')
  }
  await page.getByText(/Page d’essai.: rien n’est enregistré/).waitFor()
  await editeur.getByText('Refaire la ville sur elle-même').waitFor()
  await bandeauDeTitre()
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE })
  // On écrit : la barre prend la place du titre (« Aa », gras, italique, surligner, lien ; rien d'autre), avec la
  // coche « Terminer ».
  await editeur
    .getByText(/^Une ville ne se fabrique plus/)
    .first()
    .click()
  await terminer.waitFor()
  await barre.waitFor()
  assert.equal(await bandeau.getByText('Essai du clavier', { exact: true }).count(), 0, 'le titre a laissé sa place')
  for (const bouton of ['Mise en forme', 'Surligner']) await barre.getByRole('button', { name: bouton }).waitFor()
  // Le bouton du lien n'apparaît que sur une sélection (BlockNote) : quatre boutons au curseur, cinq sur un mot.
  assert.equal(await barre.locator('> .bn-toolbar button').count(), 4, 'quatre boutons au curseur')
  await editeur
    .getByText(/^Une ville ne se fabrique plus/)
    .first()
    .dblclick()
  await barre.locator('> .bn-toolbar button').nth(4).waitFor()
  assert.equal(await barre.locator('> .bn-toolbar button').count(), 5, 'cinq boutons sur une sélection')
  assert.equal(await page.locator('[data-amend-panneau-forme]').count(), 0, 'le panneau est fermé')
  // « Aa » déplie les styles de paragraphe ; « Titre 1 » change le bloc du curseur sans fermer la barre.
  await barre.getByRole('button', { name: 'Mise en forme' }).click()
  const panneau = page.locator('[data-amend-panneau-forme]')
  for (const style of ['Texte', 'Titre 1', 'Titre 2', 'Titre 3', 'Citation', 'Liste', 'Liste numérotée'])
    await panneau.getByRole('button', { name: style, exact: true }).waitFor()
  await panneau.getByRole('button', { name: 'Titre 1', exact: true }).click()
  await editeur.locator('h1', { hasText: 'Une ville ne se fabrique plus' }).waitFor()
  // Et retour : « Texte » en refait un paragraphe (audit partiel du 28/11/2026).
  await panneau.getByRole('button', { name: 'Texte', exact: true }).click()
  await editeur.locator('h1', { hasText: 'Une ville ne se fabrique plus' }).waitFor({ state: 'detached' })
  await editeur.locator('p', { hasText: 'Une ville ne se fabrique plus' }).first().waitFor()
  await terminer.waitFor()
  // La page tient dans la largeur d'un téléphone.
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'pas de défilement de côté')
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE.replace('.png', '-bandeau.png') })
  // La page tient dans la zone visible et le texte défile sous le bandeau, qui ne bouge
  // donc pas (Sylvain, 28/11/2026 : des à-coups, clavier ouvert, quand le bandeau suivait le défilement).
  const montage = await page.evaluate(() => {
    const cadre = document.querySelector('[data-amend-cadre-fixe]')
    const texte = cadre.querySelector('main')
    const haut = () => document.querySelector('.amend-bandeau').getBoundingClientRect().top
    const avant = haut()
    texte.scrollTop = 200
    return {
      pageFixe: document.documentElement.scrollHeight <= innerHeight,
      texteDefile: texte.scrollTop > 0,
      bandeauImmobile: haut() === avant,
    }
  })
  assert.deepEqual(montage, { pageFixe: true, texteDefile: true, bandeauImmobile: true })
  // Le clavier s'ouvre : la zone visible rétrécit et se décale ; le cadre la suit, puis revient.
  const cadres = await page.evaluate(() => {
    const zone = window.visualViewport
    const cadre = document.querySelector('[data-amend-cadre-fixe]')
    const lire = () => {
      const r = cadre.getBoundingClientRect()
      return [Math.round(r.top), Math.round(r.height)]
    }
    Object.defineProperty(zone, 'offsetTop', { get: () => 120, configurable: true })
    Object.defineProperty(zone, 'height', { get: () => 400, configurable: true })
    zone.dispatchEvent(new Event('resize'))
    const ouvert = lire()
    delete zone.offsetTop
    delete zone.height
    zone.dispatchEvent(new Event('resize'))
    return [ouvert, lire(), innerHeight]
  })
  assert.deepEqual(cadres[0], [120, 400], 'le cadre prend la zone visible, clavier ouvert')
  assert.deepEqual(cadres[1], [0, cadres[2]], 'puis tout l’écran, clavier fermé')
  // La coche rend le focus : le clavier se ferme, le bandeau du document revient.
  await terminer.click()
  await barre.waitFor({ state: 'detached' })
  await bandeauDeTitre()
  assert.deepEqual(erreurs, [])
  await ctx.close()
})
