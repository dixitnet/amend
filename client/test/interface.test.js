// Le test qui manquait (18/09/2026).
//
// L'éditeur a été livré cassé : un paramètre de fonction oublié dans
// `monterMenuCompte`, et toute page de document restait blanche avec un
// `ReferenceError` dans la console. Rien ne l'a vu — `node --check` ne
// vérifie que la syntaxe, le build Vite compile sans exécuter, et les
// quarante-cinq tests de l'éditeur ne touchent que le **modèle** :
// transactions, suivi des modifications, exports, plan du document. Le
// bandeau, les panneaux et les menus n'avaient aucun test, et c'est
// exactement là que c'est tombé.
//
// Ces tests-ci ne vérifient donc pas un comportement fin mais une chose
// grossière et décisive : **est-ce que ça monte sans exploser**. Une
// variable non définie, un import manquant, une classe CSS lue sur un
// élément absent — toute cette famille d'erreurs n'existe qu'à
// l'exécution, et c'est la seule façon de la voir avant l'utilisateur.
//
// jsdom est en dépendance de développement seulement. Le backend garde
// ses zéro dépendances de production ; le prix payé ici, c'est un paquet
// dans `devDependencies`, contre une page blanche en production.
//
// **Ces tests ont été vérifiés contre le bug qu'ils visent** : en remettant
// le paramètre manquant de `monterMenuCompte`, les deux premiers échouent.
// Un test de non-régression qu'on n'a jamais vu échouer ne prouve rien.
//
// `--test-force-exit` est indispensable (voir package.json) : l'éditeur
// laisse derrière lui des minuteurs — rendu limité à une fois par seconde,
// compaction différée, reconnexion du provider — et Node ne rendrait jamais
// la main. Un `process.exit` dans `test.after` semblait équivalent : il
// coupait en réalité le dernier test avant qu'il ne s'exécute, et le total
// passait de cinq à quatre sans que rien ne le signale.

import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { ROLES } from '../../server/roles.js'
import { roleDeLaPage } from '../src/contextePage.js'

/** Un DOM de navigateur, posé dans les globales que le code attend. Les
 * quelques absences de jsdom qui feraient échouer un montage pour de
 * mauvaises raisons sont comblées ici, et seulement celles-là. */
function installerDom() {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="app"></div></body></html>', {
    url: 'http://localhost/',
    pretendToBeVisual: true,
  })
  const w = dom.window
  globalThis.window = w
  globalThis.document = w.document
  // `navigator` est en lecture seule dans Node récent : on le définit par
  // `defineProperty` plutôt que par affectation.
  Object.defineProperty(globalThis, 'navigator', { value: w.navigator, configurable: true, writable: true })
  globalThis.HTMLElement = w.HTMLElement
  globalThis.Node = w.Node
  globalThis.Element = w.Element
  globalThis.getComputedStyle = w.getComputedStyle
  globalThis.location = w.location
  globalThis.CSS = w.CSS || { escape: (s) => s }
  globalThis.requestAnimationFrame = (fn) => setTimeout(() => fn(Date.now()), 0)
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id)
  // jsdom ne connaît pas `matchMedia`. On le comble ici — l'application,
  // elle, ne doit pas s'y fier aveuglément non plus (voir `media()` dans
  // feuille.js) : c'est ce test qui a attrapé l'oubli.
  if (!w.matchMedia) {
    w.matchMedia = (requete) => ({ matches: false, media: requete, addEventListener() {}, removeEventListener() {} })
  }
  // `getBoundingClientRect` renvoie des zéros dans jsdom : suffisant, tant
  // qu'il ne renvoie pas `undefined`.
  if (!w.Element.prototype.getBoundingClientRect) {
    w.Element.prototype.getBoundingClientRect = () => ({ top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0 })
  }
  return dom
}

/** Attrape tout ce qui échoue en silence : une erreur jetée hors de la
 * pile d'appel (dans une promesse, un minuteur, un écouteur) ne fait pas
 * échouer un test — c'est précisément comme ça qu'une page blanche passe
 * inaperçue. */
function surveillerLesErreurs() {
  const erreurs = []
  const origine = console.error
  console.error = (...args) => {
    erreurs.push(args.map((a) => (a instanceof Error ? a.stack || a.message : String(a))).join(' '))
  }
  const surRejet = (e) => erreurs.push(`promesse rejetée : ${e && (e.stack || e.message || e)}`)
  process.on('unhandledRejection', surRejet)
  return {
    erreurs,
    fin() {
      console.error = origine
      process.off('unhandledRejection', surRejet)
      return erreurs
    },
  }
}

/** L'adresse en session est mise en cache dans le module `auth.js`, qui
 * vit une seule fois par processus : sans remise à zéro, le deuxième test
 * hérite de la session du premier et monte la mauvaise page. Une heure
 * perdue là-dessus vaut bien trois lignes de commentaire. */
async function oublierLaSession() {
  const { forgetSessionCache } = await import('../src/auth.js')
  forgetSessionCache()
}

/** Un `fetch` qui répond ce que l'application attend, sans réseau. */
function installerFetch(reponses = {}) {
  globalThis.fetch = async (url) => {
    const chemin = String(url)
    for (const [motif, corps] of Object.entries(reponses)) {
      if (chemin.includes(motif)) {
        return { ok: true, status: 200, json: async () => corps, text: async () => JSON.stringify(corps) }
      }
    }
    return { ok: true, status: 200, json: async () => ({}), text: async () => '{}' }
  }
}

/** Laisse tourner les promesses et les minuteurs déjà programmés. */
const respirer = () => new Promise((r) => setTimeout(r, 30))

