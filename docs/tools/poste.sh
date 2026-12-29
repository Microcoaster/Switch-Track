#!/bin/bash
# Les deux captures du poste de conduite : la liste des modules et le
# pupitre d'un module, en démonstration (modules fictifs, aucun ordre envoyé).
#
#   bash docs/tools/poste.sh
#
# Le script lance le serveur du banc d'essai sur des ports à part (8461,
# 8462, 2461), sans toucher à un banc déjà ouvert, puis l'arrête. Il faut
# avoir fait « npm ci --ignore-scripts » dans tools/banc ; la variable BANC
# désigne une autre copie de ce dossier. La page n'existe qu'en français :
# les deux README montrent les mêmes images.
D="$(cd "$(dirname "${BASH_SOURCE[0]}")" && (pwd -W 2>/dev/null || pwd))"
SORTIE="$D/../schemas"
BANC="${BANC:-$D/../../tools/banc}"
NAV="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
[ -x "$NAV" ] || NAV="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
TMP_POSTE="$(mktemp -d)"; T="$(cygpath -m "$TMP_POSTE" 2>/dev/null || echo "$TMP_POSTE")"

WEB_PORT=8461 FIRMWARE_PORT=8462 MQTT_PORT=2461 MC_DONNEES="$T/donnees.json" node "$BANC/serveur.js" >"$T/serveur.log" 2>&1 &
SERVEUR=$!
trap 'kill $SERVEUR 2>/dev/null; rm -rf "$TMP_POSTE"' EXIT
for _ in $(seq 40); do grep -q 'Banc prêt' "$T/serveur.log" && break; sleep .25; done
grep -q 'Banc prêt' "$T/serveur.log" || { cat "$T/serveur.log" >&2; exit 1; }

# photo <sortie.png> <page> : 1440 x 900, deux fois plus dense
photo () {
  "$NAV" --headless=new --enable-unsafe-swiftshader --no-first-run --user-data-dir="$T/navigateur" --hide-scrollbars \
    --force-device-scale-factor=2 --window-size=1440,900 --timeout=15000 --virtual-time-budget=15000 \
    --screenshot="$T/$1" "http://127.0.0.1:8461/poste/$2" >/dev/null 2>&1
  [ -s "$T/$1" ] || { echo "  ÉCHEC : $1" >&2; return 1; }
  python -c "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],optimize=True)" "$T/$1" "$SORTIE/$1"
  echo "  schemas/$1"
}
photo poste-liste.png   'boitiers.html?demo=1&cas=calme'
photo poste-boitier.png 'boitier.html?demo=1&cas=calme#/MC-ST-DE0002'
