// Le partage d'un document : accès, invitations, lien.
import { useEffect, useState } from 'react'
import { EcranMessage, PanneauPartage } from '../../design/index.js'
import { messageErreur } from '../../i18n/index.js'
import { t, envoyerJson, nomDuRole, copierLienDuDocument, couleurDe } from './commun.js'

/** Le partage d'un document : accès, invitations, lien (pour qui invite). */
export function Partage({ docId, surFermer }) {
  const [donnees, setDonnees] = useState(null)
  const [message, setMessage] = useState(null)
  const recharger = () =>
    envoyerJson('GET', `/api/documents/${encodeURIComponent(docId)}/acces`)
      .then(setDonnees)
      .catch((e) => setMessage(messageErreur(t, e.code || 'reseau')))
  useEffect(() => {
    recharger()
  }, [docId])
  if (!donnees) return <EcranMessage texte={message ?? t('application.chargement')} />
  const base = `/api/documents/${encodeURIComponent(docId)}`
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
      recharger()
      return fait
    }
  const options = (roles) => roles.map((r) => ({ value: r, label: nomDuRole(r) }))
  return (
    <PanneauPartage
      enFenetre
      titre={t('partage.titre')}
      libelles={{
        courriel: t('partage.courriel'),
        role: t('partage.role'),
        inviter: t('partage.inviter'),
        invitations: t('partage.invitations'),
        personnes: (n) => t('partage.personnes', { n }),
        retirer: t('partage.retirer'),
        annuler: t('partage.annuler'),
        renvoyer: t('partage.renvoyer'),
        lien: t('partage.lien'),
        copierLien: t('partage.copierLien'),
        ok: t('partage.ok'),
        roleDe: (nom, role) => t('partage.roleDe', { nom, role }),
        optionsInvitation: (courriel, role) => t('partage.optionsInvitation', { courriel, role }),
      }}
      roles={options(donnees.rolesDonnables)}
      rolesDuLien={[
        { value: 'aucun', label: t('partage.lienFerme') },
        ...options(['lecteur', 'correcteur', 'editeur']),
      ]}
      acces={donnees.acces
        .filter((a) => a.personne)
        .map((a) => ({
          cle: a.personne,
          nom: a.nom || a.courriel,
          courriel: a.courriel,
          couleur: couleurDe(a.personne),
          role: a.role,
          roles: options([...new Set([...donnees.rolesDonnables, a.role])]),
        }))}
      invitations={donnees.invitations.map((i) => ({ courriel: i.courriel, role: nomDuRole(i.role) }))}
      lien={donnees.lien ?? 'aucun'}
      message={message}
      surInviter={agir(
        (courriel, role) => envoyerJson('POST', `${base}/acces`, { courriel, role }),
        (r, courriel) =>
          r.invitation ? t('partage.invitationEnvoyee', { courriel }) : t('partage.accesDonne', { courriel }),
      )}
      surChangerRole={agir((cle, role) => envoyerJson('PUT', `${base}/acces/${cle}`, { role }))}
      surRetirer={agir((cle) => envoyerJson('DELETE', `${base}/acces/${cle}`))}
      surRetirerInvitation={agir((courriel) =>
        envoyerJson('DELETE', `${base}/invitations/${encodeURIComponent(courriel)}`),
      )}
      surRenvoyer={agir(
        (courriel) => envoyerJson('POST', `${base}/invitations/${encodeURIComponent(courriel)}`),
        (r, courriel) => t('partage.invitationRenvoyee', { courriel }),
      )}
      surChangerLien={agir((role) => envoyerJson('PUT', `${base}/lien`, { role: role === 'aucun' ? null : role }))}
      // Comme « Copier le lien » de Docs : l'adresse du document, que seules les personnes qui y ont accès ouvrent.
      // Le même lien et les mêmes textes que « Copier le lien » du menu du document,
      // dits dans la fenêtre.
      surCopierLien={() =>
        copierLienDuDocument(docId).then(({ copie, lien }) =>
          setMessage(copie ? t('telephone.lienCopie') : t('telephone.lienNonCopie', { lien })),
        )
      }
      surFermer={surFermer}
    />
  )
}
