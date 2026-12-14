// Recharger l'onglet après une mise à jour du client (Sylvain, 10/12/2026 : « prévoir un dispositif de
// rechargement automatique des onglets après MAJ […] faire au plus simple »). Comme Docs (`ConfigProvider` :
// quand l'onglet reprend le focus, une version plus récente fait recharger la page, une fois par version), mais
// sans rien côté serveur : la page d'accueil, jamais en cache, nomme le fichier du client, dont l'empreinte change
// à chaque construction. Une mise à jour du seul serveur ne recharge rien.
// Écart avec Docs, qui recharge sans rien dire (Sylvain, 14/12/2026) : le rechargement est annoncé dans la ligne des
// alertes, avec un bouton « Recharger maintenant », et n'a lieu qu'une fois tout enregistré (`annoncerRechargement`).

/** Le fichier du client que nomme une page (`/assets/index-<empreinte>.js`), ou null. */
export const clientDeLaPage = (html) => /src="([^"]*\/assets\/index-[^"]+\.js)"/.exec(html)?.[1] ?? null

const CLE = 'amend-rechargee-pour'

/**
 * Surveille les mises à jour : quand l'onglet redevient visible ou reprend le focus (au plus une fois par
 * `intervalle`), relit la page d'accueil ; un autre client que celui de l'onglet le fait recharger, une seule fois
 * pour ce client (pas de boucle si la page servie et le client divergent). `prevenir(recharger)` reçoit le
 * rechargement à faire, une fois par client nouveau : par défaut tout de suite. Sans client construit
 * (développement), rien. Rend la fonction qui arrête la surveillance.
 */
export function surveillerMiseAJour({
  doc = document,
  fen = window,
  lire = (url) => fetch(url, { cache: 'no-store' }),
  stockage = () => sessionStorage,
  recharger = () => window.location.reload(),
  prevenir = (rechargerPourDeBon) => rechargerPourDeBon(),
  maintenant = () => Date.now(),
  intervalle = 60_000,
} = {}) {
  const actuel = clientDeLaPage(doc.documentElement.outerHTML)
  if (!actuel) return () => {}
  let derniere = -Infinity
  let prevenuPour = null
  const verifier = async () => {
    if (doc.visibilityState !== 'visible' || maintenant() - derniere < intervalle) return
    derniere = maintenant()
    try {
      const r = await lire('/')
      if (!r.ok) return
      const servi = clientDeLaPage(await r.text())
      if (!servi || servi === actuel || servi === prevenuPour || stockage().getItem(CLE) === servi) return
      prevenuPour = servi
      prevenir(() => {
        try {
          stockage().setItem(CLE, servi)
        } catch {
          // Stockage fermé : on recharge quand même (une seule annonce par client dans cet onglet).
        }
        recharger()
      })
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

/**
 * Annonce le rechargement dans la ligne des alertes (14/12/2026) : en info, « la page se recharge dans N
 * secondes », avec « Recharger maintenant » ; le délai passé (ou le bouton), recharge si rien ne retient la page
 * (`pageQuittable`), sinon le dit en alerte et réessaie toutes les `intervalleGarde` ms. Rend la fonction qui
 * abandonne l'annonce (une version plus récente la remplace, audit du 14/12/2026).
 */
export function annoncerRechargement(
  recharger,
  { annoncer, quittable, textes, delai, intervalleGarde = 2000, attendre = (f, ms) => setTimeout(f, ms) },
) {
  let fait = false
  // Une seule attente à la fois : le bouton, puis le délai, ne lancent pas deux boucles.
  let tour = 0
  const planifier = (ms) => {
    const n = ++tour
    attendre(() => n === tour && tenter(), ms)
  }
  const tenter = () => {
    if (fait) return
    if (quittable()) {
      fait = true
      return recharger()
    }
    annoncer({ niveau: 'alerte', picto: 'miseAJour', texte: textes.enAttente })
    planifier(intervalleGarde)
  }
  annoncer({
    niveau: 'info',
    picto: 'miseAJour',
    texte: textes.annonce,
    action: { libelle: textes.maintenant, surClic: tenter },
  })
  planifier(delai)
  return () => {
    fait = true
  }
}
