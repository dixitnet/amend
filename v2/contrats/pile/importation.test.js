// Pile complète : « Importer » du menu « Nouveau » (Sylvain, 18/12/2026). Un
// Word, un Markdown, un texte deviennent un document du même nom, sans
// extension, ouvert aussitôt ; le serveur n'écrit jamais par-dessus un texte et
// n'admet que les images du document.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { preparerServices, construireClient, demarrerPile } from '../../exploitation/dev/pile.mjs'
import { lancerNavigateur, ouvrir as ouvrirSur, boutonNouveau } from './outils.mjs'

const WORD = readFileSync(new URL('../../tests/donnees/import/essai.docx', import.meta.url))

let pile, nav
before(async () => {
  preparerServices()
  construireClient()
  pile = await demarrerPile({ port: 4392, portCollab: 4492 })
  nav = await lancerNavigateur()
})
after(async () => {
  await nav?.close()
  await pile?.arreter()
})

/** Importe un fichier par le menu « Nouveau », comme une personne ; rend l'identifiant du document ouvert. */
async function importer(p, fichier) {
  const avant = p.url()
  await boutonNouveau(p).click()
  const choix = p.waitForEvent('filechooser')
  await p.getByRole('menuitem', { name: 'Importer' }).click()
  await (await choix).setFiles(fichier)
  await p.waitForFunction((a) => location.href !== a, avant, { timeout: 30000 })
  await p.waitForSelector('.bn-editor')
  return decodeURIComponent(new URL(p.url()).hash.slice(1))
}

const titreDe = async (p, id) =>
  (await p.evaluate(() => fetch('/api/documents').then((r) => r.json()))).documents.find((d) => d.id === id)?.titre

test('Importer, dans le menu « Nouveau », juste après « Nouveau document »', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Iris', `t5-import-menu-${Date.now().toString(36)}`)
  await boutonNouveau(p).click()
  await p.getByRole('menuitem', { name: 'Importer' }).waitFor()
  assert.deepEqual(await p.getByRole('menuitem').allInnerTexts(), [
    'Nouveau document',
    'Importer',
    'Nouvelle note',
    'Nouveau dossier',
    'Nouvelle équipe',
  ])
  await p.context().close()
})

test('un Word : titre sans extension, titres, notes de bas de page, image reprise dans le document', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Iris', `t5-import-word-${Date.now().toString(36)}`)
  const id = await importer(p, {
    name: 'Mon roman.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: WORD,
  })
  assert.equal(await titreDe(p, id), 'Mon roman')
  const editeur = p.locator('.bn-editor')
  await editeur.getByText('Premier chapitre').waitFor()
  assert.equal(await editeur.locator('[data-content-type="heading"]').count(), 2)
  assert.equal(await editeur.locator('sup[data-amend-note]').count(), 2, 'les deux notes du Word')
  const image = editeur.locator(`img[src^="/api/documents/${encodeURIComponent(id)}/images/"]`)
  await image.waitFor()
  await p.waitForFunction((el) => el.complete && el.naturalWidth > 0, await image.elementHandle())
  // La typographie du document : « bonjour » suivi de l'espace fine et du point d'exclamation.
  assert.match(await editeur.innerText(), /“bonjour”\u202F!/)
  await p.context().close()
})

test('un Word : ses styles Titre, Sous-titre et Légende deviennent les blocs du même nom', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Iris', `t5-import-titres-${Date.now().toString(36)}`)
  await importer(p, {
    name: 'Le grand livre.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: readFileSync(new URL('../../tests/donnees/import/titres.docx', import.meta.url)),
  })
  const editeur = p.locator('.bn-editor')
  await editeur.getByText('Le grand livre').waitFor()
  for (const type of ['titre', 'sousTitre', 'legende'])
    assert.equal(await editeur.locator(`[data-content-type="${type}"]`).count(), 1, type)
  await p.context().close()
})

