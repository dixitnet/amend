// Les participants vus par l'application (adaptateur Yjs, `surParticipants`) : une personne
// ouverte deux fois (deux onglets, même identifiant) compte une fois ; deux personnes de même
// nom comptent deux fois ; soi-même n'est pas compté, même depuis un autre onglet (audit complet
// du 21/12/2026, Yjs et y/hub 4). Les présences des autres arrivent comme en ligne, par une mise
// à jour de présence (`@y/protocols/awareness`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as Y from '@y/y'
import { Awareness, encodeAwarenessUpdate, applyAwarenessUpdate } from '@y/protocols/awareness'
import { ouvrirDocument } from '../../adaptateurs/yjs/index.js'

/** La présence d'un autre onglet, publiée dans `cible` comme si elle venait du serveur. */
function onglet(cible, user) {
  const aw = new Awareness(new Y.Doc())
  aw.setLocalStateField('user', user)
  applyAwarenessUpdate(cible, encodeAwarenessUpdate(aw, [aw.clientID]), 'distant')
  return aw
}

test('participants : une personne ouverte deux fois compte une fois, deux homonymes comptent deux fois', () => {
  const session = ouvrirDocument({
    url: 'ws://127.0.0.1:1',
    api: 'http://127.0.0.1:1/collaboration',
    docId: 'essai',
    personne: { id: 'moi', nom: 'Paule', couleur: 'red' },
  })
  const vus = []
  const cesser = session.surParticipants((p) => vus.push(p))
  const aw = session.contexte.fournisseur.awareness
  const autres = [
    onglet(aw, { id: 'a', name: 'Alice', color: 'blue' }),
    onglet(aw, { id: 'a', name: 'Alice', color: 'blue' }),
    onglet(aw, { id: 'b', name: 'Alice', color: 'green' }),
    // Un nom qui n'est pas un texte (client fabriqué) est écarté : il ferait échouer l'affichage.
    onglet(aw, { id: 'c', name: { faux: true }, color: 'red' }),
    onglet(aw, { id: 'moi', name: 'Paule', color: 'red' }),
  ]
  try {
    assert.deepEqual(
      vus.at(-1).toSorted((x, y) => x.cle.localeCompare(y.cle)),
      [
        { cle: 'a', nom: 'Alice', couleur: 'blue' },
        { cle: 'b', nom: 'Alice', couleur: 'green' },
      ],
    )
  } finally {
    cesser()
    for (const a of autres) a.destroy()
    session.fermer()
  }
})