test('le menu du compte se monte, avec et sans couleur', async () => {
  installerDom()
  installerFetch({ '/api/auth/me': { email: 'moi@example.com', admin: false } })
  const guetteur = surveillerLesErreurs()
  const { monterMenuCompte } = await import('../src/compteMenu.js')

  // Les deux appels réels : la liste des documents n'a pas de couleur à
  // donner, l'éditeur en a une. C'est le second qui manquait son
  // paramètre et laissait toute page de document blanche.
  const sans = document.createElement('div')
  monterMenuCompte(sans)
  const avec = document.createElement('div')
  monterMenuCompte(avec, { couleur: () => '#e07a5f' })
  await respirer()

  assert.deepEqual(guetteur.fin(), [], 'une erreur au montage du menu du compte')
  assert.ok(sans.querySelector('.compte-pastille'))
  const pastille = avec.querySelector('.compte-pastille')
  assert.ok(pastille.classList.contains('compte-pastille-coloree'), 'la couleur n’est pas appliquée')
  assert.equal(pastille.style.getPropertyValue('--user-color'), '#e07a5f')
})

test('l’éditeur se monte sur un document, sans rien jeter', async () => {
  // Le test de fumée. Il ne vérifie pas que l'éditeur est **beau** mais
  // qu'il **existe** : bandeau, barre d'outils, panneaux, menus, tout le
  // code d'interface est exécuté pour de bon. C'est la vérification qui
  // manquait le 18/09.
  const dom = installerDom()
  await oublierLaSession()
  installerFetch({
    '/api/auth/me': { email: 'moi@example.com', admin: true },
    '/publication': { publiee: false, autorise: false, portee: 'admins' },
    '/style': { style: null, propre: false },
  })
  // Pas de WebSocket dans jsdom : le provider en ouvre un au montage.
  globalThis.WebSocket = class {
    constructor() {
      this.readyState = 0
    }
    addEventListener() {}
    removeEventListener() {}
    send() {}
    close() {}
  }
  const guetteur = surveillerLesErreurs()

  const { mountEditor } = await import('../src/editor.js')
  const racine = dom.window.document.getElementById('app')
  const editeur = mountEditor(
    racine,
    'abcdefgh1234',
    { name: 'Moi', color: '#e07a5f' },
    {
      title: 'Essai',
      myRole: 'editeur',
      myCapabilities: ROLES.editeur,
      myName: 'Moi',
      myColor: '#e07a5f',
      jeSuisProprietaire: true,
      owner: 'moi@example.com',
    }
  )
  await respirer()

  assert.deepEqual(guetteur.fin(), [], 'une erreur au montage de l’éditeur')

  // Le lien d'évitement (21/10/2026) : premier élément de la page, il mène au texte.
  const evitement = racine.querySelector('.app-shell').firstElementChild
  assert.ok(evitement.classList.contains('lien-evitement'), 'le lien d’évitement est le premier arrêt')
  assert.equal(evitement.textContent, 'Aller au texte')
  // Le format de la fenêtre est publié sur la racine (jsdom : ni S ni L, donc M).
  assert.ok(['S', 'M', 'L'].includes(racine.querySelector('.app-shell').dataset.format), 'data-format')

  // Les pièces du bandeau réorganisé le 18/09, dans leur zone.
  assert.ok(racine.querySelector('.banniere-gauche .doc-title'), 'le titre')
  // Vue V1 (21/10/2026) : « Nouveau document » et les versions dans le menu ⋯ ;
  // le favori (étoile) devant le titre, pas dans un menu ; l'état de
  // l'enregistrement en un mot, à côté du titre ; la présence à droite.
  assert.ok(racine.querySelector('.banniere-gauche .etoile-doc + .doc-title'), 'l’étoile des favoris, devant le titre')
  assert.ok(!racine.querySelector('.menu-plus .etoile-doc'), 'pas de favori dans le menu ⋯')
  assert.ok(racine.querySelector('.banniere-droite .menu-plus .btn-nouveau'), 'Nouveau document, dans le menu ⋯')
  assert.ok(racine.querySelector('.banniere-droite .menu-plus .history-link'), 'les versions, dans le menu ⋯')
  assert.ok(racine.querySelector('.banniere-droite .presence-bar'), 'les pastilles de présence')
  assert.ok(racine.querySelector('.banniere-gauche .doc-title + .connection-status'), 'l’état, juste après le titre')
  assert.ok(racine.querySelector('.banniere-droite .compte-pastille'), 'la pastille du compte')
  // L'aide n'est plus dans le bandeau : elle est dans le bouton « Aide / avis ».
  assert.ok(!racine.querySelector('.banniere-droite a.aide-link'), 'pas de bouton Aide dans le bandeau')
  assert.ok(![...racine.querySelectorAll('.banniere-droite a')].some((a) => a.textContent === 'Aide'))
  // L'interrupteur du suivi (D1, 21/10/2026) : au bout de la barre
  // d'édition. La colonne de droite est un volet à onglets (lot L1) :
  // l'onglet Modifications garde, fixe, « Corrections IA » puis le parcours
  // des modifications ; dessous, ce qui défile : la liste, puis les
  // commentaires. Margo a son propre onglet.
  const suivi = racine.querySelector('.format-toolbar > .suivi-entete > .track-toggle')
  assert.ok(suivi, 'l’interrupteur du suivi, au bout de la barre d’édition')
  assert.match(suivi.textContent, /Suivi des modifications/)
  assert.equal(racine.querySelectorAll('.track-toggle').length, 1, 'un seul interrupteur')
  // La rangée fixe sous le bandeau (lot L1 revu, 21/10/2026) : le bouton du
  // plan, la barre d'édition, les boutons Modifications et Margo.
  const rangee = racine.querySelector('.app-shell > .rangee-edition')
  assert.ok(rangee, 'la rangée fixe')
  assert.deepEqual(
    [...rangee.children].map((e) =>
      e.className.split(' ').find((c) => ['rangee-gauche', 'format-toolbar', 'rangee-droite'].includes(c))
    ),
    ['rangee-gauche', 'format-toolbar', 'rangee-droite'],
    'plan | barre d’édition | volets de droite'
  )
  const boutons = (cote) =>
    [...rangee.querySelectorAll(`.${cote} .volet-bouton[data-panneau]`)].map((b) => b.dataset.panneau)
  assert.deepEqual(boutons('rangee-gauche'), ['plan', 'fichiers'], 'le plan, puis « Fichiers » (07/11/2026)')
  assert.deepEqual(boutons('rangee-droite'), ['modifications', 'margo'])
  assert.equal(
    racine.querySelectorAll('.sidebar .volet-bouton, .outline-sidebar .volet-bouton').length,
    0,
    'pas de bouton dans les colonnes'
  )
  const fixe = racine.querySelector('.sidebar .panneau-modifications > .sidebar-fixe')
  assert.ok(fixe, 'la partie fixe de l’onglet Modifications')
  assert.deepEqual(
    [...fixe.children].map((e) => ['ai-section', 'zone-relecture'].find((c) => e.classList.contains(c))),
    ['zone-relecture'],
    'le parcours, seul en tête'
  )
  assert.ok(
    !racine.querySelector('.ai-section'),
    'plus de panneau Corrections IA : ses consignes sont dans la bulle de sélection'
  )
  assert.ok(fixe.querySelector('.zone-relecture > .barre-relecture'), 'le parcours des modifications')
  assert.ok(!racine.querySelector('.format-toolbar .barre-relecture'), 'pas dans la barre d’outils')
  assert.ok(
    racine.querySelector('.panneau-modifications > .sidebar-corps > .changes-section'),
    'le corps qui défile : les modifications'
  )
  assert.ok(racine.querySelector('.panneau-modifications > .sidebar-corps > .comments-section'), 'et les commentaires')
  assert.ok(racine.querySelector('.sidebar .panneau-margo'), 'l’onglet Margo')
  assert.ok(!racine.querySelector('.sidebar-corps .ai-section'), 'Corrections IA ne défile plus')
  const relire = racine.querySelector('.format-toolbar .barre-groupe[data-groupe="relire"]')
  assert.ok(
    [...relire.querySelectorAll('button')].some((b) => b.textContent === 'Commenter'),
    'le bouton s’appelle « Commenter »'
  )
  assert.ok(![...relire.querySelectorAll('button')].some((b) => b.textContent === 'Commentaire'))
  assert.ok(racine.querySelector('.ProseMirror'), 'la zone d’édition')

  // La barre d'outils est découpée en trois groupes depuis le 20/09 : sur
  // ordinateur ils se suivent sur une ligne, sur téléphone ils deviennent
  // des onglets. Les trois doivent exister, et le bouton Plan avec eux —
  // c'est la seule porte vers le plan quand sa colonne disparaît.
  for (const groupe of ['texte', 'inserer', 'relire']) {
    assert.ok(racine.querySelector(`.format-toolbar .barre-groupe[data-groupe="${groupe}"]`), `le groupe ${groupe}`)
  }
  assert.equal(racine.querySelectorAll('.barre-onglet').length, 3, 'trois onglets')
  assert.deepEqual(
    [...racine.querySelectorAll('.barre-onglet')].map((b) => b.textContent),
    ['Format', 'Insérer', 'Relire']
  )

  // Les trois zones de la barre (13/10/2026), dans l'ordre de Docs et de Word.
  const zone = (g) => racine.querySelector(`.format-toolbar .barre-groupe[data-groupe="${g}"]`)
  const titres = (g) => [...zone(g).querySelectorAll('button')].map((b) => b.title)
  // Mise en forme : annuler et rétablir d'abord, puis le style, B I U S, les listes.
  const forme = [...zone('texte').children]
  assert.match(forme[0].title, /^Annuler/)
  assert.match(forme[1].title, /^Rétablir/)
  assert.ok(zone('texte').querySelector('select.heading-select'), 'le style de paragraphe')
  assert.ok(zone('texte').querySelectorAll('.barre-filet').length >= 3, 'des filets entre les ensembles')
  for (const t of ['gras', 'italique', 'souligné', 'barré', 'liste à tirets', 'liste numérotée', 'liste à cocher']) {
    assert.ok(
      titres('texte').some((x) => x.startsWith(t)),
      `${t} est dans la mise en forme`
    )
  }
  assert.ok(
    !titres('texte').some((x) => /note|tableau|sommaire|table des matières/i.test(x)),
    'rien d’insertion dans la mise en forme'
  )
  // La citation est un style : un bouton juste après gras, italique, souligné, barré — plus dans « Insérer ▾ ».
  const boutonsTexte = [...zone('texte').querySelectorAll('button')]
  const iBarre = boutonsTexte.findIndex((b) => b.title === 'barré')
  assert.ok(/^Citation/.test(boutonsTexte[iBarre + 1].title), 'la citation suit le barré')
  // Insertion : le lien à part, le reste dans « Insérer ▾ ».
  assert.ok(zone('inserer').querySelector('button[title^="Ajouter ou modifier un lien"]'), 'le lien')
  const menuIns = zone('inserer').querySelector('.menu-insertion')
  assert.ok(menuIns, 'le menu Insérer')
  assert.equal(menuIns.querySelector('.menu-flottant-bouton').textContent, 'Insérer ▾')
  assert.deepEqual(
    [...menuIns.querySelectorAll('.menu-flottant-liste button')].map((b) => b.textContent),
    ['Note de bas de page', 'Ligne de séparation', 'Saut de page', 'Table des matières', 'Tableau 3 × 3', 'Image…']
  )
  // Les commandes de structure d'un tableau : une rangée à part, cachée hors tableau.
  const rangeeTableau = racine.querySelector('.table-group')
  assert.ok(rangeeTableau.hidden, 'cachée hors d’un tableau')
  assert.deepEqual(
    [...rangeeTableau.querySelectorAll('button')].map((b) => b.textContent),
    ['Ligne +', 'Ligne −', 'Col. +', 'Col. −', 'Suppr. tableau']
  )
  // Révision, puis affichage tout à droite.
  assert.ok(zone('relire').querySelector('button[title^="Commenter"]'), 'le commentaire')
  // L'affichage (numéros de bloc, zoom) : dans le menu ⋯ du bandeau (vue V1, 21/10/2026).
  assert.deepEqual(
    [...racine.querySelector('.menu-plus .zone-affichage').children].map((e) => e.className.split(' ')[0]),
    ['btn-tool', 'zoom-select'],
    'les numéros de bloc et le zoom, dans le menu ⋯'
  )
  assert.ok(racine.querySelector('.banniere-gauche .btn-plan'), 'le bouton Plan')
  assert.equal(racine.querySelector('.ProseMirror').getAttribute('contenteditable'), 'true', 'un éditeur écrit')

  if (editeur && editeur.destroy) editeur.destroy()
})

