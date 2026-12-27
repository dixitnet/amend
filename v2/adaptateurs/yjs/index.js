// Adaptateur Yjs 14, côté navigateur (couche 2) : ouvre un document partagé et
// sa connexion au serveur de collaboration. L'application ne manipule ni
// Y.Doc ni fournisseur : elle reçoit un contexte opaque (pour l'adaptateur de
// l'éditeur) et des abonnements en vocabulaire amend.ink.
import * as Y from '@y/y'
import { WebsocketProvider } from '@y/websocket'

/** Nom du type racine qui porte le texte (le même pour tous les documents). */
const RACINE_TEXTE = 'doc'

const ETATS = { connected: 'connecte', connecting: 'connexion', disconnected: 'deconnecte' }

/** Les auteurs des suggestions, tels que y/hub les a enregistrés (il les
 * garde, mais ne les envoie pas en direct) : à redemander après chaque
 * changement. `null` si y/hub ne répond pas. */
async function auteursDesSuggestions(api, docId) {
  try {
    const r = await fetch(
      `${api}/changeset/v1/amend/${encodeURIComponent(docId)}?branch=suggestions&attributions=true`,
      // Un délai, comme les autres appels à y/hub (adaptateurs/yhub/client.js) :
      // une réponse qui ne vient pas ne laisse pas la demande en suspens (audit du 10/11/2026).
      { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(5000) },
    )
    if (!r.ok) return null
    const { attributions } = await r.json()
    return Y.decodeContentMap(Uint8Array.from(atob(attributions), (c) => c.charCodeAt(0)))
  } catch {
    return null
  }
}

/** Une transaction de Yjs finit-elle son nettoyage ? Sinon (une exception dans le ramassage ou la
 * fusion des éléments, 03/12/2026), sa mise à jour n'est pas émise, et sans le correctif local de
 * Yjs le document n'en émet plus aucune : ce qui est écrit dans l'onglet ne part plus. Par les
 * événements publics du document : chaque `beforeTransaction` est suivi, dans la même tâche, de
 * son `afterTransactionCleanup`. `rappel` est appelé une fois, à la première qui ne finit pas.
 * Limite connue : une exception levée plus tard dans ce nettoyage (un autre écouteur de cet
 * événement, ou de `update`) n'est pas vue d'ici. */
function surveillerLesTransactions(doc, rappel) {
  let ouvertes = 0
  let minuteur = null
  let dit = false
  const verifier = () => {
    minuteur = null
    if (ouvertes > 0 && !dit) ((dit = true), rappel())
  }
  const avant = () => {
    ouvertes++
    minuteur ??= setTimeout(verifier, 0)
  }
  const apres = () => ouvertes--
  doc.on('beforeTransaction', avant)
  doc.on('afterTransactionCleanup', apres)
  return () => {
    doc.off('beforeTransaction', avant)
    doc.off('afterTransactionCleanup', apres)
    clearTimeout(minuteur)
  }
}

/**
 * @param {{ url: string, api: string, docId: string, personne: { id: string, nom: string, couleur: string }, suggestions?: boolean }} o
 *   url : adresse WebSocket de la collaboration, sans le nom du document ;
 *   api : les routes de y/hub, sur l'adresse de la page (…/collaboration) ;
 *   suggestions : ouvrir aussi la branche des suggestions (correcteur, éditeur)
 */
