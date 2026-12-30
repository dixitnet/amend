// L'import d'un fichier en document (18/12/2026) : les règles du domaine, la
// conversion d'un Word (adaptateur Word, sur un vrai .docx fait par pandoc :
// titres, gras, italique, liste, image, deux notes de bas de page), la lecture
// en blocs (adaptateur BlockNote, avec jsdom pour DOM) et le nettoyage du serveur.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import {
  formatImport,
  titreImporte,
  texteDuFichier,
  paragraphesDuTexte,
  imageDuDocument,
  ESPACE_FINE,
  ESPACE_INSECABLE,
} from '../../domaine/index.js'

const WORD = new URL('../donnees/import/essai.docx', import.meta.url)
let avant
before(() => {
  avant = { window: globalThis.window, document: globalThis.document, DOMParser: globalThis.DOMParser }
  const fenetre = new JSDOM('').window
  globalThis.window = fenetre
  globalThis.document = fenetre.document
  globalThis.DOMParser = fenetre.DOMParser
})
after(() => {
  for (const [k, v] of Object.entries(avant))
    if (v === undefined) delete globalThis[k]
    else globalThis[k] = v
})

test('format et titre : d’après le nom du fichier, sans son extension', () => {
  assert.equal(formatImport('Roman.docx'), 'word')
  assert.equal(formatImport('notes.MD'), 'markdown')
  assert.equal(formatImport('lisez.markdown'), 'markdown')
  assert.equal(formatImport('brut.txt'), 'texte')
  assert.equal(formatImport('ancien.doc'), null)
  assert.equal(formatImport('.docx'), null, 'un nom fait de la seule extension')
  assert.equal(formatImport('sans-extension'), null)
  assert.equal(titreImporte('Mon  roman, v2.docx'), 'Mon roman, v2')
  assert.equal(titreImporte('Chapitre 1.final.md'), 'Chapitre 1.final', 'seule la dernière extension part')
  assert.equal(titreImporte('Cafe\u0301.txt'), 'Café', 'en NFC')
})

test('texte d’un fichier : UTF-8 sans BOM, sinon Windows-1252 ; une ligne non vide, un paragraphe', () => {
  const utf8 = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('Été\r\n\r\nSuite  \n')])
  assert.equal(texteDuFichier(utf8), 'Été\n\nSuite  \n')
  assert.equal(texteDuFichier(new Uint8Array([0x45, 0x74, 0xe9, 0x20, 0x93, 0x6f, 0x6b, 0x94])), 'Eté “ok”')
  const utf16 = new Uint8Array([0xff, 0xfe, 0xc9, 0, 0x74, 0, 0xe9, 0])
  assert.equal(texteDuFichier(utf16), 'Été', 'UTF-16 avec sa marque')
  assert.deepEqual(paragraphesDuTexte('Un\n\n  \nDeux  \nTrois'), ['Un', 'Deux', 'Trois'])
})

test('image admise : une image gardée pour ce document, rien d’autre', () => {
  const nom = `${'a'.repeat(32)}.png`
  assert.ok(imageDuDocument(`/api/documents/d1/images/${nom}`, 'd1'))
  assert.ok(!imageDuDocument(`/api/documents/d2/images/${nom}`, 'd1'), 'celle d’un autre document')
  assert.ok(!imageDuDocument('https://exemple.fr/x.png', 'd1'))
  assert.ok(!imageDuDocument('data:image/png;base64,AAAA', 'd1'))
  assert.ok(!imageDuDocument(`/api/documents/d1/images/../${nom}`, 'd1'))
})

test('Word : titres, styles, liste, image, et les notes de bas de page deviennent des notes', async () => {
  const { htmlDuWord } = await import('../../adaptateurs/word/index.js')
  const { blocsImportes, imagesDesBlocs } = await import('../../adaptateurs/blocknote/import.js')
  const octets = readFileSync(WORD)
  const html = await htmlDuWord(octets.buffer.slice(octets.byteOffset, octets.byteOffset + octets.length))
  assert.doesNotMatch(html, /footnote|↑/, 'ni liste de notes ni lien de retour')
  const blocs = blocsImportes('html', html)
  assert.deepEqual(blocs.map((b) => b.type).slice(0, 5), [
    'heading',
    'paragraph',
    'heading',
    'bulletListItem',
    'bulletListItem',
  ])
  const notes = blocs.flatMap((b) => (Array.isArray(b.content) ? b.content : [])).filter((c) => c.type === 'note')
  assert.deepEqual(
    notes.map((n) => n.props.texte),
    ['Le texte de la première note.', 'Une seconde note, plus longue ; avec “guillemets”.'],
  )
  const deuxieme = blocs[1].content
  assert.ok(deuxieme.some((c) => c.text === 'gras' && c.styles.bold))
  assert.ok(deuxieme.some((c) => c.text === 'italique' && c.styles.italic))
  const images = imagesDesBlocs(blocs)
  assert.equal(images.length, 1)
  assert.match(images[0].props.url, /^data:image\/png;base64,/)
})

