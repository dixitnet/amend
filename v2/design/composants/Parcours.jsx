// Composant de présentation : aller d'un élément à l'autre d'une liste (résultats d'une recherche, corrections),
// le rang entre les deux flèches (30/12/2026). Mantine tel quel ; textes déjà traduits.
import { ActionIcon, Group, Text } from '@mantine/core'
import { REGLAGES } from '../reglages.js'
import { PictoDe } from '../pictos.jsx'

/**
 * @param {{ texte: string, libelles: { precedent: string, suivant: string }, vide?: boolean,
 *   surAller: (pas: 1 | -1) => void }} p
 */
export function Parcours({ texte, libelles, vide = false, surAller }) {
  return (
    <Group {...REGLAGES.parcours.ligne}>
      <ActionIcon aria-label={libelles.precedent} disabled={vide} onClick={() => surAller(-1)}>
        <PictoDe role="precedent" />
      </ActionIcon>
      <Text role="status" {...REGLAGES.parcours.texte}>
        {texte}
      </Text>
      <ActionIcon aria-label={libelles.suivant} disabled={vide} onClick={() => surAller(1)}>
        <PictoDe role="suivant" />
      </ActionIcon>
    </Group>
  )
}
