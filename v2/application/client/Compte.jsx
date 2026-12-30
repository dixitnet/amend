// Mon compte (30/12/2026) : le résumé du matin, et la suppression du compte de la personne connectée.
import { useEffect, useState } from 'react'
import { EcranMessage, EcranCompte, EcranSuppressionCompte, montrerMessage } from '../../design/index.js'
import { messageErreur } from '../../i18n/index.js'
import { t, envoyerJson } from './commun.js'

/** Mon compte : recevoir ou non le résumé du matin (Sylvain, 30/12/2026), et de là, supprimer son compte. */
export function MonCompte() {
  const [voulu, setVoulu] = useState(null)
  const [erreur, setErreur] = useState(null)
  useEffect(() => {
    envoyerJson('GET', '/api/moi/resume')
      .then((r) => setVoulu(r.voulu))
      .catch((e) => setErreur(e.code || 'reseau'))
  }, [])
  if (voulu === null) return <EcranMessage texte={erreur ? messageErreur(t, erreur) : t('application.chargement')} />
  return (
    <EcranCompte
      titre={t('compte.titre')}
      resume={{
        libelle: t('compte.resume'),
        aide: t('compte.resumeAide'),
        actif: voulu,
        surChange: async (v) => {
          setVoulu(v)
          try {
            await envoyerJson('PUT', '/api/moi/resume', { voulu: v })
          } catch (e) {
            setVoulu(!v)
            montrerMessage(messageErreur(t, e.code || 'reseau'), { erreur: true })
          }
        },
      }}
      retour={{ libelle: t('compte.ouvrir'), surClic: () => (location.hash = '#') }}
      suppression={{ libelle: t('compte.supprimer'), surClic: () => (location.hash = '#/compte/suppression') }}
    />
  )
}

/** Le lien « Ne plus le recevoir » du résumé : la page envoie le jeton, sans connexion, et dit que c'est fait. */
export function ArretResume({ jeton }) {
  const [texte, setTexte] = useState(t('application.chargement'))
  useEffect(() => {
    envoyerJson('POST', `/api/resume/arret/${encodeURIComponent(jeton)}`)
      .then(() => setTexte(t('compte.resumeArrete')))
      .catch((e) =>
        setTexte(e.code === 'lien-invalide' ? t('compte.resumeLienInvalide') : messageErreur(t, e.code || 'reseau')),
      )
  }, [jeton])
  return <EcranMessage texte={texte} />
}

/** Supprimer mon compte (lots du 11/11/2026, lot D ; règle de la v1) :
 * l'aperçu du serveur, groupé, puis la confirmation par l'adresse. */
export function SupprimerCompte() {
  const [plan, setPlan] = useState(null)
  const [erreur, setErreur] = useState(null)
  useEffect(() => {
    envoyerJson('GET', '/api/moi/suppression')
      .then(setPlan)
      // L'écran dit l'erreur au lieu de rester sur « Chargement… » (audit complet du 27/12/2026).
      .catch((e) => setErreur(e.code || 'reseau'))
  }, [])
  if (!plan) return <EcranMessage texte={erreur ? messageErreur(t, erreur) : t('application.chargement')} />
  const liste = (xs) => new Intl.ListFormat(t.langue, { type: 'conjunction' }).format(xs)
  const titre = (d) => d.titre || t('documents.sansTitre')
  const docs = (sort) => plan.documents.filter((d) => d.sort === sort)
  const equipes = (sort) => plan.equipes.filter((e) => e.sort === sort)
  const groupes = [
    { cle: 'supprime', titre: t('compte.supprimes'), elements: docs('supprime').map(titre) },
    {
      cle: 'confie',
      titre: t('compte.confies'),
      elements: docs('confie').map((d) => t('compte.confie', { titre: titre(d), nom: d.aNom ?? '' })),
    },
    { cle: 'quitte', titre: t('compte.quittes'), elements: docs('quitte').map(titre) },
    { cle: 'equipesQuittees', titre: t('compte.equipesQuittees'), elements: equipes('quitte').map((e) => e.nom) },
    {
      cle: 'equipesSupprimees',
      titre: t('compte.equipesSupprimees'),
      elements: equipes('supprime').map((e) => e.nom),
    },
  ].filter((g) => g.elements.length)
  const refus = [
    docs('refus').length ? t('compte.refusDocuments', { liste: liste(docs('refus').map(titre)) }) : null,
    equipes('refus').length ? t('compte.refusEquipes', { liste: liste(equipes('refus').map((e) => e.nom)) }) : null,
  ].filter(Boolean)
  return (
    <EcranSuppressionCompte
      titre={t('compte.supprimer')}
      explication={groupes.length ? t('compte.explication') : t('compte.rien')}
      groupes={groupes}
      refus={refus.length ? refus.join(' ') : null}
      libelleCourriel={t('compte.courriel')}
      libelleBouton={t('compte.bouton')}
      libelleRetour={t('compte.retour')}
      surRetour={() => history.back()}
      surConfirmer={async (courriel) => {
        try {
          await envoyerJson('DELETE', '/api/moi', { courriel })
          location.replace('/')
        } catch (e) {
          montrerMessage(messageErreur(t, e.code || 'reseau'), { erreur: true })
        }
      }}
    />
  )
}
