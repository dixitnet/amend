// Les réactions aux commentaires : BlockNote choisit entre ajouter et retirer d'après les autorisations
// du magasin, pour un emoji donné (audit complet du 29/11/2026, BlockNote A3).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MagasinFils } from '../../adaptateurs/blocknote/commentaires.js'

const service = { lister: async () => [], abonner: () => () => {} }
const commentaire = {
  id: 'c1',
  reactions: [
    { emoji: '👍', userIds: ['moi', 'autre'] },
    { emoji: '🎉', userIds: ['autre'] },
  ],
}

test('une réaction se retire si on l’a posée, s’ajoute sinon ; la pastille n’est « choisie » que pour les siennes', () => {
  const { auth } = new MagasinFils(service, ['commenter', 'ecrire'], 'moi', false)
  // Ma réaction : on la retire, on ne la pose pas une seconde fois.
  assert.equal(auth.canAddReaction(commentaire, '👍'), false)
  assert.equal(auth.canDeleteReaction(commentaire, '👍'), true)
  // Celle d'une autre personne seulement : on peut l'ajouter, pas la retirer.
  assert.equal(auth.canAddReaction(commentaire, '🎉'), true)
  assert.equal(auth.canDeleteReaction(commentaire, '🎉'), false)
  // Sans emoji : la permission seule (le bouton « ajouter une réaction »).
  assert.equal(auth.canAddReaction(commentaire), true)
})

test('sans le droit de réagir, ni ajout ni retrait', () => {
  const { auth } = new MagasinFils(service, ['lire'], 'moi', false)
  assert.equal(auth.canAddReaction(commentaire, '🎉'), false)
  assert.equal(auth.canDeleteReaction(commentaire, '👍'), false)
  assert.equal(auth.canAddReaction(commentaire), false)
})
