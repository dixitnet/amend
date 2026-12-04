// Une question du processus de collaboration à notre serveur (identité, droits). À part de
// `index.js`, qui démarre y/hub dès qu'on le charge, pour être jouée par un test (audit complet
// du 04/12/2026 : la traduction d'une panne n'était couverte par aucun test).

/** Les réponses du serveur qui sont un refus ; toute autre erreur est une panne. */
const REFUS = new Set([401, 403, 404])

/**
 * @param {{ delai: number }} o  le délai accordé au serveur (ms)
 * @returns {(url: string, entetes: Record<string, string>) => Promise<any>}  la réponse en JSON, `null`
 *   pour un refus, ou une promesse rejetée si le serveur ne répond pas dans le délai ou répond une autre
 *   erreur (une panne, journalisée sans donnée personnelle).
 *   Comme Docs : une panne n'est pas un refus (Sylvain, 29/11/2026 : « A comme Docs »).
 */
export function creerDemande({ delai }) {
  return async function demander(url, entetes) {
    let r
    try {
      r = await fetch(url, { headers: entetes, signal: AbortSignal.timeout(delai) })
    } catch (cause) {
      console.error(`[collab] serveur injoignable (${cause?.name ?? 'erreur'})`)
      throw new Error('serveur indisponible', { cause })
    }
    if (r.ok) return r.json()
    if (REFUS.has(r.status)) return null
    console.error(`[collab] le serveur répond ${r.status}`)
    throw new Error('serveur indisponible')
  }
}
