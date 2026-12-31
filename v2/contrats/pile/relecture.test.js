// T5 : la relecture dans un vrai navigateur (étape 5) : suggestions du
// correcteur, panneau de l'éditeur, commentaire ancré par le serveur,
// présence, historique.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { preparerServices, construireClient, demarrerPile } from '../../exploitation/dev/pile.mjs'
import {
  lancerNavigateur,
  docTest,
  ouvrir as ouvrirSur,
  attendreTexte,
  texte,
  attendre,
  choisirMode,
  modeChoisi,
  panneau,
  defilerJusquEnBas,
  NAVIGATEUR,
  compteurDuMenu,
} from './outils.mjs'

let pile, nav
const ouvrir = (nom, docId, o) => ouvrirSur(nav, pile.url, nom, docId, o)
// Le jeton interne de cette pile, pour poser une mise en forme proposée comme le ferait le serveur (18/12/2026).
const JETON = randomBytes(16).toString('hex')

before(async () => {
  process.env.V2_JETON_INTERNE = JETON
  preparerServices()
  construireClient()
  pile = await demarrerPile({ port: 4370, portCollab: 4470 })
  nav = await lancerNavigateur()
})
after(async () => {
  await nav?.close()
  await pile?.arreter()
})

/** Le panneau des suggestions (en Éditer ou en Corriger, où il les liste). */
async function attendrePanneau(page, motif, delai = 10000) {
  if ((await modeChoisi(page)) === 'Lire') await choisirMode(page, 'Éditer')
  for (const t0 = Date.now(); Date.now() - t0 < delai; await attendre(200)) if (motif.test(await panneau(page))) return
  assert.match(await panneau(page), motif)
}
/** Une éditrice qui a écrit un paragraphe, et un correcteur sur le même document. */
async function relecture(nom, paragraphe = 'Il faisait nuit sur la ville.') {
  const doc = docTest(nom)
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type(paragraphe)
  const c = await ouvrir('Carla', doc, { role: 'correcteur' })
  await attendreTexte(c, paragraphe)
  return { doc, p, c, fermer: async () => (await p.context().close(), await c.context().close()) }
}

test('suggestion : l’éditrice la voit avec son auteur, l’accepte ; le texte converge et survit au rechargement', async () => {
  const { p, c, fermer } = await relecture('accepter')
  // Le correcteur s'ouvre en Corriger ; il n'a que Corriger et Lire (12/11/2026).
  assert.equal(await modeChoisi(c), 'Corriger')
  assert.deepEqual(
    await c.evaluate(() => [...document.querySelectorAll('[aria-label="Mode"] label')].map((l) => l.textContent)),
    ['Corriger', 'Lire'],
  )
  await c.click('.bn-inline-content')
  await c.keyboard.press('End')
  await attendre(300)
  await c.keyboard.type(' Ajout')
  await attendrePanneau(p, /Carla ajoute «\s?Ajout\s?»/)
  await p
    .getByRole('button', { name: /^Accepter\s*:/ })
    .first()
    .click()
  await attendrePanneau(p, /Aucune correction/)
  await attendreTexte(c, 'Il faisait nuit sur la ville. Ajout')
  await p.reload()
  await attendreTexte(p, 'Il faisait nuit sur la ville. Ajout')
  await fermer()
})

// « Je valide une modif et deux sont passées » (Sylvain, 31/12/2026) : le correctif local de Yjs du 14/12 dépassait
// la fin de la correction et prenait la suivante du même paragraphe.
test('deux corrections dans un paragraphe : accepter ou refuser la première laisse la seconde', async () => {
  for (const [geste, attendu] of [
    ['Accepter', 'Il faisait jour sur la ville'],
    ['Refuser', 'Il faisait nuit sur la ville'],
  ]) {
    const { p, c, fermer } = await relecture(`deux-${geste}`)
    for (const [mot, par] of [
      ['nuit', 'jour'],
      ['ville', 'plage'],
    ]) {
      await c.locator('.bn-editor').focus()
      await c.evaluate((m) => {
        const marche = document.createTreeWalker(document.querySelector('.bn-editor .bn-inline-content'), 4)
        for (let n = marche.nextNode(); n; n = marche.nextNode()) {
          const i = n.data.indexOf(m)
          if (i >= 0) return getSelection().setBaseAndExtent(n, i, n, i + m.length)
        }
      }, mot)
      await attendre(300)
      await c.keyboard.type(par)
      await attendre(400)
    }
    await attendrePanneau(p, /«\snuit\s» par «\sjour\s»[^]*«\sville\s» par «\splage\s»/)
    await p
      .getByRole('button', { name: new RegExp(`^${geste}\\s*:`) })
      .first()
      .click()
    // La décision s'applique après le délai d'« Annuler ».
    for (let i = 0; i < 40 && (await p.locator('.bn-editor .bn-suggestion-mark').count()) > 2; i++) await attendre(200)
    await attendre(1000)
    assert.match(await panneau(p), /«\sville\s» par «\splage\s»/, `${geste} : la seconde reste à décider`)
    assert.doesNotMatch(await panneau(p), /«\snuit\s»/)
    assert.ok((await texte(p)).startsWith(attendu), await texte(p))
    await fermer()
  }
})

test('deux paragraphes neufs à la suite : une seule carte, qui dit les deux et les emporte ; l’export en Lire en compte une (31/12/2026)', async () => {
  for (const [geste, reste] of [
    ['Accepter', true],
    ['Refuser', false],
  ]) {
    const { p, c, fermer } = await relecture(`ensemble-${geste}`)
    await c.click('.bn-inline-content')
    await c.keyboard.press('End')
    await attendre(300)
    for (const neuf of ['Premier neuf.', 'Second neuf.']) {
      await c.keyboard.press('Enter')
      await c.keyboard.type(neuf)
    }
    await attendrePanneau(p, /Premier neuf\.[^]*Second neuf\./)
    const boutons = p.getByRole('button', { name: new RegExp(`^${geste}\\s*:`) })
    assert.equal(await boutons.count(), 1, 'une seule décision')
    // Sur l'onglet, volet ouvert ; dans le bandeau, volet fermé.
    const nombre = () => p.evaluate(() => document.querySelector('.mantine-Indicator-indicator')?.textContent ?? '')
    assert.equal(await nombre(), '1')
    await choisirMode(p, 'Lire')
    await attendre(1000)
    // En Lire, compté à part : la fenêtre d'export le dit.
    await p.getByRole('button', { name: 'Autres actions' }).click()
    await p.getByRole('menuitem', { name: 'Exporter…' }).click()
    const fenetre = await p.getByRole('dialog').innerText()
    assert.match(fenetre, /1 correction\b/, fenetre)
    await p.keyboard.press('Escape')
    await choisirMode(p, 'Éditer')
    await boutons.first().click()
    await attendrePanneau(p, /Aucune correction/)
    for (const neuf of ['Premier neuf.', 'Second neuf.']) assert.equal((await texte(p)).includes(neuf), reste)
    await fermer()
  }
})

test('deux ajouts collés de deux personnes : une carte qui les nomme, et qui les emporte tous les deux (31/12/2026)', async () => {
  for (const [geste, attendu] of [
    ['Accepter', 'Il faisait nuit. rouge vif'],
    ['Refuser', 'Il faisait nuit.'],
  ]) {
    const { doc, p, c, fermer } = await relecture(`colles-${geste}`, 'Il faisait nuit.')
    const d = await ouvrir('Dario', doc, { role: 'correcteur' })
    for (const [page, ajout] of [
      [c, ' rouge'],
      [d, ' vif'],
    ]) {
      await page.click('.bn-inline-content')
      await page.keyboard.press('End')
      await attendre(300)
      await page.keyboard.type(ajout)
      await attendre(800)
    }
    await attendrePanneau(p, /Carla ajoute «\s?rouge\s?»[^]*Dario ajoute «\s?vif\s?»/)
    const boutons = p.getByRole('button', { name: new RegExp(`^${geste}\\s*:`) })
    assert.equal(await boutons.count(), 1, 'une seule décision')
    await boutons.first().click()
    await attendrePanneau(p, /Aucune correction/)
    assert.equal((await texte(p)).trim(), attendu)
    await d.context().close()
    await fermer()
  }
})

/** Pose le curseur du correcteur avant `mot` (ou le sélectionne), dans son texte. */
const viser = async (page, mot, longueur = 0) => {
  await page.locator('.bn-editor').focus()
  await page.evaluate(
    ([m, n]) => {
      const marche = document.createTreeWalker(document.querySelector('.bn-editor'), 4)
      for (let x = marche.nextNode(); x; x = marche.nextNode()) {
        const i = x.data.indexOf(m)
        if (i >= 0) return getSelection().setBaseAndExtent(x, i, x, i + n)
      }
    },
    [mot, longueur],
  )
  await attendre(300)
}

test('un paragraphe coupé en Corriger : une seule carte ; un mot déjà barré n’est pas recopié dessous (31/12/2026)', async () => {
  for (const [geste, attendu] of [
    ['Accepter', 'Il\npleuvait et soufflait.'],
    ['Refuser', 'Il pleuvait et le vent soufflait.'],
  ]) {
    const { p, c, fermer } = await relecture(`coupe-${geste}`, 'Il pleuvait et le vent soufflait.')
    await viser(c, 'le vent ', 8)
    await c.keyboard.press('Delete')
    await attendrePanneau(p, /supprime «\s?le vent\s?»/)
    await viser(c, 'pleuvait')
    await c.keyboard.press('Enter')
    await attendrePanneau(p, /ajoute «\s?pleuvait et soufflait\.\s?»/)
    const boutons = p.getByRole('button', { name: new RegExp(`^${geste}\\s*:`) })
    assert.equal(await boutons.count(), 1, 'une seule décision')
    await boutons.first().click()
    await attendrePanneau(p, /Aucune correction/)
    assert.equal((await texte(p)).replace(/ +\n/g, '\n').trim(), attendu)
    await fermer()
  }
})

test('une correction juste avant un passage en gras ne prend pas celle qui est dedans (yjs#842, 31/12/2026)', async () => {
  const { p, c, fermer } = await relecture('avant-gras', 'Un mot important ici.')
  await viser(p, 'important', 9)
  await p.keyboard.press('ControlOrMeta+b')
  await attendre(800)
  await viser(c, 'mot ', 3)
  await c.keyboard.type('point')
  await attendre(400)
  await viser(c, 'portant')
  await c.keyboard.type('XX')
  await attendrePanneau(p, /point[^]*XX/)
  const boutons = p.getByRole('button', { name: /^Accepter\s*:/ })
  assert.equal(await boutons.count(), 2)
  await boutons.first().click()
  for (let i = 0; i < 40 && (await boutons.count()) > 1; i++) await attendre(200)
  await attendre(800)
  assert.equal(await boutons.count(), 1, 'la seconde reste à décider')
  assert.match(await panneau(p), /ajoute «\s?XX\s?»/)
  await fermer()
})

