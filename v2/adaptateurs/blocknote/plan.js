// Adaptateur BlockNote (couche 2) : le plan du document (volet « Plan » des
// formats S, M et L).
//
// Plan, comme le sommaire de Docs (`useHeadingStore.tsx`, `Heading.tsx`,
// `TableContentSideBar.tsx`) : les titres du document, tenus à jour à chaque
// modification ; aller à un titre place le curseur à sa fin et le fait
// défiler jusqu'à lui, sans donner le focus sur écran tactile (le clavier
// s'ouvrirait) ; le titre courant est le premier encore visible en haut de
// l'écran. Écart : nos titres vont du niveau 1 au niveau 5 (Docs : 1 à 3).

import { TYPE_TITRE } from '../../extensions/titres/index.js'

/** Le texte d'un contenu en ligne de BlockNote (texte et liens). */
function texteDe(contenu) {
  if (!Array.isArray(contenu)) return ''
  return contenu.map((c) => (c.type === 'text' ? c.text : c.type === 'link' ? texteDe(c.content) : '')).join('')
}

/**
 * Les titres d'une liste de blocs BlockNote, dans l'ordre du texte, enfants compris.
 * @param {Array<any>} blocs
 * @returns {Array<{ cle: string, niveau: number, libelle: string }>}
 */
export function titresDe(blocs) {
  const titres = []
  const parcourir = (liste) => {
    for (const b of liste ?? []) {
      if (b.type === 'heading')
        titres.push({ cle: b.id, niveau: Number(b.props?.level) || 1, libelle: texteDe(b.content) })
      parcourir(b.children)
    }
  }
  parcourir(blocs)
  return titres
}

/**
 * Le titre par lequel le texte commence (bloc « Titre », ou titre de section), sur une ligne ; `null` si son
 * premier bloc écrit est autre chose. Pour proposer un nom à un document sans titre (30/12/2026).
 * @param {Array<any>} blocs
 * @returns {string | null}
 */
export function premierTitreDe(blocs) {
  for (const b of blocs ?? []) {
    const texte = texteDe(b.content).replace(/\s+/g, ' ').trim()
    if (b.type === 'heading' || b.type === TYPE_TITRE) {
      if (texte) return texte
    } else if (texte || b.type !== 'paragraph') return null
  }
  return null
}

/** Le haut de la zone qui fait défiler le texte : celle de la coquille quand
 * le texte défile seul (formats M et L), sinon l'écran. */
function hautDeLaZone(el) {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY
    if (o === 'auto' || o === 'scroll') return n.getBoundingClientRect().top
  }
  return 0
}

/** Le premier titre encore visible en haut de la zone du texte (comme Docs) ;
 * si tous sont passés, le dernier (écart avec Docs, qui revient au premier). */
export function titreCourant(racine, titres) {
  let haut = null
  for (const t of titres) {
    const el = racine?.querySelector(`[data-id="${CSS.escape(t.cle)}"]`)
    if (!el) continue
    haut ??= hautDeLaZone(el)
    if (el.getBoundingClientRect().top >= haut) return t.cle
  }
  return titres.at(-1)?.cle ?? null
}

/**
 * Aller à un titre : curseur à sa fin, titre amené à l'écran ; le focus
 * seulement hors écran tactile.
 */
export function allerAuTitre(editeur, cle, { focaliser }) {
  if (focaliser) editeur.focus()
  editeur.setTextCursorPosition(cle, 'end')
  editeur.domElement
    ?.querySelector(`[data-id="${CSS.escape(cle)}"]`)
    ?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}
