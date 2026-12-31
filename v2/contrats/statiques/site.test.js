// Les pages publiques (exploitation/site/) sont produites à partir du catalogue i18n/site/ :
// les fichiers commités, que Caddy sert tels quels, doivent correspondre à ce que le catalogue
// donne aujourd'hui (Sylvain, 19/11/2026 : plus de texte en dur dans ces pages). Après un
// changement du catalogue : `node exploitation/site/construire.mjs`, puis prettier.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { accueil, aide, feuille, pageLegale } from '../../exploitation/site/construire.mjs'

/** Sans la mise en page de prettier : les blancs ne comptent pas, ni ceux qu'il met devant la fin d'une
 * balise trop longue (`<a … >`, `<path … />`). */
const net = (html) =>
  html
    .replace(/\s+/g, ' ')
    .replace(/\s*(\/?)>/g, '$1>')
    .replace(/\s*(<[^>]+>)\s*/g, '$1')
    .trim()
const commis = (chemin) => readFileSync(new URL(`../../exploitation/site/${chemin}`, import.meta.url), 'utf8')

test('site : l’accueil commité est celui du catalogue', () => {
  assert.equal(net(commis('index.html')), net(accueil('fr')))
})

test('site : l’aide commitée est celle du catalogue', () => {
  assert.equal(net(commis('aide/index.html')), net(aide('fr')))
})

test('site : les pages légales commitées sont celles du catalogue, aux adresses où l’application renvoie (21/12/2026)', () => {
  assert.equal(net(commis('mentions-legales.html')), net(pageLegale('mentions', 'fr')))
  assert.equal(net(commis('confidentialite.html')), net(pageLegale('confidentialite', 'fr')))
  // L'application renvoie aux mentions de www, que le site doit servir à la bascule, et sert elle-même la
  // politique de confidentialité (application/serveur/index.js, CONF et PAGES_DU_SITE ; 30/12/2026).
  const serveur = readFileSync(new URL('../../application/serveur/index.js', import.meta.url), 'utf8')
  assert.match(serveur, /'https:\/\/www\.amend\.ink\/mentions-legales\.html'/)
  assert.match(serveur, /'https:\/\/app\.amend\.ink\/confidentialite\.html'/)
  for (const html of [accueil('fr'), aide('fr'), pageLegale('mentions', 'fr'), pageLegale('confidentialite', 'fr')]) {
    assert.match(html, /<a href="\/mentions-legales\.html">/, 'chaque pied renvoie aux mentions')
    assert.match(html, /<a href="\/confidentialite\.html">/, 'et à la confidentialité')
    assert.doesNotMatch(html, /\{contact\}/, 'l’adresse de contact est remplacée partout')
  }
})

test('site : la feuille commitée est celle du design (20/12/2026)', () => {
  assert.equal(commis('site.css'), feuille())
})

test('site : ni script ni ressource externe, un texte piégé est échappé', () => {
  for (const html of [accueil('fr'), aide('fr'), pageLegale('mentions', 'fr'), pageLegale('confidentialite', 'fr')]) {
    // Une seule ressource : la feuille du site, servie par le même site (politique `style-src 'self'`).
    assert.deepEqual(html.match(/<link[^>]*>/gi), ['<link rel="stylesheet" href="/site.css" />'])
    assert.doesNotMatch(html, /<script|<img|style=/i)
    assert.doesNotMatch(html, /[\u00A0\u202F]/, 'les espaces insécables sont en entités')
  }
  // Un catalogue piégé : l'adresse de contact, celle de l'application et l'ancre d'une section sont
  // échappées comme les textes (audit complet du 29/11/2026).
  const piege = '"><script>x</script>'
  const c = JSON.parse(readFileSync(new URL('../../i18n/site/fr.json', import.meta.url), 'utf8'))
  c.contact = piege
  c.application = piege
  c.aide.sections[0].id = piege
  for (const html of [accueil('fr', c), aide('fr', c), pageLegale('mentions', 'fr', c)]) {
    assert.doesNotMatch(html, /<script/)
    assert.match(html, /&quot;&gt;&lt;script&gt;/)
  }
})