test('suggestion : un nouveau paragraphe du correcteur reste intact chez les deux', async () => {
  // Fin puis Entrée : ProseMirror lit la sélection du navigateur de façon
  // asynchrone ; sans attente, la coupure tomberait où le clic a placé le curseur.
  const { p, c, fermer } = await relecture('paragraphe', 'Premier paragraphe.')
  await c.click('.bn-inline-content')
  await c.keyboard.press('End')
  await attendre(300)
  await c.keyboard.press('Enter')
  await c.keyboard.type('Nouveau paragraphe.')
  await attendre(3500)
  // L'éditrice voit la proposition, en Éditer, dans le texte et dans le panneau.
  await attendrePanneau(p, /Carla ajoute «\s?Nouveau paragraphe\.\s?»/)
  await attendreTexte(p, 'Premier paragraphe.\nNouveau paragraphe.')
  await attendreTexte(c, 'Premier paragraphe.\nNouveau paragraphe.')
  await fermer()
})

test('suggestion refusée : le texte revient tel quel chez les deux', async () => {
  const { p, c, fermer } = await relecture('refuser')
  await c.click('.bn-inline-content')
  await c.keyboard.press('End')
  await attendre(300)
  await c.keyboard.type(' Ajout')
  await attendrePanneau(p, /Carla ajoute/)
  await p.getByRole('button', { name: 'Tout refuser' }).click()
  await attendrePanneau(p, /Aucune correction/)
  await attendreTexte(c, 'Il faisait nuit sur la ville.')
  await fermer()
})

test('commentaire du correcteur : l’ancre, posée par le serveur, se voit chez l’éditrice', async () => {
  const { p, c, fermer } = await relecture('commentaire')
  await c.evaluate(() => {
    const t = document.querySelector('.bn-inline-content').firstChild
    const i = t.textContent.indexOf('nuit')
    const r = document.createRange()
    r.setStart(t, i)
    r.setEnd(t, i + 4)
    const s = window.getSelection()
    s.removeAllRanges()
    s.addRange(r)
    document.dispatchEvent(new Event('selectionchange'))
  })
  await attendre(800)
  await c.locator('.bn-formatting-toolbar button[aria-label="Ajouter un commentaire"]').click()
  await attendre(400)
  await c.keyboard.type('Pourquoi la nuit ?')
  await c.keyboard.press('Control+Enter')
  for (const t0 = Date.now(); Date.now() - t0 < 10000; await attendre(200))
    if ((await p.locator('.bn-thread-mark').count()) > 0) break
  assert.deepEqual(
    await p.evaluate(() => [...document.querySelectorAll('.bn-thread-mark')].map((e) => e.textContent)),
    ['nuit'],
  )
  assert.equal(await texte(p), 'Il faisait nuit sur la ville.', 'le texte ne change pas')
  // Le fil ne s'ouvre que dans la colonne de droite : pas de bulle au clic
  // sur le passage commenté (Sylvain, 12/11/2026).
  await p.locator('.bn-thread-mark').first().click()
  await attendre(600)
  assert.equal(
    await p.evaluate(
      () => [...document.querySelectorAll('.bn-thread')].filter((e) => !e.closest('.bn-threads-sidebar')).length,
    ),
    0,
    'pas de bulle',
  )
  // Le clic ouvre la colonne de droite sur l'onglet « Commentaires », où le fil se lit.
  await p.locator('.bn-threads-sidebar .bn-thread').first().waitFor({ timeout: 5000 })
  await fermer()
})

test('commentaire du correcteur dans une cellule de tableau : l’ancre se pose dans la cellule (audit complet du 29/11/2026)', async () => {
  const doc = docTest('commentaire-tableau')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Avant le tableau.')
  await p.keyboard.press('Enter')
  await p.keyboard.type('/tableau')
  await p.locator('.bn-suggestion-menu-item').first().waitFor()
  await p.keyboard.press('Enter')
  await p.locator('.bn-editor table').waitFor()
  await p.keyboard.press('Tab')
  await p.keyboard.type('Une cour au soleil')
  const c = await ouvrir('Carla', doc, { role: 'correcteur' })
  await c.locator('.bn-editor table').getByText('Une cour au soleil').waitFor()
  // « cour », dans la deuxième cellule de la première ligne.
  await c.evaluate(() => {
    const cellule = [...document.querySelectorAll('.bn-editor table td, .bn-editor table th')].find((e) =>
      e.textContent.includes('Une cour au soleil'),
    )
    const t = document.createTreeWalker(cellule, NodeFilter.SHOW_TEXT).nextNode()
    const i = t.textContent.indexOf('cour')
    const r = document.createRange()
    r.setStart(t, i)
    r.setEnd(t, i + 4)
    const s = window.getSelection()
    s.removeAllRanges()
    s.addRange(r)
    document.dispatchEvent(new Event('selectionchange'))
  })
  await attendre(800)
  await c.locator('.bn-formatting-toolbar button[aria-label="Ajouter un commentaire"]').click()
  await attendre(400)
  await c.keyboard.type('Quelle cour ?')
  await c.keyboard.press('Control+Enter')
  for (const t0 = Date.now(); Date.now() - t0 < 10000; await attendre(200))
    if ((await p.locator('.bn-thread-mark').count()) > 0) break
  assert.deepEqual(
    await p.evaluate(() => [...document.querySelectorAll('.bn-thread-mark')].map((e) => e.textContent)),
    ['cour'],
    'le passage commenté, dans la cellule',
  )
  assert.equal(
    await c.getByText(/pas pu être rattaché|Sélectionnez d’abord|Le passage a changé/).count(),
    0,
    'aucun refus chez le correcteur',
  )
  await p.context().close()
  await c.context().close()
})

test('compteur du menu « … » : le texte de base, sans les ajouts suggérés, avec ce qu’une suppression suggérée garde (30/11/2026)', async () => {
  const { p, c, fermer } = await relecture('compteur-suggestions')
  const compteur = compteurDuMenu
  const attendreCompte = async (page, motif) => {
    for (const t0 = Date.now(); Date.now() - t0 < 8000; await attendre(200))
      if (motif.test(await compteur(page))) return
  }
  await attendreCompte(p, /^29 signes, 6 mots$/)
  // Carla ajoute, puis supprime, en suggestions : le texte de base ne change pas.
  await c.click('.bn-inline-content')
  await c.keyboard.press('End')
  await attendre(300)
  await c.keyboard.type(' Ajout de Carla')
  await attendrePanneau(p, /Carla ajoute/)
  await c.keyboard.press('Home')
  for (let i = 0; i < 3; i++) await c.keyboard.press('Shift+ArrowRight')
  await c.keyboard.press('Delete')
  await attendrePanneau(p, /Carla supprime/)
  // Une frappe de Paule ailleurs fait recompter ; le compte suit le texte de base, chez l'une et chez l'autre.
  // (Loin des deux corrections : à leur contact, la frappe est refusée depuis le 04/12/2026.)
  await p.click('.bn-inline-content')
  await p.keyboard.press('End')
  for (let i = 0; i < 25; i++) await p.keyboard.press('ArrowLeft')
  await attendre(300)
  await p.keyboard.type(' Fin.')
  for (const page of [p, c]) {
    await attendreCompte(page, /^34 signes, 7 mots$/)
    assert.match(await compteur(page), /^34 signes, 7 mots$/)
  }
  await fermer()
})

test('présence : l’éditrice voit le correcteur ; le lecteur voit sans être vu', async () => {
  const { doc, p, c, fermer } = await relecture('presence')
  const l = await ouvrir('Lucie', doc, { role: 'lecteur' })
  // La présence, dans le bandeau : une pastille par autre personne.
  const participants = (page) => page.locator('[role=group][aria-label="Personnes sur ce document"] button').count()
  await attendre(1500)
  assert.equal(await participants(p), 1, 'l’éditrice voit le correcteur')
  assert.equal(await participants(l), 2, 'le lecteur voit l’éditrice et le correcteur')
  await c.click('.bn-inline-content')
  await attendre(1000)
  assert.ok(await p.getByText('Carla', { exact: true }).count(), 'le curseur du correcteur, avec son nom')
  await l.context().close()
  await fermer()
})

test('historique : ouvert pour tous ; nommer une version seulement pour l’éditrice', async () => {
  const { p, c, fermer } = await relecture('historique')
  await attendre(1500)
  for (const page of [p, c]) {
    await page.getByRole('button', { name: 'Autres actions' }).click()
    await page.getByRole('menuitem', { name: 'Historique' }).click()
    await page.getByText('Début du document').waitFor()
  }
  const boutonsEnTete = (page) =>
    page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.closest('[class*=ersioning]')).length)
  assert.ok((await boutonsEnTete(p)) > (await boutonsEnTete(c)), 'le correcteur a moins d’actions')
  // Dans le volet droit, à la place des onglets (Sylvain, 09/12/2026) ; fermé, le volet revient comme avant.
  const etat = (page) =>
    page.evaluate(() => ({
      dansLeVolet: Boolean(document.querySelector('aside .bn-versioning-sidebar')),
      ailleurs: [...document.querySelectorAll('.bn-versioning-sidebar')].some((e) => !e.closest('aside')),
      onglets: Boolean(document.querySelector('aside [role=tablist]')),
      volet: document.querySelector('aside')?.hasAttribute('inert') === false,
    }))
  assert.deepEqual(await etat(p), { dansLeVolet: true, ailleurs: false, onglets: false, volet: true })
  // La version choisie a la couleur de l'interface, non le bleu de BlockNote (Sylvain, 09/12/2026) : en bord, sur le
  // fond clair de cette couleur (30/12/2026).
  const couleurs = await p.evaluate(() => {
    const zone = document.querySelector('aside')
    const temoin = document.createElement('span')
    temoin.style.color = 'var(--mantine-primary-color-filled)'
    temoin.style.backgroundColor = 'var(--mantine-primary-color-light)'
    zone.append(temoin)
    const { color, backgroundColor } = getComputedStyle(temoin)
    const interface_ = [color, backgroundColor]
    temoin.remove()
    const choisie = getComputedStyle(document.querySelector('.bn-snapshot.selected'))
    return { interface: interface_, choisie: [choisie.borderTopColor, choisie.backgroundColor] }
  })
  assert.deepEqual(couleurs.choisie, couleurs.interface)
  await p.locator('aside').getByRole('button', { name: 'Fermer', exact: true }).click()
  await p.locator('.bn-versioning-sidebar').waitFor({ state: 'detached' })
  assert.deepEqual(await etat(p), { dansLeVolet: false, ailleurs: false, onglets: true, volet: false })
  // Le volet déjà ouvert le reste.
  await p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' }).click()
  await p.getByRole('button', { name: 'Autres actions' }).click()
  await p.getByRole('menuitem', { name: 'Historique' }).click()
  await p.locator('aside .bn-versioning-sidebar').waitFor()
  await p.locator('aside').getByRole('button', { name: 'Fermer', exact: true }).click()
  await p.locator('.bn-versioning-sidebar').waitFor({ state: 'detached' })
  assert.deepEqual(await etat(p), { dansLeVolet: false, ailleurs: false, onglets: true, volet: true })
  // Fermer le volet pendant l'historique, c'est aussi en sortir.
  await p.getByRole('button', { name: 'Autres actions' }).click()
  await p.getByRole('menuitem', { name: 'Historique' }).click()
  await p.locator('aside .bn-versioning-sidebar').waitFor()
  await p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' }).click()
  await p.locator('.bn-versioning-sidebar').waitFor({ state: 'detached' })
  assert.deepEqual(await etat(p), { dansLeVolet: false, ailleurs: false, onglets: true, volet: false })
  await fermer()
})

