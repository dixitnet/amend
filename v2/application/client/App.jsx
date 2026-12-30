// L'aiguillage des écrans d'après l'adresse (couche application technique ;
// tout l'affichage est délégué à la couche design, tous les textes à v2/i18n/).
import { useEffect, useState } from 'react'
import { EcranMessage, EcranConnexion, LigneAlertes } from '../../design/index.js'
import { messageErreur } from '../../i18n/index.js'
import { identifiantDocument } from '../../domaine/index.js'
import { sessionRetrouvee } from './commentaires.js'
import { t, lireJson, envoyerJson } from './commun.js'
import { Connexion } from './Connexion.jsx'
import { ArretResume, MonCompte, SupprimerCompte } from './Compte.jsx'
import { Accueil } from './Accueil.jsx'
import { Administration } from './Administration.jsx'
import { Document } from './Document.jsx'
import { PageModele } from './Modeles.jsx'
import { useAlertes } from './ligneAlertes.js'

/** Ce que vise l'adresse : `#` vide, mes documents ; `#/dossiers/id`, l'un
 * de mes dossiers ; `#/partages`, Partagé avec moi ; `#/equipes/id` et
 * `#/equipes/id/dossiers/id`, une équipe et ses dossiers ; `#/equipes/id/modeles/id`, le réglage d'un modèle de mise en page de l'équipe (`#/admin/modeles` et `#/admin/modeles/id` au back-office ; `#/admin/personnes`, les personnes) ; `#/admin`, le
 * back-office (administrateurs de l'instance) ; `#!code`, un message ;
 * `#/compte`, mon compte ; `#/resume/arret/jeton`, ne plus recevoir le résumé du matin ;
 * `#/connexion/jeton`, un lien de connexion reçu par courriel ;
 * `#id`, un document (jamais de `/` dans son identifiant) ; `null` si
 * l'adresse est mal encodée (`#%`). */
function viseeDansAdresse() {
  let h
  try {
    h = decodeURIComponent(location.hash.slice(1))
  } catch {
    return null
  }
  if (!h) return { liste: 'mes', dossier: null }
  if (h === '/partages') return { liste: 'partages' }
  if (h === '/admin') return { admin: true }
  // Les modèles de mise en page (13/11/2026) : la liste du back-office, et la page de réglage d'un modèle.
  if (h === '/admin/modeles') return { admin: true, rubrique: 'modeles' }
  if (h === '/admin/personnes') return { admin: true, rubrique: 'personnes' }
  const am = h.match(/^\/admin\/modeles\/([^/]+)$/)
  if (am) return { pageModele: { equipe: null, modele: am[1] } }
  if (h === '/compte') return { compte: true }
  if (h === '/compte/suppression') return { suppression: true }
  // Le lien du résumé du matin, pour ne plus le recevoir (sans connexion).
  const ar = h.match(/^\/resume\/arret\/([A-Za-z0-9_.-]+)$/)
  if (ar) return { arretResume: ar[1] }
  // Le lien de connexion reçu par courriel.
  const c = h.match(/^\/connexion\/([A-Za-z0-9_-]+)$/)
  if (c) return { connexion: c[1] }
  if (h.startsWith('/dossiers/')) return { liste: 'mes', dossier: h.slice('/dossiers/'.length) }
  const em = h.match(/^\/equipes\/([^/]+)\/modeles\/([^/]+)$/)
  if (em) return { pageModele: { equipe: em[1], modele: em[2] } }
  const e = h.match(/^\/equipes\/([^/]+)(?:\/dossiers\/([^/]+))?$/)
  if (e) return { liste: `equipe:${e[1]}`, dossier: e[2] ?? null }
  if (h.startsWith('!')) return { message: h.slice(1) }
  return { document: h }
}

/** L'écran visé, et la ligne des alertes au-dessus (14/12/2026) : un document et l'accueil la posent eux-mêmes,
 * dans leur coquille ; les autres écrans (connexion, back-office, modèles, messages) la reçoivent d'ici. */
export function App() {
  const alertes = useAlertes()
  const { ecran, avecLigne } = useEcran()
  return avecLigne ? (
    ecran
  ) : (
    <>
      <LigneAlertes alertes={alertes} />
      {ecran}
    </>
  )
}

