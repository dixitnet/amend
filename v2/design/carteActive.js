// Crochet de présentation commun aux cartes du volet droit (`PanneauNotes`,
// `PanneauSuggestions`) : la carte choisie depuis le texte (`data-active`)
// vient à l'écran. Le volet peut s'ouvrir à l'instant : la carte est attendue
// un court moment (vingt essais, toutes les 100 ms). Une seule copie (audit
// complet du 21/12/2026 : l'effet était recopié dans les deux panneaux).
import { useEffect } from 'react'

/**
 * @param {{ current: HTMLElement | null }} racine  la liste qui contient les cartes
 * @param {number | null | undefined} active  le rang de la carte choisie
 */
export function useCarteActive(racine, active) {
  useEffect(() => {
    if (active === null || active === undefined) return undefined
    let attente = null
    const montrer = (essais) => {
      const carte = racine.current?.querySelector('[data-active]')
      if (carte?.offsetParent) return carte.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      if (essais > 0) attente = setTimeout(() => montrer(essais - 1), 100)
    }
    montrer(20)
    return () => clearTimeout(attente)
  }, [racine, active])
}
