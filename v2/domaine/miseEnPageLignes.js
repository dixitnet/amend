// Un modèle de livre compté en lignes (couche 4), en JavaScript pur.
//
// Décision du 27/11/2026 (docs/v2-grille-plan.md) : la grille est tenue
// strictement, et tout se compte en lignes de la grille.
//
// 1. Le texte est fait de briques : chaque ligne occupe exactement un pas
//    (l'interligne du texte), quel que soit son corps. Une citation, une
//    bibliographie, une légende, plus petites, gardent ce pas. Les notes de bas
//    de page, elles, sont hors grille, à leur propre interligne (30/11/2026).
// 2. Un blanc se compte en demi-lignes. Si le blanc avant et le blanc après
//    d'un bloc ne font pas un nombre entier de lignes, une demi-ligne est
//    ajoutée avant.
// 3. Un titre est composé à son propre interligne (`grille.hauteurTitre` fois
//    son corps), mesuré, puis arrondi à la ligne supérieure, le complément
//    au-dessus : sa dernière ligne est sur la grille. Il ne se coupe pas.
// 4. Une image et un tableau ont le même traitement (23/12/2026) : une demi-ligne de blanc avant (sauf en
//    haut de page), et la suite ramenée sur la grille, à une demi-ligne au moins. Une image ne se coupe pas
//    (son bas peut être rogné d'un quart de ligne au plus) ; un tableau se coupe d'une page à l'autre.
// 5. La page se règle en lignes : la marge de pied s'en déduit ; l'en-tête et
//    le numéro de page sont à une ligne blanche du texte.
//
// Technique reprise du paquet Typst `gridlock` (la ligne comme brique, la
// mesure de ce qui ne se coupe pas). Ce gabarit vit à côté de celui de
// `miseEnPage.js` jusqu'à la reprise des modèles enregistrés.

import {
  PT_PAR_MM,
  pt,
  mm,
  ZERO,
  PLEINE_LARGEUR,
  NOIR,
  chaineTypst,
  couleurTypst,
  SIGNES_DE_SEPARATEUR,
  em,
} from './ecritureTypst.js'

/** La case d'une liste à cocher, dessinée d'après le design (`livre.cases`) : la forme du module PDF de
 * BlockNote, en noir ; la coche, posée hors du flux, garde à la case cochée la même hauteur. */
function caseACocher(c) {
  if (!c) return `#let amend-case(cochee) = if cochee { sym.ballot.check } else { sym.ballot }`
  const [debut, ...suite] = c.trace.map(([x, y]) => `(${em(x)}, ${em(y)})`)
  const coche =
    `place(top + left, curve(stroke: (paint: ${NOIR}, thickness: ${em(c.coche)}, cap: "round", join: "round"), ` +
    `curve.move(${debut}), ${suite.map((p) => `curve.line(${p})`).join(', ')}))`
  return (
    `#let amend-case(cochee) = box(width: ${em(c.taille)}, place(top + left, dy: ${em(c.decalage - c.taille)}, ` +
    `box(width: ${em(c.taille)}, height: ${em(c.taille)}, radius: ${pt(c.coins)}, stroke: ${em(c.trait)} + ${NOIR}, ` +
    `if cochee { ${coche} })))`
  )
}

/** L'interligne par défaut de Typst (`par.leading`), rendu aux notes de bas de page. */
const INTERLIGNE_TYPST = 0.65

/** Un modèle compté en lignes le dit : `regle: 'lignes'`. */
export const REGLE_EN_LIGNES = 'lignes'
export const estEnLignes = (modele) => modele?.regle === REGLE_EN_LIGNES

/** Les styles mesurés puis arrondis (règle 3) ; les autres sont en briques. */
const TITRES = Object.freeze(['titre', 'sousTitre', 'titre1', 'titre2', 'titre3', 'titre4', 'titre5'])
/** Les styles en briques, hors du texte courant. */
const BRIQUES = Object.freeze(['citation', 'bibliographie', 'legende'])

/** Un blanc, ramené à la demi-ligne ; jamais négatif. */
const enDemiLignes = (x) => (Number.isFinite(x) && x > 0 ? Math.round(x * 2) / 2 : 0)

/**
 * Combien de lignes de la grille occupe un titre.
 * @param {number} corps  le corps du titre, en pt
 * @param {number} pas  le pas de la grille, en pt
 * @param {number} hauteurTitre  la hauteur d'une ligne de titre, par unité de corps
 * @param {number} [lignesDeTitre]  le nombre de lignes sur lesquelles le titre passe
 * @returns {number}
 */
