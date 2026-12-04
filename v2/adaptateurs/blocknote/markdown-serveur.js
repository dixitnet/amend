// Adaptateur BlockNote, sans navigateur : le Markdown d'un document, le même
// que celui de l'export de l'application (`versMarkdown`), pour la copie de
// sûreté de la nuit (exploitation/prod/exporter-tout.mjs, 04/12/2026).
//
// `blocksToMarkdownLossy` de BlockNote passe par le HTML et demande un
// `document`. Docs le lui donne par `@blocknote/server-util`, qui n'est qu'un
// jsdom posé le temps de l'appel ; ce paquet dépend de Yjs 13, que la v2 n'a
// pas (Yjs 14) : on prend donc jsdom seul, posé de la même façon. Fichier à
// part de `serveur.js` : le serveur de l'application ne charge ni jsdom ni
// l'exportateur Typst.
import { JSDOM } from 'jsdom'
import { editeurSansVue } from './serveur.js'
import { versMarkdown } from './export.js'

let fenetre = null

/**
 * Le Markdown d'une liste de blocs (texte de base, NFC).
 * @param {Array} blocs  les blocs BlockNote (`lireBlocs`)
 * @returns {string}
 */
export function markdownDesBlocs(blocs) {
  fenetre ??= new JSDOM('').window
  const avant = { window: globalThis.window, document: globalThis.document }
  globalThis.window = fenetre
  globalThis.document = fenetre.document
  try {
    return versMarkdown(editeurSansVue(), blocs)
  } finally {
    // Rendu à l'état d'avant : rien d'autre ne doit se croire dans un navigateur.
    if (avant.window === undefined) delete globalThis.window
    else globalThis.window = avant.window
    if (avant.document === undefined) delete globalThis.document
    else globalThis.document = avant.document
  }
}
