// Margo dans le navigateur (couche application, étape 8) : la demande au
// serveur, lue en flux, et le fil de la conversation. Le fil reste dans le
// navigateur, le temps de l'onglet (stockage de session) : le serveur ne le
// garde pas ; il lui est renvoyé à chaque demande. Aucun texte ici : codes et
// nombres, que l'interface traduit.
import { useCallback, useEffect, useRef, useState } from 'react'
import { rechargerSiSessionExpiree } from './commentaires.js'

// Un fil par personne et par document : après une session expirée, une autre personne peut se connecter dans le
// même onglet, sans lire ces échanges (audit complet du 27/12/2026).
const PREFIXE_FIL = 'amend2.margo.'
const cleDuFil = (docId, personne) => `${PREFIXE_FIL}${personne}.${docId}`
/** Échanges renvoyés au serveur, au plus (les plus récents). */
const HISTORIQUE_MAX = 40

function chargerFil(docId, personne) {
  try {
    const v = JSON.parse(sessionStorage.getItem(cleDuFil(docId, personne)) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
function garderFil(docId, personne, fil) {
  try {
    sessionStorage.setItem(cleDuFil(docId, personne), JSON.stringify(fil))
  } catch {
    // Stockage plein ou refusé : le fil vit le temps de la page.
  }
}
/** Efface les fils gardés dans cet onglet : à la déconnexion (ordinateur partagé). */
export function oublierFils() {
  try {
    for (const cle of Object.keys(sessionStorage)) if (cle.startsWith(PREFIXE_FIL)) sessionStorage.removeItem(cle)
  } catch {
    // Stockage refusé : rien n'y est gardé.
  }
}

/** Les numéros de blocs cités (`[12]`) dans un texte. */
const citations = (texte) => [...String(texte).matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]))

/**
 * Une demande à Margo : rappelle `surEvenement` pour chaque ligne du flux.
 * Lève une erreur de code (`droit-insuffisant`, `margo-indisponible`, `reseau`…)
 * si la demande n'aboutit pas.
 */
async function demanderMargo(docId, corps, surEvenement, signal) {
  let r
  try {
    r = await fetch(`/api/documents/${encodeURIComponent(docId)}/margo`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(corps),
      signal,
    })
  } catch (cause) {
    throw Object.assign(new Error('reseau', { cause }), { code: 'reseau' })
  }
  if (!r.ok) {
    // Session expirée pendant la demande : la page se recharge, comme pour tout autre geste.
    if (r.status === 401) rechargerSiSessionExpiree()
    const { code } = await r.json().catch(() => ({}))
    throw Object.assign(new Error(code || 'reseau'), { code: code || 'reseau' })
  }
  const lecteur = r.body.getReader()
  const decodeur = new TextDecoder()
  let reste = ''
  try {
    for (;;) {
      const { value, done } = await lecteur.read()
      reste += decodeur.decode(value ?? new Uint8Array(), { stream: !done })
      const lignes = reste.split('\n')
      reste = done ? '' : lignes.pop()
      for (const l of lignes) {
        if (!l.trim()) continue
        let evenement
        try {
          evenement = JSON.parse(l)
        } catch {
          continue // une ligne illisible est ignorée
        }
        surEvenement(evenement)
      }
      if (done) return
    }
  } finally {
    lecteur.cancel().catch(() => {})
  }
}

/**
 * L'état de l'onglet Margo d'un document : le fil, la demande en cours, la
 * dernière erreur, et les gestes (envoyer une demande, « Corriger » une
 * sélection, nouvelle conversation).
 * Un message du fil : `{ cle, auteur: 'personne' | 'margo', texte, corriger?,
 * blocs?: { [n]: id }, bilan?: { corrections, commentaires, refus, arret } }`.
 */
export function useMargo(docId, personne) {
  const [fil, setFil] = useState(() => chargerFil(docId, personne))
  const [enCours, setEnCours] = useState(null)
  const [erreur, setErreur] = useState(null)
  const abandon = useRef(null)
  useEffect(() => garderFil(docId, personne, fil), [docId, personne, fil])
  useEffect(() => () => abandon.current?.abort(), [])

  const demander = useCallback(
    async ({ demande = '', corriger = false, selection = null }) => {
      if (abandon.current) return
      const controleur = new AbortController()
      abandon.current = controleur
      setErreur(null)
      setEnCours('reflexion')
      const historique = fil
        .filter((m) => m.texte)
        .slice(-HISTORIQUE_MAX)
        .map((m) => ({ auteur: m.auteur, texte: m.texte }))
      const cle = `${Date.now()}`
      const reponse = { cle: `${cle}-m`, auteur: 'margo', texte: '', blocs: {}, bilan: null }
      setFil((f) => [...f, { cle, auteur: 'personne', texte: demande, corriger }])
      let ids = []
      const majReponse = () => setFil((f) => [...f.filter((m) => m.cle !== reponse.cle), { ...reponse }])
      try {
        await demanderMargo(
          docId,
          { demande, corriger, historique, selection },
          (e) => {
            if (e.type === 'debut') ids = e.blocs
            else if (e.type === 'etape') setEnCours(e.outil)
            else if (e.type === 'repli') setEnCours('repli')
            else if (e.type === 'texte') {
              reponse.texte = reponse.texte ? `${reponse.texte}\n\n${e.texte}` : e.texte
              for (const n of citations(e.texte)) if (ids[n - 1]) reponse.blocs[n] = ids[n - 1]
              majReponse()
            } else if (e.type === 'fin') {
              const { corrections, commentaires, refus, arret } = e
              reponse.bilan = { corrections, commentaires, refus, arret }
              majReponse()
            }
          },
          controleur.signal,
        )
      } catch (e) {
        // Abandonnée (« Nouvelle conversation », page quittée) : ce n'est pas une erreur. La lecture du flux lève
        // alors l'erreur du navigateur, dont le code est un nombre : on regarde l'abandon, pas le code.
        if (!controleur.signal.aborted) setErreur(e.code || 'reseau')
      } finally {
        abandon.current = null
        setEnCours(null)
      }
    },
    [docId, fil],
  )
  const nouvelle = useCallback(() => {
    abandon.current?.abort()
    setFil([])
    setErreur(null)
  }, [])
  return { fil, enCours, erreur, demander, nouvelle }
}
