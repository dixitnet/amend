// Adaptateur y/hub (couche 2), côté de notre serveur : son client vers les
// routes de y/hub, sans charger y/hub lui-même (le serveur n'en a pas besoin,
// et y/hub pèse en mémoire). Identité : le jeton interne (voir index.js).
import * as encodage from 'lib0/buffer'

const ORGANISATION = 'amend'

/** `statut` : le statut HTTP de y/hub quand il y en a un (404 : document supprimé, `doc-deleted` ; une branche jamais écrite se lit vide). */
const indisponible = (message, statut) =>
  Object.assign(new Error(message), { code: 'collaboration-indisponible', ...(statut ? { statut } : {}) })
/** L'état encodé d'une réponse de y/hub : un `Uint8Array`, sinon la réponse est illisible.
 * (Une branche jamais écrite rend un état vide, pas une absence de `doc`.) */
function etatDe(reponse) {
  if (!(reponse?.doc instanceof Uint8Array)) throw indisponible('y/hub : réponse illisible')
  return reponse.doc
}

/**
 * Le client de notre serveur vers y/hub (jeton interne) : lire le texte
 * principal d'un document, et y écrire une modification attribuée à une
 * personne (l'ancre d'un commentaire, pour le correcteur qui l'a demandée).
 * @param {{ url: string, jeton: string }} o  url : la racine de l'API (…/collaboration)
 */
export function clientCollaboration({ url, jeton }) {
  const adresse = (docId, branche = 'main') =>
    `${url}/ydoc/v1/${ORGANISATION}/${encodeURIComponent(docId)}?branch=${branche}`
  const entetes = { 'x-amend-interne': jeton }
  async function appel(docId, options, branche = 'main') {
    let r
    try {
      r = await fetch(adresse(docId, branche), {
        ...options,
        headers: { ...entetes, ...options?.headers },
        signal: AbortSignal.timeout(5000),
      })
    } catch (e) {
      // Réseau coupé ou délai dépassé (y/hub redémarre) : le même code qu'un refus (audit du 27/12/2026).
      throw indisponible(`y/hub : ${e?.message ?? e}`)
    }
    if (!r.ok) throw indisponible(`y/hub : ${r.status}`, r.status)
    try {
      return encodage.decodeAny(new Uint8Array(await r.arrayBuffer()))
    } catch {
      throw indisponible('y/hub : réponse illisible')
    }
  }
  /** Une requête sur les deux branches, `adresseDe(branche)` : les deux sont tentées même si la première
   * échoue, sinon un document resterait à moitié supprimé ou restauré, ou une branche garderait ses anciens
   * droits (audit du 16/11/2026) ; la première erreur est gardée, avec son statut. `tolere404` : document
   * déjà supprimé, rien à faire. Une seule boucle pour toutes ces requêtes (audit complet du 21/12/2026). */
  async function surLesBranches(adresseDe, methode, { tolere404 = false } = {}) {
    let echec = null
    for (const branche of ['main', 'suggestions']) {
      try {
        const r = await fetch(adresseDe(branche), {
          method: methode,
          headers: entetes,
          signal: AbortSignal.timeout(5000),
        })
        if (!r.ok && !(tolere404 && r.status === 404)) echec ??= indisponible(`y/hub : ${r.status}`, r.status)
      } catch (e) {
        echec ??= indisponible(`y/hub : ${e?.message ?? e}`)
      }
    }
    if (echec) throw echec
  }
  return {
    /** Les droits sur le document ont changé (pour `personne`, ou pour tous) :
     * ses connexions ouvertes les redemandent, texte et suggestions. */
    revoirAcces: (docId, personne = null) =>
      surLesBranches((branche) => {
        const q = new URLSearchParams({ branch: branche, ...(personne ? { personne } : {}) })
        return `${url}/reset-connections/v1/${ORGANISATION}/${encodeURIComponent(docId)}?${q}`
      }, 'POST'),
    /** Efface un document dans y/hub, texte et suggestions, définitivement. */
    supprimerDocument: (docId) =>
      surLesBranches((b) => `${adresse(docId, b)}&hard=true`, 'DELETE', { tolere404: true }),
    /** Met un document à la corbeille : y/hub déconnecte ceux qui l'ont ouvert et
     * le refuse ensuite ; le contenu est gardé (comme Docs, \`delete_ydoc\`). */
    mettreALaCorbeille: (docId) => surLesBranches((b) => adresse(docId, b), 'DELETE', { tolere404: true }),
    /** Sort un document de la corbeille (route \`restore-ydoc\`, comme Docs). */
    restaurer: (docId) =>
      surLesBranches((b) => `${url}/restore-ydoc/v1/${ORGANISATION}/${encodeURIComponent(docId)}?branch=${b}`, 'POST', {
        tolere404: true,
      }),
    /** L'état encodé du texte principal. */
    lireTexte: async (docId) => etatDe(await appel(docId)),
    /** Écrit dans \`cible\` le texte principal de \`source\`, attribué à \`pour\`
     * (dupliquer, comme Docs : le texte seul, ni suggestions ni historique). */
    async copierTexte(source, cible, pour) {
      const etat = etatDe(await appel(source))
      await appel(cible, {
        method: 'PATCH',
        headers: { 'content-type': 'application/octet-stream' },
        body: encodage.encodeAny({ update: etat, customAttributions: [{ k: 'pour', v: pour }] }),
      })
    },
    /** Écrit une modification du texte, attribuée à `pour` (en plus du serveur). */
    ecrireTexte: (docId, mise, pour) =>
      appel(docId, {
        method: 'PATCH',
        headers: { 'content-type': 'application/octet-stream' },
        body: encodage.encodeAny({ update: mise, customAttributions: [{ k: 'pour', v: pour }] }),
      }),
    /** Les suggestions en cours (état encodé), lues au nom d'un agent (Margo par
     * défaut) ; une branche jamais écrite se lit vide. */
    lireSuggestions: async (docId, agent = 'margo') =>
      etatDe(await appel(docId, { headers: { 'x-amend-agent': agent } }, 'suggestions')),
    /** Écrit une modification dans les suggestions, attribuée à un agent (Margo
     * par défaut, étape 8 ; Claude par le connecteur). */
    ecrireSuggestions: (docId, mise, agent = 'margo') =>
      appel(
        docId,
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/octet-stream', 'x-amend-agent': agent },
          body: encodage.encodeAny({ update: mise }),
        },
        'suggestions',
      ),
  }
}