test('trois modes : l’éditrice corrige, sa frappe devient une suggestion ; en Éditer, elle la voit et l’accepte ; en Lire, le texte seul', async () => {
  const doc = docTest('modes')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Il faisait nuit.')
  assert.equal(await modeChoisi(p), 'Éditer', 'Éditer à l’ouverture')
  await choisirMode(p, 'Corriger')
  await p.click('.bn-inline-content')
  await p.keyboard.press('End')
  await attendre(300)
  await p.keyboard.type(' Ajout')
  await attendre(1500)
  // En Corriger aussi, l'éditrice voit la liste et peut arbitrer (Sylvain, 13/11/2026).
  await attendrePanneau(p, /Paule ajoute «\s?Ajout\s?»/)
  assert.equal(await p.getByRole('button', { name: /^Accepter\s*:/ }).count(), 1, 'on arbitre aussi en Corriger')
  // En Lire : le texte seul, ni frappe ni volet droit.
  await choisirMode(p, 'Lire')
  await attendreTexte(p, 'Il faisait nuit.')
  assert.equal(await p.locator('.bn-editor[contenteditable=true]').count(), 0, 'pas de frappe en Lire')
  assert.equal(await p.locator('section[aria-label] li').count(), 0, 'pas de volet des suggestions en Lire')
  // En Éditer : la suggestion dans le texte, et on l'accepte.
  await choisirMode(p, 'Éditer')
  assert.ok(await p.$('.bn-editor ins'), 'la suggestion se voit dans le texte')
  await attendrePanneau(p, /Paule ajoute «\s?Ajout\s?»/)
  // Sa propre suggestion, après avoir écrit en Éditer, ne s'accepte pas une à
  // une (défaut amont, veille, 12/11/2026) : « Tout accepter » la traite.
  await p.getByRole('button', { name: 'Tout accepter' }).click()
  await attendrePanneau(p, /Aucune correction/)
  await attendreTexte(p, 'Il faisait nuit. Ajout')
  await p.context().close()
})

test('Éditer au contact d’une suggestion : la frappe est refusée et dite, comme tout ce qui abîmerait la correction (y-prosemirror#245) ; libre ailleurs', async () => {
  const { doc, p, c, fermer } = await relecture('garde', 'Il faisait nuit noire sur la ville endormie.')
  const l = await ouvrir('Lucie', doc, { role: 'lecteur' })
  await c.click('.bn-inline-content')
  await c.keyboard.press('Home')
  await attendre(300)
  for (let i = 0; i < 10; i++) await c.keyboard.press('ArrowRight')
  await c.keyboard.type(' donc')
  await attendrePanneau(p, /Carla ajoute «\s?donc\s?»/)
  // Juste après la suggestion : la frappe la prolongerait ; refusée, et dite
  // (le correctif qui la replaçait dans le texte est retiré, 04/12/2026).
  await p.click('.bn-inline-content')
  // Le curseur à la fin de la suggestion, posé dans la page (les flèches
  // comptent la frontière d'une suggestion pour un pas).
  const finDeLaSuggestion = () =>
    p.evaluate(() => {
      const noeud = document.createTreeWalker(document.querySelector('.bn-editor ins'), NodeFilter.SHOW_TEXT)
      let dernier = null
      while (noeud.nextNode()) dernier = noeud.currentNode
      const plage = document.createRange()
      plage.setStart(dernier, dernier.textContent.length)
      plage.collapse(true)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(plage)
      document.dispatchEvent(new Event('selectionchange'))
    })
  await finDeLaSuggestion()
  await attendre(500)
  await p.keyboard.type('QR')
  await p.getByText('toucherait une correction en attente').first().waitFor()
  await attendre(800)
  await attendreTexte(l, 'Il faisait nuit noire sur la ville endormie.')
  assert.equal(
    // Sans l'étiquette du curseur de Carla, que l'éditeur glisse dans le texte.
    await p.evaluate(() =>
      [...document.querySelectorAll('.bn-editor ins')]
        .map((e) => e.textContent.replace(/\u2060[^\u2060]*\u2060/g, ''))
        .join('|'),
    ),
    'donc ',
    'la suggestion n’est pas prolongée',
  )
  // Le message s'efface avant le geste suivant, qui doit le redire.
  await p.getByText('toucherait une correction en attente').first().waitFor({ state: 'detached', timeout: 15000 })
  // À la fin de la suggestion de Carla, un Retour arrière la rognerait : refusé, le message le dit.
  await finDeLaSuggestion()
  await attendre(500)
  await p.keyboard.press('Backspace')
  await p.getByText('toucherait une correction en attente').waitFor()
  await attendre(800)
  await attendrePanneau(p, /Carla ajoute «\s?donc\s?»/)
  await attendreTexte(l, 'Il faisait nuit noire sur la ville endormie.')
  // Loin de la suggestion : la frappe va dans le texte (le lecteur la voit).
  await p.keyboard.press('End')
  await attendre(300)
  await p.keyboard.type(' Fin.')
  await attendreTexte(l, 'Il faisait nuit noire sur la ville endormie. Fin.')
  // Carla pose une suggestion juste après « Fin. » ; l'éditrice annule sa dernière frappe (le « . », au
  // contact de la suggestion) : libre depuis le 24/11/2026, la suggestion n'est pas touchée.
  await c.click('.bn-inline-content')
  await c.keyboard.press('End')
  await attendre(300)
  await c.keyboard.type(' Encore')
  await attendrePanneau(p, /Carla ajoute «\s?Encore\s?»/)
  await p.click('.bn-inline-content')
  await p.keyboard.press('Control+z')
  // Ce que l'annulation retire dépend du regroupement de la frappe par ProseMirror : on ne le fige pas.
  await attendre(1500)
  // Les suggestions de Carla sont intactes, à son nom.
  await attendrePanneau(p, /Carla ajoute «\s?donc\s?»/)
  assert.equal(await p.locator('section[aria-label] li').count(), 2, 'deux suggestions')
  assert.doesNotMatch(await panneau(p), /QR/)
  await l.context().close()
  await fermer()
})

test('accepter aussitôt après une frappe : la liste a une frappe de retard, le geste vise la bonne suggestion', async () => {
  const { p, c, fermer } = await relecture('aussitot', 'Il faisait nuit sur la ville. Le vent soufflait.')
  await c.click('.bn-inline-content')
  await c.keyboard.press('End')
  await attendre(300)
  await c.keyboard.type(' Fin')
  await attendrePanneau(p, /Carla ajoute «\s?Fin\s?»/)
  // L'éditrice tape au début (loin de la suggestion) et accepte dans la foulée.
  await p.click('.bn-inline-content')
  await p.keyboard.press('Home')
  await attendre(300)
  await p.keyboard.type('Ce soir-là, ')
  await p
    .getByRole('button', { name: /^Accepter\s*:/ })
    .first()
    .click()
  await attendrePanneau(p, /Aucune correction/)
  await attendreTexte(c, 'Ce soir-là, Il faisait nuit sur la ville. Le vent soufflait. Fin')
  await fermer()
})

test('le correcteur voit toute la liste, sans Accepter ni Refuser', async () => {
  const { doc, p, c, fermer } = await relecture('liste-correcteur')
  const d = await ouvrir('Dario', doc, { role: 'correcteur' })
  await d.click('.bn-inline-content')
  await d.keyboard.press('End')
  await attendre(300)
  await d.keyboard.type(' Ajout')
  await attendrePanneau(p, /Dario ajoute/)
  // Un autre correcteur (Carla) voit la suggestion de Dario dans sa liste.
  await attendrePanneau(c, /Dario ajoute/)
  assert.equal(await c.getByRole('button', { name: /^(Tout )?(Accepter|Refuser)/ }).count(), 0)
  await d.context().close()
  await fermer()
})

test('suivi : cliquer une carte fait défiler le texte jusqu’à la suggestion ; les nombres en pastille', async () => {
  const doc = docTest('defiler')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  for (let i = 1; i <= 40; i++) {
    await p.keyboard.type(`Paragraphe ${i}.`)
    await p.keyboard.press('Enter')
  }
  await p.keyboard.type('Dernier paragraphe.')
  const c = await ouvrir('Carla', doc, { role: 'correcteur' })
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && !/Dernier paragraphe\.$/.test(await texte(c));)
    await attendre(200)
  await c.locator('.bn-inline-content', { hasText: 'Dernier paragraphe.' }).click()
  await c.keyboard.press('End')
  await attendre(300)
  await c.keyboard.type(' Fin')
  await attendre(2000)
  await p.reload()
  await p.waitForSelector('.bn-editor')
  const pastille = () =>
    p.evaluate(() => document.querySelector('aside .mantine-Indicator-indicator')?.textContent ?? '')
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && (await pastille()) !== '1';) await attendre(200)
  assert.equal(await pastille(), '1', 'le nombre de corrections sur leur onglet')
  // Volet ouvert : pas de deuxième pastille dans le bandeau ; fermé, elle y revient (30/12/2026).
  const duBandeau = p.locator('header .mantine-Indicator-indicator')
  assert.equal(await duBandeau.count(), 0, 'volet ouvert, pas de pastille au bandeau')
  await p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' }).click()
  await duBandeau.getByText('1', { exact: true }).waitFor()
  await p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' }).click()
  await attendrePanneau(p, /Carla ajoute «\s?Fin\s?»/)
  await p.evaluate(() => document.querySelector('.amend-coquille-defilement').scrollTo(0, 0))
  await attendre(300)
  await p.locator('section[aria-label] [data-amend-carte]').first().click()
  await attendre(1200)
  const visible = await p.evaluate(() => {
    const ins = [...document.querySelectorAll('.bn-editor ins')].find((e) => e.textContent.includes('Fin'))
    const r = ins?.getBoundingClientRect()
    return Boolean(r) && r.top >= 0 && r.bottom <= window.innerHeight
  })
  assert.ok(visible, 'la suggestion est dans l’écran')
  await p.context().close()
  await c.context().close()
})

