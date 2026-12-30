// Adaptateur BlockNote, côté serveur (couche 2) : lire et écrire un document
// Yjs 14 en blocs BlockNote, sans navigateur (exports, IA, imports, tests).
import { BlockNoteEditor } from '@blocknote/core'
import { yDocToBlocks, blocksToYDoc, blockNoteTransformer, YjsThreadStore } from '@blocknote/core/y'
import { CommentsExtension, DefaultThreadStoreAuth } from '@blocknote/core/comments'
import * as Y from '@y/y'
import { ynodeToPmnode, pmnodeToDelta } from '@y/prosemirror'
import { Transform } from 'prosemirror-transform'
import * as delta from 'lib0/delta'
import { schemaLivre } from './schema.js'
import { ATOME, nfc, typographier } from '../../domaine/index.js'
import { compterSuggestions, correctionsEnAttente } from './suggestions.js'
import { TYPE_NOTE } from '../../extensions/note/index.js'

let editeur = null
// Avec l'extension des commentaires, pour que le schéma ait leur marque
// (`comment`) ; son magasin de fils ne sert à rien ici.
export const editeurSansVue = () =>
  (editeur ??= BlockNoteEditor.create({
    schema: schemaLivre,
    extensions: [
      CommentsExtension({
        threadStore: new YjsThreadStore(
          'serveur',
          new Y.Doc().get('fils'),
          new DefaultThreadStoreAuth('serveur', 'comment'),
        ),
        resolveUsers: async () => [],
      }),
    ],
  }))

/** Les blocs d'un document, depuis son état Yjs encodé. Un état illisible
 * lève une erreur de code `document-illisible`, jamais une erreur interne. */
export function lireBlocs(etat, racine = 'doc') {
  const doc = new Y.Doc()
  try {
    Y.applyUpdate(doc, etat)
    return yDocToBlocks(editeurSansVue(), doc, racine)
  } catch (cause) {
    throw Object.assign(new Error('document illisible', { cause }), { code: 'document-illisible' })
  } finally {
    doc.destroy()
  }
}

/** L'état Yjs encodé d'un document fait de ces blocs. Des blocs hors du
 * schéma du livre lèvent une erreur de code `blocs-invalides`. */
export function ecrireBlocs(blocs, racine = 'doc') {
  let doc
  try {
    doc = blocksToYDoc(editeurSansVue(), blocs, racine)
  } catch (cause) {
    throw Object.assign(new Error('blocs invalides', { cause }), { code: 'blocs-invalides' })
  }
  try {
    return Y.encodeStateAsUpdate(doc)
  } finally {
    doc.destroy()
  }
}

/** Le texte n'a-t-il encore rien (ni structure, ni frappe) ? */
export function texteVide(etatTexte, racine = 'doc') {
  if (!etatTexte?.length) return true
  const doc = new Y.Doc()
  try {
    Y.applyUpdate(doc, etatTexte)
    return doc.get(racine).length === 0
  } finally {
    doc.destroy()
  }
}

/**
 * Un document jamais rempli n'a pas encore de structure : l'éditeur affiche un paragraphe vide, mais ne
 * l'écrit qu'à la première frappe. Pour y proposer des blocs, le serveur écrit d'abord cette structure (un
 * paragraphe vide) dans le texte, comme le fait Docs quand son serveur crée du contenu (Sylvain, 15/12/2026,
 * « 2 »). Rend la mise à jour à écrire et le texte qui en résulte, ou `null` si le texte a déjà sa structure.
 * @returns {{ mise: Uint8Array, texte: Uint8Array } | null}
 */
export function amorcerTexte(etatTexte, racine = 'doc') {
  if (!texteVide(etatTexte, racine)) return null
  const mise = ecrireBlocs([{ type: 'paragraph' }], racine)
  return { mise, texte: etatTexte?.length ? Y.mergeUpdates([etatTexte, mise]) : mise }
}

/** Le texte brut d'une liste de blocs (pour comparer, compter, indexer) : un
 * bloc par ligne, une ligne de tableau par ligne (cellules séparées par une
 * tabulation). */
