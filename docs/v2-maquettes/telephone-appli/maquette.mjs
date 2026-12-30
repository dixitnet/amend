// Maquette fixe des propositions du format S pour l'appli (30/12/2026). Rien n'est branché.
// Usage, depuis la racine, avec Node 24 : node docs/v2-maquettes/telephone-appli/maquette.mjs <image.png>
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const requis = createRequire(new URL('../../../v2/package.json', import.meta.url))
const { createElement: h } = requis('react')
const { renderToStaticMarkup } = requis('react-dom/server')
const T = requis('@tabler/icons-react')
const { chromium } = createRequire('/')('playwright')
const pic = (nom, size = 20) => renderToStaticMarkup(h(T[`Icon${nom}`], { size, stroke: 1.75 }))
const police = (f) => `data:font/${f.endsWith('ttf') ? 'ttf' : 'woff2'};base64,${readFileSync(new URL(`../../../v2/design/polices/${f}`, import.meta.url)).toString('base64')}`

const bandeau = (droite, titre = 'La traversée') =>
  `<header><button>${pic('ChevronLeft', 24)}</button><b>${titre}</b>${droite}</header>`
const mode = `<button class="mode">Éditer ${pic('ChevronDown', 14)}</button>`
const points = `<button class="points">${pic('Dots')}</button>`
const texte = (sup = '') => `<main class="texte"><h1>La traversée</h1>
<p>La maison dormait encore quand Jeanne posa sa valise dans l’entrée. Elle avait marché depuis la gare, sous une pluie fine, sans croiser personne.</p>
<h2>Le port</h2>
<p>Sur le quai, les hommes parlaient bas. On attendait un bateau dont nul ne savait plus le nom, et que la brume retenait au large depuis trois jours. <ins>Personne ne s’en plaignait.</ins></p>
<p>Elle demanda l’heure à un vieil homme qui réparait un filet. Il leva les yeux, sourit, et ne répondit pas.${sup}</p>
<h2>La lettre</h2><p>La lettre était arrivée un mardi. Quatre lignes, une signature illisible, et cette phrase qu’elle connaissait par cœur désormais.</p></main>`
const basse = (actif) => `<nav>${[
  ['ListTree', 'Plan'],
  ['PencilCheck', 'Corrections', 2],
  ['Message', 'Commentaires', 1],
  ['Wand', 'Margo'],
]
  .map(([p, l, n], i) => `<span class="${i === actif ? 'actif' : ''}">${pic(p, 22)}${n ? `<i>${n}</i>` : ''}<em>${l}</em></span>`)
  .join('')}</nav>`
const clavier = `<div class="clavier">${['azertyuiop', 'qsdfghjklm', '⇧wxcvbn’⌫'].map((r) => `<div>${[...r].map((c) => `<kbd>${c}</kbd>`).join('')}</div>`).join('')}<div><kbd class="large">123</kbd><kbd class="espace">espace</kbd><kbd class="large">retour</kbd></div></div>`
const barre = (aa) => `<div class="barre"><button class="${aa ? 'choisi' : ''}">Aa</button><button><b>G</b></button><button><i style="font-family:SourceS">I</i></button><button>${pic('Highlight')}</button><button>${pic('Asterisk')}</button><button>${pic('MessagePlus')}</button><button class="fin">Terminé</button></div>`
const ligne = (p, t, s = '', n = '') =>
  `<li>${pic(p)}<span>${t}${s ? `<small>${s}</small>` : ''}</span>${n ? `<i>${n}</i>` : ''}</li>`

