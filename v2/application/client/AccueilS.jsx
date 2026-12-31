// L'accueil du format S (Sylvain, 31/12/2026, « 1 a 8 », points 1 et 2) : la liste des documents est un écran, dont on
// revient par le retour du document. En L et M, `Accueil` ouvre toujours le dernier document.
import { EcranDocumentsS } from '../../design/index.js'
import { REGLAGES } from '../../design/reglages.js'
import { trierDocuments } from '../../domaine/index.js'
import { t, compteDe } from './commun.js'
import { lireDernier, useVoletDocuments } from './voletDocuments.jsx'
import { useAlertes } from './ligneAlertes.js'

/** « Aujourd’hui », « Hier », « 28 décembre », avec l'année si ce n'est pas celle-ci. */
export function jourDe(ms, langue, maintenant = new Date()) {
  const date = new Date(ms)
  const jour = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000
  const ecart = jour(date) - jour(maintenant)
  const texte =
    ecart === 0 || ecart === -1
      ? new Intl.RelativeTimeFormat(langue, { numeric: 'auto' }).format(ecart, 'day')
      : new Intl.DateTimeFormat(langue, {
          day: 'numeric',
          month: 'long',
          ...(date.getFullYear() === maintenant.getFullYear() ? {} : { year: 'numeric' }),
        }).format(date)
  return texte.charAt(0).toLocaleUpperCase(langue) + texte.slice(1)
}

export function AccueilS({ config, personne }) {
  const voletDocs = useVoletDocuments(null)
  const alertes = useAlertes()
  const { tous } = voletDocs
  const enLigne = (d) => ({
    cle: d.id,
    nom: d.titre || t('documents.sansTitre'),
    detail: jourDe(d.modifieLe ?? d.creeLe, t.langue),
    href: `#${encodeURIComponent(d.id)}`,
  })
  const dernier = tous.find((d) => d.id === lireDernier())
  const recents = trierDocuments(
    tous.filter((d) => d !== dernier),
    'modifies',
  ).slice(0, REGLAGES.accueilS.recents)
  return (
    <EcranDocumentsS
      titre={t('telephone.documents')}
      compte={compteDe(personne, config)}
      alertes={alertes}
      recherche={voletDocs.recherche}
      reprendre={dernier ? { titre: t('telephone.reprendre'), document: enLigne(dernier) } : null}
      recents={{ titre: t('telephone.recents'), documents: recents.map(enLigne) }}
      dossiers={{
        titre: t('telephone.dossiers'),
        entrees: voletDocs.entrees,
        vide: voletDocs.vide,
        libelleActions: voletDocs.libelleActions,
      }}
      note={{ libelle: t('documents.nouvelleNote'), surClic: voletDocs.creerNote }}
      nouveau={voletDocs.nouveau}
    >
      {voletDocs.fenetres}
    </EcranDocumentsS>
  )
}
