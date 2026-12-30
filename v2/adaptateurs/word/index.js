// Adaptateur Word (couche 2, 18/12/2026) : un fichier .docx en HTML, par
// mammoth (BSD-2), dans le navigateur. Docs convertit le Word sur un service à
// part (DocSpec, en Java) ; amend.ink n'en héberge pas (petit serveur, et la
// conversion se fait là où les images sont réduites : le navigateur). Écart à
// Docs noté au journal des décisions (Sylvain, 18/12/2026).
//
// mammoth rend un HTML sémantique (titres, gras, italique, listes, liens,
// tableaux, images en données en ligne), sans couleurs, polices ni tailles.
// Ses notes de bas de page (un appel `<sup><a href="#footnote-1">`, et le texte
// dans une liste en fin de document) deviennent ici des appels de note
// d'amend.ink (`<sup data-amend-note data-texte="…">`, la forme que relit
// l'extension des notes) ; les notes de fin aussi. Les styles Titre,
// Sous-titre et Légende deviennent les blocs du même nom.
import mammoth from 'mammoth'
import JSZip from 'jszip'

// Les styles de paragraphe du Word qui ont leur bloc dans amend.ink (Sylvain, 19/12/2026) : Titre,
// Sous-titre, Légende. Un Word enregistre ses styles intégrés sous leur nom anglais ; les noms français
// sont là pour un style créé à la main. mammoth pose une classe, changée ensuite en `data-amend-bloc`, la
// forme que relit l'extension des titres.
const BLOCS_DU_WORD = {
  titre: ['Title', 'Titre'],
  sousTitre: ['Subtitle', 'Sous-titre'],
  legende: ['Caption', 'Image Caption', 'Table Caption', 'Légende'],
}
const PREFIXE = 'amend-bloc-'
const CORRESPONDANCES = Object.entries(BLOCS_DU_WORD).flatMap(([bloc, styles]) =>
  styles.map((style) => `p[style-name='${style}'] => p.${PREFIXE}${bloc}:fresh`),
)

/**
 * Le HTML d'un fichier Word.
 * @param {ArrayBuffer} octets
 * @param {{ DOMParser?: typeof DOMParser }} [o]  l'analyseur HTML (celui du navigateur par défaut)
 * @returns {Promise<string>}
 */
export async function htmlDuWord(octets, { DOMParser: Analyseur = globalThis.DOMParser } = {}) {
  let html
  try {
    // `arrayBuffer` pour le navigateur ; `buffer` pour Node (les tests), où mammoth lit autrement.
    const source = { arrayBuffer: octets, ...(globalThis.Buffer ? { buffer: globalThis.Buffer.from(octets) } : {}) }
    ;({ value: html } = await mammoth.convertToHtml(source, { styleMap: CORRESPONDANCES }))
  } catch (cause) {
    throw Object.assign(new Error('fichier Word illisible', { cause }), { code: 'import-illisible' })
  }
  return notesEnLigne(html, Analyseur)
}

const WORD = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
/** Ce qui sépare parfois deux morceaux d'une même modification (repères de Word, sans contenu). */
const REPERES = new Set(['proofErr', 'bookmarkStart', 'bookmarkEnd', 'commentRangeStart', 'commentRangeEnd'])

/** Les modifications d'un genre (`ins`, `del`) dans un XML de Word : deux morceaux voisins d'un même auteur en font une. */
function modifications(xml, genre) {
  const estElle = (n, auteur) =>
    n?.localName === genre && n.namespaceURI === WORD && n.getAttributeNS(WORD, 'author') === auteur
  return [...xml.getElementsByTagNameNS(WORD, genre)].filter((n) => {
    // Une marque de paragraphe ajoutée ou retirée, une ligne de tableau : pas un passage du texte.
    if (!n.getElementsByTagNameNS(WORD, 'r').length) return false
    let avant = n.previousElementSibling
    while (avant && REPERES.has(avant.localName)) avant = avant.previousElementSibling
    return !estElle(avant, n.getAttributeNS(WORD, 'author'))
  }).length
}

/**
 * Ce que l'import d'un Word ne reprend pas (Sylvain, 30/12/2026), à dire avant : mammoth prend un ajout suivi comme
 * accepté, une suppression suivie comme faite, et laisse les commentaires. Un fichier illisible ici n'arrête rien :
 * la conversion dira ce qu'il en est.
 * @param {ArrayBuffer} octets
 * @param {{ DOMParser?: typeof DOMParser }} [o]
 * @returns {Promise<{ ajouts: number, suppressions: number, commentaires: number }>}
 */
export async function suiviDuWord(octets, { DOMParser: Analyseur = globalThis.DOMParser } = {}) {
  const total = { ajouts: 0, suppressions: 0, commentaires: 0 }
  try {
    const archive = await JSZip.loadAsync(octets)
    const lire = async (nom) => {
      const texte = await archive.file(`word/${nom}.xml`)?.async('string')
      return texte ? new Analyseur().parseFromString(texte, 'application/xml') : null
    }
    for (const nom of ['document', 'footnotes', 'endnotes']) {
      const xml = await lire(nom)
      if (!xml) continue
      total.ajouts += modifications(xml, 'ins')
      total.suppressions += modifications(xml, 'del')
    }
    total.commentaires = (await lire('comments'))?.getElementsByTagNameNS(WORD, 'comment').length ?? 0
  } catch {
    // Rien à annoncer.
  }
  return total
}

/** Les notes de mammoth en appels de note ; les blocs à nous marqués ; ses ancres vides retirées. */
function notesEnLigne(html, Analyseur) {
  const doc = new Analyseur().parseFromString(`<!doctype html><body>${html}</body>`, 'text/html')
  for (const lien of doc.querySelectorAll('sup > a[href^="#"]')) {
    const cible = doc.getElementById(lien.getAttribute('href').slice(1))
    if (!cible || cible.tagName !== 'LI') continue
    // Le lien de retour (« ↑ ») vers l'appel.
    for (const retour of cible.querySelectorAll('a[href^="#"]')) retour.remove()
    const appel = doc.createElement('sup')
    appel.setAttribute('data-amend-note', '')
    appel.setAttribute('data-texte', cible.textContent.replace(/\s+/g, ' ').trim())
    lien.parentElement.replaceWith(appel)
    const liste = cible.parentElement
    cible.remove()
    if (liste && !liste.children.length) liste.remove()
  }
  for (const p of doc.querySelectorAll(`p[class*="${PREFIXE}"]`)) {
    const classe = [...p.classList].find((c) => c.startsWith(PREFIXE))
    p.removeAttribute('class')
    p.setAttribute('data-amend-bloc', classe.slice(PREFIXE.length))
  }
  // Les ancres des titres (`<a id="…"></a>`) : rien à garder.
  for (const ancre of doc.querySelectorAll('a[id]:not([href])')) if (!ancre.textContent) ancre.remove()
  return doc.body.innerHTML
}
