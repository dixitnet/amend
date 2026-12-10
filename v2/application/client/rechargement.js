// Recharger l'onglet après une mise à jour du client (Sylvain, 10/12/2026 : « prévoir un dispositif de
// rechargement automatique des onglets après MAJ […] faire au plus simple »). Comme Docs (`ConfigProvider` :
// quand l'onglet reprend le focus, une version plus récente fait recharger la page, une fois par version), mais
// sans rien côté serveur : la page d'accueil, jamais en cache, nomme le fichier du client, dont l'empreinte change
// à chaque construction. Une mise à jour du seul serveur ne recharge rien.

/** Le fichier du client que nomme une page (`/assets/index-<empreinte>.js`), ou null. */
export const clientDeLaPage = (html) => /src="([^"]*\/assets\/index-[^"]+\.js)"/.exec(html)?.[1] ?? null

const CLE = 'amend-rechargee-pour'

/**
 * Surveille les mises à jour : quand l'onglet redevient visible ou reprend le focus (au plus une fois par
 * `intervalle`), relit la page d'accueil ; un autre client que celui de l'onglet le fait recharger, une seule fois
 * pour ce client (pas de boucle si la page servie et le client divergent). Sans client construit (développement),
 * rien. Rend la fonction qui arrête la surveillance.
 */
export function surveillerMiseAJour({
  doc = document,
  fen = window,
  lire = (url) => fetch(url, { cache: 'no-store' }),
  stockage = () => sessionStorage,
  recharger = () => window.location.reload(),
  maintenant = () => Date.now(),
  intervalle = 60_000,
} = {}) {
  const actuel = clientDeLaPage(doc.documentElement.outerHTML)
  if (!actuel) return () => {}
  let derniere = -Infinity
  const verifier = async () => {
    if (doc.visibilityState !== 'visible' || maintenant() - derniere < intervalle) return
    derniere = maintenant()
    try {
      const r = await lire('/')
      if (!r.ok) return
      const servi = clientDeLaPage(await r.text())
      if (!servi || servi === actuel || stockage().getItem(CLE) === servi) return
      stockage().setItem(CLE, servi)
      recharger()
    } catch {
      // Hors ligne, ou stockage fermé : on réessaiera au prochain retour sur l'onglet.
    }
  }
  doc.addEventListener('visibilitychange', verifier)
  fen.addEventListener('focus', verifier)
  return () => {
    doc.removeEventListener('visibilitychange', verifier)
    fen.removeEventListener('focus', verifier)
  }
}
