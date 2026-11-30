# Essai : Margo ajoute et supprime des blocs entiers, en suggestions (30/11/2026)

Demande de Sylvain (« Margo et Claude doivent pouvoir ajouter, modifier et supprimer des blocs entiers, comme Docs », puis « Lance l'essai »). Essai technique, sans rien livrer : le serveur pose dans la branche des suggestions, au nom de Margo, l'ajout ou la suppression d'un bloc entier (même mécanique que `suggererRemplacements` : document des suggestions, `Transform` de ProseMirror, différence en delta, mise écrite par `ecrireSuggestions`) ; l'éditrice (format L, Chromium) accepte ou refuse dans « Corrections » ; on relit le texte principal. Script hors dépôt ; 48 cas joués.

## Résultats

| Cas | Dans la liste « Corrections » | Accepter un à un | Refuser un à un | Tout accepter / Tout refuser |
|---|---|---|---|---|
| Ajouter un paragraphe, titre, citation, élément de liste (puces ou numéros), titre du livre, légende, bibliographie | une carte « Margo (IA) ajoute « … » » | ✅ le bloc entre dans le texte, à sa place, avec son type | ✅ le bloc disparaît, rien ne reste | ✅ |
| Ajouter un tableau | une carte par cellule | ❌ accepter une cellule n'insère pas le tableau | ❌ refuser une cellule laisse les autres | ✅ |
| Ajouter une image, un saut de page, une table des matières, un séparateur | ❌ absent (bloc sans texte) | — | — | ✅ |
| Supprimer un paragraphe, un titre, un élément de liste | une carte, mais signée « Quelqu'un » | ✅ le bloc disparaît, sans paragraphe vide | ❌ **le bloc disparaît quand même** | ✅ |
| Supprimer un tableau | une carte par cellule | ❌ | ❌ | ✅ |
| Supprimer une image | ❌ absent | — | — | ✅ |
| Changer le type d'un bloc | non essayé : défaut amont connu (une modification d'attribut suggérée ne s'accepte ni ne se refuse seule, veille) | | | |

## Ce qu'il en ressort

1. **Simple** : ajouter un bloc à texte, de n'importe quel type. Tout fonctionne un à un, sans développement autre que l'outil.
2. **Défaut de notre code, à corriger** : refuser une à une la suppression d'un bloc entier l'applique au lieu de l'annuler (« Tout refuser », lui, la défait). Un correcteur ne peut pas produire ce cas aujourd'hui (la suppression à cheval sur deux paragraphes lui est refusée, scénario C3), Margo le pourrait. Les suppressions sont aussi signées « Quelqu'un » au lieu de Margo.
3. **Complexe** : les blocs sans texte (image, saut de page, table des matières, séparateur) et les tableaux ne s'arbitrent qu'en bloc, par « Tout accepter » ou « Tout refuser ». Il faudrait que la liste des corrections sache montrer un bloc entier comme une seule carte.
4. **Exclu** : le changement de type (défaut amont).
