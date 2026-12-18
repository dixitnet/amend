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
// l'extension des notes) ; les notes de fin aussi.
import mammoth from 'mammoth'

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
    ;({ value: html } = await mammoth.convertToHtml(source))
  } catch (cause) {
    throw Object.assign(new Error('fichier Word illisible', { cause }), { code: 'import-illisible' })
  }
  return notesEnLigne(html, Analyseur)
}

/** Les notes de mammoth en appels de note ; ses ancres vides retirées. */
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
  // Les ancres des titres (`<a id="…"></a>`) : rien à garder.
  for (const ancre of doc.querySelectorAll('a[id]:not([href])')) if (!ancre.textContent) ancre.remove()
  return doc.body.innerHTML
}
