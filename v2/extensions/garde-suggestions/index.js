// Extension de BlockNote (couche 3) : le garde-fou du mode Éditer, contournement
// temporaire de défauts de `@y/prosemirror` et de Yjs (y-prosemirror#245, veille ;
// Sylvain, 12/11/2026). En Éditer, les corrections sont affichées et la frappe
// va dans le texte. Depuis le 24/11/2026 (Sylvain : « le limiter drastiquement
// au seul évitement des bugs »), il ne refuse que les gestes mesurés comme
// destructeurs, garde-fou désactivé, dans la pile (essai du 24/11/2026,
// docs/v2-tests/essai-garde-fou-2026-11-24.md) :
//  1. effacer ou remplacer le contenu même d'une correction (elle disparaît
//     sans trace, ou celle d'un autre est rognée) ;
//  2. déplacer une correction : couper le paragraphe avant elle, fusionner son
//     paragraphe dans le précédent, changer le type de son bloc (titre, liste) :
//     le texte supprimé et le texte ajouté deviennent tous deux du texte
//     ordinaire (« était » → « étais » donnait « étaits ») ;
//  3. écrire, insérer ou remplacer une sélection au contact d'un ajout proposé
//     (de son début à sa fin, bornes comprises) : ce qu'on écrit s'y mêle
//     (y-prosemirror#245) et part si on le refuse ; ou à l'intérieur d'un
//     passage proposé à la suppression : il serait coupé en deux corrections.
//     Libres depuis le 04/12/2026 (essai : docs/v2-tests/essai-zone-2026-12-04.md) :
//     le signe qui suit un ajout, et les deux bords d'une suppression. Du 13/11 au 04/12/2026, un
//     correctif replaçait la frappe simple dans le texte ; retiré (Sylvain,
//     « 1 ») : il laissait des trous dans le texte principal, plaçait mal un
//     mot tapé vite et gardait le « ^ » d'une touche morte ;
//  4. écrire dans un bloc proposé à la suppression (03/12/2026) : `@y/prosemirror`
//     défait la frappe aussitôt (« applyDelta failed - reverting »), sans rien
//     dire ; une ligne vide proposée à la suppression ne se voit pas, et la
//     frappe y disparaissait sans explication.
//  5. créer un paragraphe dans un bloc proposé à l'ajout, ou juste avant ou juste après lui
//     (04/12/2026) : il devient lui-même une correction, sans rien dire, et la frappe y est
//     ensuite refusée après sa première lettre ; changer le type du bloc qui précède un bloc
//     proposé (paragraphe en titre) : il sort du texte principal et devient une correction.
// Libres, mesurés sans dommage : effacer le signe juste avant ou juste après,
// écrire et effacer dans les mots voisins, mettre en forme (même par-dessus),
// coller à côté, couper le paragraphe après la correction, y fusionner le
// suivant. Les « modifications de mise en forme » (`y-attributed-format`) ne
// sont pas protégées : aucune correction de mise en forme n'existe chez nous,
// seuls des artefacts d'affichage portent cette marque (un commentaire
// supprimé ou résolu bloquait ainsi les mots autour de lui).
// Elle laisse passer ce qui vient de la collaboration (autres personnes,
// acceptation et refus des corrections). Chaque refus appelle `refuser(code)`,
// au plus une fois par seconde, pour que l'application le dise.
// À retirer quand l'amont corrige ces défauts.
// Écrite comme si elle devait partir en amont : BlockNote et ProseMirror seulement.
import { createExtension } from '@blocknote/core'
import { Plugin } from 'prosemirror-state'

const CODE = 'edition-contre-suggestion'

/** Les marques par lesquelles `@y/prosemirror` montre une correction à arbitrer. */
const AJOUT = 'y-attributed-insert'
const SUPPRESSION = 'y-attributed-delete'
const MARQUES = new Set([AJOUT, SUPPRESSION])

const marque = (noeud, noms) => noeud.marks.some((m) => noms.has(m.type.name))

/**
 * Les corrections d'un bloc de texte, en positions relatives au bloc (0 = début
 * de son contenu) : chaque suite de contenus marqués, sans marge.
 * @param {import('prosemirror-model').Node} bloc
 * @param {Set<string>} [noms]  les marques comptées (par défaut : ajouts et suppressions)
 * @returns {Array<[number, number]>}
 */
export function zonesDuBloc(bloc, noms = MARQUES) {
  const plages = []
  bloc.forEach((enfant, decalage) => {
    if (!marque(enfant, noms)) return
    const fin = decalage + enfant.nodeSize
    const derniere = plages[plages.length - 1]
    if (derniere && derniere[1] === decalage) derniere[1] = fin
    else plages.push([decalage, fin])
  })
  return plages
}

/** Les corrections (positions du document) des blocs de texte que touche [de, a]. */
function corrections(doc, de, a, noms = MARQUES) {
  const plages = []
  const debut = Math.max(0, Math.min(de, a))
  const fin = Math.min(doc.content.size, Math.max(de, a))
  doc.nodesBetween(debut, fin, (noeud, pos) => {
    if (!noeud.isTextblock) return true
    for (const [x, y] of zonesDuBloc(noeud, noms)) plages.push([pos + 1 + x, pos + 1 + y])
    return false
  })
  return plages
}

