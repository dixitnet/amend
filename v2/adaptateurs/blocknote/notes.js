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

let suivante = 0
/**
 * Donner à chaque note de la liste une identité (`cle`) qui la suit d'une lecture à l'autre, quand son texte change
 * ou qu'une autre est ajoutée ou retirée avant elle : le champ où l'on tape reste le même (audit complet du
 * 27/12/2026). Une note n'ayant pas d'identifiant, on rapproche les deux listes : ce qui n'a pas bougé au début et à
 * la fin ; entre les deux, autant de notes qu'avant sont les mêmes, modifiées ; sinon, celles de même texte.
 * `double` : une autre note porte le même texte.
 * @param {Array<{ cle: string, texte: string }>} avant  la liste rendue la dernière fois
 * @param {Array<{ texte: string, etat: string | null }>} notes
 */
export function identifierNotes(avant, notes) {
  let debut = 0
  while (debut < avant.length && debut < notes.length && avant[debut].texte === notes[debut].texte) debut++
  let fin = 0
  const reste = Math.min(avant.length, notes.length) - debut
  while (fin < reste && avant.at(-1 - fin).texte === notes.at(-1 - fin).texte) fin++
  const milieu = avant.slice(debut, avant.length - fin)
  const memeNombre = avant.length === notes.length
  let vue = 0
  const cleDuMilieu = (k) => {
    if (memeNombre) return milieu[k].cle
    const j = milieu.findIndex((a, rang) => rang >= vue && a.texte === notes[debut + k].texte)
    if (j < 0) return `note-${++suivante}`
    vue = j + 1
    return milieu[j].cle
  }
  const fois = new Map()
  for (const n of notes) fois.set(n.texte, (fois.get(n.texte) ?? 0) + 1)
  return notes.map((n, i) => ({
    ...n,
    cle:
      i < debut
        ? avant[i].cle
        : i >= notes.length - fin
          ? avant[avant.length - (notes.length - i)].cle
          : cleDuMilieu(i - debut),
    double: fois.get(n.texte) > 1,
  }))
}

/** Le rang d'un appel de note cliqué, ou -1. */
export const rangDeLAppel = (editeur, el) => appels(editeur).indexOf(el)

/** Amener le texte à l'appel de la note de ce rang, sans y mettre le curseur. */
export function allerALaNote(editeur, rang) {
  appels(editeur)[rang]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

/** La position, dans le document, de la note de ce rang si elle porte bien ce texte (sinon `null`), et le nombre de notes. */
function positionDeLaNote(editeur, rang, texte) {
  let n = -1
  let trouvee = null
  editeur.prosemirrorState.doc.descendants((noeud, pos) => {
    if (noeud.type.name !== TYPE_NOTE) return true
    n++
    if (n === rang && String(noeud.attrs.texte ?? '') === texte) trouvee = { pos, taille: noeud.nodeSize }
    return false
  })
  return { note: trouvee, nombre: n + 1 }
}

/**
 * Écrire le texte d'une note ; vide, la note est retirée.
 * @param {number} rang  son rang dans le texte
 * @param {{ texte: string, double?: boolean, nombre?: number }} lue  la note quand on l'a lue : son texte, si une autre
 *   portait le même, et le nombre de notes d'alors. De deux notes au même texte (« Ibid. »), rien ne dit laquelle est
 *   restée quand le nombre de notes a changé : on n'écrit pas.
 * @param {string} texte  le nouveau texte, déjà typographié
 * @returns {boolean}  faux quand la note n'est plus celle qu'on a lue : rien n'est écrit
 */
export function ecrireLaNote(editeur, rang, lue, texte) {
  const { note, nombre } = positionDeLaNote(editeur, rang, lue.texte)
  if (!note || (lue.double && nombre !== lue.nombre)) return false
  if (texte === lue.texte) return true
  editeur.transact((tr) =>
    texte ? tr.setNodeAttribute(note.pos, 'texte', texte) : tr.delete(note.pos, note.pos + note.taille),
  )
  return true
}