export function lignesOccupees(corps, pas, hauteurTitre, lignesDeTitre = 1) {
  return Math.max(1, Math.ceil((lignesDeTitre * hauteurTitre * corps) / pas - 1e-9))
}

/** Les deux blancs d'un bloc ne font-ils pas un nombre entier de lignes ? Une demi-ligne est alors ajoutée avant. */
export function demiLigneAjoutee(avant, apres) {
  return Math.round((enDemiLignes(avant) + enDemiLignes(apres)) * 2) % 2 !== 0
}

/**
 * Les blancs d'un bloc, en lignes : ce qui est hors du bloc (un nombre entier
 * de lignes, que Typst retire en haut de page), la demi-ligne gardée dans le
 * bloc, et le blanc après. Un titre qui ouvre une page garde tout dans le bloc.
 * @returns {{ dehors: number, dedans: number, apres: number }}
 */
export function blancsDuBloc(avant, apres, ouvre = false) {
  const tout = enDemiLignes(avant) + (demiLigneAjoutee(avant, apres) ? 0.5 : 0)
  const dehors = ouvre ? 0 : Math.floor(tout)
  return { dehors, dedans: tout - dehors, apres: enDemiLignes(apres) }
}

/**
 * Les retraits d'un style en briques, en mm : la citation prend l'alinéa du texte en retrait à gauche, la
 * bibliographie en retrait suspendu (renoncement n° 30). Une seule règle, pour le gabarit et pour l'aperçu.
 * @returns {{ retrait: number, suspendu: number }}
 */
export function retraitsDuStyle(nom, alinea) {
  const a = Number.isFinite(alinea) && alinea > 0 ? alinea : 0
  return { retrait: nom === 'citation' ? a : 0, suspendu: nom === 'bibliographie' ? a : 0 }
}

/** L'erreur d'un modèle impossible (code `modele-impossible`), commune aux deux modules de mise en page. */
export const impossible = (raison) =>
  Object.assign(new Error(`modèle impossible : ${raison}`), { code: 'modele-impossible', raison })

/** Un style d'un modèle en lignes, complété : au corps du texte, sans allure ni blanc, tant qu'il ne dit pas autre chose. */
function styleDe(modele, nom) {
  return {
    // Une police vide : celle du texte courant.
    police: '',
    corps: modele.grille.corps,
    gras: false,
    italique: false,
    capitales: false,
    petitesCapitales: false,
    alignement: 'gauche',
    blancAvant: 0,
    blancApres: 0,
    ...modele.styles?.[nom],
  }
}

/**
 * La marge de pied (mm, arrondie à 0,1 mm vers le bas) qui laisse exactement `lignes` lignes à la page d'un
 * modèle en briques : pour reprendre un modèle enregistré avec un nombre de lignes par page (avant le 30/11/2026).
 */
export function margeBasPourLignesEnBriques({ page, marges, grille: g }, lignes) {
  return Math.floor((page.hauteur - marges.haut - (lignes * g.interligne) / PT_PAR_MM) * 10) / 10
}

/**
 * Ce que la grille impose à la page d'un modèle en lignes.
 * @param {object} modele  voir `gabaritEnLignes`
 * @returns {{ pas: number, lignes: number, hauteurTexte: number, margeBas: number, descenteFolio: number }}
 *   le pas (pt), le nombre de lignes par page, la hauteur de la zone de texte (pt), la marge de pied obtenue (mm)
 *   et la descente du numéro de page sous la zone de texte (mm : un pas). Un modèle impossible lève une erreur
 *   de code `modele-impossible` (raisons : `valeur`, `interligne`, `lignes`, `folio`, `enTete`).
 */
