// Composant de présentation : la barre « Rechercher et remplacer » (Sylvain, 30/12/2026), entre le bandeau et le
// texte, qu'elle ne recouvre pas. Entrée va au résultat suivant, Maj + Entrée au précédent, Échap ferme, comme
// Docs. Sans `remplacer`, la recherche seule. Mantine tel quel ; textes déjà traduits.
import { useEffect, useRef } from 'react'
import { Button, CloseButton, Group, TextInput } from '@mantine/core'
import { REGLAGES } from '../reglages.js'
import { Parcours } from './Parcours.jsx'

/**
 * @param {{
 *   libelles: { titre: string, rechercher: string, precedent: string, suivant: string, fermer: string },
 *   terme: string, surTerme: (v: string) => void, rang: string, vide: boolean, surAller: (pas: 1 | -1) => void,
 *   appel: number,
 *   remplacer?: { libelle: string, valeur: string, surChange: (v: string) => void, un: string, tout: string,
 *     surUn: () => void, surTout: () => void } | null,
 *   surFermer: () => void,
 * }} p  `appel` : change à chaque ouverture demandée ; le champ reprend alors le focus, son texte sélectionné
 */
export function BarreRecherche({ libelles, terme, surTerme, rang, vide, surAller, appel, remplacer, surFermer }) {
  const champ = useRef(null)
  useEffect(() => {
    champ.current?.focus()
    champ.current?.select()
  }, [appel])
  const surTouche = (geste) => (e) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    geste(e)
  }
  return (
    <Group
      role="search"
      aria-label={libelles.titre}
      className="amend-recherche"
      {...REGLAGES.recherche.barre}
      onKeyDown={(e) => {
        if (e.key === 'Escape') surFermer()
      }}
    >
      <TextInput
        ref={champ}
        aria-label={libelles.rechercher}
        placeholder={libelles.rechercher}
        value={terme}
        onChange={(e) => surTerme(e.currentTarget.value)}
        onKeyDown={surTouche((e) => surAller(e.shiftKey ? -1 : 1))}
      />
      <Parcours texte={rang} libelles={libelles} vide={vide} surAller={surAller} />
      {remplacer ? (
        <>
          <TextInput
            aria-label={remplacer.libelle}
            placeholder={remplacer.libelle}
            value={remplacer.valeur}
            onChange={(e) => remplacer.surChange(e.currentTarget.value)}
            onKeyDown={surTouche(() => !vide && remplacer.surUn())}
          />
          <Button {...REGLAGES.boutonSecondaire} disabled={vide} onClick={remplacer.surUn}>
            {remplacer.un}
          </Button>
          <Button {...REGLAGES.boutonSecondaire} disabled={vide} onClick={remplacer.surTout}>
            {remplacer.tout}
          </Button>
        </>
      ) : null}
      <CloseButton aria-label={libelles.fermer} onClick={surFermer} {...REGLAGES.recherche.fermer} />
    </Group>
  )
}
