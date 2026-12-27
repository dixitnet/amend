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
import { useEffect, useRef, useState } from 'react'
import { REGLAGES } from '../reglages.js'
import { useCarteActive } from '../carteActive.js'

/**
 * Le texte d'une note, à modifier sur place. Il suit la note quand une autre personne la change, sauf si l'on est en
 * train d'y taper : la frappe reste, et c'est à l'enregistrement qu'on apprend que la note a changé (audit complet du
 * 27/12/2026). `surEnregistrer(texte, lue)` : `lue` est la note telle qu'on l'a lue avant de taper ; rend faux si
 * rien n'a été écrit, et le texte tapé reste alors dans le champ.
 */
function ChampDeNote({ note, libelle, surEnregistrer }) {
  const [valeur, setValeur] = useState(note.texte)
  // Le texte de départ du champ : différent de `valeur`, une saisie n'est pas enregistrée.
  const depart = useRef(note.texte)
  const lue = useRef(note)
  // Tapé depuis l'entrée dans le champ : y passer sans rien taper n'écrit rien, même après un refus.
  const tape = useRef(false)
  const relire = () => {
    lue.current = note
    depart.current = note.texte
  }
  useEffect(() => {
    if (valeur !== depart.current) return
    relire()
    setValeur(note.texte)
  }, [note])
  const quitter = () => {
    if (!tape.current || valeur === depart.current) return
    tape.current = false
    if (surEnregistrer?.(valeur, lue.current)) depart.current = valeur
    else relire()
  }
  return (
    <Textarea
      aria-label={libelle}
      value={valeur}
      autosize
      onChange={(e) => {
        tape.current = true
        setValeur(e.currentTarget.value)
      }}
      onBlur={quitter}
      // Une note tient sur une ligne : Entrée l'enregistre (sauf celle qui valide une composition : japonais, chinois…).
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
          e.preventDefault()
          tape.current = true
          e.currentTarget.blur()
        }
      }}
    />
  )
}

/**
 * @param {object} p
 * @param {string} p.titre  le nom de la section, pour les lecteurs d'écran
 * @param {Array<{ cle: string, numero: string, texte: string, etat?: string | null }>} p.notes
 *   `cle` : l'identité de la note, stable quand son texte ou son rang change
 * @param {number | null} [p.active]  le rang de la note choisie depuis le texte
 * @param {boolean} [p.lectureSeule]
 * @param {{ aller: (numero: string) => string, texte: (numero: string) => string }} p.libelles
 * @param {(rang: number) => void} [p.surMontrer]
 * @param {(rang: number, texte: string, lue: object) => boolean} [p.surEnregistrer]  `lue` : la note (de `notes`) telle
 *   qu'on l'a lue avant de taper ; rend faux si rien n'a été écrit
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
                <ChampDeNote
                  note={n}
                  libelle={libelles.texte(n.numero)}
                  surEnregistrer={(texte, lue) => surEnregistrer?.(i, texte, lue)}
                />
              )}
            </Stack>
          </Paper>
        ))}
      </Stack>
    </Stack>
  )
}