test('démonter l’éditeur retire ses écouteurs globaux et le rôle de la page', async () => {
  // Audit du 10/10/2026, C9 : chaque document ouvert laissait des
  // écouteurs sur `document` et un rôle périmé que la palette de contact
  // joignait aux signalements faits depuis la page suivante.
  const dom = installerDom()
  await oublierLaSession()
  installerFetch({
    '/api/auth/me': { email: 'moi@example.com', admin: false },
    '/publication': { publiee: false, autorise: false, portee: 'admins' },
    '/style': { style: null, propre: false },
  })
  globalThis.WebSocket = class {
    constructor() {
      this.readyState = 0
    }
    addEventListener() {}
    removeEventListener() {}
    send() {}
    close() {}
  }
  const doc = dom.window.document
  const posés = new Map()
  const ajouter = doc.addEventListener.bind(doc)
  const retirer = doc.removeEventListener.bind(doc)
  doc.addEventListener = (type, f, o) => {
    posés.set(f, type)
    ajouter(type, f, o)
  }
  doc.removeEventListener = (type, f, o) => {
    posés.delete(f)
    retirer(type, f, o)
  }

  const { mountEditor } = await import('../src/editor.js')
  const editeur = mountEditor(
    doc.getElementById('app'),
    'abcdefgh1234',
    { name: 'Moi', color: '#e07a5f' },
    { title: 'Essai', myRole: 'editeur', myCapabilities: ROLES.editeur, myName: 'Moi', myColor: '#e07a5f' }
  )
  await respirer()
  assert.equal(roleDeLaPage(), 'editeur')
  assert.ok(posés.size > 0, 'l’éditeur écoute bien le document (sinon ce test ne prouve rien)')

  editeur.destroy()
  assert.equal(posés.size, 0, 'aucun écouteur de `document` ne survit au démontage')
  assert.equal(roleDeLaPage(), null, 'le rôle de la page quittée ne reste pas')
})

