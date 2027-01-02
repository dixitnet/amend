// T4 : les composants de présentation, rendus sans navigateur (React côté
// serveur, chargé par Vite pour le JSX et les feuilles de style), en
// français, en anglais et en pseudo-langue.
import { htmlDuCourrier } from '../../design/courrier.js'
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { creerTraducteur, CATALOGUES, LANGUE_SOURCE, cles } from '../../i18n/index.js'

const V2 = new URL('../..', import.meta.url).pathname
let vite, design
before(async () => {
  vite = await createServer({
    root: V2,
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true },
    appType: 'custom',
  })
  design = await vite.ssrLoadModule(`${V2}design/index.js`)
})
after(() => vite?.close())

const LANGUES = ['fr', 'en', 'pseudo']
/** Rendu dans le cadre de design (fournisseur Mantine), comme dans l'application. */
const rendre = (el) => renderToStaticMarkup(h(design.CadreDesign, null, el))
const echapper = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

test('chaque message de chaque langue se formate (pseudo-langue comprise)', () => {
  const exemple = {
    id: 'essai',
    n: 2,
    rang: 1,
    ajouts: 4,
    suppressions: 2,
    secondes: 30,
    etat: 'connecte',
    objet: 'image',
    code: 'test',
    auteur: 'Carla',
    auteurs: 'Carla et Marc',
    documents: 2,
    avant: 'loin',
    apres: 'à l’écart',
    formats: 'gras et lien',
    titre: 'La gare',
    jours: 30,
    comptes: 12,
    actifs7: 3,
    actifs30: 7,
    nouveaux7: 0,
    total: 3,
    plafond: '5 000 000',
    role: 'correcteur',
    nom: 'Carla',
    courriel: 'carla@exemple.fr',
    date: '9 nov. 2026',
    equipe: 'Éditions',
    numero: '2.023',
    commit: 'abc1234',
    lien: 'https://app.amend.ink/#x',
    texte: 'Carla ajoute « loin »',
    corrections: 3,
    commentaires: 1,
    max: 4000,
    mo: 12.5,
    marge: 26.7,
    lignes: 31,
    modele: 'Épure',
    couleur: 'indigo',
    defaut: 'A5',
    a: 6,
    i: 1,
    memoire: '182 Mo',
    corps: 11,
    interligne: 14,
    haut: 25,
    interieure: 21,
    exterieure: 18,
    bas: 25,
    pied: 32,
    alinea: 5,
    gauche: 'rien',
    droite: 'chapitre',
    depart: 1,
    une: 1,
    deux: 2,
    propriete: 'Corps',
    qui: 'Ada (ada@exemple.fr)',
    extrait: 'Un titre',
    signes: 12345,
    mots: 2000,
    zoom: 150,
    mode: 'Éditer',
    liste: 'La gare, Le quai',
    processus: 'Serveur',
    min: '92 Mo',
    dernier: '120 Mo',
    methode: 'GET',
    chemin: '/api/documents',
    e: 1,
    d: 2,
    famille: 'Garamond',
    style: 'italique',
    styles: 'gras, gras italique',
    fichier: 'Garamond-Italic.ttf',
    raison: 'format refusé',
    modeles: 'Poche, Essai',
    polices: 'Garamond et Spectral',
    taille: 1.2,
    largeur: 135,
    hauteur: 210,
    police: 'EB Garamond',
    // `code` sert aussi au nom du modèle du code (modèles de l'instance).
  }
  for (const l of LANGUES) {
    const t = creerTraducteur(l)
    for (const cle of cles(CATALOGUES[LANGUE_SOURCE])) assert.ok(t(cle, exemple).length > 0, `${l}:${cle}`)
  }
})

test('la pseudo-langue allonge d’au moins 30 % et encadre chaque texte', () => {
  const fr = creerTraducteur('fr')
  const ps = creerTraducteur('pseudo')
  for (const cle of cles(CATALOGUES[LANGUE_SOURCE]).filter((c) => !c.includes('participants') && !c.includes('etat'))) {
    const valeurs = {
      mode: 'Éditer',
      id: 'x',
      code: 'y',
      n: 2,
      rang: 1,
      ajouts: 2,
      suppressions: 2,
      secondes: 30,
      jours: 30,
      comptes: 2,
      actifs7: 1,
      actifs30: 1,
      nouveaux7: 1,
      total: 3,
      plafond: 'P',
      objet: 'image',
      e: 1,
      d: 3,
      famille: 'F',
      style: 's',
      styles: 'S',
      formats: 'gras',
      fichier: 'f',
      raison: 'r',
      modeles: 'M',
      polices: 'P',
      modele: 'm',
      couleur: 'c',
      defaut: 'd',
      a: 6,
      i: 1,
      memoire: '1 Mo',
      corps: 11,
      interligne: 14,
      haut: 25,
      interieure: 21,
      exterieure: 18,
      bas: 25,
      pied: 32,
      alinea: 5,
      gauche: 'g',
      droite: 'd',
      depart: 1,
      une: 1,
      deux: 2,
      taille: 1,
      largeur: 1,
      hauteur: 1,
      auteurs: 'x',
      documents: 2,
      police: 'P',
      auteur: 'A',
      avant: 'b',
      apres: 'c',
      titre: 'T',
      role: 'r',
      nom: 'N',
      courriel: 'c@d.fr',
      date: 'D',
      equipe: 'E',
      numero: '2',
      commit: 'c',
      lien: 'L',
      texte: 'X',
      corrections: 2,
      commentaires: 2,
      max: 4000,
      mo: 2,
      marge: 26.7,
      lignes: 31,
      propriete: 'Corps',
      qui: 'Q',
      extrait: 'X',
      signes: 2,
      mots: 2,
      zoom: 50,
      liste: 'L',
      processus: 'P',
      min: 'm',
      dernier: 'd',
      methode: 'M',
      chemin: 'C',
    }
    const p = ps(cle, valeurs)
    assert.match(p, /^⟦[\s\S]*⟧$/, cle)
    assert.ok(p.length >= fr(cle, valeurs).length * 1.3, cle)
  }
})

test('écran de connexion : champ étiqueté, bouton, textes de chaque langue', () => {
  for (const l of LANGUES) {
    const t = creerTraducteur(l)
    const html = rendre(
      h(design.EcranConnexion, {
        titre: t('connexion.dev.titre'),
        explication: t('connexion.dev.explication'),
        libelleNom: t('connexion.dev.nom'),
        libelleBouton: t('connexion.dev.bouton'),
        surEntrer: () => {},
      }),
    )
    for (const cle of ['connexion.dev.titre', 'connexion.dev.explication', 'connexion.dev.nom', 'connexion.dev.bouton'])
      assert.ok(html.includes(echapper(t(cle))), `${l} : ${cle}`)
    const pour = /<label[^>]*for="([^"]+)"/.exec(html)?.[1]
    assert.ok(pour, 'une étiquette désigne un champ')
    assert.match(
      html,
      new RegExp(`<input[^>]*id="${pour}"[^>]*name="nom"|<input[^>]*name="nom"[^>]*id="${pour}"`),
      'le champ « nom » a son étiquette',
    )
    assert.match(html, /<button[^>]*type="submit"/)
  }
})

