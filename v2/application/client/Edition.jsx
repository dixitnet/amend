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
  PlanDuDocument,
  CorrectionSeule,
  useFormatS,
  useAppliInstallee,
} from '../../design/index.js'
import { REGLAGES } from '../../design/reglages.js'
import { messageErreur } from '../../i18n/index.js'
import {
  LANGUE_DOCUMENT_PAR_DEFAUT,
  titreDocument,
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
  copierLienDuDocument,
} from './commun.js'
import { MARGO_EN_COURS, MARGO_ARRET, morceauxDeMargo } from './textesMargo.js'
import { useSaisie, useConfirmation } from './fenetres.jsx'
import { useExport } from './useExport.jsx'
import { useRecherche } from './useRecherche.jsx'
import { exporterDocument, modeleComplet } from './exports.js'
import { Partage } from './Partage.jsx'
import { noterDernier, useVoletDocuments } from './voletDocuments.jsx'
import { useDecisions } from './decisions.js'
import { useLecture } from './lecture.js'
import { annoncer, retirer, garder, useAlertes } from './ligneAlertes.js'
import { equipeDesModelesOuverts } from './Modeles.jsx'
import {
  lireNumeros,
  lireZoom,
  noterNumeros,
  noterZoom,
  palierLePlusProche,
  useEnLigne,
  useEtatAffiche,
  TEXTES_EDITEUR,
  FiletDeLEditeur,
} from './aidesEdition.jsx'