export function grilleEnLignes(modele) {
  const { page, marges, grille: g } = modele
  // Une valeur non numérique (NaN, chaîne, absente) ferait passer du NaN dans le gabarit (audit partiel du 27/11/2026 :
  // la largeur et les marges de côté comprises).
  const mesures = [
    page?.largeur,
    page?.hauteur,
    marges?.haut,
    marges?.interieure,
    marges?.exterieure,
    // La marge de pied est le réglage depuis le 30/11/2026 ; un modèle encore écrit en lignes par page y est lu.
    Number.isFinite(marges?.bas) ? marges.bas : g?.lignes,
    g?.corps,
    g?.interligne,
    g?.hauteurTitre,
  ]
  if (!mesures.every(Number.isFinite)) throw impossible('valeur')
  const pas = g.interligne
  // Une brique loge une ligne du texte, et une ligne de chaque style en briques.
  if (!(pas >= g.corps) || BRIQUES.some((nom) => !(styleDe(modele, nom).corps <= pas))) throw impossible('interligne')
  // Le nombre de lignes se déduit de la marge de pied réglée (Sylvain, 30/11/2026) : autant de lignes entières qu'il
  // en tient, le reste (moins d'une ligne) s'ajoute au pied.
  const lignes = Number.isFinite(marges.bas)
    ? Math.floor(((page.hauteur - marges.haut - marges.bas) * PT_PAR_MM) / pas + TOLERANCE)
    : g.lignes
  if (!(Number.isInteger(lignes) && lignes >= 1 && g.hauteurTitre > 0)) throw impossible('lignes')
  const hauteurTexte = lignes * pas
  const margeBas = page.hauteur - marges.haut - hauteurTexte / PT_PAR_MM
  if (margeBas <= 0) throw impossible('lignes')
  // Le numéro de page en bas est sur la deuxième ligne sous le texte : il lui faut deux pas de marge.
  const position = modele.folio?.position ?? 'bas-centre'
  const enBas = position === 'bas-centre' || position === 'bas-exterieur'
  if (enBas && margeBas * PT_PAR_MM < 2 * pas) throw impossible('folio')
  // De même en haut (audit partiel du 27/11/2026) : l'en-tête, ou le numéro de page en haut, est sur la deuxième
  // ligne au-dessus du texte ; il lui faut deux pas de marge de tête.
  const e = modele.enTete ?? {}
  const enHaut = position === 'haut-exterieur' || (e.gauche ?? 'rien') !== 'rien' || (e.droite ?? 'rien') !== 'rien'
  if (enHaut && marges.haut * PT_PAR_MM < 2 * pas) throw impossible('enTete')
  return { pas, lignes, hauteurTexte, margeBas, descenteFolio: pas / PT_PAR_MM }
}

/** Le jeu laissé sous la dernière ligne, en pt : les arrondis de Typst ne doivent pas refuser la ligne n ;
 * la ligne n + 1 demanderait un pas entier. Mécanique, non un réglage. */
const JEU = 0.1
/** L'écart toléré avant d'arrondir une hauteur mesurée à la ligne supérieure, en lignes (mécanique). */
const TOLERANCE = 0.001
/** Le dépassement, en lignes, au-delà duquel une image prend une ligne de plus au lieu d'avoir son bas coupé
 * à la précédente (Sylvain, 16/12/2026 : « seuil un quart de ligne »). */
const SEUIL_COUPE_IMAGE = 0.25

/**
 * Le préambule Typst d'un livre dont le modèle est compté en lignes.
 *
 * @param {object} modele
 * @param {'lignes'} modele.regle
 * @param {{ largeur: number, hauteur: number }} modele.page  format, en mm
 * @param {{ haut: number, interieure: number, exterieure: number }} modele.marges  en mm
 * @param {{ corps: number, interligne: number, lignes: number, hauteurTitre: number }} modele.grille
 *   corps et interligne du texte en pt, lignes par page, hauteur d'une ligne de titre par unité de corps
 * @param {{ position?: 'bas-centre' | 'bas-exterieur' | 'haut-exterieur' | 'aucun', depart?: number, ouverture?: boolean, ouverture2?: boolean }} [modele.folio]
 * @param {{ gauche?: string, droite?: string, texteGauche?: string, texteDroite?: string, italique?: boolean, petitesCapitales?: boolean }} [modele.enTete]
 *   `rien`, `titreDocument`, `chapitre` ou `texte` ; au corps du texte, centrés
 * @param {{ debut?: 'continuer' | 'page' | 'belle-page', premierSansAlinea?: boolean }} [modele.chapitre]  le début d'un titre 1
 * @param {{ debut?: 'continuer' | 'page' | 'belle-page' }} [modele.ouverture2]  le début d'un titre 2
 * @param {string} [modele.separateur]
 * @param {boolean} [modele.cesure]
 * @param {Record<string, { police?: string, corps?: number, gras?: boolean, italique?: boolean, capitales?: boolean, petitesCapitales?: boolean,
 *   alignement?: 'justifie' | 'gauche' | 'droite' | 'centre', alinea?: number, blancAvant?: number, blancApres?: number }>} modele.styles
 *   `texte` porte la police du livre (un autre style peut avoir la sienne ; vide, c'est celle du texte), l'alignement et l'alinéa (mm, qui sert aussi de retrait à la citation et de retrait
 *   suspendu à la bibliographie) ; les autres, leur corps, leur allure et leurs blancs en lignes (par demi-ligne)
 * @param {{ titre?: string, langue?: string, auteur?: string, surlignage?: string, cases?: object }} [document]
 *   `cases` : la case d'une liste à cocher (design, `livre.cases`) ; sans elle, les signes ☐ et ☑ de Typst
 * @returns {string}
 */
