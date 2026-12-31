// Composant de présentation : au format S, les corrections une par une (Sylvain, 31/12/2026, « 1 a 8 », point 5) : les
// flèches et le menu de toutes les corrections, qui propose et quoi, puis Refuser et Accepter en grand, toujours au
// bas de la feuille, donc au même endroit d'une correction à l'autre. Une décision prise s'annonce avec « Annuler »
// (`decision`), tant que l'application le permet. Sans `surAccepter` (le correcteur), on parcourt sans arbitrer.
// Mantine tel quel ; textes déjà traduits ; les gestes remontent par les fonctions de rappel.
import { ActionIcon, Avatar, Button, Group, Menu, Stack, Text } from '@mantine/core'
import { Fragment } from 'react'
import { PictoDe } from '../pictos.jsx'
import { REGLAGES } from '../reglages.js'
import { Parcours } from './Parcours.jsx'
import { Passages } from './PanneauSuggestions.jsx'

const C = REGLAGES.correctionS

/**
 * @param {{
 *   correction: { cle: string, texte: string, auteurs: Array<{ nom: string, couleur?: string | null,
 *     passages: Array<{ texte: string, passage: { avant: string, apres: string } | null }> }> } | null,
 *   vide: string,  quand il n'y a plus de correction,
 *   invitation?: string | null,
 *   parcours?: object | null,  comme en L (`Parcours`),
 *   decision?: { texte: string, libelle: string, surAnnuler: () => void } | null,
 *   toutes?: { libelle: string, elements: Array<{ cle: string, libelle: string, surClic: () => void }> } | null,
 *   libelles: { accepter: string, refuser: string, accepterDe: (t: string) => string, refuserDe: (t: string) => string },
 *   surAccepter?: () => void, surRefuser?: () => void,
 * }} p
 */
export function CorrectionSeule({
  correction,
  vide,
  invitation,
  parcours,
  decision,
  toutes,
  libelles,
  surAccepter,
  surRefuser,
}) {
  return (
    <Stack {...C.pile}>
      {parcours || toutes ? (
        <Group {...C.tete}>
          {parcours ? <Parcours {...parcours} /> : null}
          {toutes ? (
            <Menu>
              <Menu.Target>
                <ActionIcon {...C.menu} aria-label={toutes.libelle}>
                  <PictoDe role="autres" />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                {toutes.elements.map((a) => (
                  <Menu.Item key={a.cle} onClick={a.surClic}>
                    {a.libelle}
                  </Menu.Item>
                ))}
              </Menu.Dropdown>
            </Menu>
          ) : null}
        </Group>
      ) : null}
      {decision ? (
        <Group {...C.decision}>
          <Text role="status">{decision.texte}</Text>
          <Button {...C.annuler} onClick={decision.surAnnuler}>
            {decision.libelle}
          </Button>
        </Group>
      ) : null}
      {invitation ? <Text>{invitation}</Text> : null}
      {correction ? (
        <>
          <Stack {...C.carte} role="group" aria-label={correction.texte} data-amend-carte="">
            {correction.auteurs.map((a, rang) => (
              <Fragment key={rang}>
                <Group {...C.auteur}>
                  <Avatar
                    name={a.nom}
                    aria-hidden
                    {...C.avatar}
                    {...(a.couleur ? REGLAGES.couleurDePersonne(a.couleur) : {})}
                  />
                  <Text>{a.nom}</Text>
                </Group>
                <div className="amend-correction-passage">
                  <Passages passages={a.passages} />
                </div>
              </Fragment>
            ))}
          </Stack>
          {surAccepter ? (
            <Group {...C.boutons} className="amend-correction-boutons">
              <Button {...C.refuser} aria-label={libelles.refuserDe(correction.texte)} onClick={surRefuser}>
                {libelles.refuser}
              </Button>
              <Button
                {...C.accepter}
                className="amend-accepter"
                aria-label={libelles.accepterDe(correction.texte)}
                onClick={surAccepter}
              >
                {libelles.accepter}
              </Button>
            </Group>
          ) : null}
        </>
      ) : invitation ? null : (
        <Text>{vide}</Text>
      )}
    </Stack>
  )
}
