// La couleur d'une personne (curseur, présence, corrections) : une des couleurs
// de la palette de Mantine, stable pour un même identifiant. Le gris et le noir
// de la palette sont laissés de côté : un curseur de ces couleurs se confondrait
// avec le texte. La valeur est la variable de Mantine (`-filled`), qui suit le
// mode clair ou sombre.
//
// Couleurs réservées (Sylvain, 19/11/2026) : le jaune aux commentaires (le
// surlignage de BlockNote, comme Docs) et le vert du picto d'amend.ink aux
// agents, Margo et Claude ; le citron vert et le sarcelle, voisins du vert,
// sortent aussi de la palette des personnes. Restent huit teintes.
import { DEFAULT_THEME } from '@mantine/core'
import { REGLAGES } from './reglages.js'

const RESERVEES = ['gray', 'dark', 'yellow', 'green', 'lime', 'teal']
const COULEURS_AUTEURS = Object.keys(DEFAULT_THEME.colors).filter((n) => !RESERVEES.includes(n))

export function couleurAuteur(id) {
  let h = 0
  for (const c of String(id)) h = (h * 31 + c.codePointAt(0)) >>> 0
  return `var(--mantine-color-${COULEURS_AUTEURS[h % COULEURS_AUTEURS.length]}-filled)`
}

/** L'avatar d'une personne en image (SVG dans une adresse `data:`), pour les commentaires de BlockNote, qui n'en
 * acceptent pas d'autre : ses initiales à sa couleur, comme son rond du bandeau (Sylvain, 30/12/2026 ; même montage
 * que Docs, `avatarUrlFromName`). `couleur` : celle de `couleurAuteur` ou `COULEUR_AGENTS` ; le fond translucide
 * convient au clair et au sombre. */
export function avatarEnImage(nom, couleur) {
  const mots = String(nom).trim().split(/\s+/)
  const lettres = mots.length > 1 ? mots.slice(0, 2).map((m) => [...m][0]) : [...mots[0]].slice(0, 2)
  const initiales = lettres
    .join('')
    .toUpperCase()
    .replace(/[&<>]/g, (c) => `&#${c.codePointAt(0)};`)
  const { nuance, fond, corps, graisse } = REGLAGES.avatarEnImage
  // La nuance dite par la variable (celle des agents), ou celle de `filled`.
  const [, famille, chiffre] = /--mantine-color-([a-z]+)-(\d)?/.exec(couleur) ?? []
  const teinte = (DEFAULT_THEME.colors[famille] ?? DEFAULT_THEME.colors.gray)[chiffre ?? nuance]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 26"><rect width="26" height="26" fill="${teinte}" fill-opacity="${fond}"/><text x="13" y="${13 + corps * 0.36}" text-anchor="middle" font-family="sans-serif" font-weight="${graisse}" font-size="${corps}" fill="${teinte}">${initiales}</text></svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

/** La couleur des agents (Margo, Claude par le connecteur) : le vert qu'avait le picto
 * d'amend.ink jusqu'au 13/12/2026 (nuance 8 du vert de Mantine), la même pour les deux. */
export const COULEUR_AGENTS = 'var(--mantine-color-green-8)'
