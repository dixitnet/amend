// Composant de présentation : la feuille du bas du format S (Sylvain, 31/12/2026, « 1 a 8 », point 4 ; écart avec
// Docs, dont le volet droit recouvre le texte sur téléphone). Elle prend sa place dans la page, sous le texte, au
// lieu de le recouvrir : le passage dont elle parle reste lisible, et le texte défile au-dessus. Sa hauteur suit son
// contenu, jusqu'à la moitié de la page ; la poignée l'agrandit ou la réduit d'un appui, ou d'un glissement du doigt,
// et un glissement vers le bas la ferme. Valeurs : design/reglages.js et design/feuilles/telephone.css (ADR 0008).
import { useEffect, useRef, useState } from 'react'
import { ActionIcon, Text, UnstyledButton } from '@mantine/core'
import { PictoDe } from '../pictos.jsx'
import { REGLAGES } from '../reglages.js'

const F = REGLAGES.feuille

/**
 * @param {{ titre: string, libelles: { agrandir: string, reduire: string, fermer: string },
 *   surFermer: () => void, children: any }} p  `titre` nomme la feuille et s'affiche en tête
 */
export function Feuille({ titre, libelles, surFermer, children }) {
  const feuille = useRef(null)
  const [haute, setHaute] = useState(false)
  // Le geste en cours : d'où il part, et la hauteur de la feuille à ce moment.
  const geste = useRef(null)
  const glisse = useRef(false)
  // Ouverte d'un appui, elle reçoit le foyer : un lecteur d'écran y entre, et Échap la ferme.
  useEffect(() => {
    if (!feuille.current?.contains(document.activeElement)) feuille.current?.focus({ preventScroll: true })
  }, [])
  const poser = (hauteur) => {
    const style = feuille.current.style
    if (hauteur === null) style.removeProperty('--amend-feuille-hauteur')
    else style.setProperty('--amend-feuille-hauteur', `${hauteur}px`)
  }
  const commencer = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    geste.current = { y: e.clientY, hauteur: feuille.current.getBoundingClientRect().height }
    glisse.current = false
  }
  const suivre = (e) => {
    const depart = geste.current
    if (!depart || (!glisse.current && Math.abs(e.clientY - depart.y) < F.seuil)) return
    glisse.current = true
    poser(depart.hauteur + depart.y - e.clientY)
  }
  const finir = (e) => {
    const depart = geste.current
    geste.current = null
    if (!depart || !glisse.current) return
    poser(null)
    const page = feuille.current.parentElement.getBoundingClientRect().height
    const hauteur = depart.hauteur + depart.y - e.clientY
    if (hauteur < depart.hauteur * F.fermeture) return surFermer()
    setHaute(hauteur > page * F.agrandissement)
  }
  return (
    <section
      ref={feuille}
      role="dialog"
      aria-label={titre}
      tabIndex={-1}
      className="amend-feuille"
      data-haute={haute || undefined}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented) return
        e.stopPropagation()
        surFermer()
      }}
    >
      <UnstyledButton
        className="amend-feuille-poignee"
        aria-label={haute ? libelles.reduire : libelles.agrandir}
        aria-expanded={haute}
        onPointerDown={commencer}
        onPointerMove={suivre}
        onPointerUp={finir}
        onPointerCancel={() => {
          geste.current = null
          poser(null)
        }}
        // Le clic qui suit un glissement n'est pas un appui.
        onClick={() => (glisse.current ? (glisse.current = false) : setHaute((h) => !h))}
      />
      <div className="amend-feuille-entete">
        <Text component="h2" {...F.titre}>
          {titre}
        </Text>
        <ActionIcon aria-label={libelles.fermer} onClick={surFermer}>
          <PictoDe role="fermer" />
        </ActionIcon>
      </div>
      <div className="amend-feuille-corps">{children}</div>
    </section>
  )
}
