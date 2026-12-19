// Le Markdown d'un document de la v1, depuis son journal Yjs, sans navigateur
// (Sylvain, 19/12/2026 : exporter tous les documents d'une sauvegarde, pour la
// bascule vers la v2). Le même résultat que le bouton « Exporter (.md) » en
// « document final » : le document est relu avec le schéma de l'éditeur
// (y-prosemirror), le suivi résolu par `documentPourExport`, puis écrit par
// `docToMarkdown`. Dans `client/` pour partager ses Yjs et y-prosemirror ;
// hors de `client/src/` : rien de ceci n'entre dans l'application.
import * as Y from 'yjs'
import { yXmlFragmentToProseMirrorRootNode } from 'y-prosemirror'
import { schema } from '../src/schema.js'
import { documentPourExport, FINAL } from '../src/exportVariante.js'
import { docToMarkdown } from '../src/mdExport.js'
import { nfc } from '../../shared/propre.js'

/**
 * Le Markdown d'un document et son nombre de signes (espaces compris, texte final).
 * @param {Uint8Array[]} misesAJour les mises à jour Yjs du journal, dans l'ordre
 * @returns {{ markdown: string, signes: number }}
 */
export function markdownDuJournal(misesAJour) {
  const y = new Y.Doc()
  try {
    for (const u of misesAJour) Y.applyUpdate(y, u)
    const doc = yXmlFragmentToProseMirrorRootNode(y.getXmlFragment('prosemirror-content'), schema)
    const final = documentPourExport(doc, FINAL)
    return { markdown: docToMarkdown(final), signes: [...nfc(final.textContent)].length }
  } finally {
    y.destroy()
  }
}