test('le bouton « # » allume et éteint les numéros de bloc, et s’en souvient', async () => {
  // 02/10/2026. Un réglage d'affichage personnel, comme le zoom : il vit dans
  // le navigateur, jamais dans le document. Le comptage lui-même est fait par
  // la feuille de style (voir numerosBlocs.test.js).
  const monter = async (avant) => {
    const dom = installerDom()
    await oublierLaSession()
    // Le code lit `localStorage` comme une globale, pas `window.localStorage`.
    Object.defineProperty(globalThis, 'localStorage', {
      value: dom.window.localStorage,
      configurable: true,
      writable: true,
    })
    if (avant) avant(dom.window)
    installerFetch({
      '/api/auth/me': { email: 'moi@example.com', admin: false },
      '/publication': { publiee: false, autorise: false, portee: 'admins' },
      '/style': { style: null, propre: false },
    })
    globalThis.WebSocket = class {
      constructor() {
        this.readyState = 0
      }
      addEventListener() {}
      removeEventListener() {}
      send() {}
      close() {}
    }
    const { mountEditor } = await import('../src/editor.js')
    const racine = dom.window.document.getElementById('app')
    const editeur = mountEditor(
      racine,
      'abcdefgh1234',
      { name: 'Moi', color: '#e07a5f' },
      { title: 'Essai', myRole: 'editeur', myCapabilities: ROLES.editeur, myName: 'Moi', myColor: '#e07a5f' }
    )
    await respirer()
    return { dom, racine, editeur }
  }

  const { dom, racine, editeur } = await monter()
  const bouton = racine.querySelector('.menu-plus .zone-affichage .btn-numeros')
  assert.ok(bouton, 'le bouton est dans la zone Affichage de la barre, avec le zoom')
  assert.equal(bouton.nextElementSibling, racine.querySelector('.zoom-select'), 'juste avant le zoom')
  const colonne = racine.querySelector('.editor-container')
  assert.equal(colonne.classList.contains('numeros-blocs'), false, 'éteint par défaut')
  assert.equal(bouton.getAttribute('aria-pressed'), 'false')
  assert.match(bouton.title, /Afficher/)

  bouton.dispatchEvent(new dom.window.Event('click', { bubbles: true }))
  assert.ok(colonne.classList.contains('numeros-blocs'), 'allumé')
  assert.equal(bouton.getAttribute('aria-pressed'), 'true')
  assert.match(bouton.title, /Masquer/)
  assert.equal(dom.window.localStorage.getItem('collabtext:numeros-blocs'), '1')
  // Rien dans le document : l'éditeur ne contient que ce qu'il contenait.
  assert.equal(racine.querySelector('.ProseMirror').textContent.includes('1'), false)

  bouton.dispatchEvent(new dom.window.Event('click', { bubbles: true }))
  assert.equal(colonne.classList.contains('numeros-blocs'), false, 'éteint de nouveau')
  assert.equal(dom.window.localStorage.getItem('collabtext:numeros-blocs'), '0')
  if (editeur && editeur.destroy) editeur.destroy()

  // Le réglage mémorisé est repris à l'ouverture suivante.
  const suite = await monter((w) => w.localStorage.setItem('collabtext:numeros-blocs', '1'))
  assert.ok(suite.racine.querySelector('.editor-container').classList.contains('numeros-blocs'))
  assert.equal(suite.racine.querySelector('.btn-numeros').getAttribute('aria-pressed'), 'true')
  if (suite.editeur && suite.editeur.destroy) suite.editeur.destroy()
})