/** La plage [de, a] recouvre-t-elle le contenu d'une correction (au moins un signe) ? */
export function recouvreUneCorrection(doc, de, a) {
  return de < a && corrections(doc, de, a).some(([x, y]) => x < a && y > de)
}

const AJOUTS = new Set([AJOUT])
const SUPPRESSIONS = new Set([SUPPRESSION])

/**
 * Ce qu'on écrirait à cette position toucherait-il une correction ? Dans un ajout proposé, bornes
 * comprises : un voisin de la frappe est un signe de l'ajout, qui l'absorbe. À l'intérieur d'un
 * passage proposé à la suppression : il serait coupé en deux. Mesuré le 04/12/2026 : le signe qui
 * suit un ajout et les deux bords d'une suppression sont sans effet.
 */
export function auContactDUneCorrection(doc, pos) {
  return (
    corrections(doc, pos, pos, AJOUTS).some(([x, y]) => x <= pos && pos <= y) ||
    corrections(doc, pos, pos, SUPPRESSIONS).some(([x, y]) => x < pos && pos < y)
  )
}

/** La position est-elle dans un bloc proposé à la suppression (lui, ou un bloc qui le contient) ? */
export function dansUnBlocSupprime(doc, pos) {
  const $pos = doc.resolve(pos)
  for (let d = $pos.depth; d > 0; d--)
    if ($pos.node(d).marks.some((m) => m.type.name === 'y-attributed-delete')) return true
  return false
}

/** La fin du contenu du bloc de texte où tombe `pos` (ou `pos`, hors d'un bloc de texte). */
function finDuBloc(doc, pos) {
  const $pos = doc.resolve(pos)
  return $pos.parent.isTextblock ? $pos.end() : pos
}

/** Une transaction vient-elle de la collaboration plutôt que de la personne ?
 * (Conventions publiques de `@y/prosemirror` : `y-sync-transaction` est posé
 * sur tout ce que la liaison applique, la clé `y-sync$` sur ses commandes.) */
const collaboration = (tr) =>
  tr.getMeta('y-sync-transaction') != null || tr.getMeta('y-sync$') != null || tr.getMeta('y-sync-append') != null

/**
 * Une étape, appliquée au document `doc`, abîmerait-elle une correction ?
 * @param {any} etape  une étape de ProseMirror
 * @param {import('prosemirror-model').Node} doc  le document d'avant l'étape
 */
function abimeUneCorrection(etape, doc) {
  // Mise en forme, commentaire, attribut d'un bloc : sans dommage.
  if (etape.mark || typeof etape.from !== 'number' || typeof etape.to !== 'number') return false
  const { from: de, to: a, slice: tranche } = etape
  // Un bloc enveloppé, sorti ou changé de type autour de son contenu : le contenu est déplacé.
  if (typeof etape.gapFrom === 'number') return recouvreUneCorrection(doc, de, a)
  if (!tranche) return false
  // 4. Un ajout dans un bloc proposé à la suppression.
  if (tranche.content.size > 0 && (dansUnBlocSupprime(doc, de) || dansUnBlocSupprime(doc, a))) return true
  // 1. Le contenu d'une correction effacé ou remplacé.
  if (recouvreUneCorrection(doc, de, a)) return true
  // 2. Une coupure ou une fusion : tout ce qui suit, jusqu'à la fin du bloc d'arrivée, est déplacé.
  const $de = doc.resolve(de)
  const structure = tranche.openStart > 0 || tranche.openEnd > 0 || !$de.sameParent(doc.resolve(a))
  if (structure) {
    // Un bloc vide qu'on retire devant une correction ne la déplace pas (mesuré : c'est lui qui part).
    if (tranche.content.size === 0 && $de.parent.isTextblock && $de.parent.content.size === 0) return false
    return recouvreUneCorrection(doc, de, finDuBloc(doc, a))
  }
  // 3. Un ajout au contact d'une correction.
  if (tranche.content.size === 0) return false
  return auContactDUneCorrection(doc, de) || auContactDUneCorrection(doc, a)
}

const estUnAjout = (noeud) => noeud.marks.some((m) => m.type.name === AJOUT)

/** Les blocs d'un document (les nœuds qui portent un attribut `id`) : identifiant → type de leur contenu. */
function blocsParIdentifiant(doc) {
  const vus = new Map()
  doc.descendants((noeud) => {
    if (noeud.attrs.id != null) vus.set(noeud.attrs.id, noeud.firstChild?.type.name)
  })
  return vus
}