export function texteDesBlocs(blocs) {
  const lignes = []
  const enLigne = (contenu) =>
    (contenu || []).map((c) => c.text ?? (Array.isArray(c.content) ? enLigne(c.content) : '')).join('')
  const parcourir = (liste) => {
    for (const b of liste) {
      if (Array.isArray(b.content)) lignes.push(enLigne(b.content))
      else if (b.content?.type === 'tableContent')
        for (const rangee of b.content.rows) lignes.push(rangee.cells.map((c) => enLigne(c.content ?? c)).join('\t'))
      if (b.children?.length) parcourir(b.children)
    }
  }
  parcourir(blocs)
  return lignes.join('\n')
}

/**
 * Les blocs d'un fichier importé (18/12/2026), nettoyés avant d'entrer dans le
 * texte : le filet du serveur, quoi qu'envoie le navigateur. Seul ce que le
 * schéma du livre connaît reste (types de blocs, contenus en ligne, styles) ;
 * ni couleur de texte ni fond ; tout le texte en NFC et typographié dans la
 * langue du document (comme au collage : le texte d'un lien n'est pas touché),
 * le texte des notes aussi ; une image n'entre que si `imageAdmise(url)`.
 * @param {Array} blocs
 * @param {{ langue: string, imageAdmise: (url: string) => boolean }} o
 * @returns {Array}
 */
export function nettoyerImport(blocs, { langue, imageAdmise }) {
  const { blockSchema, styleSchema } = schemaLivre
  const propre = (texte, avant) => typographier(nfc(texte), { langue, avant })
  const styles = (s) => Object.fromEntries(Object.entries(s ?? {}).filter(([k, v]) => k in styleSchema && v))
  const enLigne = (contenu) => {
    if (typeof contenu === 'string') contenu = [{ type: 'text', text: contenu, styles: {} }]
    if (!Array.isArray(contenu)) return []
    let avant = ''
    const sortie = []
    for (const c of contenu) {
      if (c?.type === 'text' && typeof c.text === 'string') {
        const text = propre(c.text, avant)
        avant = text.slice(-1) || avant
        sortie.push({ type: 'text', text, styles: styles(c.styles) })
      } else if (c?.type === 'link' && typeof c.href === 'string') {
        const dedans = (Array.isArray(c.content) ? c.content : [])
          .filter((x) => x?.type === 'text' && typeof x.text === 'string')
          .map((x) => ({ type: 'text', text: nfc(x.text), styles: styles(x.styles) }))
        avant = dedans.at(-1)?.text.slice(-1) || avant
        // Une adresse web ou de courriel ; un autre lien (`javascript:`, ancre interne du Word) perd son lien.
        if (/^(https?:|mailto:)/i.test(c.href)) sortie.push({ type: 'link', href: c.href, content: dedans })
        else sortie.push(...dedans)
      } else if (c?.type === TYPE_NOTE) {
        sortie.push({ type: TYPE_NOTE, props: { texte: propre(String(c.props?.texte ?? ''), '') } })
        avant = ATOME
      }
    }
    return sortie
  }
  const sansCouleurs = (props) =>
    Object.fromEntries(Object.entries(props ?? {}).filter(([k]) => k !== 'textColor' && k !== 'backgroundColor'))
  const tableau = (t) => ({
    type: 'tableContent',
    rows: (t.rows ?? []).map((r) => ({
      cells: (r.cells ?? []).map((c) =>
        Array.isArray(c)
          ? enLigne(c)
          : { type: 'tableCell', props: sansCouleurs(c?.props), content: enLigne(c?.content) },
      ),
    })),
  })
  const bloc = (b) => {
    if (!b || !(b.type in blockSchema)) return null
    if (b.type === 'image' && !imageAdmise(b.props?.url)) return null
    const sortie = { type: b.type, props: sansCouleurs(b.props) }
    if (b.content?.type === 'tableContent') sortie.content = tableau(b.content)
    else if (b.content !== undefined) sortie.content = enLigne(b.content)
    const enfants = (b.children ?? []).map(bloc).filter(Boolean)
    if (enfants.length) sortie.children = enfants
    return sortie
  }
  return (Array.isArray(blocs) ? blocs : []).map(bloc).filter(Boolean)
}