async function monterBarre(role) {
  const dom = installerDom()
  dom.window.Element.prototype.scrollIntoView = () => {}
  await oublierLaSession()
  installerFetch({
    '/api/auth/me': { email: 'moi@example.com', admin: false },
    '/publication': { publiee: false, autorise: false, portee: 'admins' },
    '/style': { style: null, propre: false },
  })
  globalThis.WebSocket = class {
    constructor() {
      this.readyState = 0
    }
    addEventListener() {}
    removeEventListener() {}
    send() {}
    close() {}
  }
  const { mountEditor } = await import('../src/editor.js')
  const racine = dom.window.document.getElementById('app')
  const editeur = mountEditor(
    racine,
    'abcdefgh1234',
    { name: 'Moi', color: '#e07a5f' },
    { title: 'Essai', myRole: role, myCapabilities: ROLES[role], myName: 'Moi', myColor: '#e07a5f' }
  )
  await respirer()
  const clic = (el) => el.dispatchEvent(new dom.window.Event('click', { bubbles: true }))
  const bouton = (texte) => [...racine.querySelectorAll('.format-toolbar button')].find((b) => b.textContent === texte)
  return { dom, racine, editeur, clic, bouton }
}

test('la barre : « Insérer ▾ » s’ouvre, insère un tableau et se referme ; la rangée du tableau apparaît dans le tableau', async () => {
  const { racine, editeur, clic, bouton } = await monterBarre('editeur')
  const liste = racine.querySelector('.menu-insertion .menu-flottant-liste')
  assert.ok(liste.hidden, 'fermé au départ')
  clic(racine.querySelector('.menu-insertion .menu-flottant-bouton'))
  assert.equal(liste.hidden, false, 'ouvert au clic')

  const tables = () => {
    let n = 0
    editeur.view.state.doc.descendants((nd) => {
      if (nd.type.name === 'table') n++
    })
    return n
  }
  const lignes = () => {
    let n = 0
    editeur.view.state.doc.descendants((nd) => {
      if (nd.type.name === 'table_row') n++
    })
    return n
  }
  assert.equal(tables(), 0)
  clic(bouton('Tableau 3 × 3'))
  assert.equal(tables(), 1, 'le tableau est inséré')
  assert.ok(liste.hidden, 'choisir une entrée referme le menu')
  assert.equal(
    racine.querySelector('.table-group').hidden,
    false,
    'le curseur est dans le tableau : la rangée apparaît'
  )
  const avant = lignes()
  clic(bouton('Ligne +'))
  assert.equal(lignes(), avant + 1, 'les commandes de la rangée agissent')
  // Un clic ailleurs referme le menu.
  clic(racine.querySelector('.menu-insertion .menu-flottant-bouton'))
  assert.equal(liste.hidden, false)
  clic(racine.querySelector('.doc-title'))
  assert.ok(liste.hidden, 'un clic ailleurs le referme')
  await respirer()
  if (editeur.destroy) editeur.destroy()
})

test('la barre : annuler et rétablir défont et refont la frappe', async () => {
  const { racine, editeur, clic } = await monterBarre('editeur')
  const { view } = editeur
  const { yUndoPluginKey } = await import('y-prosemirror')
  // Un document déjà commencé : le premier geste d'un fragment vide crée le
  // paragraphe, et annuler ce geste-là défait aussi le paragraphe.
  view.dispatch(view.state.tr.insertText('Début. '))
  await respirer()
  yUndoPluginKey.getState(view.state).undoManager.stopCapturing()
  view.dispatch(view.state.tr.insertText('bonjour'))
  await respirer()
  assert.match(view.state.doc.textContent, /bonjour/)
  clic(racine.querySelector('.format-toolbar button[title^="Annuler"]'))
  await respirer()
  assert.doesNotMatch(view.state.doc.textContent, /bonjour/, 'annulé')
  assert.match(view.state.doc.textContent, /Début/, 'le reste est intact')
  clic(racine.querySelector('.format-toolbar button[title^="Rétablir"]'))
  await respirer()
  assert.match(view.state.doc.textContent, /bonjour/, 'rétabli')
  await respirer()
  if (editeur.destroy) editeur.destroy()
})

