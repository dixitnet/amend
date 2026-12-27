#!/bin/bash
# Déploiement automatique (Sylvain, 09/11/2026 : se passer du Mac) : lancé
# toutes les 5 minutes par amend-maj.timer, en tant qu'amend. Si `main` a
# changé depuis le dernier déploiement, ou si un fichier d'environnement a
# changé, déploie la v1 (deploy/deploy.sh) puis la v2. Un même commit n'est
# tenté qu'une fois : en cas d'échec, le journal le dit
# (journalctl -u amend-maj), et la tentative suivante attend un nouveau commit.
set -euo pipefail
# Tout le travail est dans une fonction, que bash lit en entier avant de
# l'exécuter : le `git pull` de deploy.sh peut modifier ce fichier pendant qu'il
# tourne sans changer ce qui s'exécute (l'appel et le `exit` final sont sur une
# seule ligne, lue d'un bloc).
principal() {
APP=/opt/amend/app
ETAT=/opt/amend/deploiement-auto.etat
exec 9>/opt/amend/deploiement-auto.verrou
flock -n 9 || exit 0
# La sortie d'un déploiement (fichier de `lancer`) reste dans /tmp si le service
# est tué en plein déploiement (délai de 30 minutes) : celles d'un passage
# précédent sont retirées ici, sous le verrou, donc jamais celle d'un passage
# en cours (audit complet du 21/12/2026).
find "${TMPDIR:-/tmp}" -maxdepth 1 -name 'amend-maj-sortie.*' -user "$(id -u)" -delete 2>/dev/null || true

cd "$APP"
# Ménage de git au premier plan (21/12/2026) : lancé en arrière-plan, comme
# git le fait par défaut, il était tué à la fin du service avant d'avoir fini
# (11 635 objets en vrac, aucun ménage terminé depuis le 19/11), et une fois
# en tenant .git/HEAD.lock, ce qui a bloqué le déploiement de 70e6f6b. Vaut
# pour tous les git de ce passage, y compris ceux de deploy.sh et de la v2.
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=gc.autoDetach GIT_CONFIG_VALUE_0=false
# Veille de la v2 (11/11/2026) : à chaque passage qui a le verrou, y compris
# quand il n'y a rien à déployer (toutes les sorties tôt ci-dessous) et après
# un déploiement en échec, vérifie les services, la sauvegarde et la page
# publique, et prévient par courriel (v2/exploitation/prod/veiller.sh). Elle
# ne change jamais le code de sortie de ce script.
VEILLER="$APP/v2/exploitation/prod/veiller.sh"
ALERTER="$APP/v2/exploitation/prod/alerter.sh"
ESSAYER="$APP/v2/exploitation/prod/essayer.sh"
trap '[[ -f "$VEILLER" ]] && bash "$VEILLER" || true' EXIT
git fetch -q origin main
# La veille alerte si le dépôt n'a plus pu être lu depuis longtemps (clé retirée, GitHub
# injoignable) : sans cette date, les déploiements s'arrêteraient sans un mot (audit du 27/12/2026).
[[ -d /opt/amend/veille-v2 ]] && date -u +%Y-%m-%dT%H:%M:%SZ > /opt/amend/veille-v2/depot-lu || true
CIBLE=$(git rev-parse origin/main)
empreinte() { sha256sum "$1" 2>/dev/null | cut -c1-16 || echo absent; }
ENV1=$(empreinte "$APP/.env")
ENV2=$(empreinte /opt/amend/v2.env)
# État : commit tenté, empreintes des deux fichiers d'environnement, puis où en
# est ce déploiement (« encours », « fait », « echec », « interrompu » ; absent :
# état d'avant le 19/11/2026).
read -r FAIT FAIT_ENV1 FAIT_ENV2 FAIT_ETAT < "$ETAT" 2>/dev/null || { FAIT=""; FAIT_ENV1=""; FAIT_ENV2=""; FAIT_ETAT=""; }
# Un déploiement resté « encours » a été coupé (panne, mémoire, délai du service) :
# il n'est pas retenté (comme un échec), mais il est signalé, une fois (audit du 16/11/2026).
if [[ "$FAIT_ETAT" == "encours" ]]; then
  echo "$FAIT $FAIT_ENV1 $FAIT_ENV2 interrompu" > "$ETAT"
  echo "⚠ le déploiement de ${FAIT:0:7} a été interrompu avant sa fin"
  [[ -f "$ALERTER" ]] && bash "$ALERTER" "le déploiement de ${FAIT:0:7} a été interrompu" \
    "Le déploiement automatique du commit ${FAIT:0:7} a commencé et ne s'est pas terminé (panne, mémoire ou délai du service).
Il n'est pas retenté : le prochain essai attend un nouveau commit sur main.
À voir sur le VPS : journalctl -u amend-maj -n 80, et la version servie (/api/config)." || true
fi
[[ "$CIBLE" == "$FAIT" && "$ENV1" == "$FAIT_ENV1" && "$ENV2" == "$FAIT_ENV2" ]] && exit 0

# Ne reconstruire que ce qui a changé (10/11/2026 : chaque fusion construisait
# v1 et v2 sur le VPS, plus de 8 minutes de machine saturée, les deux sites
# ralentis). Sans commit précédent connu, tout est reconstruit.
if [[ -n "$FAIT" ]] && git merge-base --is-ancestor "$FAIT" "$CIBLE" 2>/dev/null; then
  CHANGE=$(git diff --name-only "$FAIT" "$CIBLE")
else
  CHANGE="(tout)"
fi
a_change() { [[ "$CHANGE" == "(tout)" ]] || grep -qE "$1" <<< "$CHANGE"; }
# v1 : son code, ses dépendances, son script de livraison.
V1=0 V2=0
a_change '^(client|server|shared)/|^deploy/deploy\.sh$|^package(-lock)?\.json$' && V1=1
[[ -n "$FAIT_ENV1" && "$ENV1" != "$FAIT_ENV1" ]] && V1=1
# v2 : tout v2/, et le flux de tests qui attend la nouvelle version en ligne.
a_change '^v2/|^\.github/workflows/v2\.yml$' && V2=1
[[ -n "$FAIT_ENV2" && "$ENV2" != "$FAIT_ENV2" ]] && V2=1
# Le passage précédent n'est pas allé au bout (échec, interruption) : ce qu'il devait livrer de la v2
# ne l'est peut-être pas, même si ce commit-ci n'y touche pas (audit du 27/12/2026). La v1 est figée.
[[ -n "$FAIT_ETAT" && "$FAIT_ETAT" != fait ]] && V2=1

# Les clients sont construits par GitHub Actions (.github/workflows/livraison.yml,
# 10/11/2026), sur la branche `livraison` : on attend celle de ce commit, deux
# ou trois minutes après la fusion. Sans elle au bout de 30 minutes (CI en
# panne), on construit sur place, comme avant, pour ne jamais rester bloqué.
LIVRAISON=""
if (( V1 || V2 )); then
  git fetch -q origin livraison 2>/dev/null || true
  if [[ "$(git show origin/livraison:COMMIT 2>/dev/null)" == "$CIBLE" ]]; then
    LIVRAISON=origin/livraison
  else
    # Fichier posé par l'installeur (audit du 04/12/2026 : plus de nom fixe dans /tmp) ; l'ancien
    # emplacement sert tant que l'installeur n'a pas été relancé.
    ATTENTE=/opt/amend/deploiement-auto.attente
    [[ -w "$ATTENTE" ]] || ATTENTE=/tmp/amend-livraison-attente
    read -r A_CIBLE A_DEPUIS < "$ATTENTE" 2>/dev/null || { A_CIBLE=""; A_DEPUIS=0; }
    if [[ "$A_CIBLE" != "$CIBLE" ]]; then
      echo "$CIBLE $(date +%s)" > "$ATTENTE"
      echo "→ $(git log --oneline -1 "$CIBLE") : livraison pas encore construite (GitHub Actions), nouvel essai dans 5 minutes"
      exit 0
    fi
    if (( $(date +%s) - A_DEPUIS < 1800 )); then exit 0; fi
    echo "⚠ pas de livraison pour ${CIBLE:0:7} après 30 minutes (onglet Actions, flux « livraison ») : construction sur place"
  fi
fi
export AMEND_LIVRAISON="$LIVRAISON"

echo "→ déploiement automatique de $(git log --oneline -1 "$CIBLE")${LIVRAISON:+ (clients construits par GitHub Actions)}"
echo "$CIBLE $ENV1 $ENV2 encours" > "$ETAT"
# Le service installé doit être celui du dépôt (limites de mémoire et de
# disque, 10/11/2026) : seul root peut le remettre à jour.
A_INSTALLER=""
for u in deploy/auto/amend-maj.service deploy/auto/amend-maj.timer \
  v2/exploitation/prod/amend-v2-sauvegarde.service v2/exploitation/prod/amend-v2-sauvegarde.timer \
  v2/exploitation/prod/amend-v2-essai-restauration.service \
  v2/exploitation/prod/amend-v2-proton.service v2/exploitation/prod/amend-v2-proton.timer \
  v2/exploitation/prod/amend-v2.service v2/exploitation/prod/amend-v2-collab.service; do
  # Le fichier du commit visé, pas celui d'avant la mise à jour du dépôt (audit du 27/12/2026).
  git show "$CIBLE:$u" 2>/dev/null | cmp -s - "/etc/systemd/system/$(basename "$u")" || A_INSTALLER+=" $(basename "$u")"
done
# De même les scripts que root lance chaque nuit : une copie hors du dépôt, que `amend` ne peut pas écrire.
for f in restaurer.sh lire-env.sh; do
  git show "$CIBLE:v2/exploitation/prod/$f" 2>/dev/null | cmp -s - "/usr/local/lib/amend-v2/$f" || A_INSTALLER+=" $f"
done
# Une ligne au journal ne suffit pas (audit du 04/12/2026) : un courriel, une fois par commit
# (ce passage-ci est le seul qui déploie ce commit).
if [[ -n "$A_INSTALLER" ]]; then
  echo "⚠ services à remettre à jour :$A_INSTALLER : sudo bash deploy/auto/installer.sh (une fois)"
  [[ -f "$ALERTER" ]] && bash "$ALERTER" "des services installés ne sont plus ceux du dépôt ($(git log --format=%h -1 "$CIBLE"))" \
    "Le déploiement automatique continue, mais ces fichiers ont changé dans le dépôt et seul root peut les poser :
$A_INSTALLER

À faire une fois, sur le VPS :
cd /opt/amend/app && sudo bash deploy/auto/installer.sh" || true
fi


# Lance un déploiement ; s'il échoue, prévient les administrateurs par courriel
# (le commit visé et les dernières lignes du journal, sans secret : alerter.sh
# masque en plus les adresses de bases et la clé), puis sort avec le même code.
lancer() { # nom commande...
  local nom=$1 rc=0 sortie
  shift
  sortie=$(mktemp -t amend-maj-sortie.XXXXXX)
  "$@" 2>&1 | tee "$sortie" || rc=$?
  if (( rc != 0 )); then
    [[ -f "$ALERTER" ]] && bash "$ALERTER" "le déploiement de la $nom a échoué ($(git log --format=%h -1 "$CIBLE"))" \
      "Le déploiement automatique de la $nom a échoué (code $rc) pour le commit $(git log --oneline -1 "$CIBLE").
Ce commit n'est pas retenté : le prochain essai attend un nouveau commit sur main (un correctif, ou l'annulation du commit fautif).
À voir sur le VPS : journalctl -u amend-maj -n 80

Dernières lignes :
$(tail -n 15 "$sortie")" || true
    rm -f "$sortie"
    echo "$CIBLE $ENV1 $ENV2 echec" > "$ETAT"
    exit "$rc"
  fi
  rm -f "$sortie"
}
# Un déploiement de la v2 redémarre ses services : la veille ne compare pas leurs
# compteurs de redémarrage pour ce passage (voir veiller.sh).
[[ $V2 -eq 1 ]] && export AMEND_VEILLE_DEPLOYE=1