/**
 * Pose l'ancre d'un fil de commentaires dans le texte (la marque `comment`
 * que BlockNote pose dans le navigateur de qui peut écrire) pour une personne
 * qui ne le peut pas, le correcteur : décision de Sylvain (étape 5, 2b).
 * L'ancre est donnée en coordonnées du texte principal (bloc et décalage, sans
 * les insertions suggérées) avec le passage cité, qui doit s'y retrouver.
 * @param {Uint8Array} etat  l'état Yjs encodé du texte principal
 * @param {{ debut: { blocId: string, decalage: number }, fin: { blocId: string, decalage: number }, citation: string, fil: string }} ancre
 * @returns {{ code: 'ok', mise: Uint8Array } | { code: 'ancre-invalide' | 'bloc-introuvable' | 'ancre-vide' | 'ancre-perimee' }}
 */
export function ancreCommentaire(etat, ancre, racine = 'doc') {
  const point = (p) => p && typeof p.blocId === 'string' && Number.isSafeInteger(p.decalage) && p.decalage >= 0
  if (
    !ancre ||
    !point(ancre.debut) ||
    !point(ancre.fin) ||
    typeof ancre.citation !== 'string' ||
    typeof ancre.fil !== 'string'
  )
    return { code: 'ancre-invalide' }
  const schema = editeurSansVue().pmSchema
  const doc = new Y.Doc()
  try {
    Y.applyUpdate(doc, etat)
    const fragment = doc.get(racine)
    const ancien = ynodeToPmnode(fragment, schema, { transformer: blockNoteTransformer })
    /** Début du contenu de chaque bloc, par identifiant. */
    const debuts = new Map()
    ancien.descendants((n, p) => {
      if (n.type.name === 'blockContainer')
        debuts.set(n.attrs.id, { pos: p + 2, taille: n.firstChild?.content.size ?? 0 })
    })
    // Une cellule de tableau s'adresse par son identifiant d'unité (`blocsATexte`).
    for (const u of blocsATexte(ancien)) if (u.id.includes('/')) debuts.set(u.id, { pos: u.debut, taille: u.taille })
    const de = debuts.get(ancre.debut.blocId)
    const a = debuts.get(ancre.fin.blocId)
    if (!de || !a) return { code: 'bloc-introuvable' }
    if (ancre.debut.decalage > de.taille || ancre.fin.decalage > a.taille) return { code: 'ancre-perimee' }
    const from = de.pos + ancre.debut.decalage
    const to = a.pos + ancre.fin.decalage
    if (to <= from) return { code: 'ancre-vide' }
    let lu = ''
    ancien.nodesBetween(from, to, (n, pos) => {
      if (n.isText) lu += n.text.slice(Math.max(0, from - pos), to - pos)
      else if (n.type.name === 'blockContainer' && lu) lu += '\n'
    })
    if (lu !== ancre.citation) return { code: 'ancre-perimee' }
    const nouveau = new Transform(ancien).addMark(
      from,
      to,
      schema.marks.comment.create({ threadId: ancre.fil, orphan: false }),
    ).doc
    const avant = Y.encodeStateVector(doc)
    const diff = delta.diff(
      pmnodeToDelta(ancien, { transformer: blockNoteTransformer }),
      pmnodeToDelta(nouveau, { transformer: blockNoteTransformer }),
    )
    doc.transact(() => fragment.applyDelta(diff))
    return { code: 'ok', mise: Y.encodeStateAsUpdate(doc, avant) }
  } catch (cause) {
    throw Object.assign(new Error('document illisible', { cause }), { code: 'document-illisible' })
  } finally {
    doc.destroy()
  }
}

// --- Margo (étape 8) -------------------------------------------------------

