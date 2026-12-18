// Adaptateur BlockNote : un fichier importé en blocs du livre (18/12/2026).
// Le HTML (d'un Word, par l'adaptateur Word) et le Markdown passent par les
// lecteurs de BlockNote, ceux du collage (`tryParseHTMLToBlocks`,
// `tryParseMarkdownToBlocks`, comme le convertisseur de Docs), avec le schéma
// du livre : ce qui n'y est pas (couleurs, polices, tailles, styles inconnus)
// ne passe pas. Un texte brut : une ligne non vide, un paragraphe. Dans le
// navigateur (un éditeur sans vue) ; le serveur nettoie et vérifie ensuite
// (`nettoyerImport`, serveur.js).
import { BlockNoteEditor } from '@blocknote/core'
import { schemaLivre } from './schema.js'
import { paragraphesDuTexte } from '../../domaine/index.js'

let editeur = null
const sansVue = () => (editeur ??= BlockNoteEditor.create({ schema: schemaLivre }))

/**
 * Les blocs d'un contenu importé.
 * @param {'html' | 'markdown' | 'texte'} forme
 * @param {string} contenu
 * @returns {Array} les blocs BlockNote
 */
export function blocsImportes(forme, contenu) {
  if (forme === 'html') return sansVue().tryParseHTMLToBlocks(contenu)
  if (forme === 'markdown') return sansVue().tryParseMarkdownToBlocks(contenu)
  return paragraphesDuTexte(contenu).map((ligne) => ({
    type: 'paragraph',
    content: [{ type: 'text', text: ligne, styles: {} }],
  }))
}

/** Les blocs « image » d'une liste de blocs, à toute profondeur. */
export function imagesDesBlocs(blocs) {
  const images = []
  const parcourir = (liste) => {
    for (const b of liste) {
      if (b.type === 'image') images.push(b)
      if (b.children?.length) parcourir(b.children)
    }
  }
  parcourir(blocs)
  return images
}

/** Les blocs sans ceux que `retirer(bloc)` désigne (à toute profondeur). */
export function sansBlocs(blocs, retirer) {
  return blocs
    .filter((b) => !retirer(b))
    .map((b) => (b.children?.length ? { ...b, children: sansBlocs(b.children, retirer) } : b))
}
