// Composant de présentation : le picto d'amend.ink, tiré tel quel du fichier
// de référence (design/picto/amend-ink.svg, ADR 0008), sans copie du dessin.
// Décoratif : le nom de l'application l'accompagne toujours en texte. Sa couleur
// et sa taille sont des réglages décidés (design/feuilles/picto.css).
import dessin from '../picto/amend-ink.svg?raw'

function Picto() {
  return <span className="amend-picto" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dessin }} />
}

/** Le picto suivi du nom de l'application, dans le texte qui les porte ; le point du nom
 * (« amend.ink ») dans la couleur de la tuile (13/12/2026). */
export function Marque({ nom }) {
  const i = nom.lastIndexOf('.')
  return (
    <>
      <Picto />{' '}
      {i > 0 ? (
        <>
          {nom.slice(0, i)}
          <span className="amend-marque-point">.</span>
          {nom.slice(i + 1)}
        </>
      ) : (
        nom
      )}
    </>
  )
}