// Un atome en ligne (tout ce qui n'est pas du texte, un appel de note) tient dans le texte d'un bloc la
// place d'un signe (`ATOME`, domaine), qu'aucune correction ne peut toucher.

/** L'identifiant d'un paragraphe de cellule : celui du tableau, puis « /ligne.colonne »
 * (et « .n » à partir du deuxième paragraphe de la cellule). Une cellule n'a pas d'identifiant
 * de bloc chez BlockNote : c'est ainsi que Margo l'adresse (Sylvain, 19/11/2026). */
const idDeCellule = (tableau, ligne, colonne, rang) =>
  `${tableau}/${ligne + 1}.${colonne + 1}${rang ? `.${rang + 1}` : ''}`
/** L'identifiant du bloc qui porte une unité de texte (le tableau, pour une cellule). */
export const blocDeLUnite = (id) => String(id).split('/')[0]

/** Une unité de texte (un bloc à texte, ou un paragraphe de cellule) : son texte et de quoi
 * passer d'un décalage dans ce texte à une position ; `debut` : la position de son contenu. */
function unite(id, type, niveau, noeud, debut) {
  let texte = ''
  const segments = []
  const notes = []
  noeud.forEach((enfant, decalage) => {
    const pos = debut + decalage
    if (enfant.isText) {
      segments.push({ i: texte.length, pos, longueur: enfant.text.length, atome: false })
      texte += enfant.text
    } else {
      segments.push({ i: texte.length, pos, longueur: 1, atome: true })
      // Une note de bas de page : sa place dans le texte et son texte (27/11/2026).
      if (enfant.type.name === TYPE_NOTE) notes.push({ i: texte.length, texte: String(enfant.attrs.texte ?? '') })
      texte += ATOME
    }
  })
  return { id, type, niveau, texte, debut, taille: noeud.content.size, segments, notes }
}

/** Les unités de texte d'un nœud ProseMirror du document, dans l'ordre : chaque bloc à texte,
 * et chaque paragraphe de chaque cellule d'un tableau (ligne par ligne). */
function blocsATexte(pm) {
  const blocs = []
  pm.descendants((n, p) => {
    if (n.type.name !== 'blockContainer') return true
    const c = n.firstChild
    if (c?.isTextblock)
      blocs.push(unite(n.attrs.id, c.type.name, c.type.name === 'heading' ? (c.attrs.level ?? null) : null, c, p + 2))
    else if (c?.type.name === 'table')
      // Positions : le contenu du tableau commence en p + 2 ; chaque niveau (ligne, cellule,
      // paragraphe) ajoute son décalage et 1 pour entrer dans son contenu.
      c.forEach((ligne, dL, iL) =>
        ligne.forEach((cellule, dC, iC) =>
          cellule.forEach((para, dP, iP) => {
            if (para.isTextblock)
              blocs.push(
                unite(idDeCellule(n.attrs.id, iL, iC, iP), 'tableCell', null, para, p + 2 + dL + 1 + dC + 1 + dP + 1),
              )
          }),
        ),
      )
    return true
  })
  return blocs
}

/** La plage ProseMirror d'un passage du texte d'un bloc ; `null` s'il touche un atome. */
function plage(bloc, debut, fin) {
  if (debut < 0 || fin > bloc.texte.length || fin < debut) return null
  if (bloc.texte.slice(debut, fin).includes(ATOME)) return null
  const position = (i) => {
    if (!bloc.segments.length) return bloc.debut
    for (const s of bloc.segments) if (!s.atome && i >= s.i && i <= s.i + s.longueur) return s.pos + (i - s.i)
    // Juste avant ou après un atome : la position qui le borde.
    const s = bloc.segments.find((x) => x.i === i) ?? bloc.segments.find((x) => x.i + x.longueur === i)
    return s ? (s.i === i ? s.pos : s.pos + 1) : null
  }
  const de = position(debut)
  const a = position(fin)
  return de === null || a === null ? null : { de, a }
}

