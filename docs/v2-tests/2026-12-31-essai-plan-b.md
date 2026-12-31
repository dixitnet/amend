# Essai du plan B : un autre suivi des modifications (31/12/2026)

Demande de Sylvain (« 8 », après la revue croisée de l'architecture). Question : si Yjs 14 et son suivi devenaient intenables, pourrait-on en sortir ? Maquette jetable, hors du dépôt, textes inventés, Chromium, deux personnes reliées par un petit serveur ; aucun code dans l'application.

**Le candidat** : `@handlewithcare/prosemirror-suggest-changes` 0.1.8 (MIT), que BlockNote utilise lui-même pour son IA. Les corrections y sont des marques posées **dans le texte**, au lieu d'un second document à côté, comme aujourd'hui.

## Réponse

- **Avec Yjs 13, comme prévu au départ : sortie possible, avec pertes.** Le module de Yjs 13 ne transporte pas les marques posées sur autre chose que du texte : note ajoutée ou supprimée, image, paragraphe entier, titre, liste arrivent chez les autres comme déjà acceptés, ou n'arrivent pas.
- **Avec nos fondations actuelles (Yjs 14, BlockNote 0.57.1), le même suivi fonctionne sans ces pertes.** C'est la découverte de l'essai : la sortie ne demanderait de quitter ni Yjs 14 ni, sans doute, y/hub (non essayé avec lui).
- **Le prix est ailleurs : les droits.** Les corrections étant dans le texte, un correcteur doit pouvoir écrire dans le texte, et un lecteur reçoit les corrections en attente. Aujourd'hui le serveur interdit l'un et l'autre. Il faudrait lui faire contrôler chaque modification reçue, ou renoncer à cette garantie.

## Les cinq questions

| Question | Yjs 13 | Yjs 14 (variante) |
| --- | --- | --- |
| 1. Suivi en direct, à deux | oui pour le texte ; non pour les notes, images et blocs | oui |
| 2. Couper, fusionner, puis décider | juste dans les deux sens, y compris la fusion et la suppression à cheval, que nous refusons aujourd'hui | pareil |
| 3. Auteurs | connus, mais déclarés par le navigateur, non vérifiés par le serveur ; écrire dans l'ajout d'un autre est mis au nom du premier | pareil |
| 4. Notes, commentaires, téléphone | notes : non ; commenter en Corriger crée une fausse correction ; saisie composée simulée : ajout et effacement justes, remplacement d'un mot faux (« soufsouffla ») | notes : oui ; le reste pareil |
| 5. Reprendre nos documents | 200 documents au hasard sur 200 : texte et corrections en attente repris, tout accepter juste ; tout refuser laisse parfois un paragraphe vide | non refait |

**Au hasard** (300 textes et 826 décisions avec Yjs 13 ; 200 et 549 avec Yjs 14) : aucun mot perdu. Défaut trouvé, 5 fois puis 3 : une suppression passée sur le bord d'une coupure proposée la laisse en place quand on la refuse.

**Autres défauts vus** : un signe invisible reste dans le texte accepté après une coupure suivie de frappe (à retirer pour des exports propres) ; à la lecture du code, décider une correction seule décide aussi les changements de forme des blocs.

## Ce qui n'a pas été essayé

y/hub et son historique avec ce suivi, la vitesse sur un livre, un vrai téléphone, WebKit et Firefox, Margo et le connecteur, la reprise des commentaires, des mises en forme proposées et de l'historique. La bibliothèque est jeune (0.1).

## Ce que j'en retiens

La dépendance au suivi de Yjs 14 n'est pas un piège : une sortie existe et les documents suivraient. Rien à lancer maintenant : le suivi actuel tient ses règles au hasard depuis les correctifs du jour, et protège mieux les droits. À rouvrir si un défaut de Yjs perd du texte sans correctif possible, ou si une montée de `@y/y` casse nos sept correctifs ; commencer alors par la variante Yjs 14, et par la question des droits.
