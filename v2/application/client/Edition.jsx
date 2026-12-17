// L'écran d'un document : éditeur, volets, relecture, Margo, export.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  PanneauSuggestions,
  PanneauMargo,
  couleurAuteur,
  Coquille,
  ColonneTexte,
  ZoneZoom,
  Bandeau,
  VoletPlanDocuments,
  VoletRelecture,
  ListeDesFils,
  TexteDeVolet,
  Fenetre,
  FenetreNote,
  PanneauNotes,
  montrerMessage,
  useFormat,
  PageEditionS,
  PlanDocument,
  useFormatS,
} from '../../design/index.js'
import { REGLAGES } from '../../design/reglages.js'
import { messageErreur } from '../../i18n/index.js'
import {
  LANGUE_DOCUMENT_PAR_DEFAUT,
  MARGO_DEMANDE_MAX_SIGNES,
  IMAGE_MAX_OCTETS,
  IMAGE_ENTREE_MAX_OCTETS,
} from '../../domaine/index.js'
import { ouvrirDocument } from '../../adaptateurs/yjs/index.js'
import { EditeurCollaboratif } from '../../adaptateurs/blocknote/index.jsx'
import { serviceCommentaires, envoyerImage } from './commentaires.js'
import { nomsAdemander } from './nomsAuteurs.js'
import { useVolets } from './volets.js'
import { useMargo } from './margo.js'
import {
  t,
  nomsAvecMargo,
  nomsPourLEditeur,
  couleurDe,
  envoyerJson,
  compteDe,
  boutonGauche,
  seDeconnecter,
} from './commun.js'
import { MARGO_EN_COURS, MARGO_ARRET, morceauxDeMargo } from './textesMargo.js'
import { useSaisie, useConfirmation } from './fenetres.jsx'
import { useExport } from './useExport.jsx'
import { exporterDocument, modeleComplet } from './exports.js'
import { Partage } from './Partage.jsx'
import { noterDernier, useVoletDocuments } from './voletDocuments.jsx'
import { annoncer, retirer, garder, useAlertes } from './ligneAlertes.js'
import { equipeDesModelesOuverts } from './Modeles.jsx'
import {
  lireZoom,
  noterZoom,
  palierLePlusProche,
  useEnLigne,
  useEtatAffiche,
  TEXTES_EDITEUR,
  FiletDeLEditeur,
} from './aidesEdition.jsx'