test('un texte piégé s’affiche comme du texte, jamais comme du code', () => {
  const voletGauche = { libelle: 'Plan', surClic: () => {} }
  const html = rendre(h(design.Bandeau, { voletGauche, titre: '<script>alert(1)</script>' }))
  assert.doesNotMatch(html, /<script>/)
  assert.doesNotMatch(html, /Lecture seule/, 'pas de mention sans texte')
  const avec = rendre(h(design.Bandeau, { voletGauche, titre: 'x', mention: 'Lecture seule' }))
  assert.match(avec, />Lecture seule</)
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
})

test('bandeau : le choix du mode (Éditer, Corriger, Lire), seulement s’il est demandé, sur sa valeur', () => {
  const voletGauche = { libelle: 'Plan', surClic: () => {} }
  assert.doesNotMatch(rendre(h(design.Bandeau, { voletGauche, titre: 'x' })), /type="radio"/)
  const modes = (valeur) => ({
    libelle: 'Mode',
    valeur,
    options: [
      { valeur: 'ecrire', libelle: 'Éditer' },
      { valeur: 'suggerer', libelle: 'Corriger' },
      { valeur: 'lire', libelle: 'Lire' },
    ],
    surChange: () => {},
  })
  const html = rendre(h(design.Bandeau, { voletGauche, titre: 'x', modes: modes('suggerer') }))
  assert.equal(html.match(/type="radio"/g)?.length, 3)
  for (const l of ['Éditer', 'Corriger', 'Lire']) assert.ok(html.includes(l), l)
  assert.match(html, /value="suggerer"[^>]*checked=""|checked=""[^>]*value="suggerer"/)
})

test('panneau des suggestions : hors relecture, une invitation à la place de la liste', () => {
  const libelles = {
    accepter: 'A',
    refuser: 'R',
    accepterDe: (x) => x,
    refuserDe: (x) => x,
    toutAccepter: 'TA',
    toutRefuser: 'TR',
  }
  const html = rendre(
    h(design.PanneauSuggestions, {
      titre: 'Suggestions',
      lignes: [],
      libelles,
      invitation: { texte: 'Des suggestions attendent.', bouton: 'Relire', surClic: () => {} },
    }),
  )
  assert.match(html, /Des suggestions attendent\./)
  assert.match(html, />Relire</)
  assert.doesNotMatch(html, />TA</)
})

test('panneau des suggestions en consultation (sans surAccepter) : les cartes, sans Accepter ni Refuser', () => {
  const html = rendre(
    h(design.PanneauSuggestions, {
      titre: 'Suggestions',
      lignes: [
        {
          cle: 'a',
          texte: 'Carla ajoute « donc »',
          auteurs: [{ nom: 'Carla', passages: [{ texte: 't', passage: { avant: '', apres: 'donc' } }] }],
        },
      ],
      libelles: {
        accepter: 'A',
        refuser: 'R',
        accepterDe: (x) => x,
        refuserDe: (x) => x,
        toutAccepter: 'TA',
        toutRefuser: 'TR',
      },
      surMontrer: () => {},
    }),
  )
  assert.match(html, /Carla/)
  assert.match(html, /<ins>donc<\/ins>/)
  assert.doesNotMatch(html, />A<|>R<|>TA<|>TR</)
})

test('liste des fils : le filtre (Ouverts, Résolus) sur sa valeur, puis l’emplacement de la liste', () => {
  const html = rendre(
    h(design.ListeDesFils, {
      filtre: {
        libelle: 'Fils',
        valeur: 'open',
        options: [
          { valeur: 'open', libelle: 'Ouverts' },
          { valeur: 'resolved', libelle: 'Résolus' },
        ],
        surChange: () => {},
      },
      cible: () => {},
    }),
  )
  assert.equal(html.match(/type="radio"/g)?.length, 2)
  for (const l of ['Ouverts', 'Résolus']) assert.ok(html.includes(l), l)
})

