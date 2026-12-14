// La ligne des alertes (14/12/2026), pour toute l'application : ce que l'écran doit dire tout en haut de la page,
// à trois niveaux (`info`, `alerte`, `urgence`). L'écran d'un document y pose l'état de sa connexion et de son
// enregistrement ; la surveillance des mises à jour, l'annonce du rechargement. Plusieurs alertes à la fois, la
// plus grave en haut. Docs n'a pas d'équivalent (son alerte hors ligne vit dans l'en-tête du document).
import { useSyncExternalStore } from 'react'

const GRAVITE = { urgence: 0, alerte: 1, info: 2 }

let alertes = []
const abonnes = new Set()
const gardes = new Set()

const prevenir = () => abonnes.forEach((f) => f())

/** Pose (ou remplace) l'alerte `cle` : `{ niveau, texte, picto?, action?: { libelle, surClic } }`. */
export function annoncer(cle, alerte) {
  alertes = [...alertes.filter((a) => a.cle !== cle), { ...alerte, cle }].sort(
    (a, b) => GRAVITE[a.niveau] - GRAVITE[b.niveau],
  )
  prevenir()
}

/** Retire l'alerte `cle`, si elle est posée. */
export function retirer(cle) {
  if (!alertes.some((a) => a.cle === cle)) return
  alertes = alertes.filter((a) => a.cle !== cle)
  prevenir()
}

/** Les alertes posées, la plus grave en premier. */
export const alertesPosees = () => alertes

function abonner(f) {
  abonnes.add(f)
  return () => abonnes.delete(f)
}

/** Les alertes à afficher, tenues à jour. */
export const useAlertes = () => useSyncExternalStore(abonner, alertesPosees)

/** Une garde contre le rechargement de la page : `peutPartir()` rend faux tant que quitter la page perdrait quelque
 * chose (des modifications pas encore enregistrées). Rend la fonction qui retire la garde. */
export function garder(peutPartir) {
  gardes.add(peutPartir)
  return () => gardes.delete(peutPartir)
}

/** Vrai si aucune garde ne retient la page. */
export const pageQuittable = () => [...gardes].every((g) => g())