test('notes et relecture : le correcteur lit une note sans la modifier, en ajoute une, l’éditrice l’accepte seule', async () => {
  const { p, c, fermer } = await relecture('notes')
  // L'éditrice pose une note.
  await p.click('.bn-inline-content')
  await p.keyboard.press('End')
  await attendre(300)
  await p.keyboard.type('/note')
  await p.waitForSelector('.bn-suggestion-menu-item')
  await p.keyboard.press('Enter')
  await p.getByRole('dialog').getByRole('textbox', { name: 'Texte de la note' }).fill('Note de l’éditrice.')
  await p.getByRole('dialog').getByRole('button', { name: 'Enregistrer' }).click()
  for (const t0 = Date.now(); Date.now() - t0 < 10000; await attendre(200))
    if ((await c.locator('.bn-editor [data-amend-note]').count()) === 1) break
  // Le correcteur la lit, sans champ pour la modifier.
  // Dans l'onglet « Notes » du volet droit (06/12/2026).
  await c.locator('.bn-editor [data-amend-note]').click()
  const notesDe = (page) => page.getByRole('region', { name: 'Notes' })
  await notesDe(c).getByText('Note de l’éditrice.').waitFor()
  assert.equal(await notesDe(c).getByRole('textbox').count(), 0, 'lecture seule en Corriger')
  // Il ajoute une note, par la palette.
  await c.click('.bn-inline-content')
  await c.keyboard.press('Home')
  await c.keyboard.press('Shift+End')
  await attendre(500)
  await c.locator('.bn-formatting-toolbar button[aria-label="Note de bas de page"]').click()
  await c.getByRole('dialog').getByRole('textbox', { name: 'Texte de la note' }).fill('Note du correcteur.')
  await c.getByRole('dialog').getByRole('button', { name: 'Enregistrer' }).click()
  await attendrePanneau(p, /Carla ajoute une note\s?:\s?«\s?Note du correcteur\.\s?»/)
  // La note proposée est dans la liste, marquée, sans champ.
  await p.getByRole('tab', { name: 'Notes' }).click()
  await notesDe(p).getByText('Ajout proposé').waitFor()
  assert.deepEqual(
    await notesDe(p)
      .getByRole('textbox')
      .evaluateAll((l) => l.map((x) => x.value)),
    ['Note de l’éditrice.'],
  )
  await p.getByRole('tab', { name: 'Corrections' }).click()
  await p
    .getByRole('button', { name: /^Accepter\s*:/ })
    .first()
    .click()
  await attendrePanneau(p, /Aucune correction/)
  await choisirMode(p, 'Lire')
  for (const t0 = Date.now(); Date.now() - t0 < 10000; await attendre(200))
    if ((await p.locator('.bn-editor [data-amend-note]').count()) === 2) break
  assert.deepEqual(
    await p.evaluate(() =>
      [...document.querySelectorAll('.bn-editor [data-amend-note]')].map((n) => n.getAttribute('data-texte')),
    ),
    ['Note de l’éditrice.', 'Note du correcteur.'],
  )
  // En Lire, le volet droit ne porte que les notes, à lire.
  assert.deepEqual(await p.getByRole('tablist', { name: 'Relecture' }).getByRole('tab').allInnerTexts(), ['Notes'])
  assert.equal(await notesDe(p).getByRole('textbox').count(), 0, 'lecture seule en Lire')
  await notesDe(p).getByText('Note du correcteur.').waitFor()
  // Le correcteur propose de retirer la dernière note : dans l'onglet « Notes »,
  // elle est marquée (balisage `del` de BlockNote, `notes.js` ; audit complet du 21/12/2026).
  for (const t0 = Date.now(); Date.now() - t0 < 10000; await attendre(200))
    if ((await c.locator('.bn-editor [data-amend-note]').count()) === 2) break
  await c.click('.bn-inline-content')
  await c.keyboard.press('End')
  await attendre(300)
  await c.keyboard.press('Backspace')
  await choisirMode(p, 'Éditer')
  await p.getByRole('tab', { name: 'Notes' }).click()
  await notesDe(p).getByText('Suppression proposée').waitFor()
  await fermer()
})

/** Une éditrice (Paule) qui a écrit une phrase, une autre éditrice (Edith) et une lectrice (Lucie, qui ne voit que le texte de base). */
async function propositionEntreEditrices(nom, { texteDe }) {
  const doc = docTest(nom)
  const phrase = 'Il faisait nuit sur la ville.'
  const premiere = texteDe === 'Edith' ? await ouvrir('Edith', doc) : await ouvrir('Paule', doc)
  await premiere.click('.bn-editor')
  await premiere.keyboard.type(phrase)
  const p = texteDe === 'Edith' ? await ouvrir('Paule', doc, { role: 'editeur' }) : premiere
  const e = texteDe === 'Edith' ? premiere : await ouvrir('Edith', doc, { role: 'editeur' })
  const l = await ouvrir('Lucie', doc, { role: 'lecteur' })
  await attendreTexte(e, phrase)
  await attendreTexte(p, phrase)
  await attendreTexte(l, phrase)
  await choisirMode(p, 'Corriger')
  await p.click('.bn-inline-content')
  await p.keyboard.press('End')
  await attendre(300)
  await p.keyboard.type(' Ajout.')
  await attendre(1500)
  await attendrePanneau(e, /Paule ajoute «\s?Ajout\.\s?»/)
  await e
    .getByRole('button', { name: /^Accepter\s*:/ })
    .first()
    .click()
  return { p, e, l, phrase, fermer: async () => Promise.all([p, e, l].map((x) => x.context().close())) }
}

test('une éditrice propose à la suite du texte d’une autre ; cette autre l’accepte : le texte de base change chez la lectrice', async () => {
  const { l, phrase, fermer } = await propositionEntreEditrices('editrice-propose-b', { texteDe: 'Edith' })
  await attendreTexte(l, `${phrase} Ajout.`)
  await fermer()
})

// B10 (14/11/2026) : quand l'éditrice qui propose est aussi l'auteure du texte
// voisin, « Accepter » par une autre éditrice ne faisait rien : la correction
// acceptée s'accrochait à un élément resté du côté des suggestions, et le texte
// de base la gardait en attente. Correctif local de Yjs du 14/12/2026
// (`correctifs/`, docs/v2-veille.md).
test('une éditrice propose à la suite de son propre texte ; une autre éditrice l’accepte : le texte de base change chez la lectrice', async () => {
  const { l, phrase, fermer } = await propositionEntreEditrices('editrice-propose-a', { texteDe: 'Paule' })
  try {
    await attendreTexte(l, `${phrase} Ajout.`)
  } finally {
    await fermer()
  }
})

test('une correctrice propose ; une éditrice qui n’a pas écrit le texte l’accepte', async () => {
  const doc = docTest('correctrice-edith')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Il faisait nuit sur la ville.')
  const c = await ouvrir('Carla', doc, { role: 'correcteur' })
  const e = await ouvrir('Edith', doc, { role: 'editeur' })
  await attendreTexte(c, 'Il faisait nuit sur la ville.')
  await c.click('.bn-inline-content')
  await c.keyboard.press('End')
  await attendre(300)
  await c.keyboard.type(' Ajout.')
  await attendre(1500)
  await attendrePanneau(e, /Carla ajoute «\s?Ajout\.\s?»/)
  await e
    .getByRole('button', { name: /^Accepter\s*:/ })
    .first()
    .click()
  await attendrePanneau(e, /Aucune correction/)
  await p.context().close()
  await c.context().close()
  await e.context().close()
})

/** Un document de `n` lignes, chacune corrigée par une correctrice : `n` suggestions. */
async function documentAvecSuggestions(nom, n) {
  const doc = docTest(nom)
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  for (let i = 0; i < n; i++) {
    await p.keyboard.type(`Ligne numero ${i}.`)
    if (i < n - 1) await p.keyboard.press('Enter')
  }
  const c = await ouvrir('Carla', doc, { role: 'correcteur' })
  await attendre(3000)
  await c.click('.bn-editor .bn-block-content >> nth=0')
  await c.keyboard.press('Control+Home')
  for (let i = 0; i < n; i++) {
    await c.keyboard.press('End')
    await c.keyboard.type(' x')
    if (i < n - 1) await c.keyboard.press('ArrowDown')
  }
  await attendre(2500)
  return { doc, p, c }
}
test('suggestions : « Tout accepter » et « Tout refuser » restent visibles quand la liste défile (Sylvain, 15/11/2026)', async () => {
  const { p, c } = await documentAvecSuggestions('suggestions-collees', 14)
  const bouton = p.getByRole('button', { name: 'Tout accepter' })
  await bouton.waitFor()
  const haut = (await p.locator('.mantine-AppShell-aside [role=tabpanel]:visible').first().boundingBox()).y
  await defilerJusquEnBas(bouton)
  await attendre(400)
  const apres = (await bouton.boundingBox()).y
  assert.ok(
    apres >= haut - 1 && apres < haut + 60,
    `le bouton reste en haut du volet (${apres} px, volet à ${haut} px)`,
  )
  assert.ok(await p.getByRole('button', { name: 'Tout refuser' }).isVisible(), '« Tout refuser » aussi')
  await c.context().close()
  await p.context().close()
})