test('Word illisible : une erreur à code', async () => {
  const { htmlDuWord } = await import('../../adaptateurs/word/index.js')
  await assert.rejects(htmlDuWord(new TextEncoder().encode('pas un Word').buffer), { code: 'import-illisible' })
})

test('Markdown et texte : en blocs du livre', async () => {
  const { blocsImportes, sansBlocs } = await import('../../adaptateurs/blocknote/import.js')
  const md = blocsImportes('markdown', '# Titre\n\nUn **mot** et un [lien](https://exemple.fr).\n\n![x](x.png)\n')
  assert.deepEqual(
    md.map((b) => b.type),
    ['heading', 'paragraph', 'image'],
  )
  assert.deepEqual(
    sansBlocs(md, (b) => b.type === 'image').map((b) => b.type),
    ['heading', 'paragraph'],
  )
  const txt = blocsImportes('texte', 'Un\n\nDeux')
  assert.deepEqual(
    txt.map((b) => b.content[0].text),
    ['Un', 'Deux'],
  )
})

test('nettoyage du serveur : schéma, couleurs, NFC, typographie, liens, images', async () => {
  const { nettoyerImport, ecrireBlocs } = await import('../../adaptateurs/blocknote/serveur.js')
  const nom = `${'b'.repeat(32)}.jpg`
  const blocs = [
    {
      type: 'paragraph',
      props: { textColor: 'red', backgroundColor: 'blue', textAlignment: 'center' },
      content: [
        { type: 'text', text: 'Il dit : oui ! Cafe\u0301', styles: { bold: true, textColor: 'red', inconnu: true } },
        { type: 'link', href: 'https://exemple.fr/a:b', content: [{ type: 'text', text: 'a : b', styles: {} }] },
        { type: 'link', href: 'javascript:alert(1)', content: [{ type: 'text', text: 'piège', styles: {} }] },
        { type: 'note', props: { texte: 'Note : ici' } },
        { type: 'mention', props: {} },
      ],
      children: [{ type: 'inconnu', content: [] }],
    },
    { type: 'image', props: { url: `/api/documents/d1/images/${nom}` } },
    { type: 'image', props: { url: 'https://ailleurs.fr/x.png' } },
    { type: 'codeBlock', content: [] },
  ]
  const propres = nettoyerImport(blocs, { langue: 'fr', imageAdmise: (u) => imageDuDocument(u, 'd1') })
  assert.deepEqual(
    propres.map((b) => b.type),
    ['paragraph', 'image'],
    'image d’ailleurs et bloc hors schéma retirés',
  )
  const [p] = propres
  assert.deepEqual(p.props, { textAlignment: 'center' }, 'ni couleur ni fond')
  assert.equal(p.children, undefined)
  assert.equal(p.content[0].text, `Il dit${ESPACE_INSECABLE}: oui${ESPACE_FINE}! Café`)
  assert.deepEqual(p.content[0].styles, { bold: true })
  assert.deepEqual(p.content[1], {
    type: 'link',
    href: 'https://exemple.fr/a:b',
    content: [{ type: 'text', text: 'a : b', styles: {} }],
  })
  assert.deepEqual(p.content[2], { type: 'text', text: 'piège', styles: {} }, 'le lien douteux perd son lien')
  assert.equal(p.content[3].props.texte, `Note${ESPACE_INSECABLE}: ici`)
  assert.equal(p.content.length, 4, 'un contenu en ligne inconnu est retiré')
  assert.ok(ecrireBlocs(propres).length > 0, 'le résultat s’écrit dans un document')
})

