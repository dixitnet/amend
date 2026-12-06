// Contrat de la grille stricte (27/11/2026, docs/v2-grille-plan.md) : avec un modèle compté en lignes, chaque
// paragraphe de texte courant commence sur une ligne de la grille, après un titre, une citation, une image,
// un tableau, une note, en haut comme en bas de page. La mesure est faite par Typst lui-même : le livre porte
// un repère en tête de chaque paragraphe, et sa dernière ligne refuse la compilation si l'un d'eux est hors
// grille. Le même livre avec un bloc de cinq points glissé dedans est refusé : le contrôle mord.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { BlockNoteEditor } from '@blocknote/core'
import { schemaLivre } from '../../adaptateurs/blocknote/schema.js'
import { versTypst, compilerPdf } from '../../adaptateurs/blocknote/export.js'
import { REGLES_MODELES, SURLIGNAGE_DU_LIVRE } from '../../design/livre.js'
import { famillesDuModele, gabaritTypst, grille } from '../../domaine/index.js'
import { MODELE_EN_LIGNES } from '../../tests/donnees/modele-en-lignes.js'

const polices = (m) =>
  famillesDuModele(m)
    .flatMap((f) => REGLES_MODELES.polices.find((p) => p.famille === f).fichiers)
    .map((url) => new Uint8Array(readFileSync(fileURLToPath(url))))
const wasm = () => readFileSync(createRequire(import.meta.url).resolve('@blocknote/xl-typst-compiler/wasm'))
const pages = (pdf) =>
  [
    ...Buffer.from(pdf)
      .toString('latin1')
      .matchAll(/\/Type ?\/Page\b/g),
  ].length

const phrase = 'Au cours du XXIe siècle fut achevée la révolution qui avait commencé avec la bombe d’Hiroshima. '
/** Un paragraphe repéré : le repère est posé en tête de sa première ligne. */
const p = (typst = `#"${phrase.repeat(2).trim()}"`) => `#metadata(none)<repere>${typst}\n\n`
/** Le livre : chaque sorte de bloc, puis des intertitres semés pour qu'il en tombe en haut et en bas de page. */
const LIVRE =
  `#amend-titre[#"Petit conte immoral"]\n\n#amend-sous-titre[#"Un essai"]\n\n#pagebreak()\n\n` +
  `#heading(level: 1)[#"Première partie"]\n\n#heading(level: 2)[#"Premier chapitre"]\n\n` +
  p() +
  p() +
  `#heading(level: 3)[#"Un intertitre long, qui passe sur deux lignes dans un format aussi étroit que celui-ci"]\n\n` +
  p() +
  `#quote(block: true)[#"Une citation détachée, sur plus d’une ligne quand le format est étroit comme celui d’un livre."]\n\n` +
  p(
    `#"${phrase}Une note"#footnote[#"Une note de bas de page, assez longue pour passer sur deux lignes dans la justification."]` +
      `#" et un "#amend-surligne("passage surligné")#super("e")#"."`,
  ) +
  `#amend-blanc\n\n` +
  p() +
  `#amend-separateur\n\n` +
  p() +
  `#list([#"un"], [#"deux"])\n\n#enum([#"premier"], [#"second"])\n\n` +
  p() +
  `#table(columns: (auto, auto), stroke: 0.5pt + luma(200), inset: 6pt, [#"Année"], [#"Titre"], [#"1967"], [#"Petit conte"])\n\n` +
  `#amend-legende[#"Tableau 1 : une légende."]\n\n` +
  p() +
  // Un bloc d'une hauteur quelconque, à la place d'une image (sans ligne de blanc).
  `#amend-entier(rect(width: 100%, height: 83pt))\n\n` +
  p() +
  Array.from(
    { length: 18 },
    (_, i) =>
      p() +
      `#heading(level: ${3 + (i % 3)})[#"Intertitre ${i}"]\n\n` +
      p(`#"${phrase.repeat(2)}Fin"${i % 4 ? '' : '#footnote[#"Note."]'}#"."`),
  ).join('') +
  `#heading(level: 2)[#"Bibliographie"]\n\n` +
  `#amend-bibliographie[#"Ascher, François, "#emph("Les nouveaux principes de l’urbanisme")#", La Tour-d’Aigues, Éditions de l’Aube, 2001, une référence assez longue pour passer à la ligne."]\n\n` +
  p()