test('commentaires : le filtre ne propose que « Ouverts » et « Résolus » (Sylvain, 15/11/2026)', async () => {
  const p = await ouvrir('Paule', docTest('filtre-fils'))
  await p.click('.bn-editor')
  const volet = p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' })
  if ((await volet.getAttribute('aria-expanded')) === 'false') await volet.click()
  const onglet = p.locator('[role=tab][aria-label="Commentaires"]')
  await onglet.click()
  await p.getByText('Ouverts', { exact: true }).waitFor()
  const filtre = p.locator('[role=tabpanel]:visible').getByRole('radio')
  assert.equal(await filtre.count(), 2, 'deux choix')
  assert.equal(await p.getByText('Tous', { exact: true }).count(), 0, 'pas de « Tous »')
  await p.context().close()
})

/** Un document d'une phrase, le mot « endormie » commenté, le volet ouvert sur « Commentaires ». */
async function filCommente(nom) {
  const p = await ouvrir('Paule', docTest(nom))
  await p.click('.bn-editor')
  await p.keyboard.type('Il faisait nuit sur la ville endormie depuis longtemps.')
  await p.getByText('endormie', { exact: false }).first().dblclick()
  await attendre(600)
  await p.locator('.bn-formatting-toolbar button[aria-label="Ajouter un commentaire"]').click()
  await attendre(400)
  await p.keyboard.type('Pourquoi ?')
  await p.keyboard.press('Control+Enter')
  const passage = p.locator('.bn-editor .bn-thread-mark').first()
  await passage.waitFor()
  const voletOuvert = async () => {
    const volet = p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' })
    if ((await volet.getAttribute('aria-expanded')) === 'false') await volet.click()
    await p.locator('[role=tab][aria-label="Commentaires"]').click()
  }
  await voletOuvert()
  const cartes = p.locator('.bn-threads-sidebar .bn-thread')
  return {
    p,
    passage,
    cartes,
    voletOuvert,
    onglet: p.locator('[role=tab][aria-label="Commentaires"]'),
    // Le filtre ; le passage revenu par Ctrl+Z reste choisi, et la barre de mise en forme ouverte au-dessus
    // de lui peut couvrir le filtre : le clic est envoyé au choix lui-même (ce n'est pas ce qu'on essaie ici).
    filtre: (nom) => p.getByRole('radio', { name: nom, exact: true }).dispatchEvent('click'),
    attendreCartes: async (n, message) => {
      for (const t0 = Date.now(); Date.now() - t0 < 5000 && (await cartes.count()) !== n;) await attendre(150)
      assert.equal(await cartes.count(), n, message)
    },
    effacer: async () => {
      await passage.dblclick()
      await attendre(600)
      await p.keyboard.press('Backspace')
    },
  }
}

test('commentaires : un fil dont le passage est effacé passe dans « Résolus », sans changer de statut ; Ctrl+Z le ramène (Sylvain, 08/12/2026)', async () => {
  const { p, passage, cartes, voletOuvert, onglet, filtre, attendreCartes, effacer } = await filCommente('fil-orphelin')
  await attendreCartes(1, 'le fil, parmi les ouverts')
  // En Éditer, le passage disparaît : le fil passe dans « Résolus », sans « Rouvrir » ; plus de pastille.
  await choisirMode(p, 'Éditer')
  await effacer()
  await attendreCartes(0, 'plus de fil parmi les ouverts')
  assert.equal((await onglet.innerText()).trim(), 'Commentaires', 'pas de pastille')
  await filtre('Résolus')
  await attendreCartes(1, 'le fil, parmi les résolus')
  assert.match(await cartes.first().innerText(), /Contenu d'origine supprimé[\s\S]*Pourquoi/)
  await cartes.first().hover()
  assert.equal(
    await p
      .locator('.bn-threads-sidebar')
      .getByRole('button', { name: /ouvrir/i })
      .count(),
    0,
    'pas de « Rouvrir »',
  )
  // Son statut n'a pas changé : le passage revient (Ctrl+Z), le fil aussi.
  await p.keyboard.press('Control+z')
  await passage.waitFor()
  await attendreCartes(0, 'plus rien parmi les résolus')
  await filtre('Ouverts')
  await attendreCartes(1, 'de nouveau parmi les ouverts')
  // Effacé de nouveau, puis la page rechargée : à l'arrivée du texte, le fil est rangé parmi les résolus.
  await effacer()
  await attendreCartes(0, 'effacé de nouveau')
  await attendre(1000)
  await p.reload()
  await p.locator('.bn-editor').first().waitFor()
  await voletOuvert()
  await attendre(1500)
  await attendreCartes(0, 'après rechargement, rien parmi les ouverts')
  await filtre('Résolus')
  await attendreCartes(1, 'après rechargement, le fil parmi les résolus')
  await p.context().close()
})

test('commentaires : en Corriger, un passage commenté effacé reste, barré, et son fil reste ouvert (08/12/2026)', async () => {
  const { p, attendreCartes, effacer } = await filCommente('fil-barre')
  await choisirMode(p, 'Corriger')
  await effacer()
  await attendre(1500)
  await attendreCartes(1, 'suppression proposée : le fil reste ouvert')
  await p.context().close()
})

test('suggestions : un clic sur la carte, hors boutons, mène au passage (Sylvain, 15/11/2026)', async () => {
  const doc = docTest('carte-cliquable')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Il faisait nuit.')
  const c = await ouvrir('Carla', doc, { role: 'correcteur' })
  await attendre(2500)
  await c.click('.bn-editor .bn-inline-content')
  await c.keyboard.press('End')
  await c.keyboard.type(' Ajout.')
  await attendre(2500)
  const carte = p.locator('.amend-suggestions-liste > li').first()
  await carte.waitFor()
  assert.equal(await carte.getAttribute('data-active'), null, 'aucune carte active au départ')
  const boite = await carte.boundingBox()
  // Un coin de la carte : ni le nom, ni le passage, ni les boutons.
  await p.mouse.click(boite.x + 3, boite.y + boite.height - 3)
  await carte.evaluate((el) => el.hasAttribute('data-active') || new Promise((r) => setTimeout(r, 400)))
  assert.notEqual(await carte.getAttribute('data-active'), null, 'la carte devient active : l’éditeur va au passage')
  await c.context().close()
  await p.context().close()
})

test('clic sur un passage commenté : le volet s’ouvre sur « Commentaires », la liste défile jusqu’au fil, qui est en surbrillance (20/11/2026)', async () => {
  const doc = docTest('fil-choisi')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  const N = 9
  for (let i = 1; i <= N; i++) {
    await p.keyboard.type(`Paragraphe numero${i} du texte.`)
    if (i < N) await p.keyboard.press('Enter')
  }
  // Un commentaire sur le mot « numeroN » de chaque paragraphe.
  for (let i = 1; i <= N; i++) {
    await p.evaluate((mot) => {
      const t = [...document.querySelectorAll('.bn-editor .bn-inline-content')]
        .flatMap((e) => [...e.childNodes])
        .find((n) => n.textContent.includes(mot))
      const cible = t.nodeType === 3 ? t : t.firstChild
      const d = cible.textContent.indexOf(mot)
      const r = document.createRange()
      r.setStart(cible, d)
      r.setEnd(cible, d + mot.length)
      const s = window.getSelection()
      s.removeAllRanges()
      s.addRange(r)
      document.dispatchEvent(new Event('selectionchange'))
    }, `numero${i}`)
    await attendre(700)
    await p.locator('.bn-formatting-toolbar button[aria-label="Ajouter un commentaire"]').click()
    await attendre(300)
    await p.keyboard.type(`Remarque ${i}, assez longue pour que la carte prenne de la place dans la liste des fils.`)
    await p.keyboard.press('Control+Enter')
    for (const t0 = Date.now(); Date.now() - t0 < 8000 && (await p.locator('.bn-thread-mark').count()) < i;)
      await attendre(150)
  }
  assert.equal(await p.locator('.bn-thread-mark').count(), N)
  const etat = () =>
    p.evaluate(() => {
      const liste = document.querySelector('.bn-threads-sidebar')
      const choisi = liste?.querySelector('.bn-thread.selected')
      const visible = (e) => {
        if (!e) return false
        const r = e.getBoundingClientRect()
        // Le conteneur qui défile : le premier ancêtre dont le contenu dépasse.
        let c = e.parentElement
        while (c && !(c.scrollHeight > c.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(c).overflowY)))
          c = c.parentElement
        const b = (c ?? document.documentElement).getBoundingClientRect()
        return r.top >= b.top - 1 && r.bottom <= b.bottom + 1
      }
      return {
        liste: Boolean(liste && liste.offsetParent),
        choisi: choisi?.innerText.match(/Remarque \d+/)?.[0] ?? null,
        visible: visible(choisi),
        fond: choisi ? getComputedStyle(choisi).backgroundColor : null,
        ordinaire: liste ? getComputedStyle(liste.querySelector('.bn-thread:not(.selected)')).backgroundColor : null,
      }
    })
  const cliquer = async (i) => {
    await p.locator('.bn-thread-mark', { hasText: `numero${i}` }).click()
    // On attend l'état voulu (volet ouvert, ce fil choisi et visible) plutôt qu'un délai fixe.
    for (const t0 = Date.now(); Date.now() - t0 < 8000; await attendre(200)) {
      const vu = await etat()
      if ((await voletOuvert()) && vu.choisi === `Remarque ${i}` && vu.visible) break
    }
    // La carte finit de s'agrandir et le défilement de se poser.
    await attendre(600)
    return { ...(await etat()), liste: await voletOuvert() }
  }
  const boutonVolet = p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' })
  // Ouvert ou fermé : ce que dit le bouton du volet (replié, son contenu reste dans la page).
  const voletOuvert = async () => (await boutonVolet.getAttribute('aria-expanded')) === 'true'
  const fermerLeVolet = async () => {
    if (await voletOuvert()) await boutonVolet.click()
    await attendre(400)
    assert.equal(await voletOuvert(), false, 'le volet est fermé')
  }
  const attendu = (i) => ({ liste: true, choisi: `Remarque ${i}`, visible: true })
  const constat = ({ liste, choisi, visible }) => ({ liste, choisi, visible })
  // Volet fermé : le clic l'ouvre sur « Commentaires », la liste défile jusqu'au dernier fil.
  await fermerLeVolet()
  const dernier = await cliquer(N)
  assert.deepEqual(constat(dernier), attendu(N))
  assert.notEqual(dernier.fond, dernier.ordinaire, 'la carte du fil choisi se distingue des autres')
  // Sa couleur : le fond clair de la couleur de l'interface, lue dans le thème de l'application.
  const fondVoulu = await p.evaluate(() => {
    const e = document.createElement('i')
    e.style.backgroundColor = 'var(--mantine-primary-color-light)'
    document.querySelector('.amend-fils').append(e)
    const c = getComputedStyle(e).backgroundColor
    e.remove()
    return c
  })
  assert.equal(dernier.fond, fondVoulu)
  // Un autre passage : la liste remonte jusqu'à son fil.
  assert.deepEqual(constat(await cliquer(1)), attendu(1))
  assert.deepEqual(constat(await cliquer(N)), attendu(N))
  // Volet refermé, le même passage cliqué de nouveau : il se rouvre sur le même fil.
  await fermerLeVolet()
  assert.deepEqual(constat(await cliquer(N)), attendu(N))
  if (process.env.CAPTURE) await p.screenshot({ path: `${process.env.CAPTURE}/fil-choisi.png` })
  await p.context().close()
})