test('nettoyage du serveur : un tableau garde ses cellules, sans leurs couleurs', async () => {
  const { blocsImportes } = await import('../../adaptateurs/blocknote/import.js')
  const { nettoyerImport, ecrireBlocs } = await import('../../adaptateurs/blocknote/serveur.js')
  const [tableau] = blocsImportes('html', '<table><tr><td>a : b</td><td>c</td></tr></table>')
  tableau.content.rows[0].cells[0].props.backgroundColor = 'red'
  const [propre] = nettoyerImport([tableau], { langue: 'fr', imageAdmise: () => false })
  const [cellule] = propre.content.rows[0].cells
  assert.equal(cellule.type, 'tableCell')
  assert.equal(cellule.props.backgroundColor, undefined)
  assert.equal(cellule.content[0].text, 'a\u00A0: b')
  assert.ok(ecrireBlocs([propre]).length > 0)
})

test('Word : les styles Titre, Sous-titre et Légende deviennent les blocs du même nom (19/12/2026)', async () => {
  const { htmlDuWord } = await import('../../adaptateurs/word/index.js')
  const { blocsImportes } = await import('../../adaptateurs/blocknote/import.js')
  const octets = readFileSync(new URL('../donnees/import/titres.docx', import.meta.url))
  const html = await htmlDuWord(octets.buffer.slice(octets.byteOffset, octets.byteOffset + octets.length))
  assert.doesNotMatch(html, /amend-bloc-/, 'la classe posée par mammoth ne reste pas')
  assert.equal(html.match(/data-amend-bloc=/g).length, 3)
  const blocs = blocsImportes('html', html)
  assert.deepEqual(
    blocs.map((b) => b.type),
    ['titre', 'sousTitre', 'paragraph', 'image', 'legende'],
  )
  assert.equal(blocs[0].content[0].text, 'Le grand livre')
})

test('HTML relu : un texte sans son paragraphe, ou une marque inconnue, donne un paragraphe (23/12/2026)', async () => {
  const { blocsImportes } = await import('../../adaptateurs/blocknote/import.js')
  const types = (html) => blocsImportes('html', html).map((b) => [b.type, b.content.map((c) => c.text).join('')])
  assert.deepEqual(types('<span>La nuit tombait.</span>'), [['paragraph', 'La nuit tombait.']])
  assert.deepEqual(types('<p data-amend-bloc="inconnu">Gardé.</p>'), [['paragraph', 'Gardé.']])
  assert.deepEqual(types('<p data-amend-bloc="titre">Mon livre</p>'), [['titre', 'Mon livre']])
})

test('Word : le suivi et les commentaires que l’import ne reprend pas sont comptés', async () => {
  const { suiviDuWord } = await import('../../adaptateurs/word/index.js')
  const { default: JSZip } = await import('jszip')
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
  const ins = (qui, t) => `<w:ins w:author="${qui}"><w:r><w:t>${t}</w:t></w:r></w:ins>`
  const del = (qui, t) => `<w:del w:author="${qui}"><w:r><w:delText>${t}</w:delText></w:r></w:del>`
  const zip = new JSZip()
  zip.file(
    'word/document.xml',
    `<w:document ${W}><w:body>` +
      `<w:p>${ins('A', 'un ')}<w:proofErr/>${ins('A', 'mot')}${ins('B', 'autre')}${del('A', 'vieux')}</w:p>` +
      `<w:p><w:pPr><w:rPr><w:ins w:author="A"/></w:rPr></w:pPr><w:r><w:t>Rien.</w:t></w:r></w:p>` +
      `</w:body></w:document>`,
  )
  zip.file(
    'word/footnotes.xml',
    `<w:footnotes ${W}><w:footnote><w:p>${ins('A', 'note')}</w:p></w:footnote></w:footnotes>`,
  )
  zip.file('word/comments.xml', `<w:comments ${W}><w:comment w:id="0"/><w:comment w:id="1"/></w:comments>`)
  const octets = await zip.generateAsync({ type: 'arraybuffer' })
  assert.deepEqual(await suiviDuWord(octets), { ajouts: 3, suppressions: 1, commentaires: 2 })
  const rien = { ajouts: 0, suppressions: 0, commentaires: 0 }
  const essai = readFileSync(WORD)
  assert.deepEqual(await suiviDuWord(essai.buffer.slice(essai.byteOffset, essai.byteOffset + essai.length)), rien)
  assert.deepEqual(await suiviDuWord(new ArrayBuffer(8)), rien, 'un fichier illisible n’arrête rien')
})
