// Page d'essai du clavier (Sylvain, 28/11/2026 : « une maquette en ligne […] sur une page isolée de test ») :
// le bandeau d'un document clavier fermé, la barre de mise en forme à sa place quand on écrit, une mention, l'éditeur.
// Présentation seule. Le bandeau dit sa hauteur à la feuille du téléphone, comme celui de la page d'édition :
// la barre de mise en forme se cale dessous (css.telephone.palette). Étude : docs/v2-format-S-clavier-etude.md.
import { ActionIcon, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { REGLAGES } from '../reglages.js'
import { PictoDe } from '../pictos.jsx'
import { EtatConnexion } from './Coquille.jsx'

/**
 * Clavier fermé, le bandeau est celui d'un document (volet gauche, état, titre, « … », volet droit ; ici sans
 * effet) ; pendant qu'on écrit, la barre de mise en forme prend sa place, avec « Terminer » en coche (Sylvain,
 * 28/11/2026 : « bandeau titre clavier fermé / bandeau style clavier ouvert »).
 * @param {{ titre: string, mention: string,
 *   libelles: { terminer: string, gauche: string, droite: string, actions: string, etat: string },
 *   enEcriture: boolean, surTerminer: () => void,
 *   editeur: (emplacement: Element | null) => any }} p
 *   `editeur` reçoit la place de la barre dans le bandeau (ou rien)
 */
export function PageEssaiClavier({ titre, mention, libelles, enEcriture, surTerminer, editeur }) {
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
    if (!el || !zone) return undefined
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
  }, [])
  return (
    <div data-amend-cadre-fixe="" ref={cadre}>
      <header className="amend-bandeau" data-amend-ecriture={enEcriture ? '' : undefined} ref={bandeau}>
        {enEcriture ? (
          <>
            <div className="amend-bandeau-barre" ref={setEmplacement} />
            <ActionIcon aria-label={libelles.terminer} onClick={surTerminer} {...REGLAGES.essaiClavier.terminer}>
              <PictoDe role="choisi" />
            </ActionIcon>
          </>
        ) : (
          <>
            <ActionIcon aria-label={libelles.gauche}>
              <PictoDe role="plan" />
            </ActionIcon>
            <EtatConnexion libelle={libelles.etat} connexion="connecte" />
            <div className="amend-bandeau-titre">
              <Text {...REGLAGES.titreTelephone}>{titre}</Text>
            </div>
            <ActionIcon aria-label={libelles.actions}>
              <PictoDe role="autres" />
            </ActionIcon>
            <ActionIcon aria-label={libelles.droite}>
              <PictoDe role="modifications" />
            </ActionIcon>
          </>
        )}
      </header>
      <main>
        <Text>{mention}</Text>
        {editeur(enEcriture ? emplacement : null)}
      </main>
    </div>
  )
}
