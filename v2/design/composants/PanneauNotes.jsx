// Composant de présentation : l'onglet « Notes » du volet droit (Sylvain,
// 06/12/2026, docs/v2-notes-plan.md). Les notes de bas de page du document,
// dans l'ordre du texte, une carte chacune, comme les corrections
// (`PanneauSuggestions`, dont il reprend les réglages) : le numéro amène le
// texte à l'appel (`surMontrer`), le texte se modifie sur place et s'enregistre
// quand on le quitte ou à Entrée (`surEnregistrer`) ; en lecture seule, il se
// lit seulement. Une note proposée à l'ajout ou à la suppression porte son
// état (`etat`, un texte). Composants Mantine tels quels ; ses textes lui
// arrivent traduits, les gestes remontent par les fonctions de rappel (le rang
// de la note).
import { Stack, Group, Text, Paper, UnstyledButton, Textarea, Badge } from '@mantine/core'
import { useRef } from 'react'
import { REGLAGES } from '../reglages.js'
import { useCarteActive } from '../carteActive.js'

/**
 * @param {object} p
 * @param {string} p.titre  le nom de la section, pour les lecteurs d'écran
 * @param {Array<{ cle: string, numero: string, texte: string, etat?: string | null }>} p.notes
 * @param {number | null} [p.active]  le rang de la note choisie depuis le texte
 * @param {boolean} [p.lectureSeule]
 * @param {{ aller: (numero: string) => string, texte: (numero: string) => string }} p.libelles
 * @param {(rang: number) => void} [p.surMontrer]
 * @param {(rang: number, texte: string) => void} [p.surEnregistrer]
 */
export function PanneauNotes({
  titre,
  notes,
  active = null,
  lectureSeule = false,
  libelles,
  surMontrer,
  surEnregistrer,
}) {
  const { carte, liste, pile, entete } = REGLAGES.suggestions
  // La note choisie depuis le texte vient à l'écran.
  const racine = useRef(null)
  useCarteActive(racine, active)
  return (
    <Stack component="section" aria-label={titre} ref={racine} {...liste}>
      <Stack component="ol" className="amend-notes-liste" {...liste}>
        {notes.map((n, i) => (
          <Paper component="li" key={n.cle} {...carte} data-active={active === i || undefined}>
            <Stack {...pile}>
              <Group {...entete}>
                <UnstyledButton aria-label={libelles.aller(n.numero)} onClick={() => surMontrer?.(i)}>
                  <Text>{n.numero}</Text>
                </UnstyledButton>
                {n.etat ? <Badge>{n.etat}</Badge> : null}
              </Group>
              {lectureSeule || n.etat ? (
                <Text>{n.texte}</Text>
              ) : (
                <Textarea
                  // Le texte change aussi quand une autre personne le modifie.
                  key={n.texte}
                  aria-label={libelles.texte(n.numero)}
                  defaultValue={n.texte}
                  autosize
                  onBlur={(e) => e.currentTarget.value !== n.texte && surEnregistrer?.(i, e.currentTarget.value)}
                  // Une note tient sur une ligne : Entrée l'enregistre.
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      e.currentTarget.blur()
                    }
                  }}
                />
              )}
            </Stack>
          </Paper>
        ))}
      </Stack>
    </Stack>
  )
}