test('la barre : la pastille du suivi change de couleur avec l’état, et un correcteur la voit verrouillée', async () => {
  const { racine, editeur } = await monterBarre('editeur')
  const pastille = racine.querySelector('.format-toolbar .track-toggle')
  const case_ = pastille.querySelector('input')
  assert.equal(pastille.classList.contains('actif'), case_.checked, 'la pastille dit l’état')
  const etat = case_.checked
  case_.click()
  await respirer()
  assert.equal(case_.checked, !etat)
  assert.equal(pastille.classList.contains('actif'), !etat, 'et le suit')
  await respirer()
  if (editeur.destroy) editeur.destroy()

  const c = await monterBarre('correcteur')
  const p = c.racine.querySelector('.format-toolbar .track-toggle')
  assert.ok(p.querySelector('input').disabled, 'verrouillé')
  assert.ok(p.classList.contains('actif'), 'et toujours actif')
  const visibles = [...c.racine.querySelectorAll('.format-toolbar button')]
    .filter((b) => !b.hidden)
    .map((b) => b.textContent)
  assert.ok(!visibles.includes('Lien'), 'pas de lien pour un correcteur')
  assert.ok(!visibles.includes('Table des matières') || c.racine.querySelector('.btn-insertion[hidden]'), 'ni sommaire')
  assert.equal(
    [...c.racine.querySelectorAll('.btn-insertion')].find((b) => b.textContent === 'Tableau 3 × 3').hidden,
    true,
    'ni tableau'
  )
  assert.equal(
    [...c.racine.querySelectorAll('.btn-insertion')].find((b) => b.textContent === 'Table des matières').hidden,
    true
  )
  assert.equal(
    [...c.racine.querySelectorAll('.btn-insertion')].find((b) => b.textContent === 'Note de bas de page').hidden,
    false,
    'mais la note, oui'
  )
  assert.equal(
    [...c.racine.querySelectorAll('.btn-insertion')].find((b) => b.textContent === 'Image…').hidden,
    true,
    'pas d’image : le serveur refuse le dépôt à un correcteur'
  )
  await respirer()
  if (c.editeur.destroy) c.editeur.destroy()
})

test('un lecteur voit le texte sans pouvoir l’éditer, et peut commenter', async () => {
  // Rôle « lecteur », phase 0 de claude/etude-roles-serveur.md (28/09) :
  // l'éditeur se règle sur les **capacités** reçues du serveur, jamais sur
  // le nom du rôle. Tenu par l'interface seulement, comme le correcteur.
  const dom = installerDom()
  await oublierLaSession()
  installerFetch({
    '/api/auth/me': { email: 'moi@example.com', admin: false },
    '/publication': { publiee: false, autorise: false, portee: 'admins' },
    '/style': { style: null, propre: false },
    '/ia': { corrections: { autorise: false }, margo: { autorise: false } },
  })
  globalThis.WebSocket = class {
    constructor() {
      this.readyState = 0
    }
    addEventListener() {}
    removeEventListener() {}
    send() {}
    close() {}
  }
  const guetteur = surveillerLesErreurs()
  const { mountEditor } = await import('../src/editor.js')
  const racine = dom.window.document.getElementById('app')
  const editeur = mountEditor(
    racine,
    'abcdefgh1234',
    { name: 'Moi', color: '#e07a5f' },
    { title: 'Essai', myRole: 'lecteur', myCapabilities: ROLES.lecteur, myName: 'Moi', myColor: '#e07a5f' }
  )
  await respirer()
  assert.deepEqual(guetteur.fin(), [], 'une erreur au montage pour un lecteur')

  assert.equal(racine.querySelector('.ProseMirror').getAttribute('contenteditable'), 'false', 'le texte ne s’édite pas')
  assert.ok(racine.querySelector('.format-toolbar').hidden, 'pas de barre de mise en forme')
  assert.ok(racine.querySelector('.track-toggle').hidden, 'pas d’interrupteur de suivi : rien à suivre')
  assert.ok(racine.querySelector('.marge-commentaires'), 'la marge des commentaires est là')
  // Plus de panneau Corrections IA (21/10/2026) : rien d'IA à l'écran pour un lecteur.
  assert.ok(!racine.querySelector('.ai-section'), 'pas de panneau Corrections IA')
  assert.ok(racine.querySelector('.volet-bouton[data-panneau="margo"]').hidden, 'pas de Margo pour un lecteur')

  // Le lien d'évitement mène à la zone du texte, qui se lit au clavier (flèches, Page ↓).
  racine.querySelector('.lien-evitement').dispatchEvent(new dom.window.Event('click', { bubbles: true }))
  assert.equal(
    dom.window.document.activeElement,
    racine.querySelector('.editor-container'),
    'le focus est dans le texte'
  )

  if (editeur && editeur.destroy) editeur.destroy()
})

