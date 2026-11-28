# Audit partiel avant fusion (2026-11-28)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 588095 signes envoyés, 2857 reçus (et 5773 de réflexion) ; réflexion `low` ; 14 s ; arrêt : stop
- Diff audité : `v2/` de `252fd9f` à `38b3f2f` (9 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff simplifie la page d'essai du clavier : suppression du bouton « Fermer le clavier » et du sélecteur de position, la barre remplace le titre du bandeau pendant l'écriture. L'ensemble est cohérent (ADR, feuille, réglages, catalogues, test mis à jour ensemble). Restent deux points : un réglage de design et son picto probablement morts (le bouton « fermer le clavier » a disparu), et un texte d'état passé comme paramètre brut à un message ICU.

## Constats
1. **[important]** Grille 4 (simplicité) / grille 11 (documentation), `v2/adr/0008-design.md:100` — Le réglage `pictos.editeur.fermerClavier` (16 px, picto « masquer le clavier » de Tabler) reste dans la table de l'ADR alors que le bouton « Fermer le clavier » est retiré du code (`v2/adaptateurs/blocknote/essaiClavier.jsx:85`, clé `essai.clavier.fermer` supprimée des catalogues `v2/i18n/fr.json:728`). Le rôle `fermerClavier` dans `design/pictos.jsx` et l'entrée de l'ADR sont probablement du code et de la documentation morts. Proposer de retirer le rôle du picto et la ligne de l'ADR (ou, si le picto doit revenir, de le dire dans la table).
2. **[question]** Grille 9 (traductions), `v2/application/client/EssaiClavier.jsx:54` — `t('document.etat', { etat: 'connecte' })` passe le code brut `'connecte'` en paramètre d'un message ICU : selon la forme du message dans le catalogue, la personne verra « connecte » tel quel au lieu d'un texte traduit (la règle 25 veut que l'interface choisisse la phrase à partir du code, pas qu'elle affiche le code). Vérifier le message `document.etat` : s'il affiche `{etat}` directement, préférer une clé par état (`document.etat.connecte`).
3. **[mineur]** Grille 6 (correction, cas limite), `v2/design/composants/PageEssaiClavier.jsx:98` — `editeur(enEcriture ? emplacement : null)` fait remonter la barre (et refermer son panneau « Aa ») à chaque perte de focus, y compris un focusout fugace (le gestionnaire à `v2/adaptateurs/blocknote/essaiClavier.jsx:138` filtre les boutons de la barre, ce qui atténue). L'ancien commentaire sur le remontage de la barre a été supprimé sans que le comportement change ; c'est attendu sur une page d'essai, mais à garder en tête si ce montage passe dans la vraie page d'édition.
4. **[mineur]** Grille 5 (accessibilité, sans gravité ici), `v2/design/composants/PageEssaiClavier.jsx:80-92` — Les boutons « Plan et documents », « Autres actions », « Relecture » du bandeau clavier fermé ont un `aria-label` mais aucun `onClick` : des boutons sans action, annoncés comme actifs au lecteur d'écran. La doc dit « ici sans effet », mais sur une maquette destinée à être jugée sur un vrai téléphone, des boutons inertes peuvent fausser l'essai. Proposer de les rendre inertes (`aria-disabled` ou un élément non interactif) ou de noter l'écart dans l'étude.

## Points de grille sans remarque
1, 2, 3, 7, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. **Juste, corrigé.** Le picto `fermerClavier` n'avait plus d'usage : son rôle (`design/pictos.jsx`), sa taille (`design/reglages.js`) et sa ligne de l'ADR 0008 sont retirés.
2. **Faux.** `document.etat` est un message à choix (`{etat, select, connecte {Synchronisé} connexion {Synchronisation…} other {Hors ligne}}`) : le code choisit la phrase, il n'est jamais affiché. C'est l'appel que fait déjà la page d'édition (`Edition.jsx`).
3. **Juste, noté, rien à changer ici.** Le panneau « Aa » se referme quand le texte perd vraiment le focus, puisque la barre s'en va avec le clavier : c'est le comportement voulu sur cette page. À revoir si ce montage passe dans la page d'édition (noté dans l'étude, `docs/v2-format-S-clavier-etude.md`).
4. **Hors sujet pour ce lot, écart noté.** Les trois boutons sont là pour que le bandeau ait la figure de celui d'un document, comme Sylvain l'a demandé (« se rapprochant plus de la vraie interface ») ; la page d'essai n'a ni plan, ni menu, ni relecture à ouvrir. L'écart est écrit dans le composant (« ici sans effet ») et dans l'étude ; la page est provisoire.

## Arbitrage de Sylvain

(À compléter.)
