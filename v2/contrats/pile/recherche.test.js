// Pile complète : « Rechercher et remplacer », la suite des corrections, le titre proposé et ce que l'export
// ne prend pas (Sylvain, 30/12/2026).
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { preparerServices, construireClient, demarrerPile } from '../../exploitation/dev/pile.mjs'
import {
  lancerNavigateur,
  docTest,
  ouvrir as ouvrirSur,
  attendre,
  attendreTexte,
  choisirMode,
  panneau,
} from './outils.mjs'

let pile, nav
const ouvrir = (nom, docId, o) => ouvrirSur(nav, pile.url, nom, docId, o)
before(async () => {
  preparerServices()
  construireClient()
  pile = await demarrerPile({ port: 4397, portCollab: 4497 })
  nav = await lancerNavigateur()
})
after(async () => {
  await nav?.close()
  await pile?.arreter()
})

const barre = (p) => p.getByRole('search', { name: 'Rechercher et remplacer' })
const rang = (p, attendu) => barre(p).getByRole('status').getByText(attendu, { exact: true }).waitFor()
async function ecrire(p, ...paragraphes) {
  await p.click('.bn-editor')
  for (const [i, texte] of paragraphes.entries()) {
    if (i) await p.keyboard.press('Enter')
    await p.keyboard.type(texte)
  }
  await attendreTexte(p, paragraphes.join('\n'))
}

test('rechercher : Ctrl + F, le rang, Entrée et Maj + Entrée, Échap ; remplacer un, puis tout, en un seul Annuler', async () => {
  const p = await ouvrir('Paule', docTest('recherche'))
  await ecrire(p, 'Jeanne dort. La nuit, jeanne lit.', 'Elle dit que Jeanne part.')
  await p.keyboard.press('Control+f')
  const champ = barre(p).getByRole('textbox', { name: 'Rechercher' })
  await champ.fill('jeanne')
  await rang(p, '1 sur 3')
  await p.keyboard.press('Enter')
  await rang(p, '2 sur 3')
  await p.keyboard.press('Shift+Enter')
  await p.keyboard.press('Shift+Enter')
  await rang(p, '3 sur 3')
  assert.equal(await p.evaluate(() => CSS.highlights.get('amend-recherche')?.size), 2)
  assert.equal(await p.evaluate(() => CSS.highlights.get('amend-recherche-courante')?.size), 1)
  await champ.fill('introuvable')
  await rang(p, 'Aucun résultat')
  await champ.fill('Jeanne')
  await rang(p, '1 sur 3')
  await barre(p).getByRole('textbox', { name: 'Remplacer par' }).fill("L'ami")
  await barre(p).getByRole('button', { name: 'Remplacer', exact: true }).click()
  // La typographie de la frappe s'applique : l'apostrophe est courbe.
  await attendreTexte(p, 'L’ami dort. La nuit, jeanne lit.\nElle dit que Jeanne part.')
  await rang(p, '1 sur 2')
  await barre(p).getByRole('button', { name: 'Tout remplacer' }).click()
  await attendreTexte(p, 'L’ami dort. La nuit, L’ami lit.\nElle dit que L’ami part.')
  await champ.press('Escape')
  await barre(p).waitFor({ state: 'detached' })
  assert.equal(await p.evaluate(() => CSS.highlights.has('amend-recherche')), false)
  await p.keyboard.press('Control+z')
  await attendreTexte(p, 'L’ami dort. La nuit, jeanne lit.\nElle dit que Jeanne part.')
  await p.context().close()
})

test('remplacer en Corriger plusieurs mots d’un même paragraphe : une correction lisible par mot', async () => {
  const p = await ouvrir('Paule', docTest('recherche-mots'))
  await ecrire(p, 'Jeanne lit. Jeanne dort. Jeanne part.')
  await choisirMode(p, 'Corriger')
  await p.keyboard.press('Control+f')
  await barre(p).getByRole('textbox', { name: 'Rechercher' }).fill('Jeanne')
  await barre(p).getByRole('textbox', { name: 'Remplacer par' }).fill('Marthe')
  await barre(p).getByRole('button', { name: 'Tout remplacer' }).click()
  await p.getByText('3 corrections', { exact: true }).waitFor()
  assert.deepEqual(await p.locator('.bn-editor del').allInnerTexts(), ['Jeanne', 'Jeanne', 'Jeanne'])
  assert.deepEqual(await p.locator('.bn-editor ins').allInnerTexts(), ['Marthe', 'Marthe', 'Marthe'])
  await p.getByRole('button', { name: 'Tout accepter' }).click()
  await attendreTexte(p, 'Marthe lit. Marthe dort. Marthe part.')
  await p.context().close()
})

