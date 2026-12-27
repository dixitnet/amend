#!/bin/bash
# Installation unique du déploiement automatique, en root, sur le VPS :
#   cd /opt/amend/app && git pull --ff-only && sudo bash deploy/auto/installer.sh
# Idempotent. Pour revenir en arrière :
#   sudo systemctl disable --now amend-maj.timer amend-v2-sauvegarde.timer amend-v2-proton.timer && sudo rm /etc/sudoers.d/amend-deploiement \\
#     /etc/systemd/system/amend-maj.{service,timer} /etc/systemd/system/amend-v2-sauvegarde.{service,timer} && sudo systemctl daemon-reload
# (les services amend-v2 et amend-v2-collab restent : ils servent le site.)
set -euo pipefail
ICI=$(cd "$(dirname "$0")" && pwd)
[[ $EUID -eq 0 ]] || { echo "✗ à lancer avec sudo"; exit 1; }

echo "→ sudo sans mot de passe pour amend, limité aux redémarrages des services"
REGLE=$(mktemp)
cat > "$REGLE" <<FIN
# Déploiement automatique d'amend.ink (deploy/auto) : seulement ces commandes.
amend ALL=(root) NOPASSWD: /usr/bin/systemctl restart amend, /usr/bin/systemctl status amend --no-pager -l, /usr/bin/systemctl restart amend-v2 amend-v2-collab
FIN
visudo -cf "$REGLE" >/dev/null
install -m 440 -o root -g root "$REGLE" /etc/sudoers.d/amend-deploiement
rm -f "$REGLE"

echo "→ fichiers d'état"
# Lisibles par amend seul : l'état porte des empreintes des fichiers d'environnement
# (audit complet du 21/12/2026).
for f in /opt/amend/deploiement-auto.etat /opt/amend/deploiement-auto.verrou /opt/amend/deploiement-auto.attente; do
  touch "$f" && chown amend:amend "$f" && chmod 600 "$f"
done

echo "→ service et minuteur"
install -m 644 "$ICI/amend-maj.service" /etc/systemd/system/amend-maj.service
install -m 644 "$ICI/amend-maj.timer" /etc/systemd/system/amend-maj.timer
# Sauvegarde nocturne de la v2 (10/11/2026), autonome de la v1 depuis le
# 04/12/2026 : ses dossiers, son essai de restauration, son envoi sur Proton
# (v2/exploitation/prod/SAUVEGARDE.md).
V2PROD="$ICI/../../v2/exploitation/prod"
install -d -m 700 -o amend -g amend /opt/amend/sauvegardes-v2 /opt/amend/sauvegardes-v2/courante /opt/amend/sauvegardes-v2/proton
if [[ ! -d /opt/amend/veille-v2 ]]; then
  install -d -m 700 -o amend -g amend /opt/amend/veille-v2
  # L'état de la veille suit (incidents ouverts, compteurs) : pas de second courriel « en place ».
  if [[ -d /opt/amend/data/v2/veille ]]; then
    cp -a /opt/amend/data/v2/veille/. /opt/amend/veille-v2/
    chown -R amend:amend /opt/amend/veille-v2
    rm -rf /opt/amend/data/v2/veille
  fi
fi
# Les réglages de l'envoi sur Proton : ceux de la v1 (même compte, même session), sans ses dossiers.
CONF_V1=/home/amend/.config/amend-proton.conf
CONF_V2=/home/amend/.config/amend-v2-proton.conf
if [[ ! -e "$CONF_V2" && -r "$CONF_V1" ]]; then
  # Écrit à côté, puis renommé ; grep rend 1 quand il ne reste aucune ligne (audit du 27/12/2026).
  (umask 077; { grep -vE '^[[:space:]]*(export[[:space:]]+)?(DEST|PROTON_DEST)=' "$CONF_V1" || true; } > "$CONF_V2.neuf")
  chown amend:amend "$CONF_V2.neuf"
  mv "$CONF_V2.neuf" "$CONF_V2"
fi
# L'essai de restauration de la nuit tourne en root : il lance une copie qui appartient à root, jamais le
# fichier du dépôt, que le compte `amend` peut écrire (audit du 27/12/2026). maj.sh signale tout écart.
install -d -m 755 -o root -g root /usr/local/lib/amend-v2
for f in restaurer.sh lire-env.sh; do
  install -m 644 -o root -g root "$V2PROD/$f" "/usr/local/lib/amend-v2/$f"
done
for u in amend-v2-sauvegarde.service amend-v2-sauvegarde.timer amend-v2-essai-restauration.service amend-v2-proton.service amend-v2-proton.timer; do
  install -m 644 "$V2PROD/$u" "/etc/systemd/system/$u"
done
# Le service du serveur de la v2 (dépendance à PostgreSQL, 10/11/2026) : pris en
# compte à son prochain redémarrage, que fait chaque déploiement de la v2.
install -m 644 "$V2PROD/amend-v2.service" /etc/systemd/system/amend-v2.service
# De même celui de la collaboration (audit du 16/11/2026 : il n'était installé qu'à la
# première installation de la v2, et ses changements n'étaient ni posés ni signalés).
install -m 644 "$V2PROD/amend-v2-collab.service" /etc/systemd/system/amend-v2-collab.service
systemctl daemon-reload
systemctl enable --now amend-maj.timer amend-v2-sauvegarde.timer amend-v2-proton.timer

echo "→ première sauvegarde de la base de la v2, puis essai de restauration"
systemctl start amend-v2-sauvegarde.service || { echo "✗ la sauvegarde a échoué : journalctl -u amend-v2-sauvegarde -n 30"; exit 1; }
bash /usr/local/lib/amend-v2/restaurer.sh --essai | { grep -v NOTICE || true; } ||
  { echo "✗ l'essai de restauration a échoué : la sauvegarde de cette nuit ne se restaure pas (voir les lignes ci-dessus)"; exit 1; }
ls -la /opt/amend/sauvegardes-v2/courante

echo "→ premier passage (déploie main s'il ne l'est pas encore)"
systemctl start amend-maj.service || { echo "✗ le premier passage a échoué : journalctl -u amend-maj -n 50"; exit 1; }
journalctl -u amend-maj --since '20 min ago' --no-pager | tail -5
echo "✓ déploiement automatique en place : main est déployé dans les 5 minutes environ qui suivent chaque fusion ; base de la v2 sauvegardée chaque nuit"