test('un Markdown et un texte : en blocs, typographiés ; une image d’ailleurs n’entre pas', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Iris', `t5-import-md-${Date.now().toString(36)}`)
  const md = '# Titre\n\nUn **mot** : voilà.\n\n![loin](https://exemple.invalid/x.png)\n'
  const id = await importer(p, { name: 'notes.md', mimeType: 'text/markdown', buffer: Buffer.from(md) })
  assert.equal(await titreDe(p, id), 'notes')
  const editeur = p.locator('.bn-editor')
  await editeur.getByText('Titre', { exact: true }).waitFor()
  assert.equal(await editeur.locator('strong, [data-style-type="bold"]').first().innerText(), 'mot')
  assert.match(await editeur.innerText(), /mot\u00A0: voilà/)
  assert.equal(await editeur.locator('img').count(), 0, 'l’image d’ailleurs est laissée de côté')
  await p.getByText('1 image n’a pas pu être reprise', { exact: false }).waitFor()

  const id2 = await importer(p, {
    name: 'brut.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Première ligne\n\nSeconde ligne\n'),
  })
  assert.equal(await titreDe(p, id2), 'brut')
  await p.locator('.bn-editor').getByText('Seconde ligne').waitFor()
  assert.equal(await p.locator('.bn-editor [data-content-type="paragraph"]').count(), 2)
  await p.context().close()
})

test('le contenu importé : jamais par-dessus un texte', async () => {
  const p = await ouvrirSur(nav, pile.url, 'Iris', `t5-import-garde-${Date.now().toString(36)}`)
  // Le contenu d'un import est écrit avant la réponse du serveur : le document a déjà un texte.
  const id = await importer(p, { name: 'garde.txt', mimeType: 'text/plain', buffer: Buffer.from('Le texte\n') })
  const r = await p.evaluate(async (doc) => {
    const reponse = await fetch(`/api/documents/${encodeURIComponent(doc)}/contenu`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ blocs: [{ type: 'paragraph', content: [{ type: 'text', text: 'Écrasé', styles: {} }] }] }),
    })
    return { statut: reponse.status, code: (await reponse.json()).code }
  }, id)
  assert.deepEqual(r, { statut: 409, code: 'document-non-vide' })
  await p.locator('.bn-editor').getByText('Le texte').waitFor()
  assert.equal(await p.locator('.bn-editor').getByText('Écrasé').count(), 0)
  await p.context().close()
})

test('un Word relu ailleurs : ce que l’import ne reprend pas est dit avant ; renoncer ne crée rien (30/12/2026)', async () => {
  const { default: JSZip } = await import('jszip')
  const zip = await JSZip.loadAsync(WORD)
  const xml = await zip.file('word/document.xml').async('string')
  const suivi =
    '<w:p><w:ins w:id="901" w:author="A"><w:r><w:t>Phrase ajoutée.</w:t></w:r></w:ins>' +
    '<w:del w:id="902" w:author="A"><w:r><w:delText>Phrase retirée.</w:delText></w:r></w:del></w:p>'
  zip.file('word/document.xml', xml.replace('<w:body>', `<w:body>${suivi}`))
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
  zip.file('word/comments.xml', `<w:comments ${W}><w:comment w:id="1"/><w:comment w:id="2"/></w:comments>`)
  const fichier = {
    name: 'Relu.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: await zip.generateAsync({ type: 'nodebuffer' }),
  }
  const p = await ouvrirSur(nav, pile.url, 'Iris', `t5-import-suivi-${Date.now().toString(36)}`)
  const avant = p.url()
  const deposer = async () => {
    await boutonNouveau(p).click()
    const choix = p.waitForEvent('filechooser')
    await p.getByRole('menuitem', { name: 'Importer' }).click()
    await (await choix).setFiles(fichier)
    const fenetre = p.getByRole('dialog', { name: 'Ce que l’import ne reprend pas' })
    await fenetre.waitFor()
    return fenetre
  }
  const nombre = () => p.evaluate(async () => (await (await fetch('/api/documents')).json()).documents.length)
  const total = await nombre()
  const fenetre = await deposer()
  assert.match(await fenetre.innerText(), /1 ajout et 1 suppression.*2 commentaires ne seront pas importés/s)
  await fenetre.getByRole('button', { name: 'Annuler' }).click()
  await fenetre.waitFor({ state: 'hidden' })
  assert.equal(p.url(), avant)
  assert.equal(await nombre(), total, 'rien de créé')
  await (await deposer()).getByRole('button', { name: 'Importer quand même' }).click()
  await p.waitForFunction((a) => location.href !== a, avant, { timeout: 30000 })
  await p.locator('.bn-editor').getByText('Phrase ajoutée.').waitFor()
  assert.doesNotMatch(await p.locator('.bn-editor').innerText(), /retirée/)
  await p.context().close()
})