/** L'écran que vise l'adresse (un crochet : ses états vivent dans App). */
function useEcran() {
  const [etat, setEtat] = useState({ phase: 'chargement' })
  const [visee, setVisee] = useState(viseeDansAdresse)
  useEffect(() => {
    const f = () => setVisee(viseeDansAdresse())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])

  async function charger() {
    try {
      const rc = await fetch('/api/config')
      // Sans configuration lisible, rien ne peut s'ouvrir : un message, pas un écran à moitié (audit du 16/11/2026).
      if (!rc.ok) return setEtat({ phase: 'erreur', code: (await lireJson(rc)).code || 'reseau' })
      const config = await lireJson(rc)
      const r = await fetch('/api/moi')
      if (r.status === 401) return setEtat({ phase: 'connexion', config })
      if (!r.ok) return setEtat({ phase: 'erreur', code: (await lireJson(r)).code || `http-${r.status}` })
      const personne = await lireJson(r)
      if (!personne.id) return setEtat({ phase: 'erreur', code: 'reseau' })
      sessionRetrouvee()
      setEtat({ phase: personne.nom ? 'pret' : 'nom', config, personne })
    } catch {
      setEtat({ phase: 'erreur', code: 'reseau' })
    }
  }
  const essayer =
    (f) =>
    async (...a) => {
      try {
        await f(...a)
      } catch (err) {
        setEtat({ phase: 'erreur', code: err.code || 'reseau' })
      }
    }
  const entrerEnDev = essayer(async (nom) => (await envoyerJson('POST', '/api/dev/session', { nom }), charger()))
  const nommer = essayer(async (nom) => (await envoyerJson('PUT', '/api/moi', { nom }), charger()))

  /** Un lien de connexion : la page envoie le jeton (le lien du courrier ne
   * consomme rien, une passerelle qui le visite ne le brûle pas), puis ouvre
   * le document visé. */
  async function entrerParLien(jeton) {
    try {
      const r = await fetch(`/api/connexion/${encodeURIComponent(jeton)}`, { method: 'POST' })
      const corps = await lireJson(r)
      if (!r.ok) {
        // Un lien déjà utilisé (ou périmé) pour une personne déjà connectée : pas d'impasse, elle
        // arrive sur son dernier document (l'accueil le choisit), 18/11/2026.
        if (corps.code === 'lien-invalide' && (await fetch('/api/moi')).ok) {
          location.replace('#')
          return await charger()
        }
        return setEtat({ phase: 'erreur', code: corps.code || `http-${r.status}` })
      }
      location.replace(corps.document ? `#${encodeURIComponent(corps.document)}` : '#')
      await charger()
    } catch {
      setEtat({ phase: 'erreur', code: 'reseau' })
    }
  }

  useEffect(() => {
    const v = viseeDansAdresse()
    if (v?.connexion) entrerParLien(v.connexion)
    else charger()
  }, [])

  // Un document et l'accueil posent eux-mêmes la ligne des alertes (dans leur coquille) ; les autres écrans la
  // reçoivent d'ici.
  const autre = (ecran) => ({ ecran, avecLigne: false })
  const avecSaLigne = (ecran) => ({ ecran, avecLigne: true })
  if (visee?.arretResume) return autre(<ArretResume jeton={visee.arretResume} />)
  if (etat.phase === 'chargement') return autre(<EcranMessage texte={t('application.chargement')} />)
  if (etat.phase === 'erreur') return autre(<EcranMessage texte={messageErreur(t, etat.code)} />)
  if (etat.phase === 'connexion')
    return autre(<Connexion config={etat.config} visee={visee} surEntrerEnDev={entrerEnDev} />)
  if (etat.phase === 'nom')
    return autre(
      <EcranConnexion
        nomApplication={t('application.nom')}
        titre={t('nom.titre')}
        explication={t('nom.explication')}
        libelleNom={t('nom.nom')}
        libelleBouton={t('nom.bouton')}
        surEntrer={nommer}
      />,
    )
  if (visee === null) return autre(<EcranMessage texte={messageErreur(t, 'document-caracteres')} />)
  if (visee.message) return autre(<EcranMessage texte={messageErreur(t, visee.message)} />)
  if (visee.pageModele) return autre(<PageModele equipe={visee.pageModele.equipe} modele={visee.pageModele.modele} />)
  if (visee.admin) return autre(<Administration rubrique={visee.rubrique} />)
  if (visee.compte) return autre(<MonCompte />)
  if (visee.suppression) return autre(<SupprimerCompte />)
  if (visee.liste) return avecSaLigne(<Accueil config={etat.config} personne={etat.personne} />)
  // Une adresse illisible a le même message qu'un nom refusé, sans dépendre du domaine.
  const doc = identifiantDocument(visee.document)
  if (!doc.ok) return autre(<EcranMessage texte={messageErreur(t, doc.code)} />)
  return avecSaLigne(<Document key={doc.id} config={etat.config} personne={etat.personne} docId={doc.id} />)
}
