// La relecture au hasard (Sylvain, 31/12/2026, « 3 ») : le vrai éditeur, le vrai suivi de Yjs et notre liste de
// corrections, sur des textes, des corrections et des décisions tirés au sort. Trois règles, quel que soit l'ordre :
//  - une décision ne prend que ce que sa carte montre : les autres corrections et le reste du texte ne bougent pas ;
//  - le texte de base est toujours celui de l'écran, corrections en attente refusées ;
//  - un mot du texte n'est ni perdu ni doublé, sauf si une correction le supprimait.
// Le tirage est fixe (une graine par texte) : un échec se rejoue avec `GRAINE=<n>` ; `TIRAGES=<n>` en essaie plus.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'

const dom = new JSDOM('<!doctype html><div></div>', { pretendToBeVisual: true })
const { window } = dom
for (const nom of [
  'document navigator Node HTMLElement Element MutationObserver getComputedStyle DOMParser Range Selection',
  'requestAnimationFrame cancelAnimationFrame KeyboardEvent Event CustomEvent SVGElement DocumentFragment',
].flatMap((l) => l.split(' ')))
  Object.defineProperty(globalThis, nom, { value: window[nom], configurable: true, writable: true })
globalThis.window = window
globalThis.innerHeight = 800
globalThis.ResizeObserver = window.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
window.document.elementFromPoint = () => null

const Y = await import('@y/y')
const { Awareness } = await import('@y/protocols/awareness')
const { BlockNoteEditor } = await import('@blocknote/core')
const { withCollaboration, blocksToYDoc } = await import('@blocknote/core/y')
const { TextSelection } = await import('prosemirror-state')
const { creerAfficheur, listeDesSuggestions, decider } = await import('../../adaptateurs/blocknote/suggestions.js')
const { schemaLivre } = await import('../../adaptateurs/blocknote/schema.js')

const { extensionLimitesDuSuivi } = await import('../../extensions/limites-du-suivi/index.js')

const TIRAGES = Number(process.env.TIRAGES ?? 40)
const GRAINE = process.env.GRAINE ? Number(process.env.GRAINE) : null
/** Des tirages qui ont trouvé un défaut (31/12/2026) : chacun échoue sans sa correction. */
const TEMOINS = {
  29: 'couper un paragraphe avant un passage barré ne recopie pas ce passage',
  224: 'accepter un remplacement ne prend pas l’ajout qui suit, plus loin dans le gras (yjs#866)',
  342: 'refuser une suppression qui contient une fin d’italique rend tout le texte (correctif de Yjs)',
}
const pause = (ms = 0) => new Promise((r) => setTimeout(r, ms))

/** Un tirage au sort qui se rejoue (mulberry32). */
function hasard(graine) {
  let a = graine * 2654435761
  const tirer = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    entier: (n) => Math.floor(tirer() * n),
    chance: (p) => tirer() < p,
    parmi: (l) => l[Math.floor(tirer() * l.length)],
  }
}

const etatDe = (n, parent) => {
  const a = (nom) => [n, parent].some((x) => x?.marks.some((m) => m.type.name === `y-attributed-${nom}`))
  return a('delete') ? 'part' : a('insert') ? 'neuf' : ''
}
/** Ce que montre l'éditeur : chaque signe, sa position et son état (texte en place, ajouté, supprimé). */
function lire(doc) {
  const signes = []
  doc.descendants((n, pos, parent) => {
    if (n.isText) for (let i = 0; i < n.text.length; i++) signes.push({ c: n.text[i], pos: pos + i, etat: etatDe(n) })
    else if (n.isTextblock) signes.push({ c: '¶', pos, etat: etatDe(n, parent) })
  })
  return signes
}
const refuses = (signes) =>
  signes
    .filter((x) => x.etat !== 'neuf')
    .map((x) => x.c)
    .join('')
const enTexte = (signes) => signes.map((x) => x.c + (x.etat === 'neuf' ? '+' : x.etat === 'part' ? '-' : '')).join('')

/** Sans les paragraphes vides : proposé, un vide n'a pas de carte et suit la décision de son voisin. */
const sansVides = (t) => t.replace(/¶[+-]?(?=¶|$)/g, '')

async function monter(h) {
  let mot = 0
  const passage = (n, styles) => ({
    type: 'text',
    text: Array.from({ length: n }, () => `m${++mot}_ `).join(''),
    styles,
  })
  const blocs = Array.from({ length: 2 + h.entier(3) }, () => ({
    type: 'paragraph',
    content: Array.from({ length: 1 + h.entier(3) }, (_, i) =>
      passage(1 + h.entier(4), i % 2 ? h.parmi([{ bold: true }, { italic: true }]) : {}),
    ),
  }))
  const base = blocksToYDoc(BlockNoteEditor.create({ schema: schemaLivre }), blocs, 'doc')
  const suggestions = new Y.Doc({ isSuggestionDoc: true })
  Y.applyUpdate(suggestions, Y.encodeStateAsUpdate(base))
  const contexte = { doc: base, suggestions: { doc: suggestions, fragment: suggestions.get('doc') } }
  const afficheur = creerAfficheur(contexte, true)
  const presence = new Awareness(base)
  const editeur = BlockNoteEditor.create(
    withCollaboration({
      schema: schemaLivre,
      extensions: [extensionLimitesDuSuivi({ actif: () => true })],
      collaboration: {
        fragment: base.get('doc'),
        provider: { awareness: presence },
        user: { name: 'A', color: '#f00', id: 'a' },
        resolveUsers: async () => [],
        suggestionDoc: suggestions,
        renderer: afficheur,
      },
    }),
  )
  const racine = document.body.appendChild(document.createElement('div'))
  editeur.mount(racine)
  await pause(5)
  const ext = editeur.getExtension('suggestions')
  ext.enableSuggestions()
  await pause(5)
  const texteDeBase = () => {
    let t = ''
    const parcourir = (n) => {
      if (n.name === 'paragraph') t += '¶'
      for (const x of n.children ?? [])
        if (typeof x.insert === 'string') t += x.insert
        else if (Array.isArray(x.insert)) x.insert.forEach(parcourir)
    }
    parcourir(base.get('doc').toDeltaDeep().toJSON())
    return t
  }
  const fermer = () => (editeur.unmount(), racine.remove(), afficheur.destroy(), presence.destroy())
  return { editeur, ext, base, mots: mot, texteDeBase, fermer }
}