/**
 * 5. La transaction crée-t-elle un bloc dans un bloc proposé à l'ajout, ou juste avant ou juste
 * après lui ? Ce bloc devient lui-même une correction (son voisin, dans Yjs, est un ajout proposé).
 * Un bloc est créé s'il n'a pas encore d'identifiant, si son identifiant n'existait pas, ou s'il
 * répète celui d'un bloc qui le précède (une coupure simple recopie l'identifiant, et le bloc neuf
 * est le second ; BlockNote, lui, crée le bloc sans identifiant et le lui donne ensuite).
 * Changer le type du bloc qui précède un bloc proposé (paragraphe en titre) le recrée dans Yjs :
 * il sort du texte principal et devient une correction (mesuré le 04/12/2026) ; refusé aussi.
 * Le type du bloc qui le suit se change sans dommage (mesuré).
 */
export function creeUnBlocContreUnAjout(tr) {
  // La frappe et les ajouts en ligne ne créent pas de bloc : rien à parcourir.
  const structure = (t) =>
    t && t.content.size > 0 && (t.openStart > 0 || t.openEnd > 0 || !t.content.firstChild.isInline)
  if (!tr.steps.some((etape) => structure(etape.slice))) return false
  // Sans bloc proposé à l'ajout, rien à juger (un seul parcours, arrêté au premier trouvé).
  let ajout = false
  tr.doc.descendants((noeud) => {
    if (!ajout && estUnAjout(noeud)) ajout = true
    return !ajout
  })
  if (!ajout) return false
  const avant = blocsParIdentifiant(tr.before)
  const vus = new Set()
  const cree = (noeud) => {
    if (!('id' in noeud.attrs)) return false
    const id = noeud.attrs.id
    if (id == null || !avant.has(id) || vus.has(id)) return true
    vus.add(id)
    return false
  }
  const changeDeType = (noeud) =>
    noeud.attrs.id != null && avant.has(noeud.attrs.id) && avant.get(noeud.attrs.id) !== noeud.firstChild?.type.name
  let trouve = false
  const visiter = (parent, dansUnAjout) => {
    for (let i = 0; i < parent.childCount && !trouve; i++) {
      const noeud = parent.child(i)
      const precedent = i > 0 ? parent.child(i - 1) : null
      const suivant = i + 1 < parent.childCount ? parent.child(i + 1) : null
      const contre = (precedent && estUnAjout(precedent)) || (suivant && estUnAjout(suivant))
      if (cree(noeud) && (dansUnAjout || estUnAjout(noeud) || contre)) trouve = true
      else if (changeDeType(noeud) && suivant && estUnAjout(suivant)) trouve = true
      else visiter(noeud, dansUnAjout || estUnAjout(noeud))
    }
  }
  visiter(tr.doc, false)
  return trouve
}

/** La transaction locale `tr` abîmerait-elle une correction ? */
export function changeUneSuggestion(tr) {
  if (!tr.docChanged || collaboration(tr) || tr.getMeta('appendedTransaction')) return false
  if (creeUnBlocContreUnAjout(tr)) return true
  if (!tr.steps.some((etape, i) => abimeUneCorrection(etape, tr.docs[i]))) return false
  return !retireSeulementUnBlocVide(tr)
}

/** Les blocs de texte d'un document, dans l'ordre. */
function blocsDeTexte(doc) {
  const blocs = []
  doc.descendants((noeud) => {
    if (!noeud.isTextblock) return true
    blocs.push(noeud)
    return false
  })
  return blocs
}

/**
 * La transaction ne fait-elle, au bout du compte, que retirer un bloc de texte vide ? BlockNote retire
 * un paragraphe vide placé devant un autre en supprimant celui-ci et en le recopiant à la place du
 * vide : étape par étape, la correction semble déplacée ; au bout du compte rien n'a bougé, et la
 * liaison avec Yjs ne retire que le bloc vide (mesuré le 24/11/2026).
 */
function retireSeulementUnBlocVide(tr) {
  const avant = blocsDeTexte(tr.before)
  const apres = blocsDeTexte(tr.doc)
  if (apres.length !== avant.length - 1) return false
  let retire = false
  for (let i = 0, j = 0; i < avant.length; i++) {
    if (j < apres.length && avant[i].eq(apres[j])) j++
    else if (!retire && avant[i].content.size === 0) retire = true
    else return false
  }
  return retire
}

export const extensionGardeSuggestions = createExtension(({ options }) => {
  const actif = options.actif ?? (() => false)
  const refuser = options.refuser ?? (() => {})
  let dernier = 0
  const non = () => {
    const maintenant = Date.now()
    if (maintenant - dernier > 1000) refuser(CODE)
    dernier = maintenant
    return true
  }
  return {
    key: 'gardeSuggestions',
    prosemirrorPlugins: [
      new Plugin({
        props: {
          // La frappe : refusée avant d'atteindre la page.
          // Même jugement que pour toute transaction, sur la frappe qu'elle ferait.
          handleTextInput: (vue, de, a, texte) =>
            actif() && changeUneSuggestion(vue.state.tr.insertText(texte, de, a)) ? non() : false,
        },
        // Tout le reste (commandes, collage, dépôt, coupe, annulation).
        filterTransaction: (tr) => !(actif() && changeUneSuggestion(tr) && non()),
      }),
    ],
  }
})