if [[ $V1 -eq 1 ]]; then
  OPTION=""
  [[ -n "$FAIT_ENV1" && "$ENV1" != "$FAIT_ENV1" ]] && OPTION="--restart"
  lancer v1 "$APP/deploy/deploy.sh" $OPTION
else
  echo "→ v1 : rien à reconstruire (documentation, v2 ou tests seulement)"
  # Au commit visé, pas plus loin : une fusion arrivée depuis attend le passage suivant (27/12/2026).
  # Un échec ici (verrou de git resté en place, 21/12/2026) prévient avec le
  # message de git, au lieu d'un « interrompu » au passage suivant.
  lancer "mise à jour du dépôt" git merge -q --ff-only "$CIBLE"
fi
if [[ $V2 -eq 1 ]]; then
  lancer v2 bash "$APP/v2/exploitation/prod/deployer.sh"
  # Essai en ligne (tests/en-ligne, comptes d'essai) : une alerte par courriel
  # s'il échoue, sans jamais faire échouer ce déploiement ni revenir en arrière.
  [[ -f "$ESSAYER" ]] && { bash "$ESSAYER" || true; }
else
  echo "→ v2 : rien à reconstruire"
fi
echo "$CIBLE $ENV1 $ENV2 fait" > "$ETAT"
echo "✓ en ligne : $(git log --oneline -1)"
}
principal "$@"; exit
