// Composant de présentation : le panneau des suggestions (disposition C,
// choix de Sylvain, 09/11/2026), une carte par suggestion avec Accepter et
// Refuser, et « Tout accepter », « Tout refuser » en tête. Chaque carte cite
// le passage (texte ajouté, texte supprimé, en `ins` et `del` comme BlockNote
// dans le texte), les boutons dessous, Accepter en vert, Refuser en
// rouge (Sylvain, 12/11/2026) ; cliquer la carte fait défiler le texte
// jusqu'à la suggestion (`surMontrer`), comme un commentaire. Composants
// Mantine ; ses textes lui arrivent traduits, les gestes remontent par les
// fonctions de rappel (l'indice de la carte). Une ligne peut porter la
// `couleur` de son auteur, montrée en pastille devant son nom. Hors relecture, une invitation
// (un texte et un bouton) remplace la liste. `actionsGlobales` : « Tout
// accepter », « Tout refuser » même sans carte. Sans `surAccepter`, la liste
// se consulte seulement : ni Accepter, ni Refuser, ni leurs variantes « Tout »
// (le correcteur voit tout, sans arbitrer ; Sylvain, 12/11/2026). `parcours` : « 2 sur 7 » et ses flèches
// (`Parcours`), sous « Tout accepter » et « Tout refuser »,
// qui restent en haut quand la liste défile.
import { Stack, Group, Text, Button, Paper, UnstyledButton, ColorSwatch } from '@mantine/core'
import { Fragment, useEffect, useRef } from 'react'
import { REGLAGES } from '../reglages.js'
import { useCarteActive } from '../carteActive.js'
import { Parcours } from './Parcours.jsx'

/** Ce qu'un auteur propose : ce qui est supprimé, puis ce qui est ajouté ; sans passage, une phrase. Plusieurs
 * passages quand ses corrections se suivent sans rien entre elles (Sylvain, 31/12/2026, « 1b »). */
export const Passages = ({ passages }) =>
  passages.map(({ passage, texte }, i) => (
    <Text key={i}>
      {passage ? null : texte}
      {passage?.avant ? <del>{passage.avant}</del> : null}
      {passage?.avant && passage.apres ? ' ' : null}
      {passage?.apres ? <ins>{passage.apres}</ins> : null}
    </Text>
  ))

export function PanneauSuggestions({
  titre,
  lignes,
  libelles,
  surAccepter,
  surRefuser,
  surMontrer,
  active,
  surToutAccepter,
  surToutRefuser,
  invitation,
  actionsGlobales = false,
  parcours,
}) {
  const { carte, liste, pile, auteur, nom, signature, pastille, boutons, accepter, refuser } = REGLAGES.suggestions
  const arbitre = Boolean(surAccepter)
  // La carte active reste à l'écran : la liste défile jusqu'à elle quand elle est choisie depuis le texte
  // (22/11/2026).
  const racine = useRef(null)
  useCarteActive(racine, active)
  // Une correction traitée, la suivante prend sa place : son bouton reprend le focus, pour enchaîner au clavier
  // (30/12/2026). Pas si la personne est déjà passée ailleurs.
  const aReprendre = useRef(null)
  const cles = lignes.map((l) => l.cle).join(' ')
  useEffect(() => {
    const action = aReprendre.current
    aReprendre.current = null
    if (!action || active === null || active === undefined) return
    const foyer = document.activeElement
    if (foyer && foyer !== document.body && !racine.current?.contains(foyer)) return
    racine.current?.querySelector(`[data-active] [data-amend-action="${action}"]`)?.focus({ preventScroll: true })
  }, [cles, active])
  return (
    <Stack component="section" aria-label={titre} ref={racine} {...liste}>
      {/* Pas de titre visible (« 45 suggestions » : le nombre est sur l'onglet ;
          Sylvain, 12/11/2026) : il nomme la section pour les lecteurs d'écran,
          et se lit seulement quand la liste est vide (« Aucune correction »). */}
      {!lignes.length && !invitation && !actionsGlobales ? <Text>{titre}</Text> : null}
      {invitation ? (
        <>
          <Text>{invitation.texte}</Text>
          {invitation.bouton ? (
            <Group>
              <Button onClick={invitation.surClic}>{invitation.bouton}</Button>
            </Group>
          ) : null}
        </>
      ) : null}
      {(arbitre && (lignes.length || actionsGlobales)) || parcours ? (
        <Group className="amend-suggestions-actions">
          {arbitre && (lignes.length || actionsGlobales) ? (
            <>
              <Button {...accepter} className="amend-accepter" onClick={surToutAccepter}>
                {libelles.toutAccepter}
              </Button>
              <Button {...refuser} onClick={surToutRefuser}>
                {libelles.toutRefuser}
              </Button>
            </>
          ) : null}
          {parcours ? <Parcours {...parcours} /> : null}
        </Group>
      ) : null}
      <Stack component="ol" className="amend-suggestions-liste" {...liste}>
        {lignes.map((l, i) => (
          <Paper
            component="li"
            key={l.cle}
            {...carte}
            data-active={active === i || undefined}
            // Tout clic sur la carte, hors Accepter et Refuser, mène au passage (Sylvain, 15/11/2026) ;
            // le nom et le passage restent des boutons, pour le clavier : leur clic remonte ici.
            onClick={(e) => {
              if (!e.target.closest('[data-amend-action]')) surMontrer?.(i)
            }}
          >
            <Stack {...pile}>
              {/* L'auteur, le passage, puis les boutons : on lit avant de décider (Sylvain, 30/12/2026). */}
              {/* Le nom aussi amène le texte à la suggestion (Sylvain, 12/11/2026) ;
                  au clavier, le passage dessous fait la même chose (hors de
                  la tabulation, le nom reste lu). */}
              {l.auteurs.map((a, rang) => (
                <Fragment key={rang}>
                  <UnstyledButton tabIndex={-1} {...nom}>
                    <Group {...signature}>
                      {/* La couleur de l'auteur, celle de ses corrections dans le texte : un repère
                          pour l'œil, le nom restant l'information (19/11/2026). */}
                      {a.couleur ? <ColorSwatch aria-hidden="true" {...pastille(a.couleur)} /> : null}
                      <Text {...auteur}>{a.nom}</Text>
                    </Group>
                  </UnstyledButton>
                  {/* Un seul bouton par carte pour le clavier : le premier passage, qui porte la phrase entière. */}
                  {rang ? (
                    <div>
                      <Passages passages={a.passages} />
                    </div>
                  ) : (
                    <UnstyledButton aria-label={l.texte} data-amend-carte>
                      <Passages passages={a.passages} />
                    </UnstyledButton>
                  )}
                </Fragment>
              ))}
              {arbitre ? (
                <Group {...boutons}>
                  {/* Un nom par ligne pour les lecteurs d'écran (audit du 10/11/2026). */}
                  <Button
                    {...accepter}
                    className="amend-accepter"
                    aria-label={libelles.accepterDe(l.texte)}
                    data-amend-action="accepter"
                    onClick={() => ((aReprendre.current = 'accepter'), surAccepter(i))}
                  >
                    {libelles.accepter}
                  </Button>
                  <Button
                    {...refuser}
                    aria-label={libelles.refuserDe(l.texte)}
                    data-amend-action="refuser"
                    onClick={() => ((aReprendre.current = 'refuser'), surRefuser(i))}
                  >
                    {libelles.refuser}
                  </Button>
                </Group>
              ) : null}
            </Stack>
          </Paper>
        ))}
      </Stack>
    </Stack>
  )
}