/** Une correction au hasard, comme au clavier, au bord d'un mot ; rend les mots du texte qu'elle supprime. */
function corriger(editeur, h, n) {
  const doc = editeur.prosemirrorState.doc
  const blocs = []
  doc.descendants((b, pos) => {
    if (b.isTextblock && etatDe(b) !== 'part') blocs.push({ b, pos: pos + 1 })
  })
  const { b, pos } = h.parmi(blocs)
  const bords = [0]
  for (let i = 0; i < b.content.size; i++) if (b.textBetween(i, i + 1) === ' ') bords.push(i + 1)
  const [i, j] = [h.entier(bords.length), h.entier(bords.length)].sort((x, y) => x - y)
  const [de, a] = [pos + bords[i], pos + bords[j]]
  const vue = editeur.prosemirrorView
  const geste = h.parmi(['ajouter', 'ajouter', 'supprimer', 'remplacer', 'couper', 'couper'])
  if (geste === 'couper') {
    vue.dispatch(vue.state.tr.setSelection(TextSelection.create(vue.state.doc, de)))
    vue.someProp('handleKeyDown', (f) => f(vue, new window.KeyboardEvent('keydown', { key: 'Enter' })))
    return
  }
  const tr = vue.state.tr
  if (geste === 'ajouter') tr.insertText(`${'XYZTUV'[n % 6].repeat(2)}~ `, de)
  else if (geste === 'supprimer') tr.delete(de, a)
  else tr.insertText(`${'XYZTUV'[n % 6].repeat(2)}~ `, de, a)
  vue.dispatch(tr)
}

/** L'écran après une décision : la carte seule change. */
function attendu(avant, s, geste) {
  const plages = s.plages ?? [s.plage]
  return avant.flatMap((x) => {
    if (!x.etat || !plages.some((p) => x.pos >= p.debut && x.pos < p.fin)) return [x]
    return (geste === 'accepter') === (x.etat === 'neuf') ? [{ ...x, etat: '' }] : []
  })
}

async function essayer(graine) {
  const h = hasard(graine)
  const { editeur, ext, mots, texteDeBase, fermer } = await monter(h)
  // Les mots qu'une décision acceptée retire : les seuls qui peuvent manquer à la fin.
  const supprimes = new Set()
  const journal = []
  const dire = (quoi) => `graine ${graine} : ${quoi}\n${journal.join('\n')}`
  const nombre = 1 + h.entier(5)
  for (let n = 1; n <= nombre; n++) {
    corriger(editeur, h, n)
    await pause()
    journal.push(`corrigé    ${enTexte(lire(editeur.prosemirrorState.doc))}`)
  }
  for (let tour = 0; tour < 40; tour++) {
    const liste = listeDesSuggestions(editeur)
    if (!liste.length) break
    const s = h.parmi(liste)
    const geste = h.parmi(['accepter', 'refuser'])
    const prevu = attendu(lire(editeur.prosemirrorState.doc), s, geste)
    decider(ext, geste, s)
    if (geste === 'accepter') for (const m of s.avant.match(/m\d+_/g) ?? []) if (!s.apres.includes(m)) supprimes.add(m)
    await pause()
    const vu = lire(editeur.prosemirrorState.doc)
    journal.push(`${geste.padEnd(10)} ${s.type} « ${s.avant} » → « ${s.apres} »\n           ${enTexte(vu)}`)
    assert.equal(sansVides(enTexte(vu)), sansVides(enTexte(prevu)), dire('la décision prend autre chose que sa carte'))
    assert.equal(texteDeBase(), refuses(vu), dire('le texte de base n’est pas celui de l’écran'))
  }
  assert.equal(listeDesSuggestions(editeur).length, 0, dire('il reste des corrections'))
  const reste = texteDeBase().match(/m\d+_/g) ?? []
  for (let i = 1; i <= mots; i++) {
    const fois = reste.filter((m) => m === `m${i}_`).length
    assert.equal(fois, supprimes.has(`m${i}_`) ? 0 : 1, dire(`le mot m${i}_ y est ${fois} fois`))
  }
  fermer()
}

for (const [graine, cas] of Object.entries(TEMOINS))
  test(`relecture au hasard, tirage ${graine} : ${cas}`, { skip: GRAINE !== null }, () => essayer(Number(graine)))

test('relecture au hasard : rien ne se perd, rien ne se double, une décision ne prend que sa carte', async () => {
  if (GRAINE !== null) return essayer(GRAINE)
  for (let g = 1; g <= TIRAGES; g++) if (!TEMOINS[g]) await essayer(g)
})
