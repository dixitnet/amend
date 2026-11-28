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

test('page d’essai du clavier : un éditeur seul, « Terminer » en coche, la barre courte et son panneau « Aa »', async () => {
  const ctx = await nav.newContext({ locale: 'fr-FR', viewport: { width: 390, height: 844 } })
  const [nom, valeur] = (await session(pile.url, 'Essai Clavier')).split('=')
  await ctx.addCookies([{ name: nom, value: valeur, url: pile.url }])
  const page = await ctx.newPage()
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(String(e)))
  await page.goto(`${pile.url}/#/essai/clavier`)
  await page.getByText('Essai du clavier', { exact: true }).waitFor()
  await page.getByText(/Page d’essai.: rien n’est enregistré/).waitFor()
  const editeur = page.locator('.bn-editor')
  await editeur.getByText('Refaire la ville sur elle-même').waitFor()
  // Sans écrire : pas de coche. Dès que le texte a le focus : la coche, qui le rend.
  assert.equal(await page.getByRole('button', { name: 'Terminer' }).count(), 0)
  await editeur
    .getByText(/^Une ville ne se fabrique plus/)
    .first()
    .click()
  await page.getByRole('button', { name: 'Terminer' }).waitFor()
  // Une sélection montre la barre : « Aa », gras, italique, surligner, lien, fermer le clavier ; rien d'autre.
  await editeur
    .getByText(/^Une ville ne se fabrique plus/)
    .first()
    .dblclick()
  const barre = page.locator('[data-amend-barre-courte]')
  await barre.waitFor()
  for (const bouton of ['Mise en forme', 'Surligner', 'Fermer le clavier'])
    await barre.getByRole('button', { name: bouton }).waitFor()
  assert.equal(await barre.locator('> .bn-toolbar button').count(), 6, 'six boutons dans la barre')
  assert.equal(await page.locator('[data-amend-panneau-forme]').count(), 0, 'le panneau est fermé')
  // « Aa » déplie les styles de paragraphe ; « Titre 1 » change le bloc sans fermer la barre.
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
  // La page tient dans la largeur d'un téléphone.
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'pas de défilement de côté')
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE })
  // « Fermer le clavier » rend le focus : la coche disparaît.
  await barre.getByRole('button', { name: 'Fermer le clavier' }).click()
  await page.getByRole('button', { name: 'Terminer' }).waitFor({ state: 'detached' })
  // Trois positions à comparer (Sylvain, 28/11/2026 : « il faudrait que la barre s'affiche en continu ») ; par
  // défaut, toujours affichée. « Dans le bandeau » : elle y est en permanence, sans sélection ni clavier.
  const positions = page.getByRole('radiogroup', { name: 'Position de la barre' })
  assert.equal(await positions.getByRole('radio', { name: 'Toujours affichée, clavier ouvert' }).isChecked(), true)
  // Sur une sélection, la barre flottante peut recouvrir ce choix (Firefox, WebKit) : on coche le bouton radio
  // lui-même, sans viser un point de l'écran.
  const choisir = (nom) => positions.getByRole('radio', { name: nom }).evaluate((el) => el.click())
  assert.equal(await page.locator('html[data-amend-defile]').count(), 0)
  // « Cachée pendant le défilement » : la page porte l'attribut tant qu'on défile, comme dans un document.
  await choisir('Cachée pendant le défilement (comme aujourd’hui)')
  await page.mouse.wheel(0, 300)
  await page.locator('html[data-amend-defile]').waitFor({ state: 'attached' })
  await page.locator('html[data-amend-defile]').waitFor({ state: 'detached' })
  await page.mouse.wheel(0, -300)
  await choisir('Dans le bandeau, en permanence')
  const dansLeBandeau = page.locator('.amend-bandeau [data-amend-barre-courte]')
  await dansLeBandeau.getByRole('button', { name: 'Mise en forme' }).waitFor()
  await dansLeBandeau.getByRole('button', { name: 'Fermer le clavier' }).waitFor()
  // Elle agit sur le paragraphe où est le curseur.
  await editeur
    .getByText(/^Par où commencer/)
    .first()
    .click()
  await dansLeBandeau.getByRole('button', { name: 'Mise en forme' }).click()
  await dansLeBandeau.getByRole('button', { name: 'Citation', exact: true }).click()
  await editeur.locator('blockquote', { hasText: 'Par où commencer' }).waitFor()
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'toujours sans défilement de côté',
  )
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE.replace('.png', '-bandeau.png') })
  assert.deepEqual(erreurs, [])
  await ctx.close()
})