export function gabaritEnLignes(modele, { titre, langue, auteur, surlignage, cases } = {}) {
  const { page, marges, grille: g } = modele
  const { pas, margeBas } = grilleEnLignes(modele)
  const texte = { police: '', alinea: 0, ...styleDe(modele, 'texte') }
  const c = { debut: 'belle-page', ...modele.chapitre }
  const c2 = { debut: 'continuer', ...modele.ouverture2 }
  const ouvre2 = c2.debut !== 'continuer'
  const f = { position: 'bas-centre', depart: 1, ouverture: true, ouverture2: true, ...modele.folio }
  // Le décalage du numéro de page : un premier numéro qui n'est pas un entier compte pour 1.
  const decalage = (Number.isInteger(f.depart) ? f.depart : 1) - 1
  const enTete = { gauche: 'rien', droite: 'rien', italique: true, petitesCapitales: false, ...modele.enTete }
  const justifie = texte.alignement === 'justifie'
  const L = (n) => pt(n * pas)

  const poids = (st) => (st.gras ? '"bold"' : '"regular"')
  const forme = (st) => (st.italique ? '"italic"' : '"normal"')
  // Les quatre alignements, pour chaque style (Sylvain, 06/12/2026) : un texte justifié se cale à gauche.
  const placement = (st) => ({ centre: 'center', droite: 'right' })[st.alignement] ?? 'left'
  // Les majuscules l'emportent sur les petites capitales.
  const contenu = (st, corps) =>
    st.capitales ? `upper(${corps})` : st.petitesCapitales ? `smallcaps(${corps})` : corps
  // La police d'un style, quand elle n'est pas celle du texte (Sylvain, 27/11/2026 : « ajouter le choix de police »).
  const caractere = (st) =>
    `${st.police && st.police !== texte.police ? `font: (${chaineTypst(st.police)},), ` : ''}` +
    `size: ${pt(st.corps)}, weight: ${poids(st)}, style: ${forme(st)}`

  // Un titre (règle 3) : son interligne à lui, puis la mesure.
  const titreMesure = (nom, corps, debut = 'continuer') => {
    const st = styleDe(modele, nom)
    const b = blancsDuBloc(st.blancAvant, st.blancApres, debut !== 'continuer')
    const lignesDuTitre =
      `{ set text(${caractere(st)}, top-edge: ${pt(g.hauteurTitre * st.corps)}, hyphenate: false); ` +
      `set par(justify: ${st.alignement === 'justifie'}, first-line-indent: ${ZERO}); align(${placement(st)}, ${contenu(st, corps)}) }`
    // En haut de page, le blanc avant reste pour le titre et le sous-titre du livre et pour un titre qui ouvre
    // sa page (Sylvain, 06/12/2026 : « le blanc avant reste ») ; pour les autres, il passe dessous.
    const garde = nom === 'titre' || nom === 'sousTitre' || debut !== 'continuer'
    const bloc = `amend-mesure(${L(b.dehors)}, ${L(b.dedans)}, ${L(b.apres)}, ${lignesDuTitre}${garde ? ', garde: true' : ''})`
    if (debut === 'continuer') return bloc
    return (
      `{[#metadata(none) <amend-fin>]; ` +
      (debut === 'belle-page' ? `pagebreak(to: "odd", weak: true); ` : `pagebreak(weak: true); `) +
      `[#metadata(none) <amend-debut>]; ${bloc}}`
    )
  }
  // Un style en briques (règle 1) : son corps, le pas de la page.
  const brique = (nom, corps) => {
    const st = styleDe(modele, nom)
    const b = blancsDuBloc(st.blancAvant, st.blancApres)
    const r = retraitsDuStyle(nom, texte.alinea)
    const suspendu = r.suspendu ? `, hanging-indent: ${mm(r.suspendu)}` : ''
    const retrait = r.retrait ? mm(r.retrait) : null
    // Un texte posé seul dans un bloc n'est pas un paragraphe pour Typst : le retrait suspendu en demande un.
    const dedans = `align(${placement(st)}, ${suspendu ? `par(${contenu(st, corps)})` : contenu(st, corps)})`
    return (
      `amend-brique(${L(b.dehors)}, ${L(b.dedans)}, ${L(b.apres)}, { set text(${caractere(st)}); ` +
      `set par(justify: ${st.alignement === 'justifie'}, ` +
      `first-line-indent: ${ZERO}${suspendu}); ${retrait ? `pad(left: ${retrait}, ${dedans})` : dedans} })`
    )
  }

  // Pages : page blanche, page d'ouverture, côté. Deux sortes de pages blanches, sans numéro ni en-tête :
  // - la page que Typst laisse blanche avant un titre qui ouvre en belle page : elle ne peut rien porter ; c'est la
  //   page entre la fin et le début du même titre (chaque titre qui ouvre une page pose les deux marques, dans
  //   l'ordre). Apparier fin et début : sinon un chapitre de deux pages passait pour blanc (Sylvain, 10/12/2026) ;
  // - une page qui ne porte que du vide (sauts de page, lignes blanches) (Sylvain, 10/12/2026, « A ») : une marque
  //   de vide et aucune marque de contenu (le corps en pose une sur chaque bloc écrit voisin d'un vide).
  const blanche =
    `let blanche = query(<amend-fin>).zip(query(<amend-debut>)).any(((f, d)) => ` +
    `f.location().page() == p - 1 and d.location().page() == p + 1) or ` +
    `(query(<amend-vide>).any(v => v.location().page() == p) and ` +
    `not query(<amend-plein>).any(c => c.location().page() == p)); `
  // La page qui porte le titre du livre (style « Titre ») n'a pas de numéro (Sylvain, 06/12/2026 : « pas de
  // numéro de page sur une page avec le style "titre" »), comme dans l'aperçu de la fiche.
  const pageDeTitre = `let page-de-titre = query(<amend-page-de-titre>).any(t => t.location().page() == p); `
  const ouvertePar = (n) => `query(heading.where(level: ${n}, outlined: true)).any(h => h.location().page() == p)`
  const ouverture = `let ouverture = ${ouvertePar(1)}; ` + (ouvre2 ? `let ouverture2 = ${ouvertePar(2)}; ` : '')
  const folio = `counter(page).display()`
  const sansFolio = [f.ouverture ? null : 'ouverture', ouvre2 && !f.ouverture2 ? 'ouverture2' : null].filter(Boolean)
  const folioVisible = ['true', `not ${sansFolio[0]}`, `not (${sansFolio.join(' or ')})`][sansFolio.length]
  const pageOuverte = ouvre2 ? '(ouverture or ouverture2)' : 'ouverture'
  const cote = `if calc.odd(p) { right } else { left }`
  const titresOuvrants = ouvre2
    ? `selector(heading.where(level: 1, outlined: true)).or(heading.where(level: 2, outlined: true))`
    : `heading.where(level: 1, outlined: true)`
  const courant = (choix, libre) =>
    choix === 'titreDocument' && titre
      ? `[#${chaineTypst(titre)}]`
      : choix === 'texte' && libre
        ? `[#${chaineTypst(libre)}]`
        : choix === 'chapitre'
          ? `{ show linebreak: [ ]; show parbreak: [ ]; show regex("[\\n\\r]+"): [ ]; let hs = query(${titresOuvrants}.before(here())); if hs.len() > 0 { hs.last().body } }`
          : 'none'
  const avecEnTete = enTete.gauche !== 'rien' || enTete.droite !== 'rien'
  const enHaut = f.position === 'haut-exterieur' || avecEnTete
  const enBas = f.position === 'bas-centre' || f.position === 'bas-exterieur'
  const texteEnTete = `text(style: ${forme(enTete)}, ${enTete.petitesCapitales ? 'smallcaps(c)' : 'c'})`

  const signe = SIGNES_DE_SEPARATEUR[modele.separateur]
  // D'un seul tenant : un bloc vide que Typst couperait entre deux pages laisserait une fraction de ligne en haut
  // de la suivante (trouvé par le contrat, 27/11/2026). En haut de page, la ligne vide reste, comme un paragraphe.
  const ligneVide = `block(width: ${PLEINE_LARGEUR}, height: amend-pas, breakable: false)`
  const lignes = []
  const proprietes = [titre ? `title: ${chaineTypst(titre)}` : null, auteur ? `author: ${chaineTypst(auteur)}` : null]
  if (titre || auteur) lignes.push(`#set document(${proprietes.filter(Boolean).join(', ')})`)
  lignes.push(
    `#let amend-pas = ${pt(pas)}`,
    // L'en-tête et le numéro de page : sur la grille, à une ligne blanche du texte.
    `#set page(width: ${mm(page.largeur)}, height: ${mm(page.hauteur)}, ` +
      // Le numéro d'une page : son rang, décalé du premier numéro choisi ; zéro ou moins ne s'affiche pas, ni en bas
      // de page ni dans la table des matières (Sylvain, 30/11/2026 : « les numéros de page doivent pouvoir commencer
      // à 0 et même en négatif »). Le compteur de Typst ne descend pas sous zéro : on décale l'affichage.
      (decalage ? `numbering: n => if n + ${decalage} > 0 { str(n + ${decalage}) }, ` : '') +
      `margin: (top: ${mm(marges.haut)}, bottom: ${mm(margeBas)} - ${pt(JEU)}, inside: ${mm(marges.interieure)}, outside: ${mm(marges.exterieure)}), ` +
      `footer-descent: amend-pas + ${pt(JEU)}, header-ascent: amend-pas, ` +
      (enBas
        ? `footer: context { let p = here().page(); ${blanche}${pageDeTitre}${ouverture}` +
          `if not blanche and not page-de-titre and ${folioVisible} { align(${f.position === 'bas-centre' ? 'center' : cote} + top, ${folio}) } }`
        : 'footer: none') +
      ', ' +
      (enHaut
        ? `header: context { let p = here().page(); ${blanche}${pageDeTitre}${ouverture}` +
          // La page du titre du livre : ni numéro ni en-tête (Sylvain, 06/12/2026 : « oui masquer l'en-tête »).
          `if not blanche and not page-de-titre { ` +
          (f.position === 'haut-exterieur' ? `if ${folioVisible} { place(${cote} + bottom, ${folio}) }; ` : '') +
          (avecEnTete
            ? `if not ${pageOuverte} { let c = if calc.odd(p) { ${courant(enTete.droite, enTete.texteDroite)} } else { ${courant(enTete.gauche, enTete.texteGauche)} }; ` +
              `if c != none { align(center, ${texteEnTete}) } }`
            : '') +
          ` } }`
        : 'header: none') +
      ')',
    // La brique : une ligne de texte fait un pas de haut, sa ligne de base en bas ; rien entre deux lignes ni entre deux blocs.
    `#set text(font: (${chaineTypst(texte.police)},), size: ${pt(g.corps)}, weight: ${poids(texte)}, style: ${forme(texte)}, ` +
      (langue ? `lang: ${chaineTypst(langue)}, ` : '') +
      (modele.cesure === false ? 'hyphenate: false, ' : '') +
      `top-edge: amend-pas, bottom-edge: "baseline", fill: ${NOIR})`,
    `#set par(justify: ${justifie}, leading: ${ZERO}, spacing: ${ZERO}, first-line-indent: (amount: ${mm(texte.alinea)}, all: true))`,
    ...(placement(texte) === 'left' ? [] : [`#set align(${placement(texte)})`]),
    `#set block(spacing: ${ZERO})`,
    `#set list(spacing: ${ZERO})`,
    `#set enum(spacing: ${ZERO})`,
    // Les notes de bas de page : hors grille, calées en bas de page, à une ligne du texte, et à leur propre
    // interligne : la composition ordinaire de Typst (hauteur de capitale, interligne de 0,65 em, écart
    // entre deux notes et sous le filet : ses valeurs par défaut). En briques, chaque ligne de note prenait le pas du texte, bien trop large pour
    // leur petit corps (Sylvain, 30/11/2026 : « option 1 » ; règle de départ du plan, § 1, point 7).
    `#set footnote.entry(clearance: amend-pas)`,
    `#show footnote.entry: set text(top-edge: "cap-height", bottom-edge: "baseline")`,
    `#show footnote.entry: set par(leading: ${em(INTERLIGNE_TYPST)})`,
    `#set image(width: ${modele.image?.largeur ?? 100}%)`,
    // Les exceptions de haut de page (Sylvain, 06/12/2026 : « créer des exceptions de haut de page pour gérer
    // les titres et autres styles », « 1 à 5, le blanc avant reste ») : un bloc qui arrive en haut de page
    // commence sur la première ligne, et ce qui était au-dessus de lui passe en dessous. Sa hauteur ne change
    // pas : la suite reste sur la grille, la pagination aussi. Le haut de page se lit à la position du bloc,
    // qui ne dépend pas de ce choix (la mise en page se stabilise).
    `#let amend-en-haut() = calc.abs(here().position().y - ${mm(marges.haut)}) < amend-pas / 20`,
    // Un bloc en briques : ses blancs, la demi-ligne gardée dedans ; en haut de page, elle passe après lui.
    `#let amend-brique(dehors, dedans, apres, corps) = block(width: ${PLEINE_LARGEUR}, above: dehors, below: apres, ` +
      `context { let haut = dedans > ${ZERO} and amend-en-haut(); ` +
      `block(width: ${PLEINE_LARGEUR}, inset: if haut { (bottom: dedans) } else { (top: dedans) }, corps) })`,
    // Un titre : mesuré, arrondi à la ligne supérieure, le complément au-dessus ; d'un seul tenant, avec ce qui
    // le suit. En haut de page, le complément passe sous le titre ; son blanc avant aussi, sauf `garde` (le
    // blanc avant reste alors au-dessus, y compris les lignes entières que Typst retire en haut de page).
    `#let amend-mesure(dehors, dedans, apres, corps, garde: false) = block(width: ${PLEINE_LARGEUR}, above: dehors, below: apres, sticky: true, breakable: false, ` +
      `layout(size => { let h = measure(block(width: size.width, corps)).height; ` +
      `let reste = calc.ceil(h / amend-pas - ${TOLERANCE}) * amend-pas - h; ` +
      `context { if not amend-en-haut() { pad(top: reste + dedans, corps) } ` +
      `else if garde { pad(top: dehors + dedans, bottom: reste, corps) } ` +
      `else { pad(bottom: reste + dedans, corps) } } }))`,
    // Images et tableaux, un seul traitement (Sylvain, 23/12/2026 : « aligne le traitement des images et
    // tableaux dans le code ») : une demi-ligne de blanc avant, que Typst retire en haut de page (blanc
    // « faible » : le bloc y commence sur la première ligne, Sylvain, 06/12/2026), puis un bloc vide ramène la
    // suite sur la ligne suivante de la grille, à une demi-ligne au moins du bloc (sa hauteur se lit à la
    // position où il tombe : un bloc de hauteur donnée, pas un `v`, dont la position ne se stabilise pas).
    // L'image était calée sans blanc sous la ligne qui la précède (30/11/2026) : les jambages de cette ligne,
    // posée sur sa ligne de base, mordaient sur elle (AAP SJD Dinan, p. 12, 23/12/2026).
    `#let amend-recale(corps) = { v(amend-pas / 2, weak: true); corps; ` +
      `context { let y = here().position().y - ${mm(marges.haut)}; ` +
      `let n = calc.ceil((y + amend-pas / 2) / amend-pas - ${TOLERANCE}); ` +
      `block(width: ${PLEINE_LARGEUR}, height: n * amend-pas - y, breakable: false) } }`,
    // Une image ne se coupe pas. Elle arrive dans un `figure` (l'export de BlockNote l'y met toujours) : c'est le
    // `figure` qui est recalé, car un blanc faible posé au début de son contenu serait retiré par Typst (la
    // première correction du 23/12 n'avait donc aucun effet, AAP SJD Dinan, p. 6). Une image qui dépasse une ligne entière d'un quart de ligne au plus garde sa
    // largeur et voit son bas coupé à cette ligne : une photo carrée pleine largeur ne prend plus une ligne de
    // blanc pour 0,05 mm de trop (Sylvain, 16/12/2026 : « seuil un quart de ligne », « découper le bas de
    // l'image, pas de réduction de largeur »).
    `#let amend-coupe(corps) = block(width: ${PLEINE_LARGEUR}, breakable: false, ` +
      `layout(size => { let h = measure(block(width: size.width, corps)).height; ` +
      `let n = calc.ceil(h / amend-pas - ${TOLERANCE}); ` +
      `if n > 1 and h - (n - 1) * amend-pas <= amend-pas * ${SEUIL_COUPE_IMAGE} { ` +
      `block(width: ${PLEINE_LARGEUR}, height: (n - 1) * amend-pas, clip: true, corps) } else { corps } }))`,
    `#show image: it => amend-coupe(it)`,
    `#show figure: it => amend-recale(it)`,
    // Un tableau se coupe, entre deux lignes ou dans une cellule, et continue sur la page suivante : d'un seul
    // tenant, il débordait sur la marge quand il était plus haut que la page (thèse, p. 113 ; Sylvain, 06/12/2026 :
    // « il devrait être coupé et continuer sur la page suivante », en-tête non répété, « recalage pour
    // l'alignement »), et il laissait un bas de page vide quand il n'y tenait pas (p. 166 ; Sylvain, 06/12/2026 :
    // « 3 et 4 »).
    `#let amend-tableau(corps) = amend-recale(corps)`,
    `#show table: it => amend-tableau(it)`,
    // Un tableau : ses cellules ne sont pas justifiées, et ses filets sont noirs, comme le texte (Sylvain,
    // 30/11/2026 : « 1 + traits en noir ») ; l'export y renvoie (`amend-filet`).
    `#show table.cell: set par(justify: false)`,
    // Leur texte : un point de moins que le texte courant, sur le même pas (Sylvain, 06/12/2026 : « police des
    // tableaux : 1 point de moins que la police du texte »).
    `#show table.cell: set text(size: ${pt(g.corps - 1)})`,
    // Les mots s'y coupent comme dans le texte, quand le modèle a la césure (Sylvain, 06/12/2026 : « 4 ») : sans
    // cela Typst ne coupe que dans un texte justifié, et une cellule ne l'est pas.
    ...(modele.cesure === false ? [] : [`#show table.cell: set text(hyphenate: true)`]),
    `#let amend-filet = ${NOIR}`,
    `#show quote.where(block: true): it => ${brique('citation', 'it.body')}`,
    `#show link: set text(fill: ${NOIR})`,
    // Un retour à la ligne dans un titre : une espace repérée, que le titre affiche en retour à la ligne ; la table
    // des matières, le titre courant et les signets du PDF gardent l'espace (Sylvain, 10/12/2026, « B »).
    `#let amend-coupure = [#" "<amend-coupure>]`,
    `#show <amend-coupure>: it => linebreak()`,
    // La table des matières : sur une ligne, et sans le gluon invisible (U+2060) que Typst met devant le numéro.
    `#show outline.entry: it => { show "\\u{2060}": none; show linebreak: [ ]; show regex("[\\n\\r]+"): [ ]; it }`,
    `#show outline.entry.where(level: 1): set text(weight: ${poids(styleDe(modele, 'titre1'))})`,
    // Un blanc et le séparateur de scène : une ligne de la grille, vide ou portant un signe centré.
    // Les marques des pages blanches : du vide (une ligne blanche, un saut de page, de part et d'autre) et du contenu.
    `#let amend-vide = [#metadata(none) <amend-vide>]`,
    `#let amend-plein = [#metadata(none) <amend-plein>]`,
    `#let amend-blanc = { amend-vide; ${ligneVide} }`,
    `#let amend-saut = { amend-vide; pagebreak(); amend-vide }`,
    `#let amend-separateur = ${signe ? `block(width: ${PLEINE_LARGEUR}, align(center, ${chaineTypst(signe)}))` : ligneVide}`,
    `#let amend-titre(corps) = ${titreMesure('titre', '[#metadata(none)<amend-page-de-titre>#corps]')}`,
    `#let amend-sous-titre(corps) = ${titreMesure('sousTitre', 'corps')}`,
    `#let amend-legende(corps) = ${brique('legende', 'corps')}`,
    `#let amend-bibliographie(corps) = ${brique('bibliographie', 'corps')}`,
    `#let amend-surligne(corps) = highlight(${couleurTypst(surlignage)}corps)`,
    // La case d'une liste à cocher (Sylvain, 09/12/2026), puce de sa ligne : vide, ou cochée.
    caseACocher(cases),
    c.premierSansAlinea === false
      ? `#let amend-sans-alinea(corps) = corps`
      : `#let amend-sans-alinea(corps) = par(first-line-indent: ${ZERO}, corps)`,
    ouvre2 && c.premierSansAlinea !== false
      ? `#let amend-sans-alinea-2(corps) = par(first-line-indent: ${ZERO}, corps)`
      : `#let amend-sans-alinea-2(corps) = corps`,
    // Les titres : le niveau 5 vaut pour tout niveau inconnu ; les niveaux 1 et 2 peuvent ouvrir une page.
    `#show heading: it => ${titreMesure('titre5', 'it.body')}`,
    ...[4, 3].map((n) => `#show heading.where(level: ${n}): it => ${titreMesure(`titre${n}`, 'it.body')}`),
    `#show heading.where(level: 2): it => ${titreMesure('titre2', 'it.body', c2.debut)}`,
    `#show heading.where(level: 1): it => ${titreMesure('titre1', 'it.body', c.debut)}`,
  )
  return lignes.join('\n') + '\n'
}

/** Les noms des styles mesurés (pour le formulaire et les tests). */
export const STYLES_MESURES = TITRES
