// Extension de BlockNote (couche 3) : le bloc « Table des matières », inséré
// où l'on veut dans le texte, avec la profondeur choisie sur le bloc même,
// comme la v1 (renoncement n° 5 levé, Sylvain, 11/11/2026). Docs n'en a pas ;
// son bloc `/children` (non publié) est du même genre : un bloc sans contenu
// qui montre une liste vivante.
//
// À l'écran : son titre, le choix de la profondeur (pour qui peut écrire) et
// la liste des titres du document jusqu'à cette profondeur, tenue à jour. À
// l'export, l'adaptateur le rend à sa place (PDF : `#outline`). Éléments et
// attributs sémantiques seulement (`nav`, `ol`, `data-niveau`), sans classe ni
// style (règle 19) ; les textes viennent du dictionnaire de l'éditeur
// (`dictionary.amend.table` : `titre`, `profondeur`, `niveaux`, et `reglable()` :
// la profondeur peut changer en ce moment ; absent, dès qu'on peut écrire), que
// l'application remplit depuis ses catalogues : aucune phrase ici. Le choix
// de la profondeur a une étiquette visible et des options en clair (« Niveaux
// 1 à 3 »), comme la v1 (« Jusqu'au titre ») ; Sylvain, 11/11/2026 :
// « sélecteur de niveaux plus accessible ».
import { createBlockSpec } from '@blocknote/core'
import { PROFONDEURS_TABLE, PROFONDEUR_TABLE_PAR_DEFAUT, profondeurTable, entreesTable } from '../../domaine/index.js'

/** Le repos avant de relire les titres après un changement du document (ms). */
const REPOS_MS = 300

export const TYPE_TABLE = 'tableDesMatieres'
/** Envoyé au bloc quand le droit de régler sa profondeur a pu changer (mode, lecture) : aucun changement du texte
 * ne le lui dirait. */
export const EVENEMENT_REGLAGE = 'amend-table-reglage'

/** Le texte brut d'un contenu en ligne de BlockNote (texte et liens). */
export function texteEnLigne(contenu) {
  if (!Array.isArray(contenu)) return ''
  return contenu.map((c) => (c.type === 'text' ? c.text : texteEnLigne(c.content))).join('')
}

/**
 * Un titre écrit sur plusieurs lignes (retours de ligne, sauts) tient sur une
 * seule dans la table (Sylvain, 15/11/2026). Les espaces insécables restent.
 */
export const uneLigne = (texte) =>
  String(texte)
    .replace(/[ \t]*[\r\n\u2028\u2029\v\f]+[ \t]*/g, ' ')
    .trim()

/** Les titres d'une liste de blocs, enfants compris, dans l'ordre. */
export function titresDesBlocs(blocs) {
  const titres = []
  const parcourir = (liste) => {
    for (const b of liste ?? []) {
      if (b.type === 'heading') titres.push({ niveau: b.props?.level ?? 1, texte: uneLigne(texteEnLigne(b.content)) })
      parcourir(b.children)
    }
  }
  parcourir(blocs)
  return titres
}

export const blocTableDesMatieres = createBlockSpec(
  {
    type: TYPE_TABLE,
    propSchema: { profondeur: { default: PROFONDEUR_TABLE_PAR_DEFAUT, values: PROFONDEURS_TABLE } },
    content: 'none',
  },
  {
    render(bloc, editeur) {
      const textes = editeur.dictionary?.amend?.table ?? {}
      const profondeur = profondeurTable(bloc.props.profondeur)
      const reglable = () => editeur.isEditable && (textes.reglable?.() ?? true)
      const nav = document.createElement('nav')
      nav.setAttribute('data-amend-bloc', TYPE_TABLE)
      if (textes.titre) nav.setAttribute('aria-label', textes.titre)
      const titre = document.createElement('p')
      titre.textContent = textes.titre ?? ''
      // L'étiquette visible englobe le choix : elle le nomme, et un clic dessus l'ouvre.
      const reglage = document.createElement('label')
      const legende = document.createElement('span')
      legende.textContent = textes.profondeur ?? ''
      const choix = document.createElement('select')
      reglage.append(legende, choix)
      // Le choix reste au navigateur : sans cela, ProseMirror prend le clic et
      // sélectionne tout le bloc, et le menu ne s'ouvre pas (Sylvain, 12/11/2026).
      for (const evenement of ['mousedown', 'pointerdown', 'keydown'])
        reglage.addEventListener(evenement, (e) => e.stopPropagation())
      for (const n of PROFONDEURS_TABLE) {
        const option = document.createElement('option')
        option.value = String(n)
        option.textContent = textes.niveaux?.[n] ?? String(n)
        option.selected = n === profondeur
        choix.append(option)
      }
      choix.addEventListener('change', () => {
        // Refusé : le choix revient à la valeur du bloc.
        if (!reglable()) return void (choix.value = String(profondeur))
        editeur.updateBlock(bloc.id, { props: { profondeur: profondeurTable(choix.value) } })
      })
      const liste = document.createElement('ol')
      const rafraichir = () => {
        choix.disabled = !reglable()
        const entrees = entreesTable(titresDesBlocs(editeur.document), profondeur)
        liste.replaceChildren(
          ...entrees.map((e) => {
            const li = document.createElement('li')
            li.setAttribute('data-niveau', String(e.niveau))
            li.textContent = e.texte
            return li
          }),
        )
      }
      rafraichir()
      // Après un court repos : le parcours de tout le document n'a pas lieu à chaque frappe
      // (plusieurs tables, livre long ; audit du 16/11/2026).
      let attente = null
      const plusTard = () => {
        clearTimeout(attente)
        attente = setTimeout(rafraichir, REPOS_MS)
      }
      const cesser = editeur.onChange(plusTard)
      const arreter = () => (clearTimeout(attente), cesser?.())
      choix.addEventListener('focus', rafraichir)
      nav.addEventListener(EVENEMENT_REGLAGE, rafraichir)
      nav.append(titre, reglage, liste)
      return {
        dom: nav,
        // Le bloc n'a pas de contenu à lui : ce qui change dedans (la liste,
        // le choix) n'est pas une modification du document.
        ignoreMutation: () => true,
        destroy: () => arreter?.(),
      }
    },
  },
)