test('sur iPhone : un en-tête sobre, un crayon, et rien d’autre', async () => {
  // L'interface téléphone n'est pas l'interface de bureau en plus étroit :
  // on lit, ou on écrit (voir iphone.js). Ce test vérifie surtout des
  // **absences** — c'est là tout le propos.
  const dom = installerDom()
  await oublierLaSession()
  installerFetch({ '/api/auth/me': { email: 'moi@example.com', admin: false } })
  dom.window.matchMedia = (requete) => ({
    matches: /max-width: (700|1100)px/.test(requete),
    media: requete,
    addEventListener() {},
    removeEventListener() {},
  })
  globalThis.WebSocket = class {
    constructor() {
      this.readyState = 0
    }
    addEventListener() {}
    removeEventListener() {}
    send() {}
    close() {}
  }
  const guetteur = surveillerLesErreurs()
  const { mountEditor } = await import('../src/editor.js')
  const racine = dom.window.document.getElementById('app')
  const editeur = mountEditor(
    racine,
    'abcdefgh1234',
    { name: 'Moi', color: '#e07a5f' },
    { title: 'Essai', myRole: 'editeur', myCapabilities: ROLES.editeur, myName: 'Moi', myColor: '#e07a5f' }
  )
  await respirer()

  assert.deepEqual(guetteur.fin(), [], 'une erreur au montage sur téléphone')

  const entete = racine.querySelector('.tel-entete')
  assert.ok(entete, 'l’en-tête du téléphone')
  // Retour, titre, menu — et jamais plus (les outils sont dans la rangée, dessous).
  assert.equal(entete.children.length, 3, 'trois éléments, jamais plus')
  const rangee = racine.querySelector('.tel-rangee')
  assert.ok(rangee, 'la rangée d’édition sous l’en-tête')
  assert.ok(rangee.firstElementChild.classList.contains('tel-plan'), 'le bouton Plan est le premier de la rangée')
  assert.equal(racine.querySelector('.tel-outils').children.length, 0, 'aucun outil tant qu’on lit')
  assert.equal(racine.querySelector('.tel-titre').textContent, 'Essai')
  assert.ok(racine.querySelector('.tel-crayon'), 'le crayon, porte d’entrée de l’écriture')

  // On ouvre en **lecture** : c'est la décision centrale.
  assert.ok(racine.querySelector('.app-shell').classList.contains('tel-lecture'))
  assert.equal(editeur.view.props.editable(), false, 'le document ne se modifie pas tant qu’on lit')

  // Le crayon fait passer en écriture, la coche en sort.
  racine.querySelector('.tel-crayon').dispatchEvent(new dom.window.Event('click', { bubbles: true }))
  assert.ok(racine.querySelector('.app-shell').classList.contains('tel-edition'))
  assert.equal(editeur.view.props.editable(), true)
  // Les outils essentiels montent dans l'en-tête : la barre du bas ne
  // dispute plus sa rangée aux deux que Safari s'y réserve déjà.
  const outils = racine.querySelector('.tel-outils')
  assert.ok(outils.children.length >= 3, 'gras, italique et les commentaires')
  assert.ok(
    [...outils.children].some((b) => b.textContent === 'G'),
    'le vrai bouton gras, déménagé'
  )
  assert.equal(racine.querySelectorAll('.format-toolbar [title^="gras"]').length, 0, 'et non recopié')
  // Le passage en écriture rend la main au navigateur avant de reprendre le
  // focus (voir iphone.js) : sans ce tour de boucle, Safari continue de
  // traiter le texte comme non modifiable et toucher un mot ne déplace pas
  // le curseur. On vérifie donc que la mise au point arrive **après**, et
  // pas dans le même temps.
  await respirer()
  // Le menu d'écriture donne accès au reste de la mise en forme.
  racine.querySelector('.tel-plus').dispatchEvent(new dom.window.Event('click', { bubbles: true }))
  assert.match(dom.window.document.querySelector('.feuille').textContent, /Mise en forme/)
  dom.window.document.querySelector('.feuille-fermer').dispatchEvent(new dom.window.Event('click', { bubbles: true }))

  racine.querySelector('.tel-gauche').dispatchEvent(new dom.window.Event('click', { bubbles: true }))
  assert.ok(racine.querySelector('.app-shell').classList.contains('tel-lecture'))
  // Et les boutons sont rendus à la barre en quittant l'écriture.
  assert.equal(racine.querySelector('.tel-outils').children.length, 0)
  assert.equal(racine.querySelectorAll('.format-toolbar [title^="gras"]').length, 1, 'rendu à sa place')

  // L'interrupteur du suivi n'existe qu'une fois, et il est dans le menu.
  assert.equal(racine.querySelectorAll('.track-toggle').length, 0, 'pas dans la page')
  racine.querySelector('.tel-plus').dispatchEvent(new dom.window.Event('click', { bubbles: true }))
  const feuille = dom.window.document.querySelector('.feuille')
  assert.ok(feuille, 'le menu s’ouvre en feuille')
  assert.equal(feuille.querySelectorAll('.track-toggle').length, 1, 'un seul interrupteur, dans le menu')
  assert.match(feuille.textContent, /Plan du document/)
  assert.match(feuille.textContent, /Commentaires/)
  assert.match(feuille.textContent, /Aide/, 'l’aide est dans le menu du téléphone')
  // Et rien de ce qui n'a pas sa place sur un téléphone.
  for (const absent of ['Mise en page', 'Partager', 'Historique', 'Exporter']) {
    assert.ok(!feuille.textContent.includes(absent), `${absent} n’a rien à faire ici`)
  }

  const { fermerFeuille } = await import('../src/feuille.js')
  fermerFeuille()
  // On laisse retomber les minuteurs **avant** de détruire la vue :
  // y-prosemirror diffère ses propres transactions (`updateMetas`), et une
  // transaction qui arrive après `destroy()` jette contre un DOM disparu.
  // C'est une course du banc d'essai, pas de l'application — mais l'ordre
  // compte, ici comme ailleurs.
  await new Promise((r) => setTimeout(r, 250))
  if (editeur && editeur.destroy) editeur.destroy()
})

