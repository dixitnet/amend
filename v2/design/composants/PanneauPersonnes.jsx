// Composant de présentation des personnes du back-office (Sylvain, 02/12/2026, « un écran pour suivre les
// utilisateurs et évaluer leur activité. Simple. ») : une recherche, puis une ligne par personne et son activité.
// Mantine sans réglage (un tableau large défile dans sa zone sur un petit écran) ; il n'appelle rien : les lignes,
// déjà filtrées et mises en forme, et les textes viennent de l'application.
import { Stack, Text, TextInput, ScrollArea, Table } from '@mantine/core'

const COLONNES = ['personne', 'inscription', 'activite', 'crees', 'ouverts', 'demandes', 'signes']

/**
 * @param {{
 *   libelles: { note: string, recherche: string, aucune: string,
 *     colonnes: { personne: string, inscription: string, activite: string, crees: string, ouverts: string,
 *       demandes: string, signes: string } },
 *   recherche: string, surRecherche: (texte: string) => void, suite?: string | null,
 *   lignes: Array<{ cle: string, nom: string, courriel: string, inscription: string, activite: string,
 *     crees: string, ouverts: string, demandes: string, signes: string }>,
 * }} props
 */
export function PanneauPersonnes({ libelles, recherche, surRecherche, lignes, suite = null }) {
  return (
    <Stack>
      <Text>{libelles.note}</Text>
      <TextInput
        type="search"
        label={libelles.recherche}
        value={recherche}
        onChange={(e) => surRecherche(e.currentTarget.value)}
      />
      {lignes.length ? (
        <ScrollArea type="auto">
          <Table>
            <Table.Thead>
              <Table.Tr>
                {COLONNES.map((c) => (
                  <Table.Th key={c}>{libelles.colonnes[c]}</Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {lignes.map((l) => (
                <Table.Tr key={l.cle}>
                  <Table.Td>
                    {l.nom ? <Text>{l.nom}</Text> : null}
                    <Text>{l.courriel}</Text>
                  </Table.Td>
                  <Table.Td>{l.inscription}</Table.Td>
                  <Table.Td>{l.activite}</Table.Td>
                  <Table.Td>{l.crees}</Table.Td>
                  <Table.Td>{l.ouverts}</Table.Td>
                  <Table.Td>{l.demandes}</Table.Td>
                  <Table.Td>{l.signes}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </ScrollArea>
      ) : (
        <Text role="status">{libelles.aucune}</Text>
      )}
      {suite ? <Text role="note">{suite}</Text> : null}
    </Stack>
  )
}