test('clic sur une correction dans le texte : le volet s’ouvre sur « Corrections », la liste défile jusqu’à sa carte, qui est en surbrillance (22/11/2026)', async () => {
  const N = 14
  const { p, c } = await documentAvecSuggestions('correction-choisie', N)
  const cartes = p.locator('.amend-suggestions-liste > li')
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && (await cartes.count()) < N;) await attendre(200)
  assert.equal(await cartes.count(), N)
  const boutonVolet = p.getByRole('button', { name: 'Corrections, commentaires et Margo (IA)' })
  const voletOuvert = async () => (await boutonVolet.getAttribute('aria-expanded')) === 'true'
  const etat = () =>
    p.evaluate(() => {
      const liste = document.querySelector('.amend-suggestions-liste')
      const active = liste?.querySelector('[data-active]')
      const cartes = [...(liste?.children ?? [])]
      const visible = (e) => {
        if (!e) return false
        let d = e.parentElement
        while (d && !(d.scrollHeight > d.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(d).overflowY)))
          d = d.parentElement
        const b = (d ?? document.documentElement).getBoundingClientRect()
        const r = e.getBoundingClientRect()
        return r.top >= b.top - 1 && r.bottom <= b.bottom + 1
      }
      return {
        rang: active ? cartes.indexOf(active) : null,
        visible: visible(active),
        fond: active ? getComputedStyle(active).backgroundColor : null,
        ordinaire: cartes.find((x) => x !== active)
          ? getComputedStyle(cartes.find((x) => x !== active)).backgroundColor
          : null,
      }
    })
  // Les corrections de Carla sont les « x » ajoutés en fin de chaque ligne, dans l'ordre du texte.
  const marques = p.locator('.bn-editor ins .bn-suggestion-mark')
  const cliquer = async (i) => {
    await marques.nth(i).click()
    for (const t0 = Date.now(); Date.now() - t0 < 8000; await attendre(200)) {
      const vu = await etat()
      if ((await voletOuvert()) && vu.rang === i && vu.visible) break
    }
    await attendre(400)
    return { ...(await etat()), ouvert: await voletOuvert() }
  }
  const attendu = (i) => ({ ouvert: true, rang: i, visible: true })
  const constat = ({ ouvert, rang, visible }) => ({ ouvert, rang, visible })
  // Volet fermé, onglet « Commentaires » laissé ouvert avant : le clic rouvre le volet sur « Corrections ».
  await p.getByRole('tab', { name: /Commentaires/ }).click()
  if (await voletOuvert()) await boutonVolet.click()
  await attendre(400)
  assert.equal(await voletOuvert(), false)
  const derniere = await cliquer(N - 1)
  assert.deepEqual(constat(derniere), attendu(N - 1))
  assert.notEqual(derniere.fond, derniere.ordinaire, 'la carte choisie se distingue des autres')
  assert.equal(await p.getByRole('tab', { name: /Corrections/ }).getAttribute('aria-selected'), 'true')
  // Une autre correction, en haut du texte : la liste remonte jusqu'à sa carte.
  assert.deepEqual(constat(await cliquer(0)), attendu(0))
  // Une sélection étendue jusqu'à une correction (majuscule + clic) n'ouvre rien : le volet reste fermé.
  await boutonVolet.click()
  await attendre(400)
  assert.equal(await voletOuvert(), false)
  await p.locator('.bn-editor .bn-inline-content').first().click()
  await attendre(300)
  await marques.nth(3).click({ modifiers: ['Shift'] })
  await attendre(1200)
  assert.equal(await voletOuvert(), false, 'une sélection étendue n’ouvre pas le volet')
  if (process.env.CAPTURE) await p.screenshot({ path: `${process.env.CAPTURE}/correction-choisie.png` })
  await p.context().close()
  await c.context().close()
})

test('garde-fou réduit (24/11/2026) : un commentaire supprimé ne bloque rien ; libre à côté d’une correction ; refusé si elle serait déplacée ou rognée', async () => {
  const PHRASE = 'Il faisait nuit sur la ville endormie depuis longtemps.'
  const { p, c, fermer } = await relecture('garde-reduit', PHRASE)
  const ecran = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('.bn-editor .bn-block-content')]
        .map((b) => {
          const copie = b.cloneNode(true)
          copie.querySelectorAll('.ProseMirror-widget, .bn-collaboration-cursor__base').forEach((x) => x.remove())
          return copie.textContent
        })
        .join(' ¶ '),
    )
  const curseur = async (motif, apres) => {
    await p.evaluate(
      ([motif, apres]) => {
        const parcours = document.createTreeWalker(document.querySelector('.bn-editor'), NodeFilter.SHOW_TEXT)
        for (let n = parcours.nextNode(); n; n = parcours.nextNode()) {
          const i = n.data.indexOf(motif)
          if (i < 0) continue
          const plage = document.createRange()
          plage.setStart(n, apres ? i + motif.length : i)
          plage.collapse(true)
          getSelection().removeAllRanges()
          getSelection().addRange(plage)
          document.dispatchEvent(new Event('selectionchange'))
          return
        }
        throw new Error(`motif absent : ${motif}`)
      },
      [motif, apres],
    )
    await attendre(500)
  }
  const refus = p.getByText('toucherait une correction en attente')
  // 1. Un commentaire posé puis supprimé : on efface dans le mot et autour, sans refus.
  await p.getByText('endormie', { exact: false }).first().dblclick()
  await p.locator('.bn-formatting-toolbar button[aria-label="Ajouter un commentaire"]').click()
  await attendre(400)
  await p.keyboard.type('Pourquoi ?')
  await p.keyboard.press('Control+Enter')
  await p.locator('.bn-thread-mark').first().waitFor()
  await p.locator('.bn-thread-mark').first().click()
  await p.locator('.bn-threads-sidebar .bn-thread').first().waitFor()
  await p.locator('.bn-threads-sidebar .bn-thread .bn-editor').first().hover()
  await p.locator('.bn-threads-sidebar [data-test="plusd\'actions"]').first().click()
  await p.getByRole('menuitem', { name: 'Supprimer le commentaire' }).click()
  await p.locator('.bn-threads-sidebar .bn-thread').first().waitFor({ state: 'detached' })
  await attendre(1500)
  await curseur('endorm', true)
  await p.keyboard.press('Backspace')
  await curseur('ville', true)
  await p.keyboard.press('Backspace')
  await attendreTexte(c, 'Il faisait nuit sur la vill endorie depuis longtemps.')
  assert.equal(await refus.count(), 0, 'aucun refus près d’un commentaire supprimé')
  // 2. Carla propose « très » devant « longtemps » ; à côté, l'éditrice écrit et efface librement.
  await c.click('.bn-inline-content')
  await curseurDe(c, 'longtemps')
  await c.keyboard.type('très ')
  await attendrePanneau(p, /Carla ajoute «\s?très\s?»/)
  await curseur('depuis', true)
  await p.keyboard.press('Backspace')
  await curseur('longtemp', true)
  await p.keyboard.press('Backspace')
  await attendre(800)
  assert.equal(await ecran(), 'Il faisait nuit sur la vill endorie depui très longtems.')
  assert.equal(await refus.count(), 0, 'aucun refus dans les mots voisins d’une correction')
  // 3. Entrée avant la correction (elle passerait dans un nouveau paragraphe) : refusée, et dite.
  await curseur('nuit', true)
  await p.keyboard.press('Enter')
  await refus.waitFor()
  assert.equal(await ecran(), 'Il faisait nuit sur la vill endorie depui très longtems.')
  // 4. Entrée après la correction : libre.
  await p.keyboard.press('End')
  await attendre(300)
  await p.keyboard.press('Enter')
  await p.keyboard.type('Suite.')
  await attendre(800)
  assert.equal(await ecran(), 'Il faisait nuit sur la vill endorie depui très longtems. ¶ Suite.')
  await attendrePanneau(p, /Carla ajoute «\s?très\s?»/)
  assert.equal(await p.locator('section[aria-label] li').count(), 1, 'la correction de Carla est intacte')
  await fermer()
})

/** Pose le curseur d'une page juste devant un mot. */
async function curseurDe(page, motif) {
  await page.evaluate((motif) => {
    const parcours = document.createTreeWalker(document.querySelector('.bn-editor'), NodeFilter.SHOW_TEXT)
    for (let n = parcours.nextNode(); n; n = parcours.nextNode()) {
      const i = n.data.indexOf(motif)
      if (i < 0) continue
      const plage = document.createRange()
      plage.setStart(n, i)
      plage.collapse(true)
      getSelection().removeAllRanges()
      getSelection().addRange(plage)
      document.dispatchEvent(new Event('selectionchange'))
      return
    }
    throw new Error(`motif absent : ${motif}`)
  }, motif)
  await attendre(500)
}

test('Corriger : une touche maintenue sur un geste refusé ne donne qu’un message (audit complet du 04/12/2026)', async () => {
  const p = await ouvrir('Paule', docTest('touche-maintenue'))
  await p.click('.bn-editor')
  await p.keyboard.type('Premier paragraphe.')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Second.')
  await choisirMode(p, 'Corriger')
  await p.locator('.bn-editor .bn-inline-content').nth(1).click()
  await p.keyboard.press('Home')
  await attendre(300)
  // La répétition du clavier : quinze « touche enfoncée » en une demi-seconde.
  for (let i = 0; i < 15; i++) {
    await p.keyboard.down('Backspace')
    await attendre(33)
  }
  await p.keyboard.up('Backspace')
  await p.getByText('ne peut pas franchir la fin d’un paragraphe').first().waitFor()
  await attendre(400)
  assert.equal(await p.getByText('ne peut pas franchir la fin d’un paragraphe').count(), 1, 'un seul message')
  assert.equal(await p.locator('.bn-editor .bn-inline-content').count(), 2, 'les deux paragraphes sont restés')
  await p.context().close()
})