/** Le document des suggestions tel qu'un éditeur le voit : le texte principal
 * (qui s'y recopie toujours, comme le fait l'afficheur de Yjs) et les
 * suggestions en cours. */
function docDesSuggestions(etatTexte, etatSuggestions) {
  const doc = new Y.Doc({ isSuggestionDoc: true })
  if (etatSuggestions?.length) Y.applyUpdate(doc, etatSuggestions)
  Y.applyUpdate(doc, etatTexte)
  return doc
}

/** Le nombre de corrections proposées dans un document, compté comme dans l'éditeur (`compterSuggestions`). */
export function nombreDeCorrections(etatTexte, etatSuggestions, racine = 'doc') {
  const texte = new Y.Doc()
  Y.applyUpdate(texte, etatTexte)
  const cote = docDesSuggestions(etatTexte, etatSuggestions)
  const afficheur = Y.createDiffRenderer(texte, cote)
  try {
    const contexte = { suggestions: { doc: cote, fragment: cote.get(racine) } }
    return correctionsEnAttente(contexte, afficheur) ? compterSuggestions(contexte, afficheur) : 0
  } finally {
    afficheur.destroy()
    texte.destroy()
    cote.destroy()
  }
}

const publics = (blocs) => blocs.map(({ id, type, niveau, texte, notes }) => ({ id, type, niveau, texte, notes }))

/**
 * Les blocs à texte, pour Margo : `[{ id, type, niveau, texte, notes }]` (`notes` : les notes de bas de
 * page du bloc, leur place dans le texte et leur texte). Avec l'état
 * des suggestions, le texte se lit comme si elles étaient acceptées (ce que
 * Margo corrige) ; sans, c'est le texte principal (où s'ancrent les commentaires).
 */
export function blocsATexteDe(etatTexte, etatSuggestions = null, racine = 'doc') {
  const schema = editeurSansVue().pmSchema
  const doc = etatSuggestions ? docDesSuggestions(etatTexte, etatSuggestions) : new Y.Doc()
  try {
    if (!etatSuggestions) Y.applyUpdate(doc, etatTexte)
    return publics(blocsATexte(ynodeToPmnode(doc.get(racine), schema, { transformer: blockNoteTransformer })))
  } catch (cause) {
    throw Object.assign(new Error('document illisible', { cause }), { code: 'document-illisible' })
  } finally {
    doc.destroy()
  }
}

/**
 * Écrit des corrections dans les suggestions, comme le ferait un correcteur :
 * le texte principal ne change pas, un éditeur accepte ou refuse chacune.
 * Les décalages sont ceux du texte rendu par `blocsATexteDe` avec les
 * suggestions. Rend, pour chaque remplacement, `posee`, `bloc` (bloc absent)
 * ou `structure` (passage qui touche autre chose que du texte), et la mise à
 * jour à écrire dans la branche des suggestions (`null` si rien n'est posé).
 * @param {Array<{ blocId: string, debut: number, fin: number, apres: string }>} remplacements
 * @returns {{ resultats: Array<'posee' | 'bloc' | 'structure'>, mise: Uint8Array | null }}
 */