test('remplacer en Corriger : des corrections proposées ; en Éditer, ce qui touche une correction est laissé et dit', async () => {
  const p = await ouvrir('Paule', docTest('recherche-suivi'))
  await ecrire(p, 'Le chat dort. Un chat passe.')
  await choisirMode(p, 'Corriger')
  await p.keyboard.press('Control+f')
  await barre(p).getByRole('textbox', { name: 'Rechercher' }).fill('chat')
  await rang(p, '1 sur 2')
  await barre(p).getByRole('textbox', { name: 'Remplacer par' }).fill('chien')
  await barre(p).getByRole('button', { name: 'Remplacer', exact: true }).click()
  // Le mot barré ne se retrouve plus : il reste une occurrence.
  await rang(p, '1 sur 1')
  // Le mot entier est barré, le nouveau ajouté : une seule correction, lisible.
  await p.locator('.bn-editor del').getByText('chat', { exact: true }).waitFor()
  await p.locator('.bn-editor ins').getByText('chien', { exact: true }).waitFor()
  // En Éditer : « chien », proposé, est laissé ; « passe » se remplace.
  await choisirMode(p, 'Éditer')
  await barre(p).getByRole('textbox', { name: 'Rechercher' }).fill('chien')
  await rang(p, '1 sur 1')
  await barre(p).getByRole('textbox', { name: 'Remplacer par' }).fill('loup')
  await barre(p).getByRole('button', { name: 'Tout remplacer' }).click()
  await p.getByText('1 passage laissé tel quel, car il touche une correction en attente.').waitFor()
  await p.locator('.bn-editor ins').getByText('chien', { exact: true }).waitFor()
  await barre(p).getByRole('textbox', { name: 'Rechercher' }).fill('passe')
  await rang(p, '1 sur 1')
  await barre(p).getByRole('button', { name: 'Remplacer', exact: true }).click()
  await p.locator('.bn-editor').getByText('Un chat loup.').waitFor()
  // En Lire : la recherche seule.
  await choisirMode(p, 'Lire')
  await barre(p).waitFor()
  assert.equal(await barre(p).getByRole('textbox', { name: 'Remplacer par' }).count(), 0)
  await p.context().close()
})

test('corrections à la suite : « 2 sur 3 », les flèches ; accepter au clavier mène à la suivante ; l’export dit ce qui manque', async () => {
  const p = await ouvrir('Marie-Bernadette', docTest('suite'))
  await ecrire(p, 'Un chat dort.', 'Un chat lit.', 'Un chat part.')
  await choisirMode(p, 'Corriger')
  await p.keyboard.press('Control+f')
  await barre(p).getByRole('textbox', { name: 'Rechercher' }).fill('chat')
  await barre(p).getByRole('textbox', { name: 'Remplacer par' }).fill('chien')
  await barre(p).getByRole('button', { name: 'Tout remplacer' }).click()
  await barre(p).getByRole('button', { name: 'Fermer' }).click()
  await p.getByText('3 corrections', { exact: true }).waitFor()
  assert.equal(await p.locator('.bn-editor del').count(), 3)
  // Un Annuler par mot, sans toucher aux autres.
  await p.keyboard.press('Control+z')
  await p.waitForFunction(() => document.querySelector('.bn-editor').innerText.split('chien').length === 3)
  await p.keyboard.press('Control+Shift+z')
  await p.waitForFunction(() => document.querySelector('.bn-editor').innerText.split('chien').length === 4)
  await p.getByText('3 corrections', { exact: true }).waitFor()
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && !/Marie-Bernadette remplace/.test(await panneau(p));)
    await attendre(100)
  assert.match(await panneau(p), /Marie-Bernadette remplace/)
  await p.getByRole('button', { name: 'Correction suivante' }).click()
  await p.getByText('1 sur 3', { exact: true }).waitFor()
  await p.getByRole('button', { name: 'Correction suivante' }).click()
  await p.getByText('2 sur 3', { exact: true }).waitFor()
  await p
    .locator('[data-active]')
    .getByRole('button', { name: /^Accepter/ })
    .focus()
  await p.keyboard.press('Enter')
  await p.getByText('2 sur 2', { exact: true }).waitFor()
  await p.waitForFunction(() => document.activeElement?.closest('[data-active]')?.textContent.includes('Accepter'))
  // L'export dit les deux corrections qui restent.
  await p.getByRole('button', { name: 'Autres actions' }).click()
  await p.getByRole('menuitem', { name: 'Exporter…' }).click()
  const fenetre = p.getByRole('dialog', { name: 'Exporter' })
  await fenetre.getByText(/^2 corrections en attente ne sont pas prises en compte/).waitFor()
  await fenetre.getByRole('button', { name: 'Annuler' }).click()
  await p.context().close()
})

test('un document sans titre qui commence par un titre : le reprendre, d’un clic', async () => {
  const p = await ouvrir('Paule', docTest('titre-propose'))
  await p.click('.bn-editor')
  await p.keyboard.type('# La traversée')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Il pleut.')
  await p.getByRole('button', { name: /^Utiliser «\s?La traversée\s?»$/ }).click()
  await p.getByRole('banner').getByText('La traversée', { exact: true }).waitFor()
  await attendre(300)
  assert.equal(await p.getByRole('button', { name: /^Utiliser «/ }).count(), 0)
  await p.context().close()
})
