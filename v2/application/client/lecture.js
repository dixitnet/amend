// Où l'on s'est arrêté de lire, au format S (Sylvain, 31/12/2026, « 1 a 8 », point 2 : « Reprendre » là où l'on
// s'était arrêté). Propre à ce navigateur, une commodité perdue sans conséquence : l'identifiant du dernier document
// lu et celui du bloc en haut de l'écran, jamais un mot du texte.
import { useCallback, useEffect, useRef } from 'react'

const CLE = 'amend.lecture'
/** Le texte arrive du serveur : on cherche le bloc jusque-là, puis on renonce. */
const ESSAIS = 40
const ESSAI_MS = 250

function lire(docId) {
  try {
    const { document, bloc } = JSON.parse(localStorage.getItem(CLE)) ?? {}
    return document === docId && typeof bloc === 'string' ? bloc : null
  } catch {
    return null
  }
}

/**
 * Reprend la lecture de ce document à son ouverture, et note où elle en est. La personne qui touche l'écran avant garde la main.
 * @param {{ docId: string, controle: { current: any }, actif: boolean }} o
 * @returns {(bloc: string) => void}  à appeler quand la lecture a bougé
 */
export function useLecture({ docId, controle, actif }) {
  const reprise = useRef(false)
  useEffect(() => {
    const bloc = actif ? lire(docId) : null
    if (!bloc) return undefined
    reprise.current = true
    let essais = 0
    const arreter = () => {
      reprise.current = false
      clearInterval(minuterie)
      document.removeEventListener('pointerdown', arreter)
    }
    const minuterie = setInterval(() => {
      if (controle.current?.revenirAuBloc(bloc) || ++essais >= ESSAIS) arreter()
    }, ESSAI_MS)
    document.addEventListener('pointerdown', arreter)
    return arreter
  }, [docId])
  return useCallback(
    (bloc) => {
      if (reprise.current) return
      try {
        localStorage.setItem(CLE, JSON.stringify({ document: docId, bloc }))
      } catch {
        // stockage refusé (navigation privée) : sans conséquence
      }
    },
    [docId],
  )
}
