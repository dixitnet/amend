// Contrat du correctif local de BlockNote (`correctifs/@blocknote+core+….patch`,
// posé par `patch-package` à l'installation ; règles de la v2, § 4.5 ;
// docs/v2-veille.md, « Correctifs locaux d'une fondation »). Le test échoue sans
// le correctif ; à une montée de version, le fichier du correctif ne s'applique
// plus et l'installation échoue : il faut le relire.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Le relevé des auteurs des corrections (extension « attribution ») plantait sur
// une entrée vide des changements d'une marque `y-attributed-attrs` (« Cannot
// read properties of null (reading 'userIds') », 14/12/2026), et avec lui la
// transaction en cours. Le code est minifié et non exporté : on vérifie que la
// garde est posée aux deux endroits.
test('BlockNote : le relevé des auteurs ignore une entrée vide', () => {
  const code = readFileSync(join(import.meta.dirname, '../../node_modules/@blocknote/core/dist/y.js'), 'utf8')
  assert.equal((code.match(/flatMap\(\(e\) => e\.userIds\)/g) ?? []).length, 0, 'plus d’accès sans garde')
  assert.equal((code.match(/flatMap\(\(e\) => e\?\.userIds \?\? \[\]\)/g) ?? []).length, 2, 'la garde, deux fois')
})
