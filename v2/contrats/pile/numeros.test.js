// T5 : les numéros de paragraphes (Sylvain, 02/01/2027) : allumés dans le menu « … » (Mac et iPad), mémorisés, et les
// mêmes que ceux que Margo cite, listes imbriquées, tableau, ligne vide et paragraphe proposé à la suppression compris.
import { test, before, after } from 'node:test'
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
import * as Y from '@y/y'
import { preparerServices, construireClient, demarrerPile } from '../../exploitation/dev/pile.mjs'
import { clientCollaboration } from '../../adaptateurs/yhub/client.js'
import { blocsATexteDe } from '../../adaptateurs/blocknote/serveur.js'
import { lancerNavigateur, docTest, ouvrir as ouvrirSur, attendre } from './outils.mjs'

let pile, nav, interne
const JETON = randomBytes(16).toString('hex')
before(async () => {
  process.env.V2_JETON_INTERNE = JETON
  preparerServices()
  construireClient()
  pile = await demarrerPile({ port: 4395, portCollab: 4495 })
  nav = await lancerNavigateur()
  interne = clientCollaboration({ url: `${pile.collab}/collaboration`, jeton: JETON })
})
after(async () => {
  await nav?.close()
  await pile?.arreter()
})

const menu = async (page) => {
  await page.getByRole('button', { name: 'Autres actions' }).click()
  await page.getByRole('menu').waitFor()
}
const ligne = (page) => page.getByRole('menuitemcheckbox', { name: 'Numéros de paragraphes' })

/** Le rang de chaque bloc montré, compté comme le fait la feuille (le navigateur ne dit pas la valeur d'un compteur) :
 * chaque élément dont le `::before` avance `amend-bloc`, dans l'ordre du texte. */
const numerotes = (page) =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll(
        '.bn-editor .bn-inline-content, .bn-editor [data-content-type=table], .bn-editor :is(td, th) > p',
      ),
    ]
      .filter((e) => getComputedStyle(e, '::before').counterIncrement === 'amend-bloc 1')
      .map((e) => (e.matches('[data-content-type=table]') ? e.querySelector(':is(td, th) > p') : e).textContent),
  )
const deMargo = async (doc) =>
  blocsATexteDe(await interne.lireTexte(doc), await interne.lireSuggestions(doc)).map((b) => b.texte)
/** Les deux suites, une fois le document enregistré. */
async function memesNumeros(page, doc, dernier) {
  let margo = []
  for (const t0 = Date.now(); Date.now() - t0 < 15000; await attendre(300)) {
    margo = await deMargo(doc).catch(() => [])
    if (margo.includes(dernier)) break
  }
  assert.deepEqual(await numerotes(page), margo)
  return margo
}

/** Le bloc de premier niveau `rang` (parmi ceux qui restent), supprimé dans les suggestions seulement. */
async function proposerSuppression(doc, rang) {
  const d = new Y.Doc({ isSuggestionDoc: true })
  const suggestions = await interne.lireSuggestions(doc)
  if (suggestions?.length) Y.applyUpdate(d, suggestions)
  Y.applyUpdate(d, await interne.lireTexte(doc))
  const etat = Y.encodeStateVector(d)
  d.get('doc').get(0).delete(rang, 1)
  await interne.ecrireSuggestions(doc, Y.encodeStateAsUpdate(d, etat))
  d.destroy()
}

test('numéros de paragraphes : éteints au départ, allumés au menu, ceux de Margo, mémorisés ; absents au format S', async () => {
  const doc = docTest('numeros')
  const p = await ouvrirSur(nav, pile.url, 'Paule', doc, { contexte: { viewport: { width: 1440, height: 1000 } } })
  const k = p.keyboard
  await p.click('.bn-editor')
  for (const [texte, ...touches] of [
    ['# Un titre', 'Enter'],
    ['Un paragraphe.', 'Enter', 'Enter'],
    ['À supprimer.', 'Enter'],
    ['- une puce', 'Enter', 'Tab'],
    ['dedans', 'Enter', 'Tab'],
    ['au fond', 'Enter', 'Shift+Tab', 'Shift+Tab'],
    ['1. numérotée', 'Enter', 'Enter'],
  ]) {
    await k.type(texte)
    for (const t of touches) await k.press(t)
  }
  await k.type('/tableau')
  await p.waitForSelector('.bn-suggestion-menu [role=option], .bn-suggestion-menu-item')
  await k.press('Enter')
  await p.waitForSelector('.bn-editor td')
  await k.type('cellule')
  assert.equal(await p.locator('[data-amend-numeros]').count(), 0, 'éteints au départ')

  await menu(p)
  assert.equal(await ligne(p).getAttribute('aria-checked'), 'false')
  await ligne(p).click()
  await p.locator('[data-amend-numeros]').waitFor()
  const avant = await memesNumeros(p, doc, 'cellule')
  const LISTE = ['une puce', 'dedans', 'au fond', 'numérotée', 'cellule']
  assert.deepEqual(avant.slice(0, 9), ['Un titre', 'Un paragraphe.', '', 'À supprimer.', ...LISTE])
  assert.match(
    await p.locator('.bn-editor').evaluate((e) => getComputedStyle(e).counterReset),
    /amend-bloc 0/,
    'on compte depuis 1',
  )

  // Un paragraphe proposé à la suppression : Margo ne le voit plus, il perd son numéro et les suivants remontent.
  await proposerSuppression(doc, avant.indexOf('À supprimer.'))
  await p.locator('.bn-suggestion-node--delete').first().waitFor()
  const apres = await memesNumeros(p, doc, 'cellule')
  assert.deepEqual(
    apres,
    avant.filter((x) => x !== 'À supprimer.'),
  )
  if (process.env.CAPTURES) await p.screenshot({ path: `${process.env.CAPTURES}/L.png` })
  // Un tableau entier de même (audit de Mistral, 02/01/2027) : aucune de ses cellules ne compte plus. Rang 5 :
  // le sixième bloc du premier niveau parmi ceux qui restent, la liste imbriquée n'en faisant qu'un.
  await proposerSuppression(doc, 5)
  await p.locator('.bn-suggestion-node--delete table').waitFor()
  assert.deepEqual(await memesNumeros(p, doc, 'numérotée'), apres.slice(0, apres.indexOf('cellule')))

  // Au survol, la poignée couvre le numéro.
  await p.hover('.bn-editor p:text("Un paragraphe.")')
  const poignees = p.locator('.bn-side-menu')
  await poignees.waitFor()
  assert.notEqual(await poignees.evaluate((e) => getComputedStyle(e).backgroundColor), 'rgba(0, 0, 0, 0)')
  if (process.env.CAPTURES) {
    await attendre(300)
    await p.screenshot({ path: `${process.env.CAPTURES}/survol.png` })
  }

  await p.reload()
  await p.locator('[data-amend-numeros] .bn-editor').waitFor()
  await p.setViewportSize({ width: 820, height: 1100 })
  await attendre(500)
  assert.equal(await p.locator('[data-amend-numeros]').count(), 1, 'sur iPad aussi')
  if (process.env.CAPTURES) await p.screenshot({ path: `${process.env.CAPTURES}/M.png` })
  await p.setViewportSize({ width: 390, height: 800 })
  await p.locator('[data-amend-numeros]').waitFor({ state: 'detached' })
  await p.setViewportSize({ width: 1440, height: 1000 })
  await menu(p)
  assert.equal(await ligne(p).getAttribute('aria-checked'), 'true')
  await ligne(p).click()
  await p.locator('[data-amend-numeros]').waitFor({ state: 'detached' })
  await p.context().close()
})
