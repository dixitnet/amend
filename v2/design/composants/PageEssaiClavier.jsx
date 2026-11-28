// Page d'essai du clavier (Sylvain, 28/11/2026 : « une maquette en ligne […] sur une page isolée de test ») :
// un bandeau réduit (le titre, et « Terminer » en coche quand on écrit), une ligne d'explication, l'éditeur.
// Présentation seule. Le bandeau dit sa hauteur à la feuille du téléphone, comme celui de la page d'édition :
// la barre de mise en forme se cale dessous (css.telephone.palette). Étude : docs/v2-format-S-clavier-etude.md.
import { ActionIcon, Alert, SegmentedControl, Stack, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { REGLAGES } from '../reglages.js'
import { PictoDe } from '../pictos.jsx'

/**
 * @param {{ titre: string, aide: string, libelles: { terminer: string }, enEcriture: boolean,
 *   surTerminer: () => void,
 *   choix: { libelle: string, valeur: string, options: Array<{ value: string, label: string }>, surChange: (v: string) => void },
 *   barreDansLeBandeau: boolean,  le bandeau fait une place à la barre de mise en forme (une seconde ligne)
 *   zoneFixe: boolean,  la page tient dans la zone visible, le texte défile sous le bandeau (position « bandeau »)
 *   editeur: (emplacement: Element | null) => any }} p
 *   `editeur` reçoit cette place (ou rien)
 */
export function PageEssaiClavier({
  titre,
  aide,
  libelles,
  enEcriture,
  surTerminer,
  choix,
  barreDansLeBandeau,
  zoneFixe,
  editeur,
}) {
  const [emplacement, setEmplacement] = useState(null)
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
  // Clavier ouvert, Safari fait glisser la zone visible dans la page : un bandeau collé en haut de la page sort
  // alors de l'écran (Sylvain, 28/11/2026 : « quand on scroll tout le bandeau disparaît »), et le faire suivre
  // la zone visible se voit (« il y a des à-coups clavier ouvert »). Montage de Docs (MainLayout : un cadre de la
  // hauteur de l'écran, le contenu défile dedans) : le cadre prend la hauteur de la zone visible, qui ne change
  // qu'à l'ouverture et à la fermeture du clavier ; la page ne défile plus, seul le texte défile, sous le bandeau.
  const cadre = useRef(null)
  useEffect(() => {
    const el = cadre.current
    const zone = window.visualViewport
    if (!el || !zone || !zoneFixe) return undefined
    const suivre = () => {
      el.style.setProperty('--amend-zone-haut', `${zone.offsetTop}px`)
      el.style.setProperty('--amend-zone-hauteur', `${zone.height}px`)
    }
    zone.addEventListener('scroll', suivre)
    zone.addEventListener('resize', suivre)
    suivre()
    return () => {
      zone.removeEventListener('scroll', suivre)
      zone.removeEventListener('resize', suivre)
      el.style.removeProperty('--amend-zone-haut')
      el.style.removeProperty('--amend-zone-hauteur')
    }
  }, [zoneFixe])
  return (
    <div data-amend-cadre-fixe={zoneFixe ? '' : undefined} ref={cadre}>
      <header className="amend-bandeau" ref={bandeau}>
        <div className="amend-bandeau-titre">
          <Text {...REGLAGES.titreTelephone}>{titre}</Text>
        </div>
        {enEcriture ? (
          <ActionIcon aria-label={libelles.terminer} onClick={surTerminer} {...REGLAGES.essaiClavier.terminer}>
            <PictoDe role="choisi" />
          </ActionIcon>
        ) : null}
        {barreDansLeBandeau ? <div className="amend-bandeau-barre" ref={setEmplacement} /> : null}
      </header>
      <main>
        <Alert>
          <Stack>
            <Text>{aide}</Text>
            <SegmentedControl
              aria-label={choix.libelle}
              data={choix.options}
              value={choix.valeur}
              onChange={choix.surChange}
              {...REGLAGES.essaiClavier.choix}
            />
          </Stack>
        </Alert>
        {editeur(barreDansLeBandeau ? emplacement : null)}
      </main>
    </div>
  )
}