export function Edition({ config, personne, docId, droits, surDroitsChanges }) {
  // L'interface suit les capacités, jamais le nom du rôle.
  const caps = droits.capacites
  // Les modes (Sylvain, 12/11/2026) : Éditer, Corriger, Lire pour l'éditeur ;
  // Corriger et Lire pour le correcteur ; Lire seul pour le lecteur. On
  // s'ouvre dans le premier ; au format S, en Lire, et un appui sur le texte
  // passe au premier (useFormatS plus bas).
  const modesPermis = caps.includes('ecrire')
    ? ['editer', 'corriger', 'lire']
    : caps.includes('suggerer')
      ? ['corriger', 'lire']
      : ['lire']
  const [modeChoisi, setModeChoisi] = useState(null)
  const [zoom, setZoom] = useState(lireZoom)
  const choisirZoom = (z) => (setZoom(z), noterZoom(z))
  // Le compteur du menu « … », calculé à son ouverture, comme le menu de Docs.
  const [compteur, setCompteur] = useState(null)
  const compterAuMenu = () => setCompteur(controle.current?.compter?.() ?? null)
  const piedMenu = compteur ? t('document.compteur', compteur) : undefined
  // Le nombre de signes en bas à droite du texte (formats L et M ; Sylvain, 15/12/2026), tenu à jour par l'éditeur ;
  // celui de la sélection quand il y en a une (« sélection : 234 signes »).
  const [compte, setCompte] = useState(null)
  const avecSuggestions = caps.includes('suggerer')
  const moi = useMemo(() => ({ ...personne, couleur: couleurAuteur(personne.id) }), [personne])
  const session = useMemo(
    () =>
      ouvrirDocument({
        url: config.collaboration,
        api: `${location.origin}/collaboration`,
        docId,
        personne: moi,
        suggestions: avecSuggestions,
      }),
    // Changer de mode ne rouvre pas la connexion : seul l'éditeur change de mode.
    [config, docId, moi, avecSuggestions],
  )
  const commentaires = useMemo(
    () =>
      caps.includes('commenter')
        ? {
            // Un commentaire qu'on n'a pas pu rattacher au texte : on dit pourquoi
            // (Sylvain, 10/11/2026, Q3 de l'audit) ; le texte saisi reste ouvert.
            service: {
              ...serviceCommentaires(docId),
              surEchecAncre: (code) => montrerMessage(messageErreur(t, code), { erreur: true }),
            },
            capacites: caps,
          }
        : null,
    [caps, docId],
  )
  const { etroit, tactile } = useFormat()
  const formatS = useFormatS()
  // Le mode du moment : celui choisi s'il est permis (les droits peuvent
  // changer en cours de route), sinon celui de l'ouverture.
  const mode = modesPermis.includes(modeChoisi) ? modeChoisi : modesPermis[0]
  const volets = useVolets(etroit)
  const [fenetreSaisie, demanderNom] = useSaisie()
  const [fenetreConfirmation, confirmer] = useConfirmation()
  const [etatSession, setConnexion] = useState('connexion')
  // Sans réseau (mode avion) ou sans réponse du serveur au-delà du délai décidé,
  // l'état annoncé est « hors ligne » : le fournisseur, lui, réessaie sans fin (13/11/2026).
  const connexion = useEtatAffiche(etatSession, useEnLigne())
  const [autres, setAutres] = useState([])
  const [suggestions, setSuggestions] = useState(null)
  // Les tâches en attente (Sylvain, 12/11/2026) : suggestions et commentaires
  // ouverts, leur total toujours sur le bouton du volet droit.
  const [nombreFils, setNombreFils] = useState(0)
  const nombreSuggestions = suggestions?.nombre ?? 0
  const [suggestionActive, setSuggestionActive] = useState(null)
  // La note de bas de page ouverte (lue, écrite ou nouvelle), et sa fenêtre.
  const [note, setNote] = useState(null)
  // Les notes du document, pour l'onglet « Notes » du volet droit (Sylvain, 06/12/2026) : l'onglet n'est là
  // que si le document en a ; la note choisie depuis le texte (un appel cliqué) y est montrée.
  const [notes, setNotes] = useState({ liste: [], lectureSeule: true, allerA: () => {}, ecrire: () => false })
  const [noteActive, setNoteActive] = useState(null)
  const surNoteActuel = useRef(null)
  const surNote = useCallback((n) => surNoteActuel.current?.(n), [])
  // La liste a changé (suggestion traitée ou arrivée) : plus de carte active.
  const empreinteListe = (suggestions?.liste ?? []).map((x) => `${x.debut}-${x.type}`).join(' ')
  useEffect(() => setSuggestionActive(null), [empreinteListe])
  // L'onglet « Commentaires » : l'élément où l'éditeur place la liste des fils, et son filtre.
  const [cibleFils, setCibleFils] = useState(null)
  const [filtreFils, setFiltreFils] = useState('open')
  const [plan, setPlan] = useState({ titres: [], courant: null, allerA: () => {} })
  const [titre, setTitre] = useState(droits.titre ?? null)
  const [volet, setVolet] = useState(null)
  const [enModification, setEnModification] = useState(false)
  // « Terminer » ou le clavier fermé finit la modification, sans changer de mode (13/11/2026).
  const surModification = useCallback((enCours) => setEnModification(enCours), [])
  // Format S : la place que le bandeau fait à la barre de mise en forme pendant qu'on écrit ; l'éditeur l'y pose.
  const [emplacementBarre, setEmplacementBarre] = useState(null)
  const controle = useRef(null)
  const [noms, setNoms] = useState({})
  // Margo (étape 8) : l'onglet du volet droit et le bouton « Corriger ».
  const peutMargo = caps.includes('utiliserMargo')
  const margo = useMargo(docId)
  const [selection, setSelection] = useState(null)
  const [demandeMargo, setDemandeMargo] = useState('')
  const [ongletRelecture, setOngletRelecture] = useState('modifications')
  const [historique, setHistorique] = useState(false)
  // L'historique se montre dans le volet droit (Sylvain, 09/12/2026) : l'élément où l'éditeur place la liste
  // des versions ; le volet ouvert pour lui se referme avec lui.
  const [cibleHistorique, setCibleHistorique] = useState(null)
  const voletPourHistorique = useRef(false)
  // La zone centrale (rendue par la coquille), où un clic dans le blanc va au texte (Sylvain, 09/12/2026).
  const [zoneTexte, setZoneTexte] = useState(null)
  const ouvrirHistorique = () => {
    voletPourHistorique.current = !volets.droite
    if (!volets.droite) volets.ouvrirDroite()
    setHistorique(true)
  }
  const fermerHistorique = () => {
    setHistorique(false)
    if (voletPourHistorique.current) volets.fermerDroite()
    voletPourHistorique.current = false
  }
  // Le volet droit fermé par un autre chemin (à l'étroit, ouvrir le volet gauche le ferme) : l'historique,
  // qui n'aurait plus où se montrer, se ferme avec lui.
  useEffect(() => {
    if (historique && !volets.droite) {
      setHistorique(false)
      voletPourHistorique.current = false
    }
  }, [historique, volets.droite])
  const [partage, setPartage] = useState(false)
  // Le volet « Documents », chargé à l'ouverture dans tous les formats : l'étoile
  // du bandeau en dépend (audit du 10/11/2026).
  // « Essayer » un modèle d'équipe : le document ouvert, exporté avec lui (12/11/2026).
  // Revenu de la page de réglage d'un modèle : l'onglet Documents, où la fenêtre des modèles se rouvre.
  const [ongletInitial] = useState(() => (equipeDesModelesOuverts() ? 'documents' : 'plan'))
  const voletDocs = useVoletDocuments(docId, {
    essayerModele: (m, fichiersPolices) =>
      exporterDocument(controle, 'pdf', {
        titre: titreAffiche,
        langue: LANGUE_DOCUMENT_PAR_DEFAUT,
        modele: modeleComplet(m, fichiersPolices),
        auteur: moi.nom,
      }),
  })
  // Le dernier document ouvert, pour la prochaine ouverture (Sylvain, 10/11/2026).
  useEffect(() => noterDernier(docId), [docId])
  const enregistrerTitre = async (nom) => {
    try {
      setTitre((await envoyerJson('PUT', `/api/documents/${encodeURIComponent(docId)}/titre`, { titre: nom })).titre)
      voletDocs.recharger()
    } catch (e) {
      montrerMessage(messageErreur(t, e.code || 'reseau'), { erreur: true })
    }
  }
  const renommer = () =>
    demanderNom({
      titre: t('document.renommer'),
      libelle: t('document.nomDuDocument'),
      valeur: titre ?? '',
      valider: enregistrerTitre,
    })
  const supprimer = async () => {
    if (
      !(await confirmer({
        titre: t('document.supprimer'),
        texte: t('document.confirmerSuppression'),
        libelle: t('document.supprimer'),
        danger: true,
      }))
    )
      return
    try {
      await envoyerJson('DELETE', `/api/documents/${encodeURIComponent(docId)}`)
      location.hash = ''
    } catch (e) {
      montrerMessage(messageErreur(t, e.code || 'reseau'), { erreur: true })
    }
  }
  useEffect(() => session.surEtat(setConnexion), [session])
  // L'enregistrement (03/12/2026) : le serveur qui tarde à confirmer, ou l'onglet qui n'envoie plus
  // rien (une panne de Yjs : définitive, il faut recharger). Le dire, plutôt qu'une perte en silence.
  const [enregistrement, setEnregistrement] = useState('enregistre')
  useEffect(() => session.surEnregistrement(setEnregistrement), [session])
  // Droits changés pendant que le document est ouvert : on les relit.
  useEffect(
    () =>
      session.surFermeture((raison) => {
        if (raison === 'droits') {
          montrerMessage(t('document.droitsChanges'))
          surDroitsChanges?.()
        } else if (raison === 'supprime') location.hash = ''
        else montrerMessage(t('document.connexionPerdue'), { erreur: true })
      }),
    [session, surDroitsChanges],
  )
  useEffect(() => session.surParticipants(setAutres), [session])
  useEffect(() => () => session.fermer(), [session])
  // Le volet droit s'ouvre d'office, une fois, quand des suggestions attendent (5b).
  const ouvertDOffice = useRef(false)
  useEffect(() => {
    if (!ouvertDOffice.current && (suggestions?.liste.length || suggestions?.enAttente)) {
      ouvertDOffice.current = true
      volets.ouvrirDroite()
    }
  }, [suggestions])
  // Les noms des auteurs des suggestions, demandés une fois chacun.
  // Un nom introuvable (serveur injoignable) n'est pas retenu : « auteur
  // inconnu » s'affiche, et il n'est redemandé qu'après un délai ; l'état ne
  // change pas quand rien n'est trouvé, sinon l'effet reboucle (audit du 11/11/2026).
  const essaisNoms = useRef(new Map())
  useEffect(() => {
    const manquants = nomsAdemander(
      (suggestions?.liste ?? []).map((s) => s.auteur),
      noms,
      essaisNoms.current,
      Date.now(),
    )
    if (manquants.length)
      nomsAvecMargo(manquants).then((l) => {
        const trouves = l.filter((p) => p.username !== p.id)
        if (!trouves.length) return
        setNoms((n) => ({ ...n, ...Object.fromEntries(trouves.map((p) => [p.id, p.username])) }))
      })
  }, [suggestions, noms])

  const ligne = (s) => {
    const auteur = noms[s.auteur] ?? t('suggestions.auteurInconnu')
    const v = { auteur, avant: s.avant.trim(), apres: s.apres.trim() }
    // Une note de bas de page : son texte modifié, ou la note ajoutée, supprimée.
    if (s.objet) return t('suggestions.ajoutObjet', { auteur, objet: s.objet })
    // Une mise en forme proposée (17/12/2026) : les formats touchés, en liste, et le passage.
    if (s.type === 'format')
      return t('suggestions.miseEnForme', {
        formats: new Intl.ListFormat(t.langue, { type: 'conjunction' }).format(
          s.formats.map((nom) => t('suggestions.nomFormat', { nom })),
        ),
        texte: v.avant,
      })
    if (s.type === 'note') return t('suggestions.note', v)
    if (s.note && s.type === 'ajout') return t('suggestions.ajoutNote', v)
    if (s.note && s.type === 'suppression') return t('suggestions.suppressionNote', v)
    if (s.type === 'ajout') return t('suggestions.ajout', v)
    if (s.type === 'suppression') return t('suggestions.suppression', v)
    return t('suggestions.remplacement', v)
  }
  const titreAffiche = titre || t('documents.sansTitre')
  // Le titre du document est le nom de l'onglet du navigateur (Sylvain, 10/11/2026).
  useEffect(() => {
    document.title = `${titreAffiche} – ${t('application.nom')}`
    return () => {
      document.title = t('application.nom')
    }
  }, [titreAffiche])
  const favori = {
    actif: voletDocs.estFavori(docId),
    libelle: voletDocs.estFavori(docId) ? t('documents.retirerFavori') : t('documents.ajouterFavori'),
    surBasculer: () => voletDocs.basculerFavori(docId),
  }
  const peutRenommer = caps.includes('ecrire')
  // Exports Markdown et PDF du texte de base (étape 7), préparés dans le
  // navigateur comme chez Docs, depuis la fenêtre « Exporter ».
  const [fenetreExport, ouvrirExport] = useExport({ docId, controle, titre: titreAffiche, auteur: moi.nom })
  // La mention du mode, pour qui n'a pas le choix (le lecteur).
  const mention = modesPermis.length > 1 ? null : t('document.lectureSeule')
  const MODES = {
    editer: [t('document.modeEditer'), t('document.passerEditer')],
    corriger: [t('document.modeCorriger'), t('document.passerCorriger')],
    lire: [t('document.modeLire'), t('document.passerLire')],
  }
  // Dans les menus (formats M et S) : passer à l'un des autres modes permis.
  const autresModes = (champ) =>
    modesPermis.length > 1
      ? modesPermis
          .filter((m) => m !== mode)
          .map((m) => ({
            cle: `mode-${m}`,
            libelle: MODES[m][1],
            [champ]: 'modifications',
            surClic: () => setModeChoisi(m),
          }))
      : []
  // « Copier le lien », le même dans tous les formats (audit du 10/11/2026) :
  // le lien du document, un retour, et le lien à recopier si le presse-papiers refuse.
  const lien = `${location.origin}/#${encodeURIComponent(docId)}`
  const copierLien = () =>
    Promise.resolve(navigator.clipboard?.writeText(lien) ?? Promise.reject(new Error('presse-papiers absent')))
      .then(() => montrerMessage(t('telephone.lienCopie')))
      .catch(() => montrerMessage(t('telephone.lienNonCopie', { lien }), { erreur: true }))
  // Le zoom du texte, dans le menu « … » des trois formats : un choix parmi les paliers
  // (100, 150, 200 % au format S ; un zoom mémorisé hors de ces paliers est ramené au plus proche).
  const paliersDuZoom = formatS ? REGLAGES.zoom.paliersS : REGLAGES.zoom.paliers
  const zoomAffiche = palierLePlusProche(zoom, paliersDuZoom)
  const elementsZoom = [
    { cle: 'zoom', libelle: t('document.zoom'), titre: true, separe: true },
    ...paliersDuZoom.map((z) => ({
      cle: `zoom-${z}`,
      libelle: t('document.zoomPalier', { zoom: z }),
      coche: z === zoomAffiche,
      surClic: () => choisirZoom(z),
    })),
  ]
  const actions = [
    ...(etroit ? autresModes('picto') : []),
    {
      cle: 'lien',
      libelle: t('telephone.copierLien'),
      picto: 'lien',
      surClic: copierLien,
    },
    ...(caps.includes('inviter')
      ? [{ cle: 'partager', libelle: t('document.partager'), picto: 'partager', surClic: () => setPartage(true) }]
      : []),
    // (« Renommer » : en L et M, d'un clic sur le titre du bandeau ; Sylvain, 10/11/2026.)
    {
      cle: 'historique',
      libelle: t('document.historique'),
      picto: 'historique',
      surClic: () => (historique ? fermerHistorique() : ouvrirHistorique()),
    },
    { cle: 'exporter', libelle: t('document.exporter'), picto: 'exporter', surClic: ouvrirExport },
    {
      cle: 'dupliquer',
      libelle: t('document.dupliquer'),
      picto: 'dupliquer',
      surClic: () => voletDocs.dupliquer(docId),
    },
    ...elementsZoom,
    ...(caps.includes('supprimer')
      ? [{ cle: 'supprimer', libelle: t('document.supprimer'), picto: 'supprimer', separe: true, surClic: supprimer }]
      : []),
  ]
  // En Lire, le texte seul, sans suggestions, commentaires ni Margo ; le volet droit n'y paraît que pour les
  // notes, quand le document en a (Sylvain, 06/12/2026).
  const relecture = mode !== 'lire'
  const avecNotes = notes.liste.length > 0
  const historiqueAffiche = historique && !formatS
  const avecVoletDroit = relecture || avecNotes || historiqueAffiche
  // Accepter et refuser : en Éditer et en Corriger, pour qui peut arbitrer
  // (Sylvain, 13/11/2026) ; le correcteur voit tout, sans arbitrer.
  const arbitre = mode !== 'lire' && caps.includes('arbitrer')
  // Contournement (veille) : l'afficheur dit qu'il reste des suggestions que la
  // liste ne montre pas (une suppression de paragraphe, jamais listée : la refuser à l'unité
  // l'appliquerait, 04/12/2026) ;
  // « Tout accepter » et « Tout refuser » les traitent quand même.
  const invisibles =
    arbitre && !!suggestions?.enAttente && (suggestions.liste.length === 0 || suggestions.horsListe > 0)
  const modifications = suggestions ? (
    <PanneauSuggestions
      titre={t('suggestions.titre', { n: suggestions.liste.length })}
      invitation={
        invisibles
          ? { texte: t('suggestions.invisibles') }
          : caps.includes('ecrire')
            ? null
            : { texte: t('interface.modificationsCorrecteur') }
      }
      actionsGlobales={invisibles}
      lignes={suggestions.liste.map((s) => ({
        cle: `${s.debut}-${s.type}`,
        texte: ligne(s),
        auteur: noms[s.auteur] ?? t('suggestions.auteurInconnu'),
        couleur: s.auteur ? couleurDe(s.auteur) : null,
        // Une mise en forme n'a ni texte supprimé ni texte ajouté : la carte dit ce qui change.
        passage:
          s.type === 'format'
            ? null
            : {
                avant: s.type === 'ajout' ? '' : s.avant.trim(),
                apres: s.type === 'suppression' ? '' : s.apres.trim(),
              },
      }))}
      active={suggestionActive}
      surMontrer={(i) => {
        setSuggestionActive(i)
        suggestions.montrer(suggestions.liste[i])
        // Au format S, le tiroir recouvre le texte : il se ferme pour qu'on voie le passage.
        if (formatS) setVolet(null)
      }}
      libelles={{
        accepter: t('suggestions.accepter'),
        refuser: t('suggestions.refuser'),
        accepterDe: (texte) => t('suggestions.accepterDe', { texte }),
        refuserDe: (texte) => t('suggestions.refuserDe', { texte }),
        toutAccepter: t('suggestions.toutAccepter'),
        toutRefuser: t('suggestions.toutRefuser'),
      }}
      surAccepter={arbitre ? (i) => suggestions.accepter(suggestions.liste[i]) : undefined}
      surRefuser={arbitre ? (i) => suggestions.refuser(suggestions.liste[i]) : undefined}
      surToutAccepter={arbitre ? suggestions.toutAccepter : undefined}
      surToutRefuser={arbitre ? suggestions.toutRefuser : undefined}
    />
  ) : (
    <TexteDeVolet texte={t('interface.modificationsCorrecteur')} />
  )
  const { demander: demanderMargo } = margo
  // Un clic sur un passage commenté : le fil se lit dans la colonne de droite,
  // onglet « Commentaires » (plus de bulle ; Sylvain, 12/11/2026).
  const ouvrirRelecture = (onglet) => {
    setOngletRelecture(onglet)
    if (formatS) setVolet('droite')
    else volets.ouvrirDroite()
  }
  const ouvrirCommentaires = () => ouvrirRelecture('commentaires')
  // Un clic sur un appel de note : le volet s'ouvre sur « Notes », sa carte est choisie ; une note nouvelle
  // s'écrit dans sa fenêtre.
  surNoteActuel.current = (n) => {
    if (!n || n.nouvelle || !(n.rang >= 0)) return setNote(n)
    setNoteActive(n.rang)
    ouvrirRelecture('notes')
  }
  // Le panneau n'est refait que si les notes changent : sans cela, chaque frappe redessinait toute la liste
  // (mesuré le 06/12/2026 sur 400 notes : 195 ms par signe, l'onglet ouvert).
  const panneauNotes = useMemo(() => {
    if (!notes.liste.length) return null
    const nombreDe = new Intl.NumberFormat(t.langue)
    const ETATS_NOTE = { ajout: t('notes.ajoutProposee'), suppression: t('notes.suppressionProposee') }
    return (
      <PanneauNotes
        titre={t('notes.titre')}
        notes={notes.liste.map((n, i) => ({
          cle: `${i}-${n.texte}`,
          numero: nombreDe.format(i + 1),
          texte: n.texte,
          etat: ETATS_NOTE[n.etat] ?? null,
        }))}
        active={noteActive}
        lectureSeule={notes.lectureSeule}
        libelles={{
          aller: (numero) => t('notes.aller', { numero }),
          texte: (numero) => t('notes.texte', { numero }),
        }}
        surMontrer={(i) => {
          setNoteActive(i)
          notes.allerA(i)
          // Au format S, le tiroir recouvre le texte : il se ferme pour qu'on voie l'appel.
          if (formatS) setVolet(null)
        }}
        surEnregistrer={(i, texte) => {
          // La note a changé entre-temps (une autre personne) : rien n'est écrit, on le dit.
          if (!notes.liste[i] || !notes.ecrire(i, notes.liste[i].texte, texte))
            montrerMessage(t('notes.changee'), { erreur: true })
        }}
      />
    )
  }, [notes, noteActive, formatS])
  // Un clic dans le texte sur une correction : le volet s'ouvre sur « Corrections », sa carte est choisie
  // (la liste défile jusqu'à elle), comme pour un passage commenté (Sylvain, 22/11/2026).
  const ouvrirCorrection = (indice) => {
    setSuggestionActive(indice)
    ouvrirRelecture('modifications')
  }
  // Le geste de « Corriger » change à chaque rendu ; le bouton, lui, reste le
  // même (la palette de l'éditeur ne se reconstruit pas).
  const surCorriger = useRef(null)
  // « Corriger » n'ouvre aucun volet (Sylvain, 14/11/2026, comme Docs : l'IA
  // travaille dans le texte, sans panneau) : un message dit le début, puis le
  // bilan ou l'erreur ; les corrections arrivent dans le texte.
  // Le fil de Margo à l'envoi de la demande (nombre de messages) : le bilan lu
  // à la fin est celui de cette demande, pas d'une précédente.
  const corrigerEnCours = useRef(null)
  surCorriger.current = (choisie) => {
    // Margo travaille déjà : la demande ne partirait pas, et le message annoncerait une correction qui n'a
    // pas lieu (audit complet du 29/11/2026, Client 1).
    if (margo.enCours) {
      montrerMessage(messageErreur(t, 'margo-occupee'), { erreur: true })
      return
    }
    corrigerEnCours.current = margo.fil.length
    montrerMessage(t('margo.corrigeDebut'))
    demanderMargo({ corriger: true, selection: choisie })
  }
  useEffect(() => {
    if (margo.enCours || corrigerEnCours.current === null) return
    const avant = corrigerEnCours.current
    corrigerEnCours.current = null
    if (margo.erreur) {
      montrerMessage(messageErreur(t, margo.erreur, { max: MARGO_DEMANDE_MAX_SIGNES }), { erreur: true })
      return
    }
    const reponse = margo.fil.slice(avant).find((m) => m.auteur === 'margo' && m.bilan)
    if (!reponse) return
    // Le bilan, puis la raison d'un arrêt : deux messages, jamais une phrase recollée.
    montrerMessage(t('margo.bilan', reponse.bilan))
    const arret = MARGO_ARRET[reponse.bilan.arret]?.()
    if (arret) montrerMessage(arret, { erreur: true })
  }, [margo.enCours, margo.erreur, margo.fil])
  // Envoyer une image (comme Docs) : qui écrit ou suggère ; un refus se dit.
  const peutEnvoyer = caps.includes('ecrire') || caps.includes('suggerer')
  const televerser = useMemo(
    () =>
      peutEnvoyer
        ? (fichier) =>
            envoyerImage(docId, fichier)
              // La largeur de l'image envoyée devient celle du bloc (l'éditeur la plafonne à la colonne).
              .then(({ url, largeur }) => ({ props: { url, previewWidth: largeur } }))
              .catch((e) => {
                montrerMessage(
                  messageErreur(t, e.code || 'reseau', {
                    max: (e.code === 'image-entree-trop-lourde' ? IMAGE_ENTREE_MAX_OCTETS : IMAGE_MAX_OCTETS) / 1048576,
                  }),
                  { erreur: true },
                )
                throw e
              })
        : undefined,
    [docId, peutEnvoyer],
  )
  const corriger = useMemo(
    () => (peutMargo ? { libelle: t('margo.corriger'), surClic: (choisie) => surCorriger.current(choisie) } : null),
    [peutMargo],
  )
  const allerAuBloc = (id) => {
    if (formatS) setVolet(null)
    controle.current?.allerAuBloc(id)
  }
  const envoyerMargo = () => {
    const demande = demandeMargo.trim()
    if (!demande) return
    setDemandeMargo('')
    demanderMargo({ demande, selection })
  }
  const panneauMargo = peutMargo ? (
    <PanneauMargo
      titre={t('interface.margo')}
      messages={margo.fil.map((m) => ({
        cle: m.cle,
        auteur: m.auteur,
        etiquette: m.auteur === 'margo' ? t('interface.margo') : t('margo.vous'),
        morceaux:
          m.auteur === 'margo'
            ? morceauxDeMargo(m, allerAuBloc)
            : [{ texte: m.corriger ? t('margo.demandeCorriger') : m.texte }],
        bilan: m.bilan ? [t('margo.bilan', m.bilan), MARGO_ARRET[m.bilan.arret]?.()].filter(Boolean).join(' ') : null,
      }))}
      accueil={t('margo.accueil')}
      enCours={margo.enCours ? (MARGO_EN_COURS[margo.enCours] ?? MARGO_EN_COURS.reflexion)() : null}
      erreur={margo.erreur ? messageErreur(t, margo.erreur, { max: MARGO_DEMANDE_MAX_SIGNES }) : null}
      portee={selection ? t('margo.porteeSelection') : t('margo.porteeDocument')}
      saisie={{
        libelle: t('margo.saisie'),
        valeur: demandeMargo,
        surChange: setDemandeMargo,
        surEnvoi: envoyerMargo,
        envoyer: t('margo.envoyer'),
        desactive: Boolean(margo.enCours) || !demandeMargo.trim(),
      }}
      nouvelle={
        margo.fil.length
          ? { libelle: t('margo.nouvelle'), libelleMenu: t('margo.menu'), surClic: margo.nouvelle }
          : null
      }
      // Le volet montre Margo : la fin de l'échange vient à l'écran.
      visible={ongletRelecture === 'margo' && (formatS ? volet === 'droite' : volets.droite)}
    />
  ) : null
  const listeFils = commentaires ? (
    <ListeDesFils
      filtre={{
        libelle: t('commentaires.filtre'),
        valeur: filtreFils,
        options: [
          { valeur: 'open', libelle: t('commentaires.ouverts') },
          { valeur: 'resolved', libelle: t('commentaires.resolus') },
        ],
        surChange: setFiltreFils,
      }}
      cible={setCibleFils}
    />
  ) : null
  // L'onglet montré : celui qu'on a choisi, s'il est là ; sinon le premier (en Lire, les notes seules).
  const ongletsPresents = [
    ...(relecture ? ['modifications', ...(listeFils ? ['commentaires'] : []), ...(peutMargo ? ['margo'] : [])] : []),
    ...(avecNotes ? ['notes'] : []),
  ]
  const ongletMontre = ongletsPresents.includes(ongletRelecture) ? ongletRelecture : ongletsPresents[0]
  // Un essai de plus de l'éditeur après une panne de l'affichage des
  // suggestions (Éditer ou Corriger) : repli en Lire, qui ne les affiche pas.
  const [essaiEditeur, setEssaiEditeur] = useState(0)
  const editeur = (
    <ZoneZoom zoom={zoomAffiche} lecture={mode === 'lire'}>
      <FiletDeLEditeur
        key={essaiEditeur}
        repli={<TexteDeVolet texte={t('suivi.panne')} />}
        surErreur={() => {
          if (mode !== 'lire') {
            setModeChoisi('lire')
            setEssaiEditeur((n) => n + 1)
            montrerMessage(t('suivi.panneRepli'), { erreur: true })
          }
        }}
      >
        <EditeurCollaboratif
          contexte={session.contexte}
          personne={moi}
          langue={t.langue}
          langueDocument={LANGUE_DOCUMENT_PAR_DEFAUT}
          nomAccessible={t('document.zoneEdition', { id: docId })}
          mode={mode}
          nomsDe={nomsPourLEditeur}
          commentaires={commentaires}
          surSuggestions={avecSuggestions ? setSuggestions : undefined}
          // Au format S, un clic sur une carte de commentaire mène au passage : le tiroir se ferme pour qu'on le voie (Sylvain, 15/11/2026).
          surCarteDeFil={formatS ? () => setVolet(null) : undefined}
          surNombreFils={commentaires ? setNombreFils : undefined}
          surFilChoisi={ouvrirCommentaires}
          surSuggestionChoisie={ouvrirCorrection}
          historique={historiqueAffiche}
          cibleHistorique={cibleHistorique}
          zoneDeClic={formatS ? null : zoneTexte}
          peutRestaurer={caps.includes('restaurer')}
          surFermerHistorique={fermerHistorique}
          fils={commentaires ? { element: cibleFils, filtre: filtreFils } : null}
          surRefus={(code) =>
            montrerMessage(
              {
                'suggestion-a-cheval': t('suivi.aCheval'),
                'suggestion-mise-en-forme': t('suivi.miseEnForme'),
                'edition-contre-suggestion': t('suivi.contreSuggestion'),
              }[code] ?? messageErreur(t, code),
              {
                erreur: true,
              },
            )
          }
          confirmerRestauration={() =>
            confirmer({
              titre: t('document.restaurerTitre'),
              texte: t('document.restaurerTexte'),
              libelle: t('document.restaurer'),
            })
          }
          lectureAuDepart={formatS || tactile}
          barreDansLaPage={formatS}
          emplacementBarre={formatS ? emplacementBarre : null}
          controle={controle}
          surModification={surModification}
          surPlan={setPlan}
          surCompte={formatS ? undefined : setCompte}
          corriger={corriger}
          surSelection={peutMargo ? setSelection : undefined}
          textes={TEXTES_EDITEUR}
          televerser={televerser}
          surNote={surNote}
          surNotes={setNotes}
        />
      </FiletDeLEditeur>
    </ZoneZoom>
  )

  const fenetreNote = (
    <FenetreNote
      key={note ? `${note.nouvelle}-${note.texte}` : 'fermee'}
      ouverte={Boolean(note)}
      titre={note?.nouvelle ? t('note.nouvelle') : t('document.note')}
      valeur={note?.texte ?? ''}
      lectureSeule={Boolean(note?.lectureSeule)}
      libelles={{
        texte: t('note.texte'),
        enregistrer: t('note.enregistrer'),
        annuler: t('interface.annuler'),
        fermer: t('interface.fermer'),
        retirer: t('note.retirer'),
      }}
      surEnregistrer={(texte) => {
        note?.enregistrer(texte)
        note?.fermer()
        setNote(null)
      }}
      surRetirer={
        note?.retirer
          ? () => {
              note.retirer()
              note.fermer()
              setNote(null)
            }
          : null
      }
      surFermer={() => {
        note?.fermer()
        setNote(null)
      }}
    />
  )

  // La ligne des alertes (14/12/2026), aux trois formats. Hors ligne : la même règle que le picto du bandeau
  // (pas de réseau, ou pas de connexion depuis le délai décidé), que l'onglet ait déjà été connecté ou non.
  const alertes = useAlertes()
  const etatDocument =
    enregistrement === 'en-panne'
      ? 'urgence'
      : connexion === 'deconnecte'
        ? 'horsLigne'
        : enregistrement === 'en-retard'
          ? 'retard'
          : null
  useEffect(() => {
    const alerte = {
      urgence: { niveau: 'urgence', texte: t('interface.enPanne') },
      horsLigne: { niveau: 'alerte', picto: 'horsLigne', texte: t('interface.horsLigne') },
      retard: { niveau: 'alerte', texte: t('interface.nonEnregistre') },
    }[etatDocument]
    if (!alerte) return undefined
    annoncer('document', alerte)
    return () => retirer('document')
  }, [etatDocument])
  // Une mise à jour de l'application ne recharge pas la page tant que tout n'est pas enregistré.
  useEffect(() => garder(() => session.toutEstEnregistre()), [session])

  // Format S (téléphone) : la maquette validée (docs/v2-format-S.md). Comme
  // Docs sur téléphone, pas d'historique dans le menu.
  if (formatS)
    return (
      <PageEditionS
        alertes={alertes}
        titre={titreAffiche}
        surTitre={peutRenommer ? renommer : undefined}
        libelles={{
          gauche: t('telephone.planEtDocuments'),
          droite: t('telephone.relecture'),
          actions: t('telephone.autresActions'),
          terminer: t('telephone.terminer'),
          titre: t('document.renommer'),
        }}
        etat={t('document.etat', { etat: connexion })}
        connexion={connexion}
        mention={mention}
        enModification={enModification}
        surTerminer={() => controle.current?.terminer()}
        surEmplacementBarre={setEmplacementBarre}
        menu={[
          // Les favoris dans le menu, plus devant le titre (13/11/2026).
          {
            cle: 'favori',
            libelle: favori.libelle,
            icone: favori.actif ? 'favoriActif' : 'favori',
            surClic: favori.surBasculer,
          },
          {
            cle: 'lien',
            libelle: t('telephone.copierLien'),
            icone: 'lien',
            surClic: copierLien,
          },
          ...autresModes('icone'),
          ...(caps.includes('inviter')
            ? [{ cle: 'partager', libelle: t('document.partager'), icone: 'partager', surClic: () => setPartage(true) }]
            : []),
          { cle: 'exporter', libelle: t('document.exporter'), icone: 'exporter', surClic: ouvrirExport },
          {
            cle: 'dupliquer',
            libelle: t('document.dupliquer'),
            icone: 'dupliquer',
            surClic: () => voletDocs.dupliquer(docId),
          },
          { cle: 'liste', libelle: t('document.mesDocuments'), icone: 'retour', surClic: () => (location.hash = '') },
          ...elementsZoom,
          ...(caps.includes('supprimer')
            ? [
                {
                  cle: 'supprimer',
                  libelle: t('document.supprimer'),
                  icone: 'supprimer',
                  separe: true,
                  surClic: supprimer,
                },
              ]
            : []),
          // Se déconnecter, comme le menu du compte des formats M et L (Sylvain, 18/11/2026).
          {
            cle: 'sortir',
            libelle: t('documents.deconnexion'),
            icone: 'deconnexion',
            separe: true,
            surClic: seDeconnecter,
          },
        ]}
        piedMenu={piedMenu}
        surOuvrirMenu={compterAuMenu}
        voletGauche={{
          titre: titreAffiche,
          onglets: [
            {
              cle: 'plan',
              libelle: t('telephone.plan'),
              icone: 'plan',
              contenu: (
                <PlanDocument
                  titres={plan.titres}
                  vide={t('telephone.planVide')}
                  surChoix={(id) => (setVolet(null), plan.allerA(id))}
                />
              ),
            },
            {
              cle: 'documents',
              libelle: t('telephone.documents'),
              icone: 'documents',
              contenu: voletDocs.liste,
            },
          ],
          nouveau: voletDocs.nouveau,
        }}
        // En Lire, le texte seul : pas de volet droit, comme aux autres formats (13/11/2026).
        voletDroit={
          ongletsPresents.length && (suggestions || peutMargo || listeFils || avecNotes)
            ? {
                titre: t('telephone.relecture'),
                nombre: relecture ? nombreSuggestions + nombreFils : 0,
                occupe: relecture && Boolean(margo.enCours),
                onglets: [
                  ...(relecture
                    ? [
                        {
                          cle: 'modifications',
                          libelle: t('telephone.modifications'),
                          icone: 'modifications',
                          nombre: nombreSuggestions,
                          contenu: modifications,
                        },
                      ]
                    : []),
                  ...(relecture && listeFils
                    ? [
                        {
                          cle: 'commentaires',
                          libelle: t('commentaires.titre'),
                          icone: 'commentaires',
                          nombre: nombreFils,
                          contenu: listeFils,
                        },
                      ]
                    : []),
                  ...(relecture && peutMargo
                    ? [{ cle: 'margo', libelle: t('interface.margo'), icone: 'margo', contenu: panneauMargo }]
                    : []),
                  // Sans nombre, à la différence des corrections (Sylvain, 06/12/2026).
                  ...(avecNotes
                    ? [{ cle: 'notes', libelle: t('notes.titre'), icone: 'note', contenu: panneauNotes }]
                    : []),
                ],
                actif: ongletMontre,
                surOnglet: setOngletRelecture,
              }
            : null
        }
        volet={volet}
        surVolet={setVolet}
        panneau={
          partage
            ? {
                titre: t('partage.titre'),
                contenu: <Partage docId={docId} surFermer={() => setPartage(false)} />,
                surFermer: () => setPartage(false),
              }
            : null
        }
        editeur={
          <>
            {editeur}
            {fenetreSaisie}
            {fenetreConfirmation}
            {fenetreExport}
            {fenetreNote}
            {voletDocs.fenetres}
          </>
        }
      />
    )

  return (
    <Coquille
      zoneTexte={setZoneTexte}
      connexion={connexion}
      gaucheOuvert={volets.gauche}
      droiteOuvert={volets.droite}
      libelleRedimension={t('interface.largeurVolet')}
      libelleRedimensionDroite={t('interface.largeurVoletDroit')}
      compteur={
        compte?.selection
          ? t('document.signesSelection', compte.selection)
          : compte
            ? t('document.signes', compte)
            : null
      }
      alertes={alertes}
      bandeau={
        <Bandeau
          voletGauche={boutonGauche(volets)}
          titre={titreAffiche}
          favori={favori}
          renommer={
            peutRenommer
              ? { libelle: t('document.renommer'), valeur: titre ?? '', surValider: enregistrerTitre }
              : undefined
          }
          mention={mention}
          // L : dans le bandeau, comme la v1 ; M (iPad) : dans le menu « … »,
          // comme au téléphone, le bandeau étant trop étroit (10/11/2026).
          modes={
            modesPermis.length > 1 && !etroit
              ? {
                  libelle: t('document.modes'),
                  valeur: mode,
                  options: modesPermis.map((m) => ({ valeur: m, libelle: MODES[m][0] })),
                  surChange: setModeChoisi,
                }
              : null
          }
          terminer={
            enModification ? { libelle: t('telephone.terminer'), surClic: () => controle.current?.terminer() } : null
          }
          presence={{
            libelle: t('interface.presence'),
            personnes: autres.map((p) => ({
              ...p,
              libelleAller: t('document.allerAuCurseur', { nom: p.nom }),
              // Le texte défile jusqu'à son curseur ; sans curseur dans le texte, un message passager.
              surClic: () => {
                if (!controle.current?.allerAuCurseur?.(p.nom))
                  montrerMessage(t('document.curseurIntrouvable', { nom: p.nom }))
              },
            })),
          }}
          etat={{ libelle: t('document.etat', { etat: connexion }), connexion }}
          actions={{
            libelle: t('telephone.autresActions'),
            elements: actions,
            // Signes et mots, en pied du menu, comme Docs : plus dans le bandeau (Sylvain, 14/12/2026).
            pied: piedMenu,
            surOuvrir: compterAuMenu,
          }}
          compte={compteDe(personne, config)}
          voletDroit={
            avecVoletDroit
              ? {
                  libelle: t('interface.voletDroit'),
                  nombre: relecture ? nombreSuggestions + nombreFils : 0,
                  ouvert: volets.droite,
                  // Fermer le volet pendant l'historique, c'est aussi en sortir.
                  surClic: volets.basculerDroite,
                }
              : null
          }
        />
      }
      voletGauche={
        <VoletPlanDocuments
          ongletInitial={ongletInitial}
          onglets={{ plan: t('telephone.plan'), documents: t('telephone.documents') }}
          plan={plan.titres.map((x) => ({
            cle: x.id,
            niveau: x.niveau,
            libelle: x.texte,
            actif: x.id === plan.courant,
          }))}
          surTitre={(cle) => plan.allerA(cle)}
          videPlan={t('telephone.planVide')}
          documents={voletDocs.liste}
          nouveau={voletDocs.nouveau}
        />
      }
      voletDroit={
        avecVoletDroit ? (
          <VoletRelecture
            titre={t('telephone.relecture')}
            onglets={{
              modifications: t('telephone.modifications'),
              commentaires: t('commentaires.titre'),
              margo: t('interface.margo'),
              notes: t('notes.titre'),
            }}
            nombres={{ modifications: nombreSuggestions, commentaires: nombreFils }}
            modifications={relecture ? modifications : null}
            commentaires={relecture ? listeFils : null}
            margo={relecture ? panneauMargo : null}
            notes={panneauNotes}
            historique={historiqueAffiche ? setCibleHistorique : null}
            actif={ongletMontre}
            surOnglet={setOngletRelecture}
          />
        ) : null
      }
    >
      <ColonneTexte>{editeur}</ColonneTexte>
      {fenetreSaisie}
      {fenetreConfirmation}
      {fenetreExport}
      {fenetreNote}
      {voletDocs.fenetres}
      {caps.includes('inviter') ? (
        <Fenetre
          ouverte={partage}
          titre={t('partage.titre')}
          libelleFermer={t('interface.fermer')}
          surFermer={() => setPartage(false)}
        >
          {partage ? <Partage docId={docId} surFermer={() => setPartage(false)} /> : null}
        </Fenetre>
      ) : null}
    </Coquille>
  )
}
