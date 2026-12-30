// Adaptateur du courrier (couche 2) : l'API HTTP de Mailgun (zone
// européenne), un simple appel HTTPS, sans bibliothèque. Idées reprises de la
// v1 : une partie texte et une partie HTML (bien des messageries ne rendent
// pas cliquable une adresse en texte seul), un seul lien cliquable (une
// passerelle de sécurité se méfie des courriers à plusieurs liens vers le
// même jeton), l'adresse recopiée en texte. Aucune mise en forme ici : le
// gabarit HTML est celui du design (`design/courrier.js`, 18/11/2026). Les
// textes arrivent traduits.
//
// Sans clé (développement, tests), les courriers sont gardés en mémoire et
// écrits dans le journal, jamais envoyés. En ligne (`journalComplet: false`),
// une clé absente n'écrit que l'objet : jamais un lien de connexion au journal
// (audit complet du 04/12/2026).

const echapper = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/**
 * Un courrier à un geste : un titre, une phrase, un lien, l'adresse en texte, une note. La
 * partie texte est écrite ici ; l'apparence de la partie HTML est celle du design : `gabarit`
 * (`design/courrier.js`) la compose, sans lui un HTML nu (essais).
 * `lignes` : des lignes sous la phrase ; `arret` : un second lien, discret, pour ne plus recevoir ce courrier
 * (le résumé du matin, 30/12/2026 ; aucun des deux n'ouvre alors de session).
 * @param {{ titre?: string, intro: string, lignes?: string[], libelleLien: string, lien: string,
 *   copier?: string, apres: string, arret?: { libelle: string, lien: string },
 *   gabarit?: (o: object) => string }} o
 */
export function courrierAvecLien({ titre, intro, lignes = [], libelleLien, lien, copier, apres, arret, gabarit }) {
  const texte = [titre, intro, lignes.join('\n'), lien, apres, arret && `${arret.libelle} ${arret.lien}`]
    .filter(Boolean)
    .join('\n\n')
  const html = gabarit
    ? gabarit({ titre: titre ?? '', intro, lignes, libelleLien, lien, copier, apres, arret })
    : `<!doctype html><html><body>
<p>${echapper(intro)}</p>
<p><a href="${echapper(lien)}">${echapper(libelleLien)}</a></p>
<p>${echapper(copier)}<br>${echapper(lien)}</p>
<p>${echapper(apres)}</p>
</body></html>`
  return { texte, html }
}

/**
 * @param {{ cle?: string, domaine?: string, expediteur: string, journalComplet?: boolean }} o
 *   sans `cle` : courriers gardés en mémoire (`envoyes`), jamais envoyés ; leur texte n'est écrit
 *   au journal que si `journalComplet` (développement et tests : c'est là qu'on lit le lien)
 */
export function creerCourrier({ cle, domaine, expediteur, journalComplet = true }) {
  const envoyes = []
  return {
    envoyes,
    /** @param {{ a: string, sujet: string, texte: string, html: string, arret?: string }} m  `arret` : l'adresse où
     * la messagerie désabonne en un geste (en-têtes `List-Unsubscribe`, RFC 8058). */
    async envoyer(m) {
      // Une adresse en .invalid (comptes de développement et d'essai) ne reçoit
      // jamais rien, même avec une clé : rien ne part vers Mailgun.
      if (/\.invalid$/i.test(String(m.a).trim())) {
        envoyes.push(m)
        console.log(`[courrier] (non envoyé : adresse d'essai) : ${m.sujet}`)
        return
      }
      if (!cle || !domaine) {
        envoyes.push(m)
        if (journalComplet) console.log(`[courrier] (non envoyé) à ${m.a} : ${m.sujet}\n${m.texte}`)
        else console.error(`[courrier] non envoyé, clé de Mailgun absente : ${m.sujet}`)
        return
      }
      const corps = new URLSearchParams({ from: expediteur, to: m.a, subject: m.sujet, text: m.texte, html: m.html })
      if (m.arret) {
        corps.set('h:List-Unsubscribe', `<${m.arret}>`)
        corps.set('h:List-Unsubscribe-Post', 'List-Unsubscribe=One-Click')
      }
      const r = await fetch(`https://api.eu.mailgun.net/v3/${encodeURIComponent(domaine)}/messages`, {
        method: 'POST',
        headers: { authorization: `Basic ${Buffer.from(`api:${cle}`).toString('base64')}` },
        body: corps,
        signal: AbortSignal.timeout(10000),
      })
      // Le corps n'est pas lu : annulé, la connexion est rendue tout de suite (comme pour l'IA ; 27/12/2026).
      await r.body?.cancel().catch(() => {})
      if (!r.ok) throw Object.assign(new Error(`Mailgun : ${r.status}`), { code: 'courrier-non-envoye' })
    },
  }
}