export function ouvrirDocument({ url, api, docId, personne, suggestions = false }) {
  const doc = new Y.Doc()
  const fournisseur = new WebsocketProvider(url, docId, doc, { disableBc: true })
  fournisseur.awareness.setLocalStateField('user', { name: personne.nom, color: personne.couleur, id: personne.id })
  // Les suggestions : un second document, sur la branche `suggestions` de
  // y/hub (le montage de BlockNote : « suggestion doc »). Il reçoit le texte
  // principal (par l'éditeur) et porte en plus les propositions. Sans présence.
  let sugg = null
  if (suggestions) {
    const docS = new Y.Doc({ isSuggestionDoc: true })
    // Le texte d'abord (04/12/2026) : la branche des suggestions ne se connecte qu'une fois le
    // texte principal reçu. Reçue la première sur un document à corrections en attente, elle
    // fige l'éditeur (BlockNote 0.57 : « reading 'userIds' ») et tout s'y affiche en correction
    // (veille, 03/12/2026). Docs n'ouvre qu'une branche et attend sa synchronisation pour monter
    // l'éditeur ; ici l'ordre suffit.
    const fournisseurS = new WebsocketProvider(url, docId, docS, {
      disableBc: true,
      connect: false,
      params: { branch: 'suggestions' },
    })
    fournisseurS.awareness.setLocalState(null)
    const suivre = (recu) => {
      if (!recu) return
      fournisseur.off('sync', suivre)
      fournisseurS.connect()
    }
    if (fournisseur.synced) fournisseurS.connect()
    else fournisseur.on('sync', suivre)
    sugg = {
      doc: docS,
      fragment: docS.get(RACINE_TEXTE),
      fournisseur: fournisseurS,
      auteurs: () => auteursDesSuggestions(api, docId),
    }
  }
  // Une transaction n'a pas fini (voir `surEnregistrement`) : sa modification n'est jamais partie, donc aucun
  // fournisseur ne la dit en attente. Définitif, jusqu'au rechargement de la page.
  let panne = false
  return {
    /** Pour l'adaptateur de l'éditeur, et lui seul. */
    contexte: { doc, fragment: doc.get(RACINE_TEXTE), fournisseur, suggestions: sugg, api, docId },
    /** Rappelé une fois quand le serveur ferme la connexion pour de bon
     * (`@y/websocket` n'émet `closed` que pour un code définitif) : `droits`
     * (4401, ils ont changé : les relire), `supprime` (4404), `erreur` (autre).
     * Une seule fois pour les deux connexions (texte et suggestions). */
    surFermeture(rappel) {
      const fournisseurs = [fournisseur, sugg?.fournisseur].filter(Boolean)
      let fait = false
      const f = ({ code }) => {
        if (fait) return
        fait = true
        rappel(code === 4401 ? 'droits' : code === 4404 ? 'supprime' : 'erreur')
      }
      for (const x of fournisseurs) x.on('closed', f)
      return () => fournisseurs.forEach((x) => x.off('closed', f))
    },
    /** L'état de la connexion du texte principal seulement : la branche des suggestions peut
     * tomber sans que cet état change ; sa fermeture définitive, elle, passe par `surFermeture`
     * (contrat précisé à l'audit du 16/11/2026). */
    surEtat(rappel) {
      const f = ({ status }) => rappel(ETATS[status] || 'deconnecte')
      fournisseur.on('status', f)
      rappel(fournisseur.wsconnected ? 'connecte' : 'connexion')
      return () => fournisseur.off('status', f)
    },
    /** L'enregistrement de ce qui est écrit dans cet onglet (texte et suggestions) :
     * `enregistre` ; `en-retard` : connecté, mais le serveur n'a pas confirmé une modification
     * dans le délai que tolère `@y/websocket` (son état « rouge ») ; `en-panne`, définitif : une
     * transaction du document n'a pas fini (voir `surveillerLesTransactions`), il faut recharger.
     * Hors connexion, c'est `surEtat` qui parle. */
    surEnregistrement(rappel) {
      const fournisseurs = [fournisseur, sugg?.fournisseur].filter(Boolean)
      let dernier = null
      const dire = () => {
        const retard = fournisseurs.some((x) => {
          const e = x.syncStatus
          return e.connected && !e.localUpdatesSynced && e.status === 'red'
        })
        const etat = panne ? 'en-panne' : retard ? 'en-retard' : 'enregistre'
        if (etat !== dernier) rappel((dernier = etat))
      }
      const enPanne = () => ((panne = true), dire())
      const fins = [doc, sugg?.doc].filter(Boolean).map((d) => surveillerLesTransactions(d, enPanne))
      for (const x of fournisseurs) x.on('sync-status', dire)
      dire()
      return () => {
        fins.forEach((f) => f())
        fournisseurs.forEach((x) => x.off('sync-status', dire))
      }
    },
    /** Vrai si tout ce qui a été écrit dans cet onglet est confirmé par le serveur (texte et suggestions,
     * connexion établie et première synchronisation reçue : l'état « vert » de `@y/websocket`) et si l'onglet
     * n'est pas en panne. Sert à ne pas recharger la page au mauvais moment (14/12/2026) : en panne, la personne
     * doit d'abord pouvoir copier ce qui n'est pas parti (audit complet du 27/12/2026). */
    toutEstEnregistre() {
      return !panne && [fournisseur, sugg?.fournisseur].filter(Boolean).every((x) => x.syncStatus.status === 'green')
    },
    /** Rappelé avec les autres personnes présentes sur le document
     * (`[{ cle, nom }]`, une fois chacune même ouverte deux fois, d'après
     * l'identifiant de la personne que publie la présence). */
    surParticipants(rappel) {
      const aw = fournisseur.awareness
      const f = () => {
        const vues = new Map()
        const moi = aw.getLocalState()?.user?.id
        for (const [client, etat] of aw.getStates()) {
          const nom = etat?.user?.name
          // Une personne ouverte deux fois compte une fois (même identifiant) ;
          // deux personnes de même nom comptent deux fois.
          const qui = etat?.user?.id ?? `client-${client}`
          // Un nom publié par un client fabriqué peut ne pas être un texte : il ferait échouer l'affichage.
          if (client !== aw.clientID && typeof nom === 'string' && nom && qui !== moi && !vues.has(qui))
            vues.set(qui, { cle: qui, nom, couleur: etat.user.color })
        }
        rappel([...vues.values()])
      }
      aw.on('change', f)
      f()
      return () => aw.off('change', f)
    },
    fermer() {
      sugg?.fournisseur.destroy()
      sugg?.doc.destroy()
      fournisseur.destroy()
      doc.destroy()
    },
  }
}
