// Traductions (règles 23 à 31, ADR 0009).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CATALOGUES,
  LANGUES,
  LANGUE_SOURCE,
  cles,
  creerTraducteur,
  choisirLangue,
  messageErreur,
  libelleDuRole,
  libelleDuRoleEquipe,
} from '../../i18n/index.js'
import { identifiantDocument, nomPersonne, IMAGES_DOCUMENT_MAX_OCTETS } from '../../domaine/index.js'
import exceptions from '../../i18n/exceptions.json' with { type: 'json' }

const valeur = (cat, cle) => cle.split('.').reduce((v, k) => v?.[k], cat)

test('chaque langue a exactement les clés du français', () => {
  const source = cles(CATALOGUES[LANGUE_SOURCE]).sort()
  for (const l of LANGUES) assert.deepEqual(cles(CATALOGUES[l]).sort(), source, `clés de ${l}`)
})

test('aucun texte d’attente, aucune recopie du français hors exceptions', () => {
  for (const l of LANGUES.filter((x) => x !== LANGUE_SOURCE))
    for (const cle of cles(CATALOGUES[l])) {
      const texte = valeur(CATALOGUES[l], cle)
      assert.ok(texte.trim(), `${l}:${cle} vide`)
      assert.doesNotMatch(texte, /\b(TODO|FIXME|XXX)\b/, `${l}:${cle} en attente`)
      if (!exceptions.identiques.includes(cle))
        assert.notEqual(texte, valeur(CATALOGUES[LANGUE_SOURCE], cle), `${l}:${cle} recopie le français`)
    }
})

test('les limites dites dans les messages sont celles du domaine (audit du 27/12/2026)', () => {
  // La plus longue valeur acceptée : la limite n'est pas exportée, on la constate.
  const limite = (accepte) => {
    let n = 1
    while (n < 1000 && accepte('a'.repeat(n + 1))) n++
    return n
  }
  const attendues = {
    'document-trop-long': limite((s) => identifiantDocument(s).ok),
    'nom-trop-long': limite((s) => nomPersonne(s).ok),
    'images-document-pleines': IMAGES_DOCUMENT_MAX_OCTETS / 1024 / 1024,
  }
  for (const l of LANGUES)
    for (const [code, n] of Object.entries(attendues))
      assert.deepEqual(CATALOGUES[l].erreurs[code].match(/\d+/g)?.map(Number), [n], `${l}:${code}`)
})

test('chaque exception citée existe encore dans le catalogue (audit du 16/11/2026)', () => {
  const source = cles(CATALOGUES[LANGUE_SOURCE])
  for (const cle of exceptions.identiques) assert.ok(source.includes(cle), `exception sans clé : ${cle}`)
})

test('le nom « amend.ink » ne se traduit jamais (règle 24)', () => {
  for (const l of LANGUES) assert.equal(valeur(CATALOGUES[l], 'application.nom'), 'amend.ink', l)
})

test('le pluriel et les paramètres nommés passent par ICU', () => {
  const t = creerTraducteur('fr')
  assert.equal(t('suggestions.titre', { n: 0 }), 'Aucune correction')
  assert.equal(t('suggestions.titre', { n: 1 }), '1 correction')
  assert.equal(t('suggestions.titre', { n: 2 }), '2 corrections')
  assert.equal(creerTraducteur('en')('suggestions.titre', { n: 2 }), '2 corrections')
})

test('langue : préférences, repli sur le français', () => {
  assert.equal(choisirLangue(['en-GB', 'fr']), 'en')
  assert.equal(choisirLangue(['de-DE']), 'fr')
  assert.equal(creerTraducteur('de').langue, 'fr')
  assert.throws(() => creerTraducteur('fr')('cle.inexistante'), /clé de traduction inconnue/)
})

test('le nom amend.ink ne se traduit pas', () => {
  for (const l of LANGUES) assert.equal(CATALOGUES[l].application.nom, 'amend.ink')
})

test('une clé absente d’une langue retombe sur le français', () => {
  const sauve = CATALOGUES.en.suggestions.titre
  delete CATALOGUES.en.suggestions.titre
  try {
    assert.equal(creerTraducteur('en')('suggestions.titre', { n: 0 }), 'Aucune correction')
  } finally {
    CATALOGUES.en.suggestions.titre = sauve
  }
})

test('un paramètre manquant lève une erreur explicite (défaut vu tôt, pas un texte incomplet)', () => {
  assert.throws(() => creerTraducteur('fr')('document.zoneEdition', {}), /"id" was not provided/)
})

test('messageErreur : message dédié, ou message générique avec le code', () => {
  const t = creerTraducteur('fr')
  assert.equal(messageErreur(t, 'nom-vide'), 'Indiquez un nom.')
  assert.equal(messageErreur(t, 'inconnu-42'), 'Une erreur est survenue\u00A0: inconnu-42.')
})

test('typographie du catalogue français : insécable avant « : » et dans les guillemets, fine avant ; ! ? (Sylvain, 10/11/2026)', () => {
  const fautes = []
  for (const cle of cles(CATALOGUES.fr)) {
    const v = valeur(CATALOGUES.fr, cle)
    if (/ [:;!?]/.test(v)) fautes.push(`${cle} : espace ordinaire avant une ponctuation double`)
    if (/\u00A0[;!?]/.test(v)) fautes.push(`${cle} : insécable au lieu d’une fine avant ; ! ?`)
    if (/« | »/.test(v)) fautes.push(`${cle} : espace ordinaire dans des guillemets`)
  }
  assert.deepEqual(fautes, [])
})

test('rôles : dans une équipe, « propriétaire » se dit « gestionnaire » (étape 6d) ; ailleurs, le mot du rôle', () => {
  const fr = creerTraducteur('fr')
  const en = creerTraducteur('en')
  assert.equal(libelleDuRoleEquipe(fr, 'proprietaire'), 'gestionnaire')
  assert.equal(libelleDuRoleEquipe(en, 'proprietaire'), 'manager')
  assert.equal(libelleDuRole(fr, 'proprietaire'), 'propriétaire', 'hors équipe, le rôle garde son nom')
  for (const role of ['lecteur', 'correcteur', 'editeur'])
    assert.equal(libelleDuRoleEquipe(fr, role), libelleDuRole(fr, role), role)
  assert.equal(libelleDuRoleEquipe(fr, 'inconnu'), 'inconnu', 'un code inconnu revient tel quel')
})

test('un code ou un rôle portant le nom d’une propriété héritée ne rend ni objet ni exception (27/12/2026)', () => {
  const t = creerTraducteur('fr')
  for (const nom of ['constructor', '__proto__']) {
    assert.equal(libelleDuRole(t, nom), nom)
    assert.equal(messageErreur(t, nom), t('application.erreur', { code: nom }))
  }
})
