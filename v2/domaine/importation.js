// L'import d'un fichier en document (couche domaine, Sylvain, 18/12/2026) :
// un Word (.docx), un Markdown (.md) ou un texte (.txt) devient un document
// d'amend.ink du même nom, sans extension. Comme Docs (« Import a document »
// du bouton « Nouveau », `useImport`), qui accepte .docx et .md ; amend.ink
// accepte aussi le texte brut. Écart à Docs, décidé par Sylvain : le titre
// est le nom du fichier sans son extension (Docs garde l'extension).

/** Les formats reconnus, par extension (en minuscules). */
const FORMATS = { '.docx': 'word', '.md': 'markdown', '.markdown': 'markdown', '.txt': 'texte' }

/** Les extensions proposées par le sélecteur de fichiers. */
export const EXTENSIONS_IMPORT = Object.keys(FORMATS)

/** Poids d'un fichier importé, au plus : celui d'une image choisie avant réduction
 * (`IMAGE_ENTREE_MAX_OCTETS`) ; les images d'un Word sont ensuite réduites une à une. */
export const IMPORT_FICHIER_MAX_OCTETS = 25 * 1024 * 1024

/** Poids du contenu converti envoyé au serveur (les blocs, en JSON), au plus. Les
 * images n'y sont plus : elles sont envoyées à part, comme une image ajoutée à la main. */
export const IMPORT_CONTENU_MAX_OCTETS = 10 * 1024 * 1024

const extensionDe = (nom) => {
  const i = String(nom ?? '').lastIndexOf('.')
  return i > 0 ? String(nom).slice(i).toLowerCase() : ''
}

/** Le format d'un fichier d'après son nom : `word`, `markdown`, `texte`, ou `null`. */
export function formatImport(nom) {
  return FORMATS[extensionDe(nom)] ?? null
}

/** Le titre du document importé : le nom du fichier sans son extension (NFC, blancs resserrés). */
export function titreImporte(nom) {
  const brut = String(nom ?? '')
  const ext = extensionDe(brut)
  return (ext ? brut.slice(0, -ext.length) : brut)
    .normalize('NFC')
    .replace(/[^\S\u00A0\u202F]+/g, ' ')
    .trim()
}

/**
 * Le texte d'un fichier Markdown ou texte : UTF-8 (sans sa marque d'ordre
 * d'octets), sinon Windows-1252 (les fichiers enregistrés par le Bloc-notes
 * d'un ancien Windows) ; fins de ligne unifiées, en NFC.
 * @param {Uint8Array} octets
 */
export function texteDuFichier(octets) {
  let texte
  try {
    texte = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(octets)
  } catch {
    texte = new TextDecoder('windows-1252').decode(octets)
  }
  return texte.replace(/\r\n?/g, '\n').normalize('NFC')
}

/** Les paragraphes d'un fichier texte : une ligne non vide, un paragraphe (Sylvain, 18/12/2026). */
export function paragraphesDuTexte(texte) {
  return String(texte ?? '')
    .split('\n')
    .map((l) => l.replace(/\s+$/u, ''))
    .filter((l) => l.trim() !== '')
}