export function suggererRemplacements(etatTexte, etatSuggestions, remplacements, racine = 'doc') {
  const schema = editeurSansVue().pmSchema
  const doc = docDesSuggestions(etatTexte, etatSuggestions)
  try {
    const fragment = doc.get(racine)
    const ancien = ynodeToPmnode(fragment, schema, { transformer: blockNoteTransformer })
    const parId = new Map(blocsATexte(ancien).map((b) => [b.id, b]))
    const resultats = []
    const plages = []
    for (const r of remplacements) {
      const bloc = parId.get(r.blocId)
      if (!bloc) {
        resultats.push('bloc')
        continue
      }
      const p = plage(bloc, r.debut, r.fin)
      if (!p) {
        resultats.push('structure')
        continue
      }
      resultats.push('posee')
      plages.push({ ...p, apres: String(r.apres ?? '') })
    }
    if (!plages.length) return { resultats, mise: null }
    // De la fin vers le début : chaque position reste juste.
    plages.sort((x, y) => y.de - x.de)
    let tr = new Transform(ancien)
    for (const { de, a, apres } of plages) {
      const marques = ancien.resolve(de).marks()
      tr = apres ? tr.replaceWith(de, a, schema.text(apres, marques)) : tr.delete(de, a)
    }
    const avant = Y.encodeStateVectorFromUpdate(
      etatSuggestions?.length ? etatSuggestions : Y.encodeStateAsUpdate(new Y.Doc()),
    )
    const diff = delta.diff(
      pmnodeToDelta(ancien, { transformer: blockNoteTransformer }),
      pmnodeToDelta(tr.doc, { transformer: blockNoteTransformer }),
    )
    doc.transact(() => fragment.applyDelta(diff))
    return { resultats, mise: Y.encodeStateAsUpdate(doc, avant) }
  } catch (cause) {
    throw Object.assign(new Error('document illisible', { cause }), { code: 'document-illisible' })
  } finally {
    doc.destroy()
  }
}

/**
 * Écrit des blocs entiers dans les suggestions, comme le ferait un correcteur (30/11/2026 : Margo et Claude
 * ajoutent des blocs, comme l'IA de Docs) : chaque ajout se pose juste après un bloc de premier niveau ou
 * imbriqué (`apres`, son identifiant ; `null` : au tout début du document), et s'accepte ou se refuse en
 * entier. Rend, pour chaque ajout, `posee` ou `bloc` (bloc absent), et la mise à jour à écrire dans la branche
 * des suggestions (`null` si rien n'est posé). Les blocs sont ceux de BlockNote ; seuls les blocs à texte ont
 * été essayés (essai du 30/11/2026 : un tableau, une image ne s'arbitrent qu'en bloc).
 * @param {Array<{ apres: string | null, blocs: object[] }>} ajouts
 * @returns {{ resultats: Array<'posee' | 'bloc'>, mise: Uint8Array | null }}
 */
export function suggererBlocs(etatTexte, etatSuggestions, ajouts, racine = 'doc') {
  const schema = editeurSansVue().pmSchema
  const doc = docDesSuggestions(etatTexte, etatSuggestions)
  try {
    const fragment = doc.get(racine)
    const ancien = ynodeToPmnode(fragment, schema, { transformer: blockNoteTransformer })
    /** La fin de chaque bloc, par identifiant : on insère juste après. */
    const fins = new Map()
    ancien.descendants((n, p) => {
      if (n.type.name === 'blockContainer') fins.set(n.attrs.id, p + n.nodeSize)
    })
    const resultats = []
    const poses = []
    ajouts.forEach((a, i) => {
      const pos = a.apres == null ? 1 : fins.get(a.apres)
      if (pos == null) return resultats.push('bloc')
      resultats.push('posee')
      poses.push({ pos, i, noeuds: noeudsDesBlocs(a.blocs, schema) })
    })
    if (!poses.length) return { resultats, mise: null }
    // De la fin vers le début ; au même endroit, le dernier demandé d'abord : l'ordre de la demande reste.
    poses.sort((x, y) => y.pos - x.pos || y.i - x.i)
    let tr = new Transform(ancien)
    for (const { pos, noeuds } of poses) tr = tr.insert(pos, noeuds)
    const avant = Y.encodeStateVectorFromUpdate(
      etatSuggestions?.length ? etatSuggestions : Y.encodeStateAsUpdate(new Y.Doc()),
    )
    const diff = delta.diff(
      pmnodeToDelta(ancien, { transformer: blockNoteTransformer }),
      pmnodeToDelta(tr.doc, { transformer: blockNoteTransformer }),
    )
    doc.transact(() => fragment.applyDelta(diff))
    return { resultats, mise: Y.encodeStateAsUpdate(doc, avant) }
  } catch (cause) {
    throw Object.assign(new Error('document illisible', { cause }), { code: 'document-illisible' })
  } finally {
    doc.destroy()
  }
}

