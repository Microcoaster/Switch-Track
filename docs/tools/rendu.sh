#!/bin/bash
# Le moteur commun, repris du dépôt AESTHETICS : une page HTML devient une
# image, capturée par Chrome sans affichage, deux fois plus dense que sa
# taille d'affichage.
#
# La hauteur d'une figure dépend de son contenu. La page l'écrit dans son
# <title> une fois les polices chargées ; --dump-dom la lit, la capture
# suit à cette hauteur exacte. --virtual-time-budget est indispensable :
# sans lui, Chrome capture avant l'arrivée des polices de Google Fonts.
#
#   source docs/tools/rendu.sh
#   rendre <fichier.html> <sortie.png> [largeur]
#
# Chaque texte porte ses deux langues, t <français> <anglais>. Avec
# LANGUE=en, l'image va dans docs/en/ au lieu de docs/.
D="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CH="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
B="$(cd "$D" && pwd -W 2>/dev/null || pwd)"
DOCS="$(cd "$D/.." && pwd -W 2>/dev/null || pwd)"
mkdir -p "$D/html"
t () { if [ "$LANGUE" = en ]; then printf '%s' "$2"; else printf '%s' "$1"; fi; }

# Le haut commun de toutes les pages : les polices, le fond de GitHub en
# thème sombre, et les couleurs. Noir, gris et blanc ; la couleur ne sert
# qu'à dire quelque chose (un défaut, une autorisation, une LED).
entete () {
cat <<HTML
<!doctype html><html lang="fr"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${1:-1280}px;background:#0D1117;color:#F5F5F7}
:root{--rouge:#FF453A;--vert:#3FAE4A;--carte:#15171C;--bord:#26282E;--texte:#9A9AA2;--titre:#F5F5F7}
.mono{font-family:'JetBrains Mono',monospace}
.sans{font-family:'Space Grotesk',sans-serif}
</style>
HTML
}

pied () {
cat <<'HTML'
<script>document.fonts.ready.then(()=>{setTimeout(()=>{
  document.title='H'+Math.ceil(document.documentElement.getBoundingClientRect().height);},300);});</script>
</body></html>
HTML
}

rendre () {
  local page pre="" sortie="$2" largeur="${3:-1280}" H
  page="$(basename "$1")"
  if [ "$LANGUE" = en ]; then
    mv "$D/html/$page" "$D/html/en-$page"; page="en-$page"
    sortie="$DOCS/en/${sortie#"$DOCS"/}"
  fi
  mkdir -p "$(dirname "$sortie")"
  local url="file:///$B/html/$page"
  H="$("$CH" --headless=new --disable-gpu --allow-file-access-from-files --virtual-time-budget=12000 --dump-dom "$url" 2>/dev/null \
      | grep -o '<title>H[0-9]*' | grep -o '[0-9]*' | head -1)"
  [ -z "$H" ] && { echo "  ÉCHEC de la mesure : $page" >&2; return 1; }
  "$CH" --headless=new --disable-gpu --allow-file-access-from-files --hide-scrollbars --virtual-time-budget=12000 \
    --force-device-scale-factor=2 --default-background-color=00000000 --screenshot="$sortie" --window-size="$largeur,$H" "$url" >/dev/null 2>&1
  echo "  ${sortie#"$DOCS"/}  ${largeur}x${H}"
}