/** Le contrôle, écrit en Typst : la position de chaque repère, comptée en pas depuis le haut de la zone de texte. */
const controle = (m) =>
  `#context { let reperes = query(<repere>); assert(reperes.len() > 40, message: "repères absents"); ` +
  `for r in reperes { let n = (r.location().position().y - ${m.marges.haut}mm) / ${grille(m).pas}pt; ` +
  `assert(calc.abs(n - calc.round(n)) < 0.01, message: "hors grille, page " + str(r.location().page()) + ", ligne " + str(calc.round(n, digits: 2))) } }\n`
const compiler = (m) =>
  compilerPdf(gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) + LIVRE + controle(m), {
    polices: polices(m),
    wasm: wasm(),
  })

test('modèle en lignes : tout paragraphe commence sur une ligne de la grille', async () => {
  const pdf = await compiler(MODELE_EN_LIGNES)
  assert.ok(Buffer.from(pdf).toString('latin1').startsWith('%PDF-'))
  assert.ok(pages(pdf) >= 8, 'assez de pages pour des titres en haut et en bas de page')
})

test('notes de bas de page : hors grille, à leur propre interligne, plus serré que le pas du texte (30/11/2026)', async () => {
  const m = MODELE_EN_LIGNES
  // Une note de trois lignes, lue dans le PDF : l'écart entre deux lignes, comparé au pas. En briques, il le
  // dépassait (18,7 pt pour un pas de 14 pt, mesuré le 30/11/2026) ; à l'interligne de Typst, 12,2 pt.
  const source =
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
    p(`#"${phrase}Appel"#footnote[#"Notun."#linebreak()#"Notdeux."#linebreak()#"Nottrois."]#"."`) +
    p()
  const pdf = await compilerPdf(source, { polices: polices(m), wasm: wasm() })
  const dossier = mkdtempSync(join(tmpdir(), 'notes-'))
  try {
    writeFileSync(join(dossier, 'a.pdf'), pdf)
    let x = ''
    try {
      x = execFileSync('pdftotext', ['-bbox', join(dossier, 'a.pdf'), '-'], { encoding: 'utf8' })
    } catch (e) {
      assert.fail(`pdftotext introuvable ou en échec (poppler-utils requis) : ${e.message}`)
    }
    const y = (mot) => Number(x.match(new RegExp(`yMin="([^"]*)"[^>]*>\\d*${mot}\\.?</word>`))?.[1])
    const [a, b, c] = ['Notun', 'Notdeux', 'Nottrois'].map(y)
    assert.ok([a, b, c].every(Number.isFinite), 'les trois lignes de la note, dans le PDF (pdftotext : poppler-utils)')
    const { pas } = grille(m)
    for (const ecart of [b - a, c - b])
      assert.ok(
        ecart > pas * 0.5 && ecart < pas * 0.9,
        `interligne des notes : ${ecart.toFixed(2)} pt pour un pas de ${pas} pt`,
      )
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})

test('image (30/11/2026) : sans ligne de blanc, calée en haut sur la ligne, le complément dessous, le texte qui suit sur la grille', async () => {
  const m = MODELE_EN_LIGNES
  const { pas } = grille(m)
  // Une ligne de texte, une « image » d'exactement deux lignes, une ligne : la seconde est trois lignes plus bas.
  const ligne = (n) => `#metadata(none)<l${n}>#"Ligne."\n\n`
  const mesure =
    `#context { let a = query(<l1>).first().location().position().y; let b = query(<l2>).first().location().position().y; ` +
    `let n = (b - a) / ${pas}pt; assert(calc.abs(n - 3) < 0.01, message: "lignes entre les deux : " + str(calc.round(n, digits: 2))) }\n`
  const source =
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
    ligne(1) +
    `#amend-entier(rect(width: 100%, height: ${2 * pas}pt))\n\n` +
    ligne(2) +
    `#amend-entier([#rect(width: 100%, height: ${1.5 * pas}pt)<image-basse>])\n\n` +
    ligne(3) +
    mesure +
    // Une image d'une ligne et demie : en haut, juste sous la ligne 2 ; la demi-ligne qui manque passe dessous.
    `#context { let haut = query(<image-basse>).first().location().position().y; let l2 = query(<l2>).first().location().position().y; ` +
    `let l3 = query(<l3>).first().location().position().y; ` +
    `assert(calc.abs((haut - l2) / ${pas}pt - 1) < 0.01, message: "l'image n'est pas calée en haut : " + str((haut - l2) / ${pas}pt)); ` +
    `assert(calc.abs((l3 - l2) / ${pas}pt - 3) < 0.01, message: "ligne suivante : " + str((l3 - l2) / ${pas}pt)) }\n`
  await compilerPdf(source, { polices: polices(m), wasm: wasm() })
})

test('numéros de page (30/11/2026) : un premier numéro à −1 ; zéro et moins ne s’affichent pas, puis 1, 2', async () => {
  const m = structuredClone(MODELE_EN_LIGNES)
  m.folio = { ...m.folio, position: 'bas-centre', depart: -1 }
  const source =
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
    ['Pageun', 'Pagedeux', 'Pagetrois', 'Pagequatre'].map((mot) => `#"${mot}."`).join('\n\n#pagebreak()\n\n') +
    '\n'
  const pdf = await compilerPdf(source, { polices: polices(m), wasm: wasm() })
  const dossier = mkdtempSync(join(tmpdir(), 'folio-'))
  try {
    writeFileSync(join(dossier, 'a.pdf'), pdf)
    let x = ''
    try {
      x = execFileSync('pdftotext', ['-layout', join(dossier, 'a.pdf'), '-'], { encoding: 'utf8' })
    } catch (e) {
      assert.fail(`pdftotext introuvable ou en échec (poppler-utils requis) : ${e.message}`)
    }
    // Le numéro en bas de chaque page, ou rien (le titre courant, en haut, n'est pas un nombre).
    const numeros = x
      .split('\f')
      .slice(0, 4)
      .map((p) => p.trim().match(/(\d+)$/)?.[1] ?? '')
    assert.deepEqual(numeros, ['', '', '1', '2'])
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})

test('pas de numéro sur la page qui porte le titre du livre (06/12/2026), en bas comme en haut ; les autres le gardent', async () => {
  for (const position of ['bas-centre', 'haut-exterieur']) {
    const m = structuredClone(MODELE_EN_LIGNES)
    m.folio = { ...m.folio, position, depart: 1 }
    m.enTete = { ...m.enTete, gauche: 'rien', droite: 'rien' }
    const source =
      gabaritTypst(m, { langue: 'fr' }) +
      `#"Mentions."\n\n#pagebreak()\n\n#amend-titre[#"Petit conte"]\n\n#amend-sous-titre[#"Essai"]\n\n#pagebreak()\n\n#"Texte."\n`
    const pdf = await compilerPdf(source, { polices: polices(m), wasm: wasm() })
    const dossier = mkdtempSync(join(tmpdir(), 'folio-titre-'))
    try {
      writeFileSync(join(dossier, 'a.pdf'), pdf)
      const x = execFileSync('pdftotext', ['-layout', join(dossier, 'a.pdf'), '-'], { encoding: 'utf8' })
      const numeros = x
        .split('\f')
        .slice(0, 3)
        .map((page) => page.match(/\b\d+\b/)?.[0] ?? '')
      assert.deepEqual(numeros, ['1', '', '3'], position)
    } finally {
      rmSync(dossier, { recursive: true, force: true })
    }
  }
})

test('le contrôle mord : un bloc de cinq points glissé dans le livre met la suite hors grille', async () => {
  const fausse =
    gabaritTypst(MODELE_EN_LIGNES, { titre: 'Essai', langue: 'fr' }) +
    LIVRE.replace('#quote(block: true)', '#block(height: 5pt)\n\n#quote(block: true)')
  await assert.rejects(
    compilerPdf(fausse + controle(MODELE_EN_LIGNES), { polices: polices(MODELE_EN_LIGNES), wasm: wasm() }),
    /hors grille/,
  )
})

test('modèle en lignes : les titres à la suite, un autre pas, des demi-lignes partout', async () => {
  const m = structuredClone(MODELE_EN_LIGNES)
  Object.assign(m.grille, { corps: 10, interligne: 12.5, lignes: 36 })
  m.chapitre.debut = 'continuer'
  m.ouverture2.debut = 'continuer'
  m.folio.position = 'haut-exterieur'
  for (const [nom, avant, apres] of [
    ['titre1', 2.5, 1],
    ['titre2', 1.5, 1.5],
    ['titre3', 0.5, 0],
    ['titre4', 0, 0.5],
    ['citation', 1, 0.5],
    ['legende', 0, 0],
  ])
    Object.assign(m.styles[nom], { blancAvant: avant, blancApres: apres })
  m.styles.titre3.corps = 18
  await compiler(m)
})

test('modèle en lignes : le livre exporté par BlockNote se compile', async () => {
  const t = (text, styles = {}) => ({ type: 'text', text, styles })
  const editeur = BlockNoteEditor.create({ schema: schemaLivre })
  editeur.replaceBlocks(editeur.document, [
    { type: 'titre', content: [t('Petit conte immoral')] },
    { type: 'sousTitre', content: [t('Un essai')] },
    { type: 'tableDesMatieres', props: { profondeur: 3 } },
    { type: 'heading', props: { level: 1 }, content: [t('Premier chapitre')] },
    {
      type: 'paragraph',
      content: [t('Un '), t('texte', { surligne: true }), { type: 'note', props: { texte: 'Une note.' } }, t('.')],
    },
    { type: 'quote', content: [t('Une citation.')] },
    { type: 'paragraph', content: [] },
    { type: 'divider' },
    { type: 'heading', props: { level: 2 }, content: [t('Un chapitre')] },
    { type: 'bulletListItem', content: [t('un')] },
    {
      type: 'table',
      content: { type: 'tableContent', rows: [{ cells: ['Année', 'Titre'] }, { cells: ['1967', 'Conte'] }] },
    },
    { type: 'legende', content: [t('Une légende.')] },
    { type: 'heading', props: { level: 4 }, content: [t('Un intertitre')] },
    { type: 'bibliographie', content: [t('Choay, Françoise, L’urbanisme, Paris, Seuil, 1965.')] },
  ])
  const { source, fichiers } = await versTypst(editeur, editeur.document, MODELE_EN_LIGNES, {
    titre: 'Essai',
    langue: 'fr',
    surlignage: SURLIGNAGE_DU_LIVRE,
  })
  assert.match(source, /^#set document\(title: "Essai"\)\n#let amend-pas = 14pt\n/)
  const pdf = await compilerPdf(source, { fichiers, polices: polices(MODELE_EN_LIGNES), wasm: wasm() })
  assert.ok(pages(pdf) >= 3)
})

test('une page est pleine : la dernière ligne de la grille est prise, que la page commence par du texte ou par un titre', async () => {
  // Remplace le « jeu en bas de page » du gabarit en points (22/11/2026) : avec la brique, une page qui commence
  // par un intertitre ne perd pas sa dernière ligne. Des paragraphes d'une ligne ; le titre 4 (une ligne de
  // blanc avant, que Typst retire en haut de page, et une ligne de titre) arrive après une page pleine.
  const m = MODELE_EN_LIGNES
  const n = m.grille.lignes
  const ligne = '#metadata(none)<repere>#"Une ligne."\n\n'
  const livre = ligne.repeat(n) + '#heading(level: 4)[#"Intertitre"]\n\n' + ligne.repeat(2 * n)
  // Sur la page 1 : n lignes de texte. Sur la page 2 : le titre puis n − 1 lignes, la dernière sur la ligne n.
  const pleines =
    `#context { let parPage(p) = query(<repere>).filter(r => r.location().page() == p); ` +
    `let derniere(p) = calc.round((parPage(p).last().location().position().y - ${m.marges.haut}mm) / ${grille(m).pas}pt); ` +
    `assert(parPage(1).len() == ${n}, message: "page 1 : " + str(parPage(1).len()) + " lignes"); ` +
    `assert(parPage(2).len() == ${n - 1}, message: "page 2 : " + str(parPage(2).len()) + " lignes sous le titre"); ` +
    `assert(derniere(1) == ${n - 1} and derniere(2) == ${n - 1}, message: "dernière ligne : " + str(derniere(1)) + ", " + str(derniere(2))) }\n`
  // Le titre 4 du modèle d'essai a une ligne de blanc avant et aucune après : en haut de page, il occupe une ligne.
  await compilerPdf(
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
      livre +
      controle(m).replace('reperes.len() > 40', 'reperes.len() > 0') +
      pleines,
    {
      polices: polices(m),
      wasm: wasm(),
    },
  )
})

test('un tableau plus haut que la page se coupe et continue page suivante ; la suite revient sur la grille (06/12/2026)', async () => {
  const m = MODELE_EN_LIGNES
  const cellule = (i) =>
    `[#"Zones recouvertes de bâtiments ou d’autres types de constructions, ligne ${i}"], [#"Sols nus, ligne ${i}"]`
  const lignes = Array.from({ length: 40 }, (_, i) => cellule(i)).join(', ')
  const livre =
    p() +
    `#table(columns: (auto, auto), stroke: 0.5pt + amend-filet, inset: 6pt, ` +
    `[#metadata(none)<premiere>#"Sols artificialisés"], [#"Sols non artificialisés"], ${lignes}, ` +
    `[#metadata(none)<derniere>#"Dernière ligne"], [#"Fin"])\n\n` +
    `#amend-legende[#"Tableau : une légende."]\n\n` +
    Array.from({ length: 45 }, () => p()).join('') +
    // Un tableau court, après, là où il tient : il n'est pas coupé.
    `#table(columns: (auto, auto), stroke: 0.5pt + amend-filet, inset: 6pt, [#metadata(none)<court-debut>#"Année"], [#"Titre"], [#metadata(none)<court-fin>#"1967"], [#"Petit conte"])\n\n` +
    p()
  // Le contrôle, en Typst : la fin du tableau est plus loin que son début, et dans la zone de texte de sa page
  // (elle ne déborde ni sur la marge ni sur le folio) ; tout paragraphe qui suit commence sur la grille.
  const { pas, lignes: parPage } = grille(m)
  const controleDuTableau =
    `#context { let a = query(<premiere>).first().location(); let z = query(<derniere>).first().location(); ` +
    `assert(z.page() > a.page(), message: "le tableau n'est pas coupé"); ` +
    `assert(z.position().y < ${m.marges.haut}mm + ${parPage * pas}pt, message: "la fin du tableau déborde de la zone de texte"); ` +
    `assert(query(<court-debut>).first().location().page() == query(<court-fin>).first().location().page(), message: "un tableau court est coupé"); ` +
    `let reperes = query(<repere>); assert(reperes.len() > 40, message: "repères absents"); ` +
    `for r in reperes { let n = (r.location().position().y - ${m.marges.haut}mm) / ${pas}pt; ` +
    `assert(calc.abs(n - calc.round(n)) < 0.01, message: "hors grille après le tableau, page " + str(r.location().page())) } }\n`
  const pdf = await compilerPdf(gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) + livre + controleDuTableau, {
    polices: polices(m),
    wasm: wasm(),
  })
  assert.ok(Buffer.from(pdf).toString('latin1').startsWith('%PDF-'))
  assert.ok(pages(pdf) >= 4)
})

test('un tableau qui ne tient pas dans le bas de la page y commence et se coupe dans une cellule : pas de bas de page vide (06/12/2026)', async () => {
  const m = MODELE_EN_LIGNES
  const long =
    'La France s’engage à réduire l’artificialisation des sols, dans les conditions prévues au présent chapitre. '
  // Quelques paragraphes, puis un tableau de deux lignes dont la seconde est haute (thèse, p. 166).
  const livre =
    Array.from({ length: 4 }, () => p()).join('') +
    `#metadata(none)<avant>#"Mais le fond reste le même :"\n\n` +
    `#table(columns: (1fr, 1fr), stroke: 0.5pt + amend-filet, inset: 6pt, ` +
    `[#metadata(none)<debut>#"Rose"], [#"Bleu"], [#"${long.repeat(8)}"#metadata(none)<fin>], [#"${long.repeat(5)}"])\n\n` +
    Array.from({ length: 12 }, () => p()).join('')
  const { pas } = grille(m)
  const controle =
    `#context { let a = query(<avant>).first().location(); let d = query(<debut>).first().location(); ` +
    `let f = query(<fin>).first().location(); ` +
    `assert(d.page() == a.page(), message: "le tableau a quitté la page de ce qui le précède"); ` +
    `assert(f.page() == d.page() + 1, message: "le tableau n'est pas coupé dans sa cellule"); ` +
    `for r in query(<repere>) { let n = (r.location().position().y - ${m.marges.haut}mm) / ${pas}pt; ` +
    `assert(calc.abs(n - calc.round(n)) < 0.01, message: "hors grille après le tableau, page " + str(r.location().page())) } }\n`
  const pdf = await compilerPdf(gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) + livre + controle, {
    polices: polices(m),
    wasm: wasm(),
  })
  assert.ok(Buffer.from(pdf).toString('latin1').startsWith('%PDF-'))
})
