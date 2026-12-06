// Adaptateur BlockNote (couche 2) : la liste des notes de bas de page, pour
// l'onglet « Notes » du volet droit (Sylvain, 06/12/2026, docs/v2-notes-plan.md).
// Ni Docs ni BlockNote n'ont de notes ; le montage suit celui du plan
// (`plan.js`, lui-même repris du sommaire de Docs) : une liste tenue à jour,
// et un geste pour amener le texte à l'un de ses éléments.
//
// Une note n'a pas d'identifiant : elle est désignée par son rang dans le
// texte, celui que le numéro affiche. Entre la lecture de la liste et un
// geste, une autre personne a pu ajouter ou retirer une note : avant d'écrire,
// on vérifie que la note de ce rang porte bien le texte qu'on a lu.
import { TYPE_NOTE } from '../../extensions/note/index.js'

/** Les appels de note à l'écran, dans l'ordre du texte. */
const appels = (editeur) => [...(editeur.domElement?.querySelectorAll('[data-amend-note]') ?? [])]

/**
 * Les notes du document, dans l'ordre du texte.
 * @returns {Array<{ texte: string, etat: 'ajout' | 'suppression' | null }>}
 *   `etat` : la note est proposée à l'ajout ou à la suppression (suggestion en attente)
 */
export function notesDe(editeur) {
  return appels(editeur).map((el) => ({
    texte: el.getAttribute('data-texte') ?? '',
    etat: el.closest('del') ? 'suppression' : el.closest('ins') ? 'ajout' : null,
  }))
}

/** Le rang d'un appel de note cliqué, ou -1. */
export const rangDeLAppel = (editeur, el) => appels(editeur).indexOf(el)

/** Amener le texte à l'appel de la note de ce rang, sans y mettre le curseur. */
export function allerALaNote(editeur, rang) {
  appels(editeur)[rang]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

/** La position, dans le document, de la note de ce rang si elle porte bien ce texte ; sinon `null`. */
function positionDeLaNote(editeur, rang, texte) {
  let n = -1
  let trouvee = null
  editeur.prosemirrorState.doc.descendants((noeud, pos) => {
    if (trouvee !== null || noeud.type.name !== TYPE_NOTE) return trouvee === null
    n++
    if (n === rang && String(noeud.attrs.texte ?? '') === texte) trouvee = { pos, taille: noeud.nodeSize }
    return false
  })
  return trouvee
}

/**
 * Écrire le texte d'une note ; vide, la note est retirée.
 * @param {number} rang  son rang dans le texte
 * @param {string} ancien  le texte qu'elle portait quand on l'a lue
 * @param {string} texte  le nouveau texte, déjà typographié
 * @returns {boolean}  faux quand la note n'est plus celle qu'on a lue : rien n'est écrit
 */
export function ecrireLaNote(editeur, rang, ancien, texte) {
  const note = positionDeLaNote(editeur, rang, ancien)
  if (!note) return false
  if (texte === ancien) return true
  editeur.transact((tr) =>
    texte ? tr.setNodeAttribute(note.pos, 'texte', texte) : tr.delete(note.pos, note.pos + note.taille),
  )
  return true
}