const ecrans = [
  [
    '1. L’accueil : tous les documents',
    `<div class="accueil"><div class="tete"><h1>Documents</h1><span class="rond">PM</span></div>
<div class="champ">${pic('Search', 18)} Rechercher</div>
<h3>Reprendre</h3><div class="carte"><strong>La traversée</strong><small>Le port · 84 200 signes</small><p>« Elle demanda l’heure à un vieil homme qui réparait un filet… »</p></div>
<h3>Récents</h3><ul>${ligne('FileText', 'La maison du phare', 'Hier', '3')}${ligne('FileText', 'Carnets de Bretagne', '28 décembre')}${ligne('FileText', 'Notes de lecture', '22 décembre')}</ul>
<h3>Dossiers</h3><ul>${ligne('Folder', 'Romans')}${ligne('Folder', 'Notes')}${ligne('UsersGroup', 'Équipe Phare')}</ul>
<div class="flottants"><button class="blanc">${pic('Note')} Nouvelle note</button><button class="rouge">${pic('Plus', 24)}</button></div></div>`,
  ],
  ['2. Lire : les outils sous le pouce', bandeau(mode + points) + texte() + basse(-1)],
  [
    '3. Relire : une correction à la fois',
    bandeau(mode + points) +
      texte() +
      `<section class="feuille"><hr><div class="entete"><button>${pic('ChevronLeft')}</button><span>Correction 1 sur 2</span><button>${pic('ChevronRight')}</button></div>
<div class="auteur"><span class="rond rose">CP</span> Carla Petit ajoute</div><p class="passage"><ins>Personne ne s’en plaignait.</ins></p>
<div class="deux"><button class="non">Refuser</button><button class="oui">Accepter</button></div></section>`,
  ],
  [
    '4. Écrire (appli) : la barre sur le clavier',
    bandeau(mode + points) + texte('<span class="curseur"></span>').replace('class="texte"', 'class="texte haut"') + barre(false) + clavier,
  ],
  [
    '5. « Aa » : à la place du clavier (appli)',
    bandeau(mode + points) +
      texte('<span class="curseur"></span>').replace('class="texte"', 'class="texte haut"') +
      barre(true) +
      `<div class="clavier styles"><div class="grille"><button class="choisi">Texte</button><button><b>Titre 1</b></button><button><b>Titre 2</b></button><button><i>Citation</i></button><button>• Liste</button><button>Plus…</button></div>
<div class="grille cinq"><button><u>S</u></button><button><s>S</s></button><button>x²</button><button>${pic('IndentIncrease')}</button><button>${pic('IndentDecrease')}</button></div></div>`,
  ],
  [
    '6. « … » : une feuille courte et groupée',
    bandeau(mode + points) +
      texte() +
      `<section class="feuille menu"><hr><div class="quatre">${[
        ['Share2', 'Partager'],
        ['Download', 'Exporter'],
        ['Search', 'Rechercher'],
        ['Star', 'Favori'],
      ]
        .map(([p, l]) => `<span>${pic(p, 22)}<em>${l}</em></span>`)
        .join('')}</div>
<ul><li>${pic('TextSize')}<span>Taille du texte</span><small>comme l’iPhone</small></li>${ligne('Copy', 'Dupliquer')}<li class="danger">${pic('Trash')}<span>Supprimer</span></li></ul><p class="signes">84 200 signes, 14 380 mots</p></section>`,
  ],
]
const css = `
@font-face{font-family:SourceS;src:url(${police('SourceSerif4-latin.woff2')})}
@font-face{font-family:Inter;src:url(${police('inter/Inter-Regular.ttf')})}
@font-face{font-family:Inter;font-weight:600 700;src:url(${police('inter/Inter-Bold.ttf')})}
*{box-sizing:border-box;margin:0}body{font:15px Inter,sans-serif;background:#dee2e6;padding:36px;display:grid;grid-template-columns:repeat(3,390px);gap:36px 44px;width:1330px;color:#000}
figure figcaption{font-weight:600;font-size:17px;margin-bottom:12px}
.tel{position:relative;width:390px;height:780px;background:#fff;border-radius:36px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 8px 30px #0002}
button{font:inherit;border:0;background:none;color:inherit;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:0}svg{flex:none}
header{display:flex;align-items:center;gap:8px;padding:18px 12px 8px;background:#fff;z-index:1}header>b{flex:1;font-weight:500;font-size:16px}header button{min-width:44px;height:44px}
.mode{border-radius:22px;background:#f1f3f5;padding:0 14px;font-weight:600;font-size:14px;height:36px!important}.points{background:#ffdcd6;color:#962611;border-radius:10px;height:36px!important;min-width:40px!important}
.texte{padding:8px 20px;font:18px/1.6 SourceS;flex:1;min-height:0;overflow:hidden}.texte.haut{margin-top:-190px;padding-top:0}.texte p{margin-bottom:16px}.texte h1,.texte h2{font:700 26px Inter;margin:8px 0 14px}.texte h2{font-size:21px;margin-top:26px}
ins{text-decoration:none;background:#fbe3ea;border-bottom:2px solid #d6336c}.curseur{display:inline-block;width:2px;height:20px;background:#c9381f;vertical-align:-4px}
nav{display:flex;justify-content:space-around;padding:10px 8px 26px;border-top:1px solid #dee2e6;background:#fff}nav span,.quatre span{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:80px}em{font-style:normal;font-size:12px;color:#495057}
nav i,li>i{font-style:normal;background:#c9381f;color:#fff;border-radius:9px;font-size:12px;min-width:18px;height:18px;line-height:18px;text-align:center}nav i{position:absolute;top:-6px;left:46px}
.feuille{position:absolute;inset:auto 0 0;background:#fff;border-radius:20px 20px 0 0;box-shadow:0 -6px 30px #0003;padding:10px 20px 30px;z-index:2}.feuille hr{width:40px;height:4px;border:0;border-radius:2px;background:#ced4da;margin:0 auto 10px}
.entete{display:flex;justify-content:space-between;align-items:center;font-weight:600}.entete button{width:44px;height:44px}.auteur{display:flex;align-items:center;gap:10px;margin:6px 0 10px}
.rond{width:36px;height:36px;border-radius:50%;background:#f1f3f5;display:grid;place-items:center;font-weight:700;font-size:13px}.rose{background:#fbe3ea;color:#d6336c;width:28px;height:28px;font-size:11px}
.passage{font:19px/1.5 SourceS;margin-bottom:18px}.deux{display:grid;grid-template-columns:1fr 1fr;gap:12px}.deux button{height:50px;border-radius:12px;font-weight:600;font-size:16px}.non{background:#ffe3e3;color:#c92a2a}.oui{background:#d3f9d8;color:#227230}
.barre{display:flex;align-items:center;gap:2px;padding:4px 8px;border-top:1px solid #dee2e6;background:#fff}.barre button{width:44px;height:44px;border-radius:10px}.barre .fin{width:auto;margin-left:auto;padding:0 12px;font-weight:600;color:#c9381f}.choisi{background:#ffdcd6!important;color:#962611}
.clavier{background:#d5d8dd;height:270px;padding:10px 4px 0;flex:none}.clavier>div:not(.grille){display:flex;justify-content:center;gap:6px;margin-bottom:11px}kbd{font:20px Inter;background:#fff;border-radius:5px;height:42px;width:32px;display:grid;place-items:center;box-shadow:0 1px #8888}kbd.large{width:86px;font-size:15px}kbd.espace{width:190px;font-size:15px}
.styles{background:#f1f3f5;padding:16px}.grille{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px}.cinq{grid-template-columns:repeat(5,1fr)}.grille button{height:50px;background:#fff;border-radius:12px;font-size:16px}
.accueil{padding:26px 20px;flex:1;background:#fff}.tete{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}.tete h1{font-size:30px}.champ{display:flex;gap:8px;align-items:center;background:#f1f3f5;border-radius:10px;height:44px;padding:0 12px;color:#868e96}
h3{font-size:14px;color:#495057;margin:20px 0 8px;font-weight:600}.carte{border:1px solid #dee2e6;border-radius:12px;padding:14px}.carte strong{font-size:17px}small{display:block;color:#495057;font-size:13px;margin-top:3px}.carte p{font:16px/1.5 SourceS;margin-top:8px;color:#343a40}
ul{list-style:none;padding:0}li{display:flex;align-items:center;gap:12px;min-height:48px;font-size:16px}li span{flex:1}.danger{color:#c92a2a}
.flottants{position:absolute;inset:auto 20px 28px;display:flex;justify-content:flex-end;gap:12px}.flottants button{height:52px;border-radius:26px;box-shadow:0 4px 16px #0003}.blanc{background:#fff;padding:0 18px;font-weight:600}.rouge{background:#c9381f;color:#fff;width:52px}
.quatre{display:flex;justify-content:space-between;margin:14px 0 12px}.quatre span{background:#f1f3f5;border-radius:12px;padding:12px 0 10px}.signes{color:#495057;font-size:13px;margin-top:8px}`
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><style>${css}</style><body>${ecrans.map(([t, c]) => `<figure><figcaption>${t}</figcaption><div class="tel">${c}</div></figure>`).join('')}</body></html>`
const nav = await chromium.launch()
const page = await nav.newPage({ viewport: { width: 1330, height: 900 }, deviceScaleFactor: 2 })
await page.setContent(html)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: process.argv[2], fullPage: true })
await nav.close()