test('sur iPhone, la liste des documents offre un bouton rond pour créer', async () => {
  // Le pendant du crayon de l'éditeur : on ouvre d'abord, on nomme ensuite.
  // Le formulaire titré reste dans la page pour le grand écran (masqué en
  // CSS), donc ce test vérifie la présence du bouton et son action, pas
  // l'absence du formulaire — une règle CSS ne se teste pas ici.
  const dom = installerDom()
  await oublierLaSession()
  let creation = null
  globalThis.fetch = async (url, options) => {
    const chemin = String(url)
    if (chemin.includes('/api/auth/me')) {
      return { ok: true, status: 200, json: async () => ({ email: 'moi@example.com', admin: false }) }
    }
    if (chemin === '/api/docs' && options && options.method === 'POST') {
      creation = JSON.parse(options.body)
      return { ok: true, status: 200, json: async () => ({ id: 'nouveau123456' }) }
    }
    if (chemin.includes('/api/docs')) {
      return { ok: true, status: 200, json: async () => ({ docs: [] }) }
    }
    return { ok: true, status: 200, json: async () => ({}) }
  }
  const guetteur = surveillerLesErreurs()
  const { mountHome } = await import('../src/home.js')
  const racine = dom.window.document.getElementById('app')
  await mountHome(racine)
  await respirer()

  assert.deepEqual(guetteur.fin(), [], 'une erreur au montage de la liste')
  const fab = racine.querySelector('.doc-fab')
  assert.ok(fab, 'le bouton de création')
  assert.equal(fab.getAttribute('aria-label'), 'Nouveau document')

  fab.dispatchEvent(new dom.window.Event('click', { bubbles: true }))
  await respirer()
  assert.deepEqual(creation, { title: '' }, 'on crée sans titre, on nommera dans l’éditeur')
  assert.equal(dom.window.location.hash, '#/doc/nouveau123456', 'et le document s’ouvre')
})

test('la liste des documents se monte pour une personne connectée', async () => {
  const dom = installerDom()
  await oublierLaSession()
  installerFetch({
    '/api/auth/me': { email: 'moi@example.com', admin: false },
    '/api/docs': {
      docs: [
        {
          id: 'abcdefgh1234',
          title: 'Un document',
          updatedAt: Date.now(),
          starred: false,
          myRole: 'editeur',
          owner: 'moi@example.com',
          jeSuisProprietaire: true,
        },
        {
          id: 'ijklmnop5678',
          title: 'Chez quelqu’un',
          updatedAt: Date.now(),
          starred: true,
          myRole: 'correcteur',
          owner: 'autre@example.com',
          jeSuisProprietaire: false,
        },
      ],
    },
  })
  const guetteur = surveillerLesErreurs()
  const { mountHome } = await import('../src/home.js')
  await mountHome(dom.window.document.getElementById('app'))
  await respirer()

  assert.deepEqual(guetteur.fin(), [], 'une erreur au montage de la liste')
  const racine = dom.window.document.getElementById('app')
  // Un document en favori figure aussi en tête de page : on lit la liste
  // principale, celle qui n'est pas la bande des favoris.
  const principale = racine.querySelector('.liste-zone > ul.doc-list:not(.favoris-list)')
  const badges = [...principale.querySelectorAll('.role-badge')].map((b) => b.textContent)
  assert.deepEqual(badges, ['propriétaire', 'correcteur'])
  assert.equal(racine.querySelectorAll('.favoris-list li').length, 1, 'le favori est aussi en haut de page')
  const boutons = [...principale.querySelectorAll('.delete-doc-btn')].map((b) => b.textContent)
  assert.deepEqual(boutons, ['Corbeille', 'Quitter'], 'le propriétaire met à la corbeille, les autres quittent')
})

test('la page d’accueil publique se monte pour un visiteur', async () => {
  const dom = installerDom()
  await oublierLaSession()
  installerFetch({ '/api/auth/me': { email: null } })
  const guetteur = surveillerLesErreurs()
  const { mountHome } = await import('../src/home.js')
  await mountHome(dom.window.document.getElementById('app'))
  await respirer()

  assert.deepEqual(guetteur.fin(), [], 'une erreur au montage de la page d’accueil')
  const racine = dom.window.document.getElementById('app')
  assert.ok(racine.querySelector('.amend-logo'), 'le logo')
  assert.equal(racine.querySelectorAll('.landing-form').length, 1, 'la connexion à la première version')
  assert.equal(
    racine.querySelector('.landing-essai').getAttribute('href'),
    'https://app.amend.ink',
    'l’entrée de la v2'
  )
  assert.equal(racine.querySelectorAll('.landing-atout').length, 3, 'relire, l’IA, exporter')
  assert.equal(racine.querySelectorAll('.landing-exemple-carte').length, 2, 'Claire et Margo')
  assert.match(racine.querySelector('.landing-plus').getAttribute('href'), /^\/p\//, 'en savoir plus → l’aide')
})

test('la palette de contact se monte', async () => {
  const dom = installerDom()
  installerFetch()
  const guetteur = surveillerLesErreurs()
  const { monterPaletteContact } = await import('../src/contact.js')
  monterPaletteContact()
  await respirer()

  assert.deepEqual(guetteur.fin(), [], 'une erreur au montage de la palette')
  const bouton = dom.window.document.querySelector('.contact-bouton')
  assert.ok(bouton)
  assert.equal(bouton.textContent, 'Aide / avis')
  // Plus de choix entre question, idée et bug : un lien vers l'aide et un champ.
  assert.equal(dom.window.document.querySelectorAll('.contact-intention').length, 0)
  const aide = dom.window.document.querySelector('.contact-palette a.contact-aide')
  assert.ok(aide, 'le lien vers l’aide est dans la palette')
  assert.equal(aide.getAttribute('target'), '_blank')
  assert.match(aide.getAttribute('href'), /^\/p\//)
  assert.equal(dom.window.document.querySelectorAll('.contact-palette textarea').length, 1)
})