/** Les nœuds ProseMirror (blocs de premier niveau) de blocs BlockNote, par un document Yjs de passage. */
function noeudsDesBlocs(blocs, schema) {
  const d = new Y.Doc()
  try {
    Y.applyUpdate(d, ecrireBlocs(blocs))
    return ynodeToPmnode(d.get('doc'), schema, { transformer: blockNoteTransformer }).firstChild.content
  } finally {
    d.destroy()
  }
}

/**
 * Écrit des notes de bas de page dans les suggestions, comme le ferait un correcteur : ajouter un appel,
 * en supprimer un, ou remplacer le texte d'une note. Un remplacement supprime l'appel et en pose un
 * nouveau à sa place, en deux temps : une proposition d'attribut ne s'arbitre pas seule (défaut amont,
 * veille), alors qu'un ajout et une suppression s'acceptent ou se refusent un par un.
 * @param {Array<{ op: 'ajouter' | 'supprimer' | 'remplacer', blocId: string, decalage: number, texte?: string }>} operations
 *   `decalage` : dans le texte du bloc (`blocsATexteDe`), où poser l'appel, ou la place de l'appel visé
 * @returns {{ resultats: Array<'posee' | 'bloc' | 'structure'>, mise: Uint8Array | null }}
 */
export function suggererNotes(etatTexte, etatSuggestions, operations, racine = 'doc') {
  const schema = editeurSansVue().pmSchema
  const doc = docDesSuggestions(etatTexte, etatSuggestions)
  try {
    const fragment = doc.get(racine)
    const ancien = ynodeToPmnode(fragment, schema, { transformer: blockNoteTransformer })
    const parId = new Map(blocsATexte(ancien).map((b) => [b.id, b]))
    const resultats = []
    const retraits = []
    const ajouts = []
    for (const o of operations) {
      const bloc = parId.get(o.blocId)
      if (!bloc) {
        resultats.push('bloc')
        continue
      }
      if (o.op === 'ajouter') {
        const p = plage(bloc, o.decalage, o.decalage)
        if (!p) {
          resultats.push('structure')
          continue
        }
        ajouts.push({ pos: p.de, texte: String(o.texte ?? '') })
      } else {
        const appel = bloc.segments.find((s) => s.atome && s.i === o.decalage)
        if (!appel || ancien.nodeAt(appel.pos)?.type.name !== TYPE_NOTE) {
          resultats.push('structure')
          continue
        }
        retraits.push(appel.pos)
        if (o.op === 'remplacer') ajouts.push({ pos: appel.pos, texte: String(o.texte ?? '') })
      }
      resultats.push('posee')
    }
    if (!retraits.length && !ajouts.length) return { resultats, mise: null }
    const avant = Y.encodeStateVectorFromUpdate(
      etatSuggestions?.length ? etatSuggestions : Y.encodeStateAsUpdate(new Y.Doc()),
    )
    const versDelta = (pm) => pmnodeToDelta(pm, { transformer: blockNoteTransformer })
    // D'abord les retraits, de la fin vers le début ; puis les ajouts, aux places que les retraits laissent.
    let sans = new Transform(ancien)
    for (const pos of [...retraits].sort((x, y) => y - x)) sans = sans.delete(pos, pos + 1)
    let avec = new Transform(sans.doc)
    for (const a of [...ajouts].sort((x, y) => y.pos - x.pos))
      avec = avec.insert(sans.mapping.map(a.pos), schema.nodes[TYPE_NOTE].create({ texte: a.texte }))
    doc.transact(() => fragment.applyDelta(delta.diff(versDelta(ancien), versDelta(sans.doc))))
    doc.transact(() => fragment.applyDelta(delta.diff(versDelta(sans.doc), versDelta(avec.doc))))
    return { resultats, mise: Y.encodeStateAsUpdate(doc, avant) }
  } catch (cause) {
    throw Object.assign(new Error('document illisible', { cause }), { code: 'document-illisible' })
  } finally {
    doc.destroy()
  }
}
