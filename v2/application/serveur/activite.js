// L'activité des personnes, notée pour le back-office (Sylvain, 02/12/2026) : une visite, un document ouvert,
// une demande à Margo. Noter n'interrompt jamais une requête : une écriture qui échoue va au journal du
// back-office, et la réponse part quand même. Une visite ou une ouverture n'est écrite qu'une fois par jour (le
// serveur s'en souvient) ; le jour est celui du serveur, seule source, passé tel quel à la base (audit du 02/12/2026).

/** Le jour d'un instant, à l'heure du serveur : « 2026-12-02 ». */
const jourDe = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** @param {any} comptes  le dépôt des comptes */
export function creerActivite(comptes) {
  const vues = new Set()
  let jour = ''
  const echec = (e) => {
    console.error('[activite] non notée :', e?.code ?? e?.message)
    comptes.noter('erreur', 'activite-non-notee').catch(() => {})
  }
  return {
    /** Une personne est venue (`document` vide), ou a ouvert un document. */
    noter(personne, document = '') {
      const j = jourDe(new Date())
      if (j !== jour) {
        jour = j
        vues.clear()
      }
      const cle = `${personne}|${document}`
      if (vues.has(cle)) return
      vues.add(cle)
      comptes.noterActivite(j, personne, document).catch((e) => {
        vues.delete(cle)
        echec(e)
      })
    },
    /** Les signes lus par Margo pour une personne aujourd'hui (pour son plafond). */
    signesMargoDuJour: (personne) => comptes.signesMargoDuJour(jourDe(new Date()), personne),
    /** Une demande à Margo, et les signes qu'elle a lus. */
    margo(personne, document, signes) {
      comptes.noterMargo(jourDe(new Date()), personne, document, signes).catch(echec)
    },
  }
}