// 03/12/2026 : une saisie composée (touche morte « ^ » puis « o », dictée, clavier d'un téléphone)
// ne passe ni par les touches ni par la frappe ordinaire : en Corriger, sur une sélection à cheval,
// elle supprimait les paragraphes sélectionnés, lignes vides comprises.
test(
  'Corriger : une saisie composée sur une sélection à cheval est refusée et dite ; rien n’est proposé à la suppression',
  { skip: NAVIGATEUR !== 'chromium' && 'la composition se simule par CDP, propre à Chromium' },
  async () => {
    const doc = docTest('composee')
    const p = await ouvrir('Paule', doc)
    await p.click('.bn-editor')
    await p.keyboard.type('Premier paragraphe.')
    await p.keyboard.press('Enter')
    await p.keyboard.type('Second paragraphe.')
    await p.keyboard.press('Enter')
    await p.keyboard.press('Enter')
    await p.keyboard.type('Dernier paragraphe.')
    await choisirMode(p, 'Corriger')
    for (const lignes of [1, 3]) {
      await p.locator('.bn-editor').getByText('Premier paragraphe.').click()
      await attendre(400)
      await p.keyboard.press('End')
      for (let i = 0; i < lignes; i++) await p.keyboard.press('Shift+ArrowDown')
      await p.keyboard.press('Shift+End')
      await attendre(300)
      const cdp = await p.context().newCDPSession(p)
      await cdp.send('Input.imeSetComposition', { text: '^', selectionStart: 1, selectionEnd: 1 })
      await attendre(200)
      await cdp.send('Input.imeSetComposition', { text: 'ô', selectionStart: 1, selectionEnd: 1 })
      await attendre(200)
      await cdp.send('Input.insertText', { text: 'ô' })
      await p.getByText('ne peut pas franchir la fin d’un paragraphe').first().waitFor()
      await attendre(1500)
      assert.equal(
        await p.locator('.bn-editor del, .bn-editor .bn-suggestion-node').count(),
        0,
        `${lignes} : rien de supprimé`,
      )
      assert.match(
        await texte(p),
        /Premier paragraphe\.\s*Second paragraphe\.\s*Dernier paragraphe\./,
        `${lignes} : le texte est intact`,
      )
    }
    // Le refus ne bloque pas la suite : une proposition ordinaire passe.
    await p.locator('.bn-editor').getByText('Second paragraphe.').click()
    await p.keyboard.press('End')
    await attendre(300)
    await p.keyboard.type(' Ajout')
    await attendrePanneau(p, /Paule ajoute «\s?Ajout\s?»/)
    // Ni l'annulation : défaire sa propre coupure de paragraphe est une fusion, et elle passe.
    await p.keyboard.press('Enter')
    await attendre(800)
    assert.equal(await p.locator('.bn-editor .bn-block-outer').count(), 5)
    await p.keyboard.press('Control+z')
    await attendre(800)
    assert.equal(await p.locator('.bn-editor .bn-block-outer').count(), 4, 'Ctrl+Z défait la coupure')
    await p.context().close()
  },
)

// 04/12/2026 : en Corriger, pas de poignée de bloc (son « Supprimer » proposait la suppression d'un bloc
// entier, qui ne se refuse pas à l'unité sans l'appliquer) ; en Éditer, elle est là, avec « Supprimer ».
test('Corriger : pas de poignée de bloc ; en Éditer, elle propose « Supprimer »', async () => {
  const { p, c, fermer } = await relecture('poignee')
  await c.locator('.bn-editor .bn-block-outer').first().hover()
  await attendre(600)
  assert.equal(await c.locator('.bn-side-menu').count(), 0)
  await p.locator('.bn-editor .bn-block-outer').first().hover()
  await attendre(300)
  await p.locator('.bn-side-menu [draggable="true"]').click()
  await p.getByRole('menuitem', { name: 'Supprimer' }).waitFor()
  await fermer()
})

// 04/12/2026 (essai docs/v2-tests/essai-zone-2026-12-04.md) : le garde-fou ne refuse plus que ce qui
// touche vraiment une correction. Le signe qui suit un ajout et les bords d'une suppression sont libres.
test('Éditer : un signe après un ajout proposé et aux bords d’une suppression proposée, la frappe va dans le texte ; dedans, refusée', async () => {
  /** Pose le curseur après le n-ième signe visible du paragraphe (sans les étiquettes des curseurs). */
  const poser = async (page, n) => {
    await page.evaluate((n) => {
      const ligne = document.querySelector('.bn-editor .bn-inline-content')
      const textes = document.createTreeWalker(ligne, NodeFilter.SHOW_TEXT, {
        acceptNode: (t) =>
          t.parentElement.closest('[class*="cursor"], [class*="caret"]')
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT,
      })
      let reste = n
      let dernier = null
      for (let t = textes.nextNode(); t; t = textes.nextNode()) {
        dernier = t
        if (reste <= t.textContent.length) break
        reste -= t.textContent.length
      }
      const plage = document.createRange()
      plage.setStart(dernier, Math.min(reste, dernier.textContent.length))
      plage.collapse(true)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(plage)
      document.dispatchEvent(new Event('selectionchange'))
    }, n)
    await attendre(500)
  }
  // Un ajout en tête : « Hier » et son espace (signes 0 à 5 de « Hier Il faisait nuit noire. »).
  const { doc, p, c, fermer } = await relecture('zone', 'Il faisait nuit noire.')
  const l = await ouvrir('Lucie', doc, { role: 'lecteur' })
  await c.click('.bn-inline-content')
  await c.keyboard.press('Home')
  await attendre(300)
  await c.keyboard.type('Hier ')
  await attendrePanneau(p, /Carla ajoute «\s?Hier\s?»/)
  await p.click('.bn-inline-content')
  // Un signe après la fin de l'ajout (après le « I ») : dans le texte.
  await poser(p, 6)
  await p.keyboard.type('Q')
  await attendreTexte(l, 'IQl faisait nuit noire.')
  // À la fin de l'ajout : refusé.
  await poser(p, 5)
  await p.keyboard.type('Z')
  await p.getByText('toucherait une correction en attente').first().waitFor()
  await attendre(800)
  await attendreTexte(l, 'IQl faisait nuit noire.')
  await l.context().close()
  await fermer()

  // Une suppression : « nuit » (signes 11 à 15 de « Il faisait nuit noire. »).
  const s = await relecture('zone-suppression', 'Il faisait nuit noire.')
  const l2 = await ouvrir('Lucie', s.doc, { role: 'lecteur' })
  await s.c.click('.bn-inline-content')
  await poser(s.c, 11)
  for (let i = 0; i < 4; i++) {
    await s.c.keyboard.press('Shift+ArrowRight')
    await attendre(120)
  }
  await attendre(300)
  await s.c.keyboard.press('Delete')
  await attendrePanneau(s.p, /Carla supprime «\s?nuit\s?»/)
  await s.p.click('.bn-inline-content')
  // Bord droit, puis bord gauche : dans le texte, la suppression intacte.
  await poser(s.p, 15)
  await s.p.keyboard.type('D')
  await attendreTexte(l2, 'Il faisait nuitD noire.')
  await poser(s.p, 11)
  await s.p.keyboard.type('G')
  await attendreTexte(l2, 'Il faisait GnuitD noire.')
  await attendrePanneau(s.p, /Carla supprime «\s?nuit\s?»/)
  // Dedans : refusé.
  await poser(s.p, 14)
  await s.p.keyboard.type('X')
  await s.p.getByText('toucherait une correction en attente').first().waitFor()
  await attendre(800)
  await attendreTexte(l2, 'Il faisait GnuitD noire.')
  assert.equal(await s.p.locator('section[aria-label] li').count(), 1, 'une seule suppression, non coupée')
  await l2.context().close()
  await s.fermer()
})

// Le défaut lui-même (BlockNote, « reading 'userIds' ») ne se reproduit que sur un document réel
// très corrigé (veille, 04/12/2026) : ce test garde l'ouverture saine quand le texte tarde.
test('ouverture : le texte principal en retard, l’éditeur montre les mêmes corrections que sans retard', async () => {
  const { doc, p, c } = await relecture('ordre')
  await c.click('.bn-inline-content')
  await c.keyboard.press('End')
  await c.keyboard.type(' Ajout.')
  await c.keyboard.press('Enter')
  await c.keyboard.type('Paragraphe proposé.')
  await attendrePanneau(p, /Ajout/)
  await c.context().close()
  await attendre(3500) // le temps que le serveur enregistre les deux branches
  const stockage = await p.context().storageState()
  // Un onglet de plus pour Paule, où tout ce que le serveur envoie du texte principal est retardé.
  const ctx = await nav.newContext({ locale: 'fr-FR', storageState: stockage })
  await ctx.addInitScript(() => {
    const Natif = window.WebSocket
    window.WebSocket = class extends Natif {
      constructor(...x) {
        super(...x)
        if (String(x[0]).includes('branch=suggestions')) return
        let rappel = null
        Object.defineProperty(this, 'onmessage', {
          set(f) {
            rappel = f
          },
          get: () => rappel,
        })
        super.addEventListener('message', (e) => setTimeout(() => rappel?.call(this, e), 1500))
      }
    }
  })
  const page = await ctx.newPage()
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text().slice(0, 200)))
  const debut = Date.now()
  await page.goto(`${pile.url}/#${doc}`)
  await page.locator('.bn-editor').getByText('Il faisait nuit sur la ville.').waitFor({ timeout: 15000 })
  // Le retard est effectif, et les suggestions (qui portent aussi le texte) ont attendu le texte.
  assert.ok(Date.now() - debut >= 1500, 'le texte ne paraît pas avant la branche principale')
  await attendre(2000)
  assert.deepEqual(erreurs, [])
  // Les passages montrés comme des corrections : les mêmes que dans l'onglet ouvert sans retard.
  const corrections = (x) =>
    x.evaluate(() => [...document.querySelectorAll('.bn-editor ins, .bn-editor del')].map((e) => e.textContent))
  assert.deepEqual(await corrections(page), await corrections(p))
  await ctx.close()
  await p.context().close()
})

