// L'activité des personnes, notée pour le back-office (Sylvain, 02/12/2026) : une visite, un document ouvert,
// une demande à Margo. Noter n'interrompt jamais une requête : une écriture qui échoue est journalisée, et la
// réponse part quand même. Une visite ou une ouverture n'est écrite qu'une fois par jour (le serveur s'en souvient).

/** @param {any} comptes  le dépôt des comptes */
export function creerActivite(comptes) {
  const vues = new Set()
  let jour = ''
  const aujourdhui = () => {
    const d = new Date()
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
  }
  const echec = (e) => console.error('[activite] non notée :', e?.code ?? e?.message)
  return {
    /** Une personne est venue (`document` vide), ou a ouvert un document. */
    noter(personne, document = '') {
      if (typeof comptes.noterActivite !== 'function') return
      const j = aujourdhui()
      if (j !== jour) {
        jour = j
        vues.clear()
      }
      const cle = `${personne}|${document}`
      if (vues.has(cle)) return
      vues.add(cle)
      comptes.noterActivite(personne, document).catch((e) => {
        vues.delete(cle)
        echec(e)
      })
    },
    /** Une demande à Margo, et les signes qu'elle a lus. */
    margo(personne, document, signes) {
      if (typeof comptes.noterMargo !== 'function') return
      comptes.noterMargo(personne, document, signes).catch(echec)
    },
  }
}