test('couleur d’auteur : stable, prise dans la palette de Mantine, ni grise ni noire', () => {
  for (const id of ['alice', 'bruno', 'dev-xyz', '', '👩🏽\u200D💻']) {
    const c = design.couleurAuteur(id)
    assert.equal(c, design.couleurAuteur(id))
    assert.match(c, /^var\(--mantine-color-[a-z]+-filled\)$/)
    assert.doesNotMatch(c, /-(gray|dark)-/)
    // Réservées (Sylvain, 19/11/2026) : le jaune aux commentaires, le vert à Margo et Claude, avec ses voisins.
    assert.doesNotMatch(c, /-(yellow|green|lime|teal)-/)
  }
  const image = decodeURIComponent(design.avatarEnImage('Carla <Petit>', design.couleurAuteur('x')))
  assert.match(image, /^data:image\/svg\+xml.*>C&#60;<\/text>/, 'les initiales, échappées, dans une image')
  const agent = decodeURIComponent(design.avatarEnImage('Margo', design.COULEUR_AGENTS))
  assert.match(agent, /fill="#2f9e44"/, 'le vert des agents, le même que leur curseur')
  const teintes = new Set(Array.from({ length: 400 }, (_, i) => design.couleurAuteur(`personne-${i}`)))
  assert.equal(teintes.size, 8, 'huit teintes pour les personnes')
  assert.equal(design.COULEUR_AGENTS, 'var(--mantine-color-green-8)', 'le vert du picto pour Margo et Claude')
})

test('la marque (picto décoratif et nom) sur l’écran de connexion ; plus en tête des volets d’un document', () => {
  const t = creerTraducteur('fr')
  assert.doesNotMatch(rendre(coquilleDocument(t)), /amend\.ink<\/a>/, 'ni marque en tête du volet d’un document')
  const connexion = rendre(
    h(design.EcranConnexion, { nomApplication: 'amend.ink', titre: 'Connexion', surEntrer: () => {} }),
  )
  assert.match(
    connexion,
    /<h1[^>]*><span class="amend-picto" aria-hidden="true"><svg[\s\S]*amend<span class="amend-marque-point">\.<\/span>ink<\/h1>/,
  )
  assert.match(connexion, /<h2[^>]*>Connexion<\/h2>/, 'le titre de l’écran passe au niveau 2 sous la marque')
})

test('l’icône de l’onglet reprend le dessin de référence, qui ne contient que du dessin', async () => {
  const { readFile } = await import('node:fs/promises')
  const lire = (f) => readFile(`${V2}design/picto/${f}`, 'utf8')
  const reference = await lire('amend-ink.svg')
  assert.equal((await lire('favicon.svg')).replaceAll('#c9381f', 'currentColor'), reference)
  // Le picto est injecté tel quel dans la page (Picto.jsx) : ni script, ni
  // attribut d'événement, ni contenu étranger, ni lien.
  assert.doesNotMatch(reference, /<script|<foreignObject|\son\w+=|href=|<style/i)
  // apple-touch-icon.png (binaire, rendu par Chromium) n'est pas contrôlé ici.
})

test('ligne des alertes : trois niveaux, trois couleurs ; l’urgence en role="alert" ; sans alerte, rien', () => {
  const t = creerTraducteur('fr')
  const html = rendre(
    h(design.LigneAlertes, {
      alertes: [
        { cle: 'u', niveau: 'urgence', texte: t('interface.enPanne') },
        { cle: 'a', niveau: 'alerte', texte: t('interface.nonEnregistre') },
        { cle: 'i', niveau: 'info', texte: t('interface.miseAJourEnAttente') },
      ],
    }),
  )
  assert.equal((html.match(/role="alert"/g) ?? []).length, 1)
  assert.equal((html.match(/role="status"/g) ?? []).length, 2)
  for (const c of ['red', 'orange', 'green']) assert.match(html, new RegExp(`--alert-color[^;]*${c}`), c)
  assert.doesNotMatch(rendre(h(design.LigneAlertes, { alertes: [] })), /amend-ligne-alertes/)
})

// Étape 6b : la coquille des formats M et L (docs/v2-formats-M-L.md).
const rien = () => {}
function coquilleDocument(t, { droite = true, relecture = {} } = {}) {
  return h(
    design.Coquille,
    {
      connexion: 'connecte',
      gaucheOuvert: true,
      droiteOuvert: droite,
      libelleRedimension: t('interface.largeurVolet'),
      libelleRedimensionDroite: t('interface.largeurVoletDroit'),
      compteur: t('document.signes', { signes: 12345 }),
      alertes: [
        { cle: 'document', niveau: 'alerte', picto: 'horsLigne', texte: t('interface.horsLigne') },
        {
          cle: 'mise-a-jour',
          niveau: 'info',
          picto: 'miseAJour',
          texte: t('interface.miseAJour', { secondes: 30 }),
          action: { libelle: t('interface.rechargerMaintenant'), surClic: rien },
        },
      ],
      bandeau: h(design.Bandeau, {
        voletGauche: { libelle: t('telephone.planEtDocuments'), ouvert: true, surClic: rien },
        titre: 'La gare',
        mention: t('document.lectureSeule'),
        terminer: { libelle: t('telephone.terminer'), surClic: rien },
        presence: { libelle: t('interface.presence'), personnes: [{ cle: 'c', nom: 'Claire Martin' }] },
        actions: {
          libelle: t('telephone.autresActions'),
          elements: [{ cle: 'lien', libelle: t('telephone.copierLien'), picto: 'lien', surClic: rien }],
        },
        compte: { libelle: t('interface.compte'), nom: 'Sylvain', courriel: 's@exemple.fr', actions: [] },
        voletDroit: { libelle: t('interface.voletDroit'), nombre: 3, ouvert: droite, surClic: rien },
      }),
      voletGauche: h(design.VoletPlanDocuments, {
        marque: { nom: 'amend.ink', href: '#' },
        onglets: { plan: t('telephone.plan'), documents: t('telephone.documents') },
        plan: [
          { cle: 'a', niveau: 2, libelle: '1. La fin de l’étalement', actif: true },
          { cle: 'b', niveau: 3, libelle: 'La chronotopie' },
        ],
        surTitre: rien,
        videPlan: t('telephone.planVide'),
        documents: [{ cle: 'd', nom: 'Réparons la ville', href: '#/d', actif: true }],
      }),
      voletDroit: h(design.VoletRelecture, {
        titre: t('telephone.relecture'),
        onglets: { modifications: t('telephone.modifications'), margo: t('interface.margo') },
        modifications: h('div', { id: 'suggestions' }),
        margo: h('div', { id: 'margo' }),
        ...relecture,
      }),
    },
    h(design.ColonneTexte, null, h('div', { id: 'editeur' })),
  )
}

test('coquille d’un document : bandeau, volets, alerte et texte, dans chaque langue', () => {
  for (const l of LANGUES) {
    const t = creerTraducteur(l)
    const html = rendre(coquilleDocument(t))
    // Barre allégée (Sylvain, 14/12/2026) : « Partager » est au menu « … », mis en avant (variante claire).
    assert.ok(!html.includes(`>${echapper(t('document.partager'))}<`), `${l} : plus de « Partager » dans la barre`)
    assert.match(
      html,
      new RegExp(
        `data-variant="light"[^>]*aria-label="${echapper(t('telephone.autresActions'))}"|aria-label="${echapper(t('telephone.autresActions'))}"[^>]*data-variant="light"`,
      ),
      'le menu « … » mis en avant',
    )
    for (const cle of [
      'telephone.planEtDocuments',
      'telephone.terminer',
      'telephone.autresActions',
      'interface.compte',
      'interface.voletDroit',
      'telephone.plan',
      'telephone.documents',
      'telephone.relecture',
      'telephone.modifications',
      'interface.margo',
      'interface.horsLigne',
      'interface.rechargerMaintenant',
    ])
      assert.ok(html.includes(echapper(t(cle))), `${l} : ${cle}`)
    assert.ok(html.includes(echapper(t('interface.miseAJour', { secondes: 30 }))), `${l} : annonce de la mise à jour`)
    assert.match(html, /<header[\s\S]*<h1[^>]*>La gare<\/h1>/, 'le titre du document est dans le bandeau')
    assert.doesNotMatch(html, /<nav[\s\S]*amend-picto/, 'plus de marque en tête du volet gauche (10/11/2026)')
    assert.match(html, /<aside/, 'volet droit')
    assert.match(html, /<main[\s\S]*id="editeur"/, 'le texte est dans le contenu principal')
    assert.match(html, /data-niveau="3"/, 'le niveau du titre passe au design')
    assert.match(html, /role="status"/, 'l’alerte hors ligne est annoncée')
    // La ligne des alertes (14/12/2026) : au-dessus de la coquille, l'alerte (orange) avant l'info (verte).
    assert.match(
      html,
      /amend-ligne-alertes[\s\S]*mantine-Alert[\s\S]*mantine-Alert[\s\S]*<header/,
      'deux alertes, puis le bandeau',
    )
    assert.ok(
      html.indexOf(echapper(t('interface.horsLigne'))) < html.indexOf(echapper(t('interface.rechargerMaintenant'))),
    )
    assert.doesNotMatch(html, />3</, 'volet droit ouvert : pas de pastille sur son bouton, ses onglets la portent')
    assert.match(
      rendre(coquilleDocument(t, { droite: false })),
      />3</,
      'volet fermé : le nombre de suggestions sur le bouton du volet droit',
    )
    assert.ok(html.includes(echapper(t('document.lectureSeule'))), `${l} : mention du mode`)
    assert.match(html, /data-connexion="connecte"/, 'l’état de la connexion, en attribut')
  }
})

test('volet « Documents » : recherche, création, arbre imbriqué, menu « … » nommé par entrée', () => {
  const t = creerTraducteur('fr')
  const action = (cle, libelle) => ({ cle, libelle, picto: 'renommer', surClic: rien })
  const html = rendre(
    h(design.VoletDocuments, {
      recherche: { libelle: t('documents.rechercher'), valeur: '', surChange: rien },
      nouveau: {
        libelle: t('documents.nouveauMenu'),
        elements: [
          { cle: 'n', libelle: t('documents.nouveau'), picto: 'nouveau', surClic: rien },
          {
            cle: 'i',
            libelle: t('documents.importer'),
            picto: 'importer',
            fichier: { accept: '.docx,.md,.txt', surFichier: rien },
          },
        ],
      },
      entrees: [
        {
          cle: 'mes',
          nom: t('documents.mesDocuments'),
          picto: 'moi',
          ouvert: true,
          enfants: [
            {
              cle: 'd1',
              nom: 'La gare',
              picto: 'document',
              href: '#d1',
              actif: true,
              actions: [action('r', 'Renommer')],
            },
          ],
        },
        { cle: 'p', nom: t('documents.partagesAvecMoi'), picto: 'partages', enfants: [] },
      ],
      vide: t('documents.aucun'),
      libelleActions: (nom) => t('documents.actionsDe', { nom }),
    }),
  )
  assert.match(html, /type="search"/)
  // Le bouton du menu « Nouveau » ; ses éléments, rendus à l'ouverture, sont
  // vérifiés dans la pile (comptes.test.js, « Nouvelle note »).
  assert.ok(html.includes(echapper(t('documents.nouveauMenu'))))
  assert.match(html, /aria-expanded="true"[\s\S]*href="#d1"/, 'le document dans son dossier ouvert')
  assert.ok(
    html.includes(echapper(t('documents.actionsDe', { nom: 'La gare' }))),
    'le menu « … » porte le nom de l’entrée',
  )
  assert.match(html, /aria-expanded="false"[\s\S]*Partagé avec moi/, 'un espace fermé')
  const vide = rendre(
    h(design.VoletDocuments, {
      recherche: { libelle: 'r', valeur: '', surChange: rien },
      nouveau: { libelle: t('documents.nouveauMenu'), elements: [] },
      entrees: [],
      vide: t('documents.aucun'),
      libelleActions: () => '',
    }),
  )
  assert.ok(vide.includes(echapper(t('documents.aucun'))))
})

test('volet « Documents » : menu « Nouveau », et document de la corbeille sans lien avec son détail', () => {
  const t = creerTraducteur('fr')
  const html = rendre(
    h(design.VoletDocuments, {
      recherche: { libelle: t('documents.rechercher'), valeur: '', surChange: rien },
      nouveau: {
        libelle: t('documents.nouveauMenu'),
        elements: [{ cle: 'note', libelle: t('documents.nouvelleNote'), picto: 'note', surClic: rien }],
      },
      entrees: [
        {
          cle: 'corbeille',
          nom: t('documents.corbeille'),
          picto: 'corbeille',
          ouvert: true,
          enfants: [
            {
              cle: 'x',
              nom: 'Brouillon',
              picto: 'document',
              detail: t('documents.joursRestants', { n: 3 }),
              actions: [{ cle: 'r', libelle: t('documents.restaurer'), picto: 'restaurer', surClic: rien }],
            },
          ],
        },
      ],
      vide: '',
      libelleActions: (nom) => t('documents.actionsDe', { nom }),
    }),
  )
  assert.ok(html.includes(echapper(t('documents.nouveauMenu'))), 'le menu « Nouveau »')
  assert.ok(html.includes(echapper(t('documents.joursRestants', { n: 3 }))), 'les jours restants')
  assert.doesNotMatch(
    html.split('Brouillon')[0].split('Corbeille').pop(),
    /href=/,
    'pas de lien vers un document supprimé',
  )
})

test('bandeau d’un document : l’étoile des favoris et le titre qui se renomme d’un clic', () => {
  const voletGauche = { libelle: 'Plan', surClic: rien }
  const html = rendre(
    h(design.Bandeau, {
      voletGauche,
      titre: 'La gare',
      favori: { actif: true, libelle: 'Retirer des favoris', surBasculer: rien },
      renommer: { libelle: 'Renommer', valeur: 'La gare', surValider: rien },
    }),
  )
  assert.match(
    html,
    /aria-label="Retirer des favoris"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*aria-label="Retirer des favoris"/,
  )
  assert.match(html, /<h1[^>]*><button[^>]*title="Renommer"[^>]*>La gare<\/button><\/h1>/)
  assert.doesNotMatch(
    rendre(h(design.Bandeau, { voletGauche, titre: 'x' })),
    /aria-pressed/,
    'sans étoile hors document',
  )
})

test('coquille : un texte piégé reste du texte ; un picto inconnu ne casse rien', () => {
  const html = rendre(
    h(design.Bandeau, {
      voletGauche: { libelle: '<b>x</b>', surClic: rien },
      titre: '<script>alert(1)</script>',
      actions: { libelle: 'a', elements: [{ cle: 'x', libelle: 'y', picto: 'inconnu', surClic: rien }] },
    }),
  )
  assert.doesNotMatch(html, /<script>|<b>/)
})

test('export et modèles : la fenêtre « Exporter » (format, modèle), la liste et le formulaire des modèles', () => {
  const t = creerTraducteur('fr')
  const libelles = {
    format: t('export.format'),
    modele: t('export.modele'),
    exporter: t('export.exporter'),
    annuler: t('interface.annuler'),
  }
  const formats = [
    { value: 'pdf', label: t('export.pdf') },
    { value: 'markdown', label: t('export.markdown') },
  ]
  const base = {
    libelles,
    formats,
    surFormat: () => {},
    surModele: () => {},
    surExporter: () => {},
    surAnnuler: () => {},
  }
  const pdf = rendre(
    h(design.PanneauExport, {
      ...base,
      format: 'pdf',
      modeles: [{ group: 'amend.ink', items: [{ value: 'a4', label: 'A4 simple' }] }],
      modele: 'a4',
      enCours: false,
    }),
  )
  for (const cle of ['export.format', 'export.modele', 'export.exporter'])
    assert.ok(pdf.includes(echapper(t(cle))), cle)
  assert.match(pdf, /value="A4 simple"/)
  const md = rendre(h(design.PanneauExport, { ...base, format: 'markdown', modeles: null, enCours: true }))
  assert.ok(!md.includes(echapper(t('export.modele'))), 'pas de modèle pour le Markdown')
  assert.match(md, /data-loading/, 'l’export en cours se voit sur le bouton')

  const liste = rendre(
    h(design.PanneauModeles, {
      libelles: {
        defaut: t('modeles.defaut'),
        nom: t('modeles.nom'),
        base: t('modeles.base'),
        creer: t('modeles.creer'),
        nouveau: t('modeles.nouveau'),
        annuler: t('interface.annuler'),
        regler: t('modeles.modifier'),
        dupliquer: t('modeles.dupliquer'),
        supprimer: t('modeles.supprimer'),
        actions: t('modeles.actions'),
        aucun: t('modeles.aucun'),
        puis: t('modeles.fiche.resume.puis'),
        actionsDe: (nom) => t('modeles.actionsDe', { nom }),
        copieDe: (nom) => t('modeles.copieDe', { nom }),
      },
      defaut: { options: [{ value: 'a4', label: 'A4 simple' }], valeur: 'a4', surChange: () => {} },
      modeles: [
        {
          cle: 'm1',
          nom: 'Essais',
          adresse: '#/admin/modeles/m1',
          format: '120 × 180 mm',
          police: 'EB Garamond',
          detail: 'aucun document',
          parDefaut: t('modeles.parDefaut'),
        },
      ],
      bases: [{ value: 'a4', label: 'A4 simple' }],
      surCreer: () => {},
      surSupprimer: () => {},
    }),
  )
  // Deux niveaux : le nom, puis le détail en clair (format, police, usage).
  assert.ok(liste.includes('120 × 180 mm · EB Garamond · aucun document'), 'le détail d’un modèle, sur une ligne')
  assert.doesNotMatch(liste, /<thead/, 'plus d’en-têtes de colonnes')
  assert.match(liste, /href="#\/admin\/modeles\/m1"/, 'le nom mène à la page de réglage')
  assert.ok(liste.includes('EB Garamond') && liste.includes('120 × 180 mm'))
  assert.ok(
    liste.includes(echapper(t('modeles.actionsDe', { nom: 'Essais' }))),
    'le menu d’actions est nommé par sa ligne',
  )
  assert.ok(liste.includes(echapper(t('modeles.parDefaut'))))
  assert.ok(liste.includes(echapper(t('modeles.nouveau'))), 'un seul bouton de création')
  assert.doesNotMatch(liste, /name="nom"/, 'le formulaire de création est fermé tant qu’on ne l’ouvre pas')

  const page = rendre(
    h(design.FicheModele, {
      libelles: {
        nom: t('modeles.nom'),
        retour: t('modeles.retour'),
        enregistrer: t('modeles.enregistrer'),
        annuler: t('interface.annuler'),
        apercu: t('modeles.apercu.nom'),
        grille: t('modeles.apercu.grille'),
        legende: t('modeles.apercu.legende2'),
      },
      titre: 'Régler « Essais »',
      adresseRetour: '#/admin/modeles',
      nom: 'Essais',
      rubriques: [
        {
          cle: 'page',
          titre: t('modeles.groupes.page'),
          lignes: [
            {
              cle: 'format',
              nom: t('modeles.fiche.format'),
              rangs: [
                [
                  {
                    cle: 'page.largeur',
                    type: 'nombre',
                    libelle: t('modeles.reglage.page.largeur'),
                    min: 80,
                    max: 450,
                  },
                ],
              ],
            },
          ],
        },
      ],
      valeurs: { 'page.largeur': 120 },
      resume: (ligne, valeurs) => `${ligne} : ${valeurs['page.largeur']} mm`,
      notes: () => [],
      surEnregistrer: () => {},
      surAnnuler: () => {},
    }),
  )
  assert.match(page, /href="#\/admin\/modeles"/, 'le retour à la liste')
  assert.ok(page.includes(echapper(t('modeles.groupes.page'))) && page.includes(echapper(t('modeles.fiche.format'))))
  assert.match(page, /value="Essais"/, 'le nom du modèle, en tête de la fiche')
  assert.ok(page.includes('format : 120 mm'), 'le résumé de la ligne, en clair')
  assert.doesNotMatch(page, /amend-apercu/, 'sans aperçu donné, pas de colonne d’aperçu')
})

test('onglet Margo : fil avec liens vers les blocs, bilan, portée, saisie étiquetée ; accueil quand le fil est vide', () => {
  const html = rendre(
    h(design.PanneauMargo, {
      titre: 'Margo (IA)',
      messages: [
        { cle: '1', auteur: 'personne', etiquette: 'Vous', morceaux: [{ texte: 'Corrige <b>' }] },
        {
          cle: '2',
          auteur: 'margo',
          etiquette: 'Margo (IA)',
          morceaux: [
            { texte: 'Deux corrections :\n- dans ' },
            { lien: '[2]', libelle: 'Aller au bloc 2', surClic: rien },
          ],
          bilan: '1 correction, aucun commentaire',
        },
      ],
      accueil: 'Bonjour',
      enCours: 'Margo travaille…',
      erreur: 'Erreur réseau',
      portee: 'Sur la sélection',
      saisie: {
        libelle: 'Votre demande',
        valeur: '',
        surChange: rien,
        surEnvoi: rien,
        envoyer: 'Envoyer',
        desactive: true,
      },
      nouvelle: { libelle: 'Nouvelle conversation', libelleMenu: 'Autres actions', surClic: rien },
    }),
  )
  assert.match(html, /<section[^>]*aria-label="Margo \(IA\)"/)
  assert.match(html, /aria-live="polite"/)
  assert.match(html, /aria-relevant="additions"/, 'seuls les nouveaux messages sont annoncés')
  assert.doesNotMatch(html, /aria-atomic="true"/)
  assert.ok(html.includes('Corrige &lt;b&gt;'), 'le texte de la personne reste du texte')
  assert.match(html, /<button[^>]*aria-label="Aller au bloc 2"[^>]*>\[2\]<\/button>/)
  assert.ok(html.includes('1 correction, aucun commentaire'))
  assert.match(html, /Deux corrections :<br\/>- dans /, 'les retours à la ligne de Margo sont gardés')
  assert.match(html, /role="status"[\s\S]*Margo travaille…/)
  assert.match(html, /role="alert"[^>]*>Erreur réseau/)
  assert.match(html, /<label[^>]*>Votre demande/)
  assert.match(html, /<button[^>]*type="submit"[^>]*disabled/)
  // « Nouvelle conversation » est dans un menu « … » : son bouton est nommé, l'entrée n'existe qu'ouvert.
  assert.match(html, /<button[^>]*aria-label="Autres actions"/)
  assert.match(html, /role="status"[\s\S]*mantine-Loader-root/, 'trois points pendant l’attente')
  const vide = rendre(
    h(design.PanneauMargo, {
      titre: 'Margo',
      messages: [],
      accueil: 'Bonjour',
      enCours: null,
      erreur: null,
      portee: 'Sur tout le texte',
      saisie: {
        libelle: 'Votre demande',
        valeur: '',
        surChange: rien,
        surEnvoi: rien,
        envoyer: 'Envoyer',
        desactive: false,
      },
      nouvelle: null,
    }),
  )
  assert.ok(vide.includes('Bonjour') && vide.includes('Sur tout le texte'))
  assert.doesNotMatch(vide, /role="status"|role="alert"|Nouvelle conversation/)
})

test('format S : la barre basse et ses nombres, la feuille ouverte à sa place, le mode visible (31/12/2026)', () => {
  const page = (o) =>
    rendre(
      h(design.PageEditionS, {
        titre: 'Doc',
        retour: { libelle: 'Retour', surClic: rien },
        libelles: {
          actions: 'Actions',
          terminer: 'Terminer',
          titre: 'Titre',
          outils: 'Outils',
          agrandir: 'Agrandir',
          reduire: 'Réduire',
          fermer: 'Fermer',
        },
        etat: '',
        enModification: false,
        surTerminer: rien,
        surEmplacementBarre: rien,
        actions: { grandes: [], autres: [] },
        modes: { nom: 'Mode : Éditer', valeur: 'e', options: [{ valeur: 'e', libelle: 'Éditer' }], surChange: rien },
        outils: [
          { cle: 'plan', libelle: 'Plan', picto: 'plan' },
          { cle: 'modifications', libelle: 'Corrections', picto: 'modifications', nombre: 3 },
        ],
        surOutil: rien,
        editeur: null,
        ...o,
      }),
    )
  const lecture = page({})
  assert.match(lecture, /<nav[^>]*aria-label="Outils"[\s\S]*Plan[\s\S]*>3<[\s\S]*Corrections/)
  assert.match(lecture, /aria-label="Mode : Éditer"/)
  assert.doesNotMatch(lecture, /amend-feuille/)
  const feuille = page({ feuille: { cle: 'plan', titre: 'Plan', contenu: 'les titres' } })
  assert.match(feuille, /<section[^>]*role="dialog"[^>]*aria-label="Plan"[\s\S]*les titres/)
  assert.doesNotMatch(feuille, /<nav/, 'la feuille prend la place de la barre')
  // Pendant qu'on écrit : la barre de mise en forme dans le bandeau ; dans l'appli, au bas de la page.
  const ecrit = page({ enModification: true })
  assert.match(ecrit, /<header[^>]*data-amend-ecriture[\s\S]*amend-bandeau-barre[\s\S]*<\/header>/)
  assert.doesNotMatch(ecrit, /<nav|amend-barre-clavier/)
  const appli = page({ enModification: true, surLeClavier: true })
  assert.match(appli, /<\/main><div class="amend-barre-clavier">[\s\S]*Terminer/)
  assert.match(appli, /aria-label="Mode : Éditer"/, 'le bandeau du document reste')
})

test('corrections qui se touchent : une carte, chaque auteur et ce qu’il propose, une seule paire de boutons (31/12/2026)', () => {
  const carte = {
    cle: 'a',
    texte: 'Ada ajoute « x » et Bob ajoute « y »',
    auteurs: [
      { nom: 'Ada', passages: [{ texte: 't', passage: { avant: '', apres: 'x' } }] },
      { nom: 'Bob', passages: [{ texte: 'Mise en forme', passage: null }] },
    ],
  }
  const libelles = { accepter: 'A', refuser: 'R', accepterDe: (x) => `A : ${x}`, refuserDe: (x) => `R : ${x}` }
  const gestes = { surAccepter: () => {}, surRefuser: () => {} }
  for (const html of [
    rendre(h(design.PanneauSuggestions, { titre: 'S', lignes: [carte], libelles, ...gestes })),
    rendre(h(design.CorrectionSeule, { correction: carte, vide: 'V', libelles, ...gestes })),
  ]) {
    assert.match(html, /Ada[^]*<ins>x<\/ins>[^]*Bob[^]*Mise en forme/)
    assert.equal(html.split('aria-label="A : Ada ajoute « x » et Bob ajoute « y »"').length, 2)
    assert.equal(html.split('data-amend-carte').length, 2)
  }
})

test('format S : une correction seule ; sans droit d’arbitrer, ni Refuser ni Accepter ; la décision s’annule (31/12/2026)', () => {
  const t = creerTraducteur('fr')
  const seule = (o) =>
    rendre(
      h(design.CorrectionSeule, {
        correction: {
          cle: 'a',
          texte: 'Ada ajoute « x »',
          auteurs: [{ nom: 'Ada', passages: [{ texte: 't', passage: { avant: 'vieux', apres: 'neuf' } }] }],
        },
        vide: 'Aucune correction',
        libelles: {
          accepter: t('suggestions.accepter'),
          refuser: t('suggestions.refuser'),
          accepterDe: (texte) => t('suggestions.accepterDe', { texte }),
          refuserDe: (texte) => t('suggestions.refuserDe', { texte }),
        },
        ...o,
      }),
    )
  const lue = seule({})
  assert.match(lue, /<del>vieux<\/del> <ins>neuf<\/ins>/)
  assert.doesNotMatch(lue, /Accepter|Refuser/)
  assert.match(seule({ surAccepter: rien, surRefuser: rien }), /Refuser<[\s\S]*Accepter</)
  const finie = seule({ correction: null, decision: { texte: 'Acceptée', libelle: 'Annuler', surAnnuler: rien } })
  assert.match(finie, /role="status"[^>]*>Acceptée[\s\S]*Annuler[\s\S]*Aucune correction/)
})

test('format S : l’accueil montre la reprise, les récents et l’arbre ; pendant une recherche, ses résultats seuls (31/12/2026)', () => {
  const accueil = (valeur) =>
    rendre(
      h(design.EcranDocumentsS, {
        titre: 'Documents',
        compte: { libelle: 'Compte', nom: 'Ada', actions: [] },
        recherche: { libelle: 'Rechercher', valeur, surChange: rien },
        reprendre: { titre: 'Reprendre', document: { nom: 'La gare', detail: 'Hier', href: '#a' } },
        recents: { titre: 'Récents', documents: [{ cle: 'b', nom: 'Le quai', detail: 'Hier', href: '#b' }] },
        dossiers: { titre: 'Dossiers', entrees: [], vide: 'Rien', libelleActions: (n) => n },
        note: { libelle: 'Nouvelle note', surClic: rien },
        nouveau: { libelle: 'Nouveau', elements: [] },
      }),
    )
  assert.match(accueil(''), /<a[^>]*href="#a"[\s\S]*La gare[\s\S]*href="#b"[\s\S]*Le quai[\s\S]*Dossiers/)
  assert.doesNotMatch(accueil('g'), /Reprendre|Récents/)
  assert.match(accueil('g'), /Nouvelle note[\s\S]*aria-label="Nouveau"/)
})

test('volet de relecture : onglet ouvert piloté (« Corriger » ouvre Margo) ; sans Margo, pas d’onglet Margo', () => {
  const t = creerTraducteur('fr')
  const pilote = rendre(coquilleDocument(t, { relecture: { actif: 'margo', surOnglet: rien } }))
  assert.match(pilote, /role="tab"[^>]*aria-selected="true"[^>]*>[\s\S]*?Margo \(IA\)/)
  const sans = rendre(coquilleDocument(t, { relecture: { margo: undefined } }))
  assert.doesNotMatch(sans, /role="tab"[^>]*>[\s\S]{0,400}?Margo \(IA\)/)
  assert.match(sans, /id="suggestions"/)
})

// Le menu « … » (titres de groupe, choix cochés, pied) ne s'ouvre qu'au
// navigateur : vérifié dans la pile. Ici, la zone du zoom et les pictos.
test('zone du zoom et nouveaux pictos (11/11/2026)', () => {
  assert.match(rendre(h(design.ZoneZoom, { zoom: 150 }, 'texte')), /data-amend-zoom="150"/)
  assert.doesNotMatch(rendre(h(design.ZoneZoom, { zoom: 100 }, 'texte')), /data-amend-lecture/)
  assert.match(rendre(h(design.ZoneZoom, { zoom: 100, lecture: true }, 'texte')), /data-amend-lecture=""/)
  assert.doesNotMatch(rendre(h(design.ZoneZoom, { zoom: 100 }, 'texte')), /data-amend-numeros/)
  assert.match(rendre(h(design.ZoneZoom, { zoom: 100, numeros: true }, 'texte')), /data-amend-numeros=""/)
  for (const role of ['exposant', 'tableDesMatieres', 'zoom', 'choisi'])
    assert.match(rendre(h(design.PictoDe, { role })), /<svg/, role)
})

test('supprimer son compte : ce que deviennent les documents, le refus, la confirmation par l’adresse', () => {
  const t = creerTraducteur('fr')
  const html = rendre(
    h(design.EcranSuppressionCompte, {
      titre: t('compte.supprimer'),
      explication: t('compte.explication'),
      groupes: [{ cle: 'supprime', titre: t('compte.supprimes'), elements: ['Brouillon'] }],
      refus: t('compte.refusDocuments', { liste: 'Essai' }),
      libelleCourriel: t('compte.courriel'),
      libelleBouton: t('compte.bouton'),
      libelleRetour: t('compte.retour'),
      surRetour: rien,
      surConfirmer: rien,
    }),
  )
  assert.ok(html.includes(echapper(t('compte.supprimes'))))
  assert.ok(html.includes('Brouillon'))
  assert.match(html, /role="alert"/, 'le refus est annoncé')
  assert.match(html, /type="email"/)
  assert.match(
    html,
    /type="submit"[^>]*disabled|disabled[^>]*type="submit"/,
    'bouton désactivé tant qu’il y a un refus',
  )
})

test('back-office en fiche : des chiffres en cartes, des lignes en clair ; la ligne ouverte montre courbes, tableau ou texte', () => {
  const memoire = {
    cle: 'memoire',
    nom: 'Mémoire',
    resume: 'serveur : 182 Mo',
    courbes: [
      {
        libelle: 'Mémoire du serveur sur sept jours',
        legende: 'De 90 à 210 Mo',
        points: [
          { x: 0, y: 0 },
          { x: 0.5, y: 1 },
          { x: 1, y: 0.5 },
        ],
      },
    ],
  }
  const journal = { cle: 'journal', nom: 'Journal', resume: 'Rien à signaler.', vide: 'Rien de plus.', lignes: [] }
  const doublons = {
    cle: 'doublons',
    nom: 'Doublons',
    resume: '2 lignes',
    lignes: [
      { libelle: 'même date', valeur: 'un' },
      { libelle: 'même date', valeur: 'deux' },
    ],
  }
  const page = (ligneInitiale = null) =>
    rendre(
      h(design.PageAdministration, {
        titre: 'Administration',
        chiffres: [{ libelle: 'Documents', valeur: '42' }],
        rubriques: [{ titre: 'Le système', lignes: [memoire, journal, doublons] }],
        ligneInitiale,
      }),
    )
  // Fermée, la fiche se lit : les chiffres, la rubrique, le nom et le résumé de chaque ligne ; aucun contenu.
  const fermee = page()
  assert.match(fermee, /Documents[\s\S]*42/)
  assert.match(fermee, /<h2[^>]*>Le système<\/h2>/)
  for (const [nom, resume] of [
    ['Mémoire', 'serveur : 182 Mo'],
    ['Journal', 'Rien à signaler.'],
    ['Doublons', '2 lignes'],
  ])
    assert.match(fermee, new RegExp(`<button[^>]*>[\\s\\S]*?${nom}[\\s\\S]*?${resume}`))
  assert.doesNotMatch(fermee, /<svg[^>]*role="img"/, 'une ligne fermée ne monte pas son contenu')
  assert.doesNotMatch(fermee, /<nav/, 'plus de menu de rubriques')
  // Ouverte : les courbes.
  const html = page('memoire')
  assert.match(html, /<svg[^>]*role="img"[^>]*aria-label="Mémoire du serveur sur sept jours"/)
  assert.match(html, /viewBox="0 0 100 25"/)
  assert.match(html, /points="0\.00,25\.00 50\.00,0\.00 100\.00,12\.50"/)
  assert.match(html, /<figcaption[^>]*>De 90 à 210 Mo<\/figcaption>/)
  // Ouverte et vide : son texte. Ouverte avec un tableau : deux lignes de même libellé sont rendues toutes les deux.
  assert.match(page('journal'), /Rien de plus\./)
  assert.match(page('doublons'), />un<[\s\S]*>deux</)
})

test('back-office : une ligne ouverte peut porter un choix (modèle de Margo), étiqueté, options désactivables', () => {
  const html = rendre(
    h(design.PageAdministration, {
      titre: 'Administration',
      message: 'Enregistré.',
      ligneInitiale: 'margo',
      rubriques: [
        {
          titre: 'L’instance',
          lignes: [
            {
              cle: 'margo',
              nom: 'Margo (IA)',
              resume: 'Modèle B',
              lignes: [
                {
                  libelle: 'Modèle de Margo',
                  choix: {
                    valeur: 'b',
                    surChange: rien,
                    options: [
                      { valeur: 'a', libelle: 'Modèle A', desactive: true },
                      { valeur: 'b', libelle: 'Modèle B' },
                    ],
                  },
                },
                { libelle: 'Autre', valeur: 'valeur simple' },
              ],
            },
          ],
        },
      ],
    }),
  )
  assert.match(html, /<select[^>]*aria-label="Modèle de Margo"/)
  assert.match(html, /<option value="a" disabled="">Modèle A<\/option>/)
  assert.match(html, /<option value="b" selected="">Modèle B<\/option>/)
  assert.ok(html.includes('valeur simple'))
  assert.match(html, /role="status"[^>]*>Enregistré\./)
})

test('courrier : une carte, un bouton, un seul lien ; les textes et l’adresse sont échappés', () => {
  const html = htmlDuCourrier({
    titre: 'Titre <b>',
    intro: 'Un « message » & plus',
    libelleLien: 'Ouvrir',
    lien: 'https://amend.ink/api/connexion/x?a=1&b="2"',
    copier: 'Copiez',
    apres: 'Note',
    marque: 'amend.ink',
  })
  assert.equal((html.match(/<a /g) || []).length, 1, 'un seul lien cliquable')
  assert.match(html, /Titre &lt;b&gt;/)
  assert.match(html, /message » &amp; plus/)
  assert.match(html, /a=1&amp;b=&quot;2&quot;/)
  assert.doesNotMatch(html, /<b>/)
})

test('le résumé du matin : ses lignes, et le lien d’arrêt, discret, en plus du bouton', () => {
  const html = htmlDuCourrier({
    titre: 'Résumé',
    intro: 'Depuis',
    lignes: ['La <gare>', 'Le carnet'],
    libelleLien: 'Ouvrir',
    lien: 'https://amend.ink/',
    apres: 'Note.',
    arret: { libelle: 'Ne plus le recevoir', lien: 'https://amend.ink/api/resume/arret/x"y' },
    marque: 'amend.ink',
  })
  assert.equal((html.match(/<a /g) || []).length, 2)
  assert.match(html, /La &lt;gare&gt;/)
  assert.match(html, /x&quot;y/)
  assert.doesNotMatch(html, /undefined/)
})

test('back-office, personnes (02/12/2026) : une recherche étiquetée, une ligne par personne, sinon un état', () => {
  const libelles = {
    note: 'Sur 30 jours.',
    recherche: 'Chercher une personne',
    aucune: 'Personne.',
    colonnes: {
      personne: 'Personne',
      inscription: 'Inscription',
      activite: 'Dernière activité',
      crees: 'Documents créés',
      ouverts: 'Ouverts',
      demandes: 'Demandes à Margo',
      signes: 'Signes lus',
    },
  }
  const ligne = {
    cle: 'a',
    nom: 'Léa',
    courriel: 'lea@exemple.fr',
    inscription: '1 déc. 2026',
    activite: 'aujourd’hui',
    crees: '3',
    ouverts: '2',
    demandes: '5',
    signes: '12 345',
  }
  const html = rendre(
    h(design.PanneauPersonnes, {
      libelles,
      recherche: 'lé',
      surRecherche: () => {},
      lignes: [ligne],
      suite: '1 sur 2.',
    }),
  )
  assert.match(html, /role="note"[^>]*>1 sur 2\.</)
  assert.match(html, /<label[^>]*>Chercher une personne<\/label>/)
  assert.match(html, /<input[^>]*type="search"[^>]*value="lé"/)
  for (const t of Object.values(libelles.colonnes)) assert.match(html, new RegExp(`<th[^>]*>${t}</th>`))
  assert.match(html, />Léa<[\s\S]*>lea@exemple\.fr<[\s\S]*>12 345</)
  const vide = rendre(h(design.PanneauPersonnes, { libelles, recherche: 'x', surRecherche: () => {}, lignes: [] }))
  assert.match(vide, /role="status"[^>]*>Personne\.</)
  assert.doesNotMatch(vide, /<table/)
})

test('back-office : une ligne ouverte peut porter un nombre (plafond de Margo), étiqueté, avec son séparateur', () => {
  const html = rendre(
    h(design.PageAdministration, {
      titre: 'Administration',
      ligneInitiale: 'margo',
      rubriques: [
        {
          titre: 'L’instance',
          lignes: [
            {
              cle: 'margo',
              nom: 'Margo (IA)',
              resume: 'Modèle B',
              lignes: [
                {
                  libelle: 'Plafond de Margo',
                  nombre: { valeur: 5_000_000, min: 1000, separateur: ' ', surValider: () => {} },
                },
              ],
            },
          ],
        },
      ],
    }),
  )
  assert.match(
    html,
    /<input[^>]*aria-label="Plafond de Margo"[^>]*value="5 000 000"|<input[^>]*value="5 000 000"[^>]*aria-label="Plafond de Margo"/,
  )
})

test('back-office : une ligne ouverte peut porter un texte (document de bienvenue), étiqueté, à sa valeur', () => {
  const html = rendre(
    h(design.PageAdministration, {
      titre: 'Administration',
      ligneInitiale: 'bienvenue',
      rubriques: [
        {
          titre: 'L’instance',
          lignes: [
            {
              cle: 'bienvenue',
              nom: 'Document de bienvenue',
              resume: 'Bienvenue',
              lignes: [{ libelle: 'Adresse du modèle', texte: { valeur: 'https://x/#abc', surValider: () => {} } }],
            },
          ],
        },
      ],
    }),
  )
  assert.match(
    html,
    /<input[^>]*aria-label="Adresse du modèle"[^>]*value="https:\/\/x\/#abc"|<input[^>]*value="https:\/\/x\/#abc"[^>]*aria-label="Adresse du modèle"/,
  )
})

test('écran de connexion : les pages légales en bas, ouvertes à part (02/12/2026)', () => {
  const html = rendre(
    h(design.EcranCourriel, {
      titre: 'Connexion',
      explication: 'x',
      libelleCourriel: 'Adresse',
      libelleBouton: 'Recevoir un lien',
      surEnvoyer: () => {},
      liens: [
        { cle: 'mentions', libelle: 'Mentions légales', adresse: 'https://x/m.html' },
        { cle: 'confidentialite', libelle: 'Confidentialité', adresse: 'https://x/c.html' },
      ],
    }),
  )
  assert.match(html, /<nav[\s\S]*href="https:\/\/x\/m\.html"[^>]*>Mentions légales<[\s\S]*>Confidentialité</)
  assert.match(html, /target="_blank"/)
  const sans = rendre(
    h(design.EcranCourriel, {
      titre: 'C',
      explication: 'x',
      libelleCourriel: 'A',
      libelleBouton: 'B',
      surEnvoyer: () => {},
    }),
  )
  assert.doesNotMatch(sans, /<nav/)
})
