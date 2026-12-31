# Écrire en Corriger au téléphone : diagnostic (31/12/2026)

Demande de Sylvain : « 2 diagnostic ». Rien n'a été changé dans l'application.

**Méthode.** Chromium, format S, processeur ralenti quatre fois, 34 lettres tapées une à une, profil du processeur pendant la frappe. Une seule série par cas : les écarts de quelques millisecondes ne comptent pas.

| Texte                                | Corrections | Éditer (médiane) | Corriger (médiane) |
| ------------------------------------ | ----------: | ---------------: | -----------------: |
| 20 paragraphes, 10 000 signes        |          10 |            44 ms |              45 ms |
| 600 paragraphes, 300 000 signes      |           0 |            61 ms |              95 ms |
| 600 paragraphes, 300 000 signes      |         300 |            77 ms |             111 ms |
| le même, blocs hors écran non rendus |         300 |            61 ms |              93 ms |

**Ce qui coûte.** La longueur du texte et le mode, bien plus que le nombre de corrections (16 ms pour 300). En Corriger, `@y/prosemirror` écrit une seconde fois dans l'éditeur après chaque lettre, pour poser la marque de la correction (36 ms sur 111), et replace le curseur : le navigateur recalcule alors la mise en page (20 ms). La comparaison du texte avant et après prend 12 ms. L'interface (React, dont notre part) prend 9 ms, moins qu'en Éditer.

**Ce qu'on peut faire.** L'essentiel est dans une fondation : on n'y développe pas. Un réglage CSS (`content-visibility: auto` sur les blocs) gagne environ 16 ms par lettre dans les deux modes, mais il peut dérégler le défilement, la recherche et « aller au passage » : gain trop faible pour ce risque. Recommandation : ne rien faire, et refaire la mesure à la prochaine montée de `@y/prosemirror`.