test('Éditer : un paragraphe créé juste avant ou juste après un paragraphe proposé est refusé, avec le message ; plus loin, libre', async () => {
  const doc = docTest('bloc-propose')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Premier.')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Troisième.')
  const c = await ouvrir('Carla', doc, { role: 'correcteur' })
  await c.locator('.bn-editor').getByText('Troisième.').waitFor()
  await c.locator('.bn-editor').getByText('Premier.').click()
  // ProseMirror relit la sélection un instant après le clic (CI du 09/12/2026 : sans attente, la
  // proposition partait à la fin du texte).
  await attendre(400)
  await c.keyboard.press('End')
  await c.keyboard.press('Enter')
  await c.keyboard.type('Proposé.')
  // Le paragraphe arrive d'abord comme texte, puis comme correction : on attend la correction.
  await p.locator('.bn-editor ins', { hasText: 'Proposé.' }).first().waitFor()
  assert.match(
    (await c.evaluate(() => document.querySelectorAll('.bn-editor .bn-inline-content')[1]?.textContent)) ?? '',
    /^Proposé\./,
  )
  await attendre(1000)
  const paragraphes = () =>
    p.evaluate(() => [...document.querySelectorAll('.bn-editor .bn-inline-content')].map((e) => e.textContent))
  const message = p.getByText('acceptez-la ou refusez-la', { exact: false })
  // Juste avant le paragraphe proposé : refusé, et dit.
  await p.locator('.bn-editor').getByText('Premier.').click()
  await p.keyboard.press('End')
  await attendre(400)
  // Le curseur doit être au bout de « Premier. » (diagnostic de la CI, 09/12/2026).
  const curseur = await p.evaluate(() => {
    const s = window.getSelection()
    return `${s.anchorNode?.textContent ?? ''}@${s.anchorOffset}`
  })
  await p.keyboard.press('Enter')
  await message
    .first()
    .waitFor({ timeout: 5000 })
    .catch(async (e) => {
      throw new Error(`${e.message} ; curseur : ${curseur} ; paragraphes : ${JSON.stringify(await paragraphes())}`)
    })
  assert.equal((await paragraphes()).length, 3)
  await attendre(1200) // le message n'est redit qu'une fois par seconde
  // Juste après lui : refusé.
  await p.locator('.bn-editor').getByText('Troisième.').click()
  await p.keyboard.press('Home')
  await attendre(400)
  await p.keyboard.press('Enter')
  await attendre(600)
  assert.equal((await paragraphes()).length, 3)
  // Plus loin : libre, et dans le texte principal (Carla, correctrice, le voit sans marque).
  await p.keyboard.press('End')
  await attendre(400)
  await p.keyboard.press('Enter')
  await p.keyboard.type('Neuf.')
  await c.locator('.bn-editor').getByText('Neuf.').waitFor()
  const fin = await paragraphes() // le deuxième porte l'étiquette du curseur de Carla
  assert.equal(fin.length, 4)
  assert.deepEqual([fin[0], fin[2], fin[3]], ['Premier.', 'Troisième.', 'Neuf.'])
  assert.equal(
    await c.evaluate(() =>
      [...document.querySelectorAll('.bn-editor ins')].some((e) => e.textContent.includes('Neuf')),
    ),
    false,
  )
  // Le paragraphe d'avant ne devient pas un titre : recréé contre l'ajout, il sortirait du texte principal.
  await attendre(1200)
  await p.locator('.bn-editor').getByText('Premier.').click()
  await p.keyboard.press('Home')
  await attendre(400)
  await p.keyboard.type('# ', { delay: 80 })
  await attendre(600)
  assert.equal(await p.locator('.bn-editor [data-content-type="heading"]').count(), 0)
  await p.context().close()
  await c.context().close()
})

/** Colle `texte` sur le passage `mot` du paragraphe `rang` (un collage du navigateur, sans le presse-papiers). */
async function collerSur(page, rang, mot, texte) {
  await page.evaluate(
    ([rang, mot]) => {
      const el = document.querySelectorAll('.bn-editor .bn-inline-content')[rang]
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const i = n.data.indexOf(mot)
        if (i < 0) continue
        const r = document.createRange()
        r.setStart(n, i)
        r.setEnd(n, i + mot.length)
        getSelection().removeAllRanges()
        getSelection().addRange(r)
        document.dispatchEvent(new Event('selectionchange'))
        return
      }
    },
    [rang, mot],
  )
  await attendre(400)
  // Un événement de collage qui porte ses données : Firefox ignore celles qu'on donne au constructeur de
  // `ClipboardEvent` ; ProseMirror ne lit que `clipboardData`.
  await page.evaluate((texte) => {
    const dt = new DataTransfer()
    dt.setData('text/plain', texte)
    const e = new Event('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(e, 'clipboardData', { value: dt })
    document.querySelector('.bn-editor [contenteditable=true], .bn-editor[contenteditable=true]').dispatchEvent(e)
  }, texte)
  await attendre(1200)
}
const lienDe = (page, rang) =>
  page.evaluate(
    (rang) => document.querySelectorAll('.bn-editor .bn-inline-content')[rang]?.querySelector('a')?.href ?? null,
    rang,
  )

/**
 * Pose dans les suggestions du document un lien sur chaque passage `mot`, comme une mise en forme proposée
 * (attribuée à Margo) : depuis le 18/12/2026, le mode Corriger n'en crée plus, mais des documents en ont.
 */
async function poserLiensProposes(doc, mot, adresse) {
  const Y = await import('@y/y')
  const { ynodeToPmnode, pmnodeToDelta } = await import('@y/prosemirror')
  const { blockNoteTransformer } = await import('@blocknote/core/y')
  const { Transform } = await import('prosemirror-transform')
  const delta = await import('lib0/delta')
  const { clientCollaboration } = await import('../../adaptateurs/yhub/client.js')
  const { editeurSansVue } = await import('../../adaptateurs/blocknote/serveur.js')
  const interne = clientCollaboration({ url: `${pile.collab}/collaboration`, jeton: JETON })
  const schema = editeurSansVue().pmSchema
  const etatSuggestions = await interne.lireSuggestions(doc)
  const d = new Y.Doc({ isSuggestionDoc: true })
  if (etatSuggestions?.length) Y.applyUpdate(d, etatSuggestions)
  Y.applyUpdate(d, await interne.lireTexte(doc))
  const avant = Y.encodeStateVector(d)
  const fragment = d.get('doc')
  const ancien = ynodeToPmnode(fragment, schema, { transformer: blockNoteTransformer })
  const tr = new Transform(ancien)
  ancien.descendants((n, pos) => {
    const i = n.isText ? n.text.indexOf(mot) : -1
    if (i >= 0) tr.addMark(pos + i, pos + i + mot.length, schema.marks.link.create({ href: adresse }))
  })
  const diff = delta.diff(
    pmnodeToDelta(ancien, { transformer: blockNoteTransformer }),
    pmnodeToDelta(tr.doc, { transformer: blockNoteTransformer }),
  )
  d.transact(() => fragment.applyDelta(diff))
  await interne.ecrireSuggestions(doc, Y.encodeStateAsUpdate(d, avant))
  d.destroy()
}

test('mise en forme proposée (17/12/2026) : un lien proposé sur un mot a sa carte ; accepté, il reste ; refusé, il part', async () => {
  const adresse = 'https://exemple.fr/'
  const { doc, p, c, fermer } = await relecture('forme', 'Premier mot ici.')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Second mot ici.')
  await attendreTexte(c, 'Premier mot ici.\nSecond mot ici.')
  await attendre(2000)
  // Un lien proposé sur « mot » dans chaque paragraphe : le texte ne change pas.
  await poserLiensProposes(doc, 'mot', adresse)
  await attendrePanneau(p, /Mise en forme modifiée \(lien\)\s?:\s?«\s?mot\s?».*Mise en forme modifiée/s)
  assert.equal(await p.locator('section[aria-label] li').count(), 2, 'une carte par lien proposé')
  assert.equal(await texte(p), 'Premier mot ici.\nSecond mot ici.', 'le texte ne change pas')
  // La première acceptée, la seconde refusée.
  await p
    .getByRole('button', { name: /^Accepter\s*:/ })
    .first()
    .click()
  for (const t0 = Date.now(); Date.now() - t0 < 10000 && (await p.locator('section[aria-label] li').count()) !== 1;)
    await attendre(200)
  await p
    .getByRole('button', { name: /^Refuser\s*:/ })
    .first()
    .click()
  await attendrePanneau(p, /Aucune correction/)
  for (const page of [p, c]) {
    await page.reload()
    await page.waitForSelector('.bn-editor')
    await attendreTexte(page, 'Premier mot ici.\nSecond mot ici.')
    for (const t0 = Date.now(); Date.now() - t0 < 10000 && (await lienDe(page, 0)) !== adresse;) await attendre(200)
    assert.equal(await lienDe(page, 0), adresse, 'le lien accepté est dans le texte')
    assert.equal(await lienDe(page, 1), null, 'le lien refusé est parti')
  }
  await attendrePanneau(p, /Aucune correction/)
  await fermer()
})

test('Corriger (18/12/2026) : une adresse collée sur un mot ne devient pas un lien proposé ; le refus est dit', async () => {
  const { p, c, fermer } = await relecture('forme-collee', 'Premier mot ici.')
  await collerSur(c, 0, 'mot', 'https://exemple.fr/')
  await c.getByText('La mise en forme n’est pas proposée', { exact: false }).first().waitFor()
  assert.equal(await lienDe(c, 0), null, 'pas de lien chez le correcteur')
  await attendre(1500)
  assert.equal(await lienDe(p, 0), null, 'pas de lien chez l’éditrice')
  assert.doesNotMatch(await panneau(p), /Mise en forme modifiée/)
  await fermer()
})

test('lien automatique (18/12/2026) : ni en Corriger sur une adresse déjà dans le texte, ni chez l’éditrice qui reçoit la frappe ; la frappe passe', async () => {
  const { p, c, fermer } = await relecture('forme-auto', 'Voir https://exemple.fr/page')
  await c.locator('.bn-editor .bn-inline-content').first().click()
  await c.keyboard.press('End')
  await c.keyboard.type(' suite')
  await attendrePanneau(p, /Carla ajoute «\s?suite\s?»/)
  assert.doesNotMatch(await panneau(p), /Mise en forme modifiée/)
  assert.equal(await lienDe(p, 0), null, 'l’adresse reste du texte')
  await fermer()
})

test('lien automatique (18/12/2026) : en Éditer, sa propre frappe garde son lien automatique', async () => {
  const doc = docTest('lien-auto-editer')
  const p = await ouvrir('Paule', doc)
  await p.click('.bn-editor')
  await p.keyboard.type('Voir https://exemple.fr/page ')
  for (const t0 = Date.now(); Date.now() - t0 < 5000 && !(await lienDe(p, 0));) await attendre(200)
  assert.equal(await lienDe(p, 0), 'https://exemple.fr/page')
  assert.doesNotMatch(await panneau(p), /Mise en forme modifiée/)
  await p.context().close()
})