/** La suite d'une correction traitée : au-delà, la liste a changé pour une autre raison. */
const SUITE_MAX_MS = 5000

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
  const [numeros, setNumeros] = useState(lireNumeros)
  const basculerNumeros = () => (setNumeros(!numeros), noterNumeros(!numeros))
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
  const appli = useAppliInstallee()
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
  // Format S : une correction à la fois, sa décision annulable quelques secondes ; `rang`, celle de la feuille, et
  // `vue`, qui change à chaque fois que le texte doit aller au passage (31/12/2026).
  const decisions = useDecisions(suggestions, REGLAGES.messages.annulation)
  const [feuilleCorrections, setFeuilleCorrections] = useState({ rang: 0, vue: 0 })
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
  // Sauf quand on vient d'en traiter une : la suivante prend sa place, et le texte y va (30/12/2026).
  const traitee = useRef(null)
  const traiter = (geste) => (i) => {
    traitee.current = { rang: i, le: Date.now() }
    geste(suggestions.liste[i])
  }
  useEffect(() => {
    const { rang, le } = traitee.current ?? {}
    traitee.current = null
    const reste = suggestions?.liste.length ?? 0
    if (rang === undefined || !reste || Date.now() - le > SUITE_MAX_MS) return setSuggestionActive(null)
    const suivante = Math.min(rang, reste - 1)
    setSuggestionActive(suivante)
    suggestions.montrer(suggestions.liste[suivante])
  }, [empreinteListe])
  // L'onglet « Commentaires » : l'élément où l'éditeur place la liste des fils, et son filtre.
  const [cibleFils, setCibleFils] = useState(null)
  const [filtreFils, setFiltreFils] = useState('open')
  const [plan, setPlan] = useState({ titres: [], courant: null, allerA: () => {} })
  const [titre, setTitre] = useState(droits.titre ?? null)
  // Format S : l'outil ouvert dans la feuille du bas (`plan`, `modifications`, `commentaires`, `margo`, `notes`).
  const [volet, setVolet] = useState(null)
  const [enModification, setEnModification] = useState(false)
  // « Terminer » ou le clavier fermé finit la modification, sans changer de mode (13/11/2026) ; commencer à écrire
  // ferme la feuille du format S, dont la place va au texte.
  const surModification = useCallback((enCours) => {
    setEnModification(enCours)
    if (enCours) setVolet(null)
  }, [])
  // Format S : la place que le bandeau fait à la barre de mise en forme pendant qu'on écrit ; l'éditeur l'y pose.
  const [emplacementBarre, setEmplacementBarre] = useState(null)
  const controle = useRef(null)
  const surLecture = useLecture({ docId, controle, actif: formatS })
  const [noms, setNoms] = useState({})
  // Margo (étape 8) : l'onglet du volet droit et le bouton « Corriger ».
  const peutMargo = caps.includes('utiliserMargo')
  const margo = useMargo(docId, moi.id)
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
  const changerTitre = async (nom) => {
    setTitre((await envoyerJson('PUT', `/api/documents/${encodeURIComponent(docId)}/titre`, { titre: nom })).titre)
    voletDocs.recharger()
  }
  const enregistrerTitre = async (nom) => {
    try {
      await changerTitre(nom)
    } catch (e) {
      montrerMessage(messageErreur(t, e.code || 'reseau'), { erreur: true })
    }
  }
  const renommer = () =>
    demanderNom({
      titre: t('document.renommer'),
      libelle: t('document.nomDuDocument'),
      valeur: titre ?? titrePropose ?? '',
      // La fenêtre dit elle-même un refus, et garde le texte tapé.
      valider: changerTitre,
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
      (suggestions?.liste ?? []).flatMap((s) => (s.parties ?? [s]).map((x) => x.auteur)),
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
    // Des corrections que rien ne sépare : une seule décision, dite en entier (31/12/2026).
    if (s.parties) return new Intl.ListFormat(t.langue, { type: 'conjunction' }).format(s.parties.map(ligne))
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
  const [fenetreExport, ouvrirExport] = useExport({
    docId,
    controle,
    titre: titreAffiche,
    auteur: moi.nom,
    enAttente: suggestions?.enAttente ? nombreSuggestions + suggestions.horsListe : null,
  })
  const [barreRecherche, ouvrirRecherche] = useRecherche({
    controle,
    peutRemplacer: mode !== 'lire' && !formatS,
    possible: !(historique && !formatS),
  })
  // Un document sans titre dont le texte commence par un titre : le reprendre, si la personne le veut (Sylvain,
  // 30/12/2026). Docs garde « Sans titre » ; jamais repris d'office. En L et M, un bouton à côté du titre ; au
  // format S, la fenêtre « Renommer » le propose dans son champ.
  const titrePropose = !titre && peutRenommer && titreDocument(plan.premierTitre).ok ? plan.premierTitre : null
  // La mention du mode, pour qui n'a pas le choix (le lecteur).
  const mention = modesPermis.length > 1 ? null : t('document.lectureSeule')
  const MODES = {
    editer: [t('document.modeEditer'), t('document.passerEditer')],
    corriger: [t('document.modeCorriger'), t('document.passerCorriger')],
    lire: [t('document.modeLire'), t('document.passerLire')],
  }
  const choisirMode = (m) => {
    // En Lire, plus de corrections à arbitrer : celle qui attend est appliquée avant.
    decisions.appliquer()
    setVolet(null)
    setModeChoisi(m)
  }
  // Dans le menu « … » du format M : passer à l'un des autres modes permis.
  const autresModes = (champ) =>
    modesPermis.length > 1
      ? modesPermis
          .filter((m) => m !== mode)
          .map((m) => ({
            cle: `mode-${m}`,
            libelle: MODES[m][1],
            [champ]: 'modifications',
            surClic: () => choisirMode(m),
          }))
      : []
  // « Copier le lien », le même dans tous les formats (audit du 10/11/2026) :
  // le lien du document, un retour, et le lien à recopier si le presse-papiers refuse.
  const copierLien = () =>
    copierLienDuDocument(docId).then(({ copie, lien }) =>
      copie
        ? montrerMessage(t('telephone.lienCopie'))
        : montrerMessage(t('telephone.lienNonCopie', { lien }), { erreur: true }),
    )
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
    { cle: 'rechercher', libelle: t('recherche.titre'), picto: 'rechercher', surClic: ouvrirRecherche },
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
    // Les numéros de paragraphes, ceux que cite Margo (Sylvain, 02/01/2027) : formats L et M, la marge de S étant trop étroite.
    ...(formatS
      ? []
      : [
          {
            cle: 'numeros',
            libelle: t('document.numeros'),
            coche: numeros,
            bascule: true,
            separe: true,
            surClic: basculerNumeros,
          },
        ]),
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
  const montrerCorrection = (i) => {
    setSuggestionActive(i)
    suggestions.montrer(suggestions.liste[i])
  }
  // Une correction, telle que les volets la montrent.
  const passageDe = (s) => ({
    texte: ligne(s),
    // Une mise en forme ou un bloc sans texte (image, séparateur…) : la carte dit ce qui change.
    passage:
      s.type === 'format' || s.objet
        ? null
        : {
            avant: s.type === 'ajout' ? '' : s.avant.trim(),
            apres: s.type === 'suppression' ? '' : s.apres.trim(),
          },
  })
  // Une carte : qui propose quoi, auteur par auteur dans l'ordre du texte (plusieurs si les corrections se touchent).
  const carteDe = (s) => {
    const auteurs = []
    for (const x of s.parties ?? [s]) {
      if (!auteurs.length || auteurs.at(-1).id !== x.auteur)
        auteurs.push({
          id: x.auteur,
          nom: noms[x.auteur] ?? t('suggestions.auteurInconnu'),
          couleur: x.auteur ? couleurDe(x.auteur) : null,
          passages: [],
        })
      auteurs.at(-1).passages.push(passageDe(x))
    }
    return { cle: `${s.debut}-${s.type}`, texte: ligne(s), auteurs }
  }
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
      lignes={suggestions.liste.map(carteDe)}
      active={suggestionActive}
      surMontrer={montrerCorrection}
      parcours={
        suggestions.liste.length > 1
          ? {
              texte:
                suggestionActive === null
                  ? t('suggestions.titre', { n: suggestions.liste.length })
                  : t('suggestions.rang', { rang: suggestionActive + 1, n: suggestions.liste.length }),
              libelles: { precedent: t('suggestions.precedente'), suivant: t('suggestions.suivante') },
              surAller: (pas) => {
                const n = suggestions.liste.length
                montrerCorrection(suggestionActive === null ? (pas > 0 ? 0 : n - 1) : (suggestionActive + pas + n) % n)
              },
            }
          : null
      }
      libelles={{
        accepter: t('suggestions.accepter'),
        refuser: t('suggestions.refuser'),
        accepterDe: (texte) => t('suggestions.accepterDe', { texte }),
        refuserDe: (texte) => t('suggestions.refuserDe', { texte }),
        toutAccepter: t('suggestions.toutAccepter'),
        toutRefuser: t('suggestions.toutRefuser'),
      }}
      surAccepter={arbitre ? traiter(suggestions.accepter) : undefined}
      surRefuser={arbitre ? traiter(suggestions.refuser) : undefined}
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
    if (!formatS) return volets.ouvrirDroite()
    // Au format S, pendant qu'on écrit, toucher une correction ou un passage commenté y met le curseur, rien d'autre.
    if (!enModification) setVolet(onglet)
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
          cle: n.cle,
          numero: nombreDe.format(i + 1),
          texte: n.texte,
          etat: ETATS_NOTE[n.etat] ?? null,
          // Pour l'écriture, avec le texte : ce qu'on a lu en ouvrant le champ.
          double: n.double,
          nombre: notes.liste.length,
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
        }}
        surEnregistrer={(i, texte, lue) => {
          // La note a changé entre-temps (une autre personne) : rien n'est écrit, on le dit ; le texte tapé reste
          // dans le champ.
          const ecrite = notes.ecrire(i, lue, texte)
          if (!ecrite) montrerMessage(t('notes.changee'), { erreur: true })
          return ecrite
        }}
      />
    )
  }, [notes, noteActive])
  // Un clic dans le texte sur une correction : le volet s'ouvre sur « Corrections », sa carte est choisie
  // (la liste défile jusqu'à elle), comme pour un passage commenté (Sylvain, 22/11/2026).
  const ouvrirCorrection = (indice) => {
    setSuggestionActive(indice)
    // Celle dont la décision attend n'est plus dans la feuille, qui propose de l'annuler : on n'en bouge pas.
    const rang = decisions.liste.indexOf(suggestions.liste[indice])
    if (formatS && rang >= 0) allerALaCorrection(rang)
    ouvrirRelecture('modifications')
  }
  // Format S : la correction du rang donné dans la feuille, et le texte à son passage.
  const allerALaCorrection = (rang) => setFeuilleCorrections(({ vue }) => ({ rang: Math.max(rang, 0), vue: vue + 1 }))
  const rangS = Math.min(feuilleCorrections.rang, decisions.liste.length - 1)
  const correctionS = decisions.liste[rangS] ?? null
  useEffect(() => {
    if (formatS && volet === 'modifications' && correctionS) suggestions.montrer(correctionS)
  }, [volet, feuilleCorrections.vue])
  // La feuille des corrections fermée, plus d'« Annuler » à l'écran : la décision qui attend est appliquée.
  useEffect(() => {
    if (volet !== 'modifications') decisions.appliquer()
  }, [volet])
  const decider = (geste) => () => {
    decisions.decider(geste, correctionS)
    allerALaCorrection(rangS)
  }
  // « Tout accepter » et « Tout refuser » ne reviennent pas sur la décision qui attend.
  const toutTraiter = (geste) => () => {
    decisions.appliquer()
    geste()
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
  const allerAuBloc = (id) => controle.current?.allerAuBloc(id)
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
      visible={formatS ? volet === 'margo' : ongletRelecture === 'margo' && volets.droite}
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
    <ZoneZoom zoom={zoomAffiche} lecture={mode === 'lire'} numeros={numeros && !formatS}>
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
          panneauAuClavier={appli}
          positionDeLecture={formatS ? surLecture : undefined}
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

  // La présence des autres et les deux volets, les mêmes aux trois formats (format S : Sylvain, 17/12/2026,
  // « Prépares étape 1 »).
  const presence = {
    libelle: t('interface.presence'),
    personnes: autres.map((p) => ({
      ...p,
      libelleAller: t('document.allerAuCurseur', { nom: p.nom }),
      // Le texte défile jusqu'à son curseur ; sans curseur dans le texte, un message passager.
      surClic: () => {
        if (!controle.current?.allerAuCurseur?.(p.nom)) montrerMessage(t('document.curseurIntrouvable', { nom: p.nom }))
      },
    })),
  }
  const titresDuPlan = plan.titres.map((x) => ({
    cle: x.id,
    niveau: x.niveau,
    libelle: x.texte,
    actif: x.id === plan.courant,
  }))
  const voletGauche = (
    <VoletPlanDocuments
      ongletInitial={ongletInitial}
      onglets={{ plan: t('telephone.plan'), documents: t('telephone.documents') }}
      plan={titresDuPlan}
      surTitre={plan.allerA}
      videPlan={t('telephone.planVide')}
      documents={voletDocs.liste}
      nouveau={voletDocs.nouveau}
    />
  )
  const voletDroit = avecVoletDroit ? (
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

  // Format S (téléphone), refait le 31/12/2026 (Sylvain, « 1 a 8 », docs/v2-revues/2026-12-30-format-S-appli-claude-mistral.md).
  // Comme Docs sur téléphone, pas d'historique dans le menu.
  if (formatS) {
    const outils = [
      { cle: 'plan', libelle: t('telephone.plan'), picto: 'plan' },
      ...(relecture
        ? [
            {
              cle: 'modifications',
              libelle: t('telephone.modifications'),
              picto: 'modifications',
              nombre: nombreSuggestions,
            },
            ...(listeFils
              ? [
                  {
                    cle: 'commentaires',
                    libelle: t('commentaires.titre'),
                    picto: 'commentaires',
                    nombre: nombreFils,
                  },
                ]
              : []),
            ...(peutMargo
              ? [{ cle: 'margo', libelle: t('interface.margo'), picto: 'margo', occupe: Boolean(margo.enCours) }]
              : []),
          ]
        : []),
    ]
    const n = decisions.liste.length
    const contenus = {
      plan: () => (
        <PlanDuDocument
          plan={titresDuPlan}
          vide={t('telephone.planVide')}
          // On y va : la feuille a fini son office.
          surTitre={(cle) => {
            setVolet(null)
            plan.allerA(cle)
          }}
        />
      ),
      modifications: () => (
        <CorrectionSeule
          correction={correctionS ? carteDe(correctionS) : null}
          vide={t('suggestions.titre', { n: 0 })}
          invitation={
            invisibles
              ? t('suggestions.invisibles')
              : caps.includes('ecrire')
                ? null
                : t('interface.modificationsCorrecteur')
          }
          parcours={
            n
              ? {
                  texte: t('telephone.rangCorrection', { rang: rangS + 1, n }),
                  libelles: { precedent: t('suggestions.precedente'), suivant: t('suggestions.suivante') },
                  vide: n === 1,
                  surAller: (pas) => allerALaCorrection((rangS + pas + n) % n),
                }
              : null
          }
          decision={
            decisions.enAttente
              ? {
                  texte:
                    decisions.enAttente.geste === 'accepter'
                      ? t('telephone.correctionAcceptee')
                      : t('telephone.correctionRefusee'),
                  libelle: t('interface.annuler'),
                  surAnnuler: () => {
                    const rendue = suggestions.retrouver(decisions.enAttente.s)
                    decisions.annuler()
                    // Son rang parmi celles qui restent : combien la précèdent dans le texte.
                    const avant = suggestions.liste.slice(0, Math.max(suggestions.liste.indexOf(rendue), 0))
                    allerALaCorrection(avant.filter((s) => decisions.liste.includes(s)).length)
                  },
                }
              : null
          }
          toutes={
            arbitre && (n || invisibles)
              ? {
                  libelle: t('telephone.toutesLesCorrections'),
                  elements: [
                    {
                      cle: 'accepter',
                      libelle: t('suggestions.toutAccepter'),
                      surClic: toutTraiter(suggestions.toutAccepter),
                    },
                    {
                      cle: 'refuser',
                      libelle: t('suggestions.toutRefuser'),
                      surClic: toutTraiter(suggestions.toutRefuser),
                    },
                  ],
                }
              : null
          }
          libelles={{
            accepter: t('suggestions.accepter'),
            refuser: t('suggestions.refuser'),
            accepterDe: (texte) => t('suggestions.accepterDe', { texte }),
            refuserDe: (texte) => t('suggestions.refuserDe', { texte }),
          }}
          surAccepter={arbitre ? decider('accepter') : undefined}
          surRefuser={arbitre ? decider('refuser') : undefined}
        />
      ),
      commentaires: () => listeFils,
      margo: () => panneauMargo,
      notes: () => panneauNotes,
    }
    const permis = [...outils.map((o) => o.cle), ...(avecNotes ? ['notes'] : [])]
    const ouvert = permis.includes(volet) ? volet : null
    const titres = { notes: t('notes.titre'), ...Object.fromEntries(outils.map((o) => [o.cle, o.libelle])) }
    // Le menu « … » : quatre actions en grand, puis les autres (les modes sont dans le bandeau).
    const action = (cle) => actions.find((a) => a.cle === cle)
    const grande = (cle, libelle) => (action(cle) ? [{ ...action(cle), nom: libelle, libelle }] : [])
    const ouvrirOutil = (cle) => {
      if (cle === 'modifications') allerALaCorrection(0)
      setVolet(cle)
    }
    return (
      <PageEditionS
        alertes={alertes}
        barreRecherche={barreRecherche}
        titre={titreAffiche}
        surTitre={peutRenommer ? renommer : undefined}
        retour={{
          libelle: t('telephone.retourDocuments'),
          surClic: () => {
            decisions.appliquer()
            location.hash = ''
          },
        }}
        libelles={{
          actions: t('telephone.autresActions'),
          terminer: t('telephone.terminer'),
          titre: t('document.renommer'),
          outils: t('telephone.outils'),
          agrandir: t('telephone.agrandir'),
          reduire: t('telephone.reduire'),
          fermer: t('interface.fermer'),
        }}
        etat={t('document.etat', { etat: connexion })}
        connexion={connexion}
        mention={mention}
        modes={
          modesPermis.length > 1
            ? {
                nom: t('telephone.mode', { mode: MODES[mode][0] }),
                valeur: mode,
                options: modesPermis.map((m) => ({ valeur: m, libelle: MODES[m][0] })),
                surChange: choisirMode,
              }
            : null
        }
        enModification={enModification}
        surTerminer={() => controle.current?.terminer()}
        surLeClavier={appli}
        surEmplacementBarre={setEmplacementBarre}
        surOuvrirActions={compterAuMenu}
        actions={{
          grandes: [
            ...grande('partager', t('document.partager')),
            ...grande('exporter', t('telephone.exporter')),
            ...grande('rechercher', t('recherche.rechercher')),
            {
              cle: 'favori',
              nom: t('telephone.favori'),
              libelle: t('telephone.favori'),
              actif: favori.actif,
              picto: favori.actif ? 'favoriActif' : 'favori',
              surClic: favori.surBasculer,
            },
          ],
          taille: {
            libelle: t('document.zoom'),
            valeur: String(zoomAffiche),
            options: paliersDuZoom.map((z) => ({ valeur: String(z), libelle: t('document.zoomPalier', { zoom: z }) })),
            surChange: (z) => choisirZoom(Number(z)),
          },
          autres: [
            action('lien'),
            ...(avecNotes
              ? [{ cle: 'notes', libelle: t('notes.titre'), picto: 'note', surClic: () => setVolet('notes') }]
              : []),
            action('dupliquer'),
            ...(action('supprimer') ? [{ ...action('supprimer'), danger: true }] : []),
          ],
          pied: piedMenu,
        }}
        presence={presence}
        outils={outils}
        feuille={ouvert ? { cle: ouvert, titre: titres[ouvert], contenu: contenus[ouvert]() } : null}
        surOutil={(cle) => (cle ? ouvrirOutil(cle) : setVolet(null))}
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
  }

  return (
    <Coquille
      zoneTexte={setZoneTexte}
      barreRecherche={barreRecherche}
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
          propositionTitre={
            titrePropose
              ? {
                  libelle: t('document.reprendreTitre', { titre: titrePropose }),
                  surClic: () => enregistrerTitre(titrePropose),
                }
              : null
          }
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
                  surChange: choisirMode,
                }
              : null
          }
          terminer={
            enModification ? { libelle: t('telephone.terminer'), surClic: () => controle.current?.terminer() } : null
          }
          presence={presence}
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
      voletGauche={voletGauche}
      voletDroit={voletDroit}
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
