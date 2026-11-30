// Le processus de collaboration (couche application) : y/hub, branché sur
// notre serveur pour l'identité et les droits, comme Docs le branche sur son
// backend. Un processus à part (ADR 0004).
import { demarrerCollaboration } from '../../adaptateurs/yhub/index.js'
import { PAS_MESURE_MS } from '../../domaine/index.js'

// Hors développement (`V2_DEV=1`), pas de repli : un réglage absent arrête le
// processus au démarrage plutôt que d'ouvrir la collaboration sur de mauvaises valeurs.
const DEV = process.env.V2_DEV === '1'
if (!DEV) {
  for (const nom of ['V2_POSTGRES', 'V2_JETON_INTERNE', 'V2_ORIGINES'])
    if (!process.env[nom]?.trim()) throw new Error(`réglage absent (${nom})`)
}

const CONF = {
  port: Number(process.env.V2_COLLAB_PORT || 4400),
  redis: process.env.V2_REDIS || 'redis://127.0.0.1:6379',
  postgres: process.env.V2_POSTGRES || 'postgres://amendv2:amendv2-dev@127.0.0.1:5432/amendv2_yhub',
  serveur: process.env.V2_SERVEUR || 'http://127.0.0.1:4300',
  jetonInterne: process.env.V2_JETON_INTERNE || '',
  origines: (process.env.V2_ORIGINES || 'http://127.0.0.1:4300').split(',').filter(Boolean),
  delaiPersistance: Number(process.env.V2_DELAI_PERSISTANCE || 2000),
  delaiServeur: 5000,
}

/** Les réponses du serveur qui sont un refus ; toute autre erreur est une panne. */
const REFUS = new Set([401, 403, 404])

/** Une question au serveur : réponse en JSON, `null` pour un refus, ou une promesse rejetée s'il ne
 * répond pas dans le délai ou répond une autre erreur (une panne, journalisée sans donnée personnelle).
 * Comme Docs : une panne n'est pas un refus (Sylvain, 29/11/2026 : « A comme Docs »). */
async function demander(url, entetes) {
  let r
  try {
    r = await fetch(url, { headers: entetes, signal: AbortSignal.timeout(CONF.delaiServeur) })
  } catch (cause) {
    console.error(`[collab] serveur injoignable (${cause?.name ?? 'erreur'})`)
    throw new Error('serveur indisponible', { cause })
  }
  if (r.ok) return r.json()
  if (REFUS.has(r.status)) return null
  console.error(`[collab] le serveur répond ${r.status}`)
  throw new Error('serveur indisponible')
}

const identifier = async (cookie) => (cookie ? demander(`${CONF.serveur}/api/moi`, { cookie }) : null)

async function droits(docId, idPersonne, branche) {
  const q = new URLSearchParams({ document: docId, personne: idPersonne, branche })
  return (
    (await demander(`${CONF.serveur}/api/interne/droits?${q}`, { 'x-amend-interne': CONF.jetonInterne }))?.acces ?? null
  )
}

/** Le contenu d'un document a changé : le serveur note la date (comme
 * \`touchDocument\` de Docs : sans attendre, au mieux ; une notification perdue
 * ne retarde la date que jusqu'à la modification suivante). */
function surModification(docId) {
  fetch(`${CONF.serveur}/api/interne/modifie?${new URLSearchParams({ document: docId })}`, {
    method: 'POST',
    headers: { 'x-amend-interne': CONF.jetonInterne },
    signal: AbortSignal.timeout(CONF.delaiServeur),
  }).catch(() => {})
}

/** La mémoire de ce processus, relevée pour le back-office (sans attendre, au mieux). */
function releverMemoire() {
  fetch(`${CONF.serveur}/api/interne/mesure`, {
    method: 'POST',
    headers: { 'x-amend-interne': CONF.jetonInterne, 'content-type': 'application/json' },
    body: JSON.stringify({ processus: 'collaboration', memoire: process.memoryUsage().rss }),
    signal: AbortSignal.timeout(CONF.delaiServeur),
  }).catch(() => {})
}

const collab = await demarrerCollaboration({
  ...CONF,
  identifier,
  droits,
  surModification,
  jetonInterne: CONF.jetonInterne,
})
console.log(`[collab] ws://127.0.0.1:${CONF.port}${collab.cheminWebSocket}/<document>`)
setTimeout(releverMemoire, 30_000).unref()
setInterval(releverMemoire, PAS_MESURE_MS).unref()

for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, async () => {
    // Garde-fou : si `fermer()` ne finit pas, le processus ne reste pas pendu.
    setTimeout(() => process.exit(1), 10_000).unref()
    try {
      await collab.fermer()
      process.exit(0)
    } catch (err) {
      // Un arrêt qui n'a pas pu finir proprement doit se voir (code non nul, journal).
      console.error('[collab] arrêt incomplet :', err)
      process.exit(1)
    }
  })
