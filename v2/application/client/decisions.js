// Format S : les corrections une par une, avec « Annuler » (Sylvain, 31/12/2026, « 1 a 8 », point 5). Accepter une
// correction, c'est écrire dans le texte partagé ; l'annuler ensuite ne la rendrait pas telle qu'elle était (auteur,
// proposition). La décision attend donc quelques secondes avant d'être appliquée : la correction quitte la liste
// tout de suite, le texte en montre le résultat, et « Annuler » la rend, sans que rien ne soit parti. Une nouvelle décision, la feuille fermée, le
// mode changé ou la page quittée appliquent celle qui attend. Si la page meurt avant, la correction est toujours là, à arbitrer.
import { useEffect, useRef, useState } from 'react'

/**
 * @param {{ liste: any[], accepter: (s: any) => void, refuser: (s: any) => void, retrouver: (s: any) => any,
 *   apercu: (geste?: string, s?: any) => void } | null} suggestions
 *   la liste et les gestes de l'éditeur
 * @param {number} delai  en millisecondes
 */
export function useDecisions(suggestions, delai) {
  const [enAttente, setEnAttente] = useState(null)
  const attente = useRef(null)
  const actuelles = useRef(suggestions)
  actuelles.current = suggestions
  // Appliquées, mais encore dans la liste, que l'éditeur ne refait qu'au repos.
  const appliquees = useRef([])
  const listeVue = useRef(null)
  if (listeVue.current !== suggestions) {
    listeVue.current = suggestions
    appliquees.current = []
  }
  const retenir = (decision) => {
    attente.current = decision
    setEnAttente(decision)
  }
  const appliquer = () => {
    const decision = attente.current
    if (!decision) return
    clearTimeout(decision.minuteur)
    retenir(null)
    const s = actuelles.current?.retrouver(decision.s)
    if (s) {
      appliquees.current = [...appliquees.current, s]
      actuelles.current[decision.geste](s)
    }
    // Après le geste : le texte passe du résultat montré au résultat écrit, sans revenir en arrière.
    actuelles.current?.apercu()
  }
  const appliquerActuel = useRef(appliquer)
  appliquerActuel.current = appliquer
  // La page quittée ou mise de côté : le téléphone peut ne jamais la rendre.
  useEffect(() => {
    const quitter = () => document.visibilityState === 'hidden' && appliquerActuel.current()
    const partir = () => appliquerActuel.current()
    document.addEventListener('visibilitychange', quitter)
    window.addEventListener('pagehide', partir)
    return () => {
      document.removeEventListener('visibilitychange', quitter)
      window.removeEventListener('pagehide', partir)
      appliquerActuel.current()
    }
  }, [])
  const cachee = enAttente ? suggestions?.retrouver(enAttente.s) : null
  // Sa place dans le texte a pu bouger : la suivre, pour la retrouver parmi d'autres semblables.
  useEffect(() => {
    if (cachee && attente.current) attente.current.s = cachee
  }, [cachee])
  return {
    /** Les corrections qui restent à décider. */
    liste: (suggestions?.liste ?? []).filter((s) => s !== cachee && !appliquees.current.includes(s)),
    /** La décision qui attend : `{ geste: 'accepter' | 'refuser', s }`, ou `null`. */
    enAttente,
    decider: (geste, s) => {
      appliquer()
      retenir({ geste, s, minuteur: setTimeout(() => appliquerActuel.current(), delai) })
      actuelles.current?.apercu(geste, s)
    },
    /** Rend la correction à la liste. */
    annuler: () => {
      clearTimeout(attente.current?.minuteur)
      retenir(null)
      actuelles.current?.apercu()
    },
    appliquer,
  }
}
