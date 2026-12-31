// Composant de présentation : le partage d'un document ou les membres d'une équipe, au dessin du partage de Docs
// (`DocShareModal`, Sylvain, 14/12/2026, « 1, 2, 3, 4 et 5 ok ») : inviter par courriel avec un rôle, sur une ligne ;
// les invitations en attente, puis les personnes, en groupes titrés ; chaque ligne avec son avatar, son nom et son
// adresse, et à droite un menu : le rôle (et « Retirer l'accès »), ou les gestes d'une invitation ; l'accès par le
// lien ; en pied, « Copier le lien » et « OK ». Textes traduits ; les gestes remontent par les fonctions de rappel.
// `enFenetre` : dans une fenêtre qui porte déjà le titre (formats M et L).
import { Stack, Group, Title, Text, TextInput, Select, Button, Avatar, Menu, Divider } from '@mantine/core'
import { useRef, useState } from 'react'
import { REGLAGES } from '../reglages.js'
import { PictoDe } from '../pictos.jsx'
import { ChoixDeMenu } from './ChoixDeMenu.jsx'

const P = REGLAGES.partage

/** Une personne ou une invitation : avatar, nom et adresse, et son menu à droite. */
function Ligne({ nom, courriel, couleur, invitation, menu }) {
  return (
    <li className="amend-partage-ligne">
      <Avatar name={nom} aria-hidden {...(invitation ? P.avatarInvitation : REGLAGES.couleurDePersonne(couleur))} />
      <div className="amend-partage-nom">
        <Text {...P.nom}>{nom}</Text>
        {courriel && courriel !== nom ? <Text {...P.adresse}>{courriel}</Text> : null}
      </div>
      {menu}
    </li>
  )
}

/** Le menu d'une ligne : son déclencheur dit le rôle, et son nom accessible (`libelle`) commence par lui ; dedans, des choix, puis le geste qui retire, en rouge. */
function MenuDeLigne({ libelle, etiquette, choix, retirer }) {
  return (
    <Menu>
      <Menu.Target>
        <Button aria-label={libelle} rightSection={<PictoDe role="deplier" />} {...P.boutonRole}>
          {etiquette}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {choix.map((c) =>
          c.coche === undefined ? (
            <Menu.Item key={c.cle} onClick={c.surClic}>
              {c.libelle}
            </Menu.Item>
          ) : (
            <ChoixDeMenu key={c.cle} coche={c.coche} surClic={c.surClic}>
              {c.libelle}
            </ChoixDeMenu>
          ),
        )}
        {retirer ? (
          <>
            {choix.length ? <Menu.Divider /> : null}
            <Menu.Item onClick={retirer.surClic} {...REGLAGES.boutonDanger}>
              {retirer.libelle}
            </Menu.Item>
          </>
        ) : null}
      </Menu.Dropdown>
    </Menu>
  )
}

export function PanneauPartage({
  titre,
  enFenetre,
  libelles,
  roles,
  rolesDuLien,
  acces,
  invitations,
  lien,
  message,
  surInviter,
  surChangerRole,
  surRetirer,
  surRetirerInvitation,
  surRenvoyer,
  surChangerLien,
  surCopierLien,
  surFermer,
}) {
  // L'invitation partie, le champ se vide, comme dans Docs ; refusée, l'adresse reste, pour la corriger
  // (Sylvain, 23/12/2026). Le rôle choisi ne change pas.
  // Pendant l'envoi, le bouton attend, comme dans Docs : un double clic n'invite qu'une fois
  // (audit complet du 27/12/2026).
  const envoi = useRef(false)
  const [enCours, setEnCours] = useState(false)
  const soumettre = async (e) => {
    e.preventDefault()
    if (envoi.current) return
    const f = new FormData(e.currentTarget)
    const champ = e.currentTarget.elements.namedItem('courriel')
    const courriel = String(f.get('courriel') || '').trim()
    if (!courriel) return
    envoi.current = true
    setEnCours(true)
    try {
      const envoyee = await surInviter(courriel, String(f.get('role')))
      if (envoyee && champ.value.trim() === courriel) champ.value = ''
    } finally {
      envoi.current = false
      setEnCours(false)
    }
  }
  return (
    <Stack component="section" aria-label={titre}>
      {enFenetre ? null : <Title order={2}>{titre}</Title>}
      <form onSubmit={soumettre} className="amend-partage-invitation">
        <TextInput name="courriel" type="email" label={libelles.courriel} required className="amend-partage-courriel" />
        <Select
          name="role"
          label={libelles.role}
          data={roles}
          defaultValue={roles[0]?.value}
          allowDeselect={false}
          className="amend-partage-role"
        />
        <Button type="submit" loading={enCours}>
          {libelles.inviter}
        </Button>
      </form>
      {message ? <Text role="status">{message}</Text> : null}
      {invitations.length ? (
        <section aria-label={libelles.invitations}>
          <Text {...P.titreGroupe}>{libelles.invitations}</Text>
          <ul className="amend-partage-liste">
            {invitations.map((i) => (
              <Ligne
                key={i.courriel}
                nom={i.courriel}
                invitation
                menu={
                  <MenuDeLigne
                    libelle={libelles.optionsInvitation(i.courriel, i.role)}
                    etiquette={i.role}
                    // Renvoyer : seulement pour un document (une équipe n'en a pas, 18/11/2026).
                    choix={
                      surRenvoyer
                        ? [{ cle: 'renvoyer', libelle: libelles.renvoyer, surClic: () => surRenvoyer(i.courriel) }]
                        : []
                    }
                    retirer={{ libelle: libelles.annuler, surClic: () => surRetirerInvitation(i.courriel) }}
                  />
                }
              />
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-label={libelles.personnes(acces.length)}>
        <Text {...P.titreGroupe}>{libelles.personnes(acces.length)}</Text>
        <ul className="amend-partage-liste">
          {acces.map((a) => {
            const role = a.roles.find((r) => r.value === a.role)?.label ?? a.role
            return (
              <Ligne
                key={a.cle}
                nom={a.nom}
                courriel={a.courriel}
                couleur={a.couleur}
                menu={
                  <MenuDeLigne
                    libelle={libelles.roleDe(a.nom, role)}
                    etiquette={role}
                    choix={a.roles.map((r) => ({
                      cle: r.value,
                      libelle: r.label,
                      coche: r.value === a.role,
                      surClic: () => r.value !== a.role && surChangerRole(a.cle, r.value),
                    }))}
                    retirer={{ libelle: libelles.retirer, surClic: () => surRetirer(a.cle) }}
                  />
                }
              />
            )
          })}
        </ul>
      </section>
      {rolesDuLien ? (
        <>
          <Divider />
          <Select
            label={libelles.lien}
            data={rolesDuLien}
            value={lien}
            allowDeselect={false}
            onChange={surChangerLien}
          />
        </>
      ) : null}
      {surCopierLien || surFermer ? (
        <Group {...REGLAGES.fenetre.pied}>
          {surCopierLien ? (
            <Button leftSection={<PictoDe role="lien" />} onClick={surCopierLien} {...REGLAGES.boutonSecondaire}>
              {libelles.copierLien}
            </Button>
          ) : null}
          {surFermer ? <Button onClick={surFermer}>{libelles.ok}</Button> : null}
        </Group>
      ) : null}
    </Stack>
  )
}
