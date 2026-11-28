// Page d'essai du clavier (Sylvain, 28/11/2026 : « une maquette en ligne […] sur une page isolée de test ») :
// un bandeau réduit (le titre, et « Terminer » en coche quand on écrit), une ligne d'explication, l'éditeur.
// Présentation seule. Le bandeau dit sa hauteur à la feuille du téléphone, comme celui de la page d'édition :
// la barre de mise en forme se cale dessous (css.telephone.palette). Étude : docs/v2-format-S-clavier-etude.md.
import { ActionIcon, Alert, Text } from '@mantine/core'
import { useEffect, useRef } from 'react'
import { REGLAGES } from '../reglages.js'
import { PictoDe } from '../pictos.jsx'

/**
 * @param {{ titre: string, aide: string, libelles: { terminer: string }, enEcriture: boolean,
 *   surTerminer: () => void, editeur: any }} p
 */
export function PageEssaiClavier({ titre, aide, libelles, enEcriture, surTerminer, editeur }) {
  const bandeau = useRef(null)
  useEffect(() => {
    const el = bandeau.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const racine = document.documentElement
    const noter = () =>
      racine.style.setProperty(
        '--amend-bandeau-hauteur',
        `${el.offsetHeight + (parseFloat(getComputedStyle(el).top) || 0)}px`,
      )
    const suivi = new ResizeObserver(noter)
    suivi.observe(el)
    noter()
    // La feuille de l'essai ne vaut que sur cette page.
    racine.setAttribute('data-amend-essai', 'clavier')
    return () => {
      suivi.disconnect()
      racine.style.removeProperty('--amend-bandeau-hauteur')
      racine.removeAttribute('data-amend-essai')
    }
  }, [])
  return (
    <>
      <header className="amend-bandeau" ref={bandeau}>
        <div className="amend-bandeau-titre">
          <Text {...REGLAGES.titreTelephone}>{titre}</Text>
        </div>
        {enEcriture ? (
          <ActionIcon aria-label={libelles.terminer} onClick={surTerminer} {...REGLAGES.essaiClavier.terminer}>
            <PictoDe role="choisi" />
          </ActionIcon>
        ) : null}
      </header>
      <main>
        <Alert>{aide}</Alert>
        {editeur}
      </main>
    </>
  )
}
