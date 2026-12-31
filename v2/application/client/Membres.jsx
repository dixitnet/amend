// Les membres d'une équipe.
import { useState } from 'react'
import { PanneauPartage } from '../../design/index.js'
import { messageErreur } from '../../i18n/index.js'
import { t, envoyerJson, nomDuRoleEquipe, couleurDe } from './commun.js'

export function Membres({ vue, surChangement }) {
  const [message, setMessage] = useState(null)
  const base = `/api/equipes/${encodeURIComponent(vue.equipe.id)}`
  // Rend `true` si le geste a abouti (le formulaire d'invitation se vide alors).
  const agir =
    (f, succes) =>
    async (...a) => {
      let fait = false
      try {
        const r = await f(...a)
        setMessage(succes ? succes(r, ...a) : null)
        fait = true
      } catch (e) {
        setMessage(messageErreur(t, e.code || 'reseau'))
      }
      surChangement()
      return fait
    }
  const options = (roles) => roles.map((r) => ({ value: r, label: nomDuRoleEquipe(r) }))
  return (
    <PanneauPartage
      titre={t('documents.membres')}
      libelles={{
        courriel: t('partage.courriel'),
        role: t('partage.role'),
        inviter: t('partage.inviter'),
        invitations: t('partage.invitations'),
        personnes: (n) => t('partage.membres', { n }),
        retirer: t('partage.retirer'),
        annuler: t('partage.annuler'),
        roleDe: (nom, role) => t('partage.roleDe', { nom, role }),
        optionsInvitation: (courriel, role) => t('partage.optionsInvitation', { courriel, role }),
      }}
      roles={options(vue.rolesDonnables)}
      acces={vue.membres.map((m) => ({
        cle: m.personne,
        nom: m.nom || m.courriel,
        courriel: m.courriel,
        couleur: couleurDe(m.personne),
        role: m.role,
        roles: options(vue.rolesDonnables),
      }))}
      invitations={vue.invitations.map((i) => ({ courriel: i.courriel, role: nomDuRoleEquipe(i.role) }))}
      message={message}
      surInviter={agir(
        (courriel, role) => envoyerJson('POST', `${base}/membres`, { courriel, role }),
        (r, courriel) =>
          r.invitation ? t('partage.invitationEnvoyee', { courriel }) : t('partage.accesDonne', { courriel }),
      )}
      surChangerRole={agir((cle, role) => envoyerJson('PUT', `${base}/membres/${cle}`, { role }))}
      surRetirer={agir((cle) => envoyerJson('DELETE', `${base}/membres/${cle}`))}
      surRetirerInvitation={agir((courriel) =>
        envoyerJson('DELETE', `${base}/invitations/${encodeURIComponent(courriel)}`),
      )}
    />
  )
}
