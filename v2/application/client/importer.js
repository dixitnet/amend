// « Importer » du menu « Nouveau » (Sylvain, 18/12/2026) : un fichier Word
// (.docx), Markdown (.md) ou texte (.txt) devient un document du même nom, sans
// extension, à la racine de Mes documents (comme « Nouveau document »). Comme
// l'import de Docs (`useImport`, `useImportDoc`), sauf la conversion, faite
// ici dans le navigateur, là où les images sont réduites ; le serveur nettoie.
//
// Dans l'ordre : lire et convertir le fichier (rien n'est créé s'il est
// illisible) ; créer le document ; envoyer ses images, réduites, comme une
// image ajoutée à la main (une image refusée est laissée de côté, et comptée) ;
// envoyer le contenu. Un échec après la création efface le document : rien
// n'est laissé à moitié (comme la copie).
import {
  formatImport,
  titreImporte,
  texteDuFichier,
  IMPORT_FICHIER_MAX_OCTETS,
  EXTENSIONS_IMPORT,
} from '../../domaine/index.js'
import { envoyerJson } from './commun.js'
import { envoyerImage } from './commentaires.js'

/** Ce que propose le sélecteur de fichiers. */
export const FICHIERS_IMPORTABLES = EXTENSIONS_IMPORT.join(',')

const erreur = (code) => Object.assign(new Error(code), { code })

/** Ce que le Word porte et que l'import ne reprend pas (suivi, commentaires) ; `null` s'il n'y a rien à dire. */
async function pertesDuFichier(fichier, format) {
  if (format !== 'word') return null
  const { suiviDuWord } = await import('../../adaptateurs/word/index.js')
  const pertes = await suiviDuWord(await fichier.arrayBuffer())
  return pertes.ajouts || pertes.suppressions || pertes.commentaires ? pertes : null
}

/** Le fichier, en blocs (adaptateurs chargés à la demande : ni mammoth ni l'éditeur sans vue au démarrage). */
async function blocsDuFichier(fichier, format) {
  const { blocsImportes } = await import('../../adaptateurs/blocknote/import.js')
  if (format === 'word') {
    const { htmlDuWord } = await import('../../adaptateurs/word/index.js')
    return blocsImportes('html', await htmlDuWord(await fichier.arrayBuffer()))
  }
  const texte = texteDuFichier(new Uint8Array(await fichier.arrayBuffer()))
  return blocsImportes(format === 'markdown' ? 'markdown' : 'texte', texte)
}

/** Une image en données en ligne (`data:…;base64,…`), en fichier ; `null` sinon. */
function fichierDeDonnees(url) {
  const m = typeof url === 'string' ? url.match(/^data:(image\/[\w.+-]+);base64,(.*)$/s) : null
  if (!m) return null
  try {
    const octets = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0))
    return new File([octets], 'image', { type: m[1] })
  } catch {
    return null
  }
}

/**
 * Importe un fichier ; rend l'identifiant du document créé et le nombre
 * d'images laissées de côté. Lève une erreur à code (`import-format`,
 * `import-trop-lourd`, `import-illisible`, ou celui d'une route).
 * @param {File} fichier
 * @param {{ accepterLesPertes?: (p: { ajouts: number, suppressions: number, commentaires: number }) => Promise<boolean> }} [o]
 *   demandé quand le Word porte un suivi ou des commentaires, qui ne sont pas repris (30/12/2026)
 * @returns {Promise<{ id: string, imagesEcartees: number } | null>}  `null` : la personne a renoncé, rien n'est créé
 */
export async function importerFichier(fichier, { accepterLesPertes } = {}) {
  const format = formatImport(fichier.name)
  if (!format) throw erreur('import-format')
  if (fichier.size > IMPORT_FICHIER_MAX_OCTETS) throw erreur('import-trop-lourd')
  let blocs
  try {
    blocs = await blocsDuFichier(fichier, format)
  } catch {
    throw erreur('import-illisible')
  }
  const pertes = accepterLesPertes ? await pertesDuFichier(fichier, format) : null
  if (pertes && !(await accepterLesPertes(pertes))) return null
  const { imagesDesBlocs, sansBlocs } = await import('../../adaptateurs/blocknote/import.js')
  const { id } = await envoyerJson('POST', '/api/documents', {
    equipe: null,
    dossier: null,
    titre: titreImporte(fichier.name) || null,
  })
  try {
    const ecartees = new Set()
    for (const image of imagesDesBlocs(blocs)) {
      const f = fichierDeDonnees(image.props?.url)
      if (!f) {
        ecartees.add(image)
        continue
      }
      try {
        image.props = { ...image.props, url: (await envoyerImage(id, f)).url }
      } catch {
        ecartees.add(image)
      }
    }
    const restants = sansBlocs(blocs, (b) => ecartees.has(b))
    if (restants.length)
      await envoyerJson('POST', `/api/documents/${encodeURIComponent(id)}/contenu`, { blocs: restants })
    return { id, imagesEcartees: ecartees.size }
  } catch (e) {
    // À la corbeille, puis effacé : le document créé ne reste pas vide. Sauf s'il a déjà un texte
    // (`document-non-vide`) : on n'efface jamais ce qu'on n'a pas écrit (audit du 18/12/2026, A3).
    if (e.code === 'document-non-vide') throw e
    await envoyerJson('DELETE', `/api/documents/${encodeURIComponent(id)}`)
      .then(() => envoyerJson('DELETE', `/api/corbeille/${encodeURIComponent(id)}`))
      .catch(() => {})
    throw e
  }
}
