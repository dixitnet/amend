// Le gabarit HTML des courriers (couche 6, apparence seule) : une carte centrée, un titre, le
// message, un bouton, l'adresse recopiée en texte et une note, comme le courrier de Docs et celui
// de la v1. Un seul lien cliquable (le bouton : une passerelle de sécurité se méfie des courriers à
// plusieurs liens vers le même jeton, ADR 0010). Les textes arrivent traduits. Styles en ligne :
// les messageries ne lisent pas les feuilles de style (`reglagesCourrier.js`).
import { COURRIER as C } from './reglagesCourrier.js'

const echapper = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/**
 * `lignes`, sous le message ; sans `copier`, l'adresse n'est pas recopiée ; `arret` : un lien discret à la fin de
 * la note, pour ne plus recevoir ce courrier (le résumé du matin, 30/12/2026).
 * @param {{ langue?: string, titre: string, intro: string, lignes?: string[], libelleLien: string,
 *   lien: string, copier?: string, apres: string, arret?: { libelle: string, lien: string }, marque: string }} o
 * @returns {string}
 */
export function htmlDuCourrier({
  langue = 'fr',
  titre,
  intro,
  lignes = [],
  libelleLien,
  lien,
  copier,
  apres,
  arret,
  marque,
}) {
  const adresse = copier
    ? `<p style="${C.copier}">${echapper(copier)}</p>\n<p style="${C.adresse}">${echapper(lien)}</p>\n`
    : ''
  const fin = arret ? ` <a href="${echapper(arret.lien)}" style="${C.arret}">${echapper(arret.libelle)}</a>` : ''
  return `<!doctype html>
<html lang="${echapper(langue)}"><body style="${C.page}">
<div style="${C.carte}">
<p style="${C.titre}">${echapper(titre)}</p>
${[intro, ...lignes].map((l) => `<p style="${C.intro}">${echapper(l)}</p>`).join('\n')}
<p style="${C.paragrapheBouton}"><a href="${echapper(lien)}" style="${C.bouton}">${echapper(libelleLien)}</a></p>
${adresse}<hr style="${C.trait}">
<p style="${C.apres}">${echapper(apres)}${fin}</p>
</div>
<p style="${C.marque}">${echapper(marque)}</p>
</body></html>`
}
