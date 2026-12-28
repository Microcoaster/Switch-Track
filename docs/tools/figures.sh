#!/bin/bash
# Toutes les figures fixes du README : la bannière, les titres de section,
# les plans de la maquette 3D, et les planches techniques (planches.py).
#
#   bash docs/tools/figures.sh
#
# Chaque texte porte ses deux langues, t <français> <anglais>.
source "$(dirname "${BASH_SOURCE[0]}")/rendu.sh"
SRC="file:///$B/src"
ICONES='<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,500,1,0" rel="stylesheet">'

# ------------------------------------------------------------- bannière
# En noir et blanc, sans couleur d'accent, sur le modèle de la carte
# MicroCoaster du README de profil : même logo, même plaque, même titre.
# Pas de chiffres dans le titre : ceux de Syne sont mauvais.
{ entete 1280; cat <<HTML
<style>
.w{width:1280px;height:340px;position:relative;overflow:hidden;
   background:radial-gradient(52% 140% at 9% 0%,#FFFFFF12 0%,transparent 60%),linear-gradient(135deg,#0B0C0F 0%,#0B0C0F 55%,#040405 100%)}
.grille{position:absolute;inset:0;opacity:.5;
  background-image:linear-gradient(#FFFFFF0B 1px,transparent 1px),linear-gradient(90deg,#FFFFFF0B 1px,transparent 1px);
  background-size:46px 46px;-webkit-mask-image:radial-gradient(70% 100% at 8% 50%,#000 0%,transparent 72%)}
.cat{position:absolute;top:26px;right:30px;display:flex;gap:8px}
.cat b{font-family:'JetBrains Mono',monospace;font-weight:500;font-size:12px;letter-spacing:2.2px;
  color:#E6E6EA;border:1px solid #FFFFFF3A;background:#FFFFFF10;border-radius:5px;padding:7px 13px}
.in{position:absolute;inset:0;display:flex;align-items:center;gap:48px;padding:0 66px}
.logo{width:150px;height:150px;flex-shrink:0;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 0 30px #FFFFFF30)}
.logo img{width:146px;height:146px;object-fit:cover;border-radius:30px;border:1px solid #FFFFFF24;box-shadow:0 12px 32px #000C}
.mk{font-family:Syne,sans-serif;font-weight:800;font-size:19px;letter-spacing:.4px;color:#B9B9C1;margin-bottom:10px}
.mk em{font-style:normal;color:#8A8A92}
h1{font-family:Syne,sans-serif;font-weight:800;font-size:60px;line-height:1;letter-spacing:1px;color:#FFFFFF}
.sl{font-family:'Space Grotesk',sans-serif;font-size:23px;line-height:1.55;color:#9A9AA2;margin-top:18px}
.sl b{font-weight:500;color:#EDEDF0}
.pl{display:flex;gap:8px;margin-top:18px}
.pl span{font-family:'Space Grotesk',sans-serif;font-size:12.5px;font-weight:500;letter-spacing:.6px;
  color:#D8D8DE;border:1px solid #FFFFFF2A;background:#FFFFFF0C;border-radius:6px;padding:6px 11px}
.ln{position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,#FFFFFF 0%,#8A8A92 40%,transparent 90%)}
</style></head><body>
<div class="w"><div class="grille"></div>
<div class="cat"><b>$(t 'CARTE' 'BOARD')</b><b>$(t 'MAQUETTE 3D' '3D MODEL')</b><b>FIRMWARE</b></div>
<div class="in"><div class="logo"><img src="$SRC/logo.png"></div>
<div><div class="mk">Micro<em>Coaster</em>™</div><h1>SWITCH TRACK</h1>
<p class="sl"><b>$(t 'Un vérin. Deux accus. Un aiguillage.' 'One actuator. Two cells. One track switch.')</b><br>$(t "Le module d'aiguillage : sa carte, sa maquette 3D, son firmware." 'The track switch module: its board, its 3D model, its firmware.')</p>
<div class="pl"><span>ESP32</span><span>USB-C</span><span>2 × 18650</span><span>$(t '4 couches' '4 layers')</span><span>$(t '189 composants' '189 components')</span><span>$(t 'Matériel libre' 'Open hardware')</span><span>v1.0</span></div></div></div>
<div class="ln"></div></div>
HTML
pied; } > "$D/html/banniere.html"
rendre banniere.html "$DOCS/banniere.png"

# ------------------------------------------------------ titres de section
# Un titre, un filet, et sa place dans la page, en petit, à droite.
bandeau () {
{ entete 1280; cat <<HTML
<style>
.w{height:104px;padding:0 56px;display:flex;flex-direction:column;justify-content:flex-end;gap:16px}
.l{display:flex;align-items:baseline;justify-content:space-between}
h2{font-family:Syne,sans-serif;font-weight:800;font-size:34px;letter-spacing:.4px;white-space:nowrap}
.n{font-family:'Space Grotesk',sans-serif;font-weight:500;font-size:15px;letter-spacing:2.5px;color:#6B7482;font-feature-settings:'tnum'}
.n b{color:#F0F1F3;font-weight:600}
.r{height:1px;background:linear-gradient(90deg,#F0F1F3 0,#F0F1F3 64px,#30363D 64px,#30363D 100%);margin-bottom:14px}
</style></head><body>
<div class="w"><div class="l"><h2>$2</h2><span class="n"><b>$1</b> / $3</span></div><div class="r"></div></div>
HTML
pied; } > "$D/html/s$1.html"
rendre "s$1.html" "$DOCS/sections/s$1.png"
}

# ------------------------------------------------- les plans du module en 3D
# galerie <nom> <colonnes> <format> "fichier|légende" ... : des plans de la
# scène 3D du module (docs/tools/src/3d-*.jpg), chacun avec son étiquette.
# L'image sort en JPEG : ce sont des photos, un PNG pèserait trois fois plus.
galerie () {
local nom="$1" col="$2" fmt="$3"; shift 3
local cartes="" e f lg p
for e in "$@"; do IFS='|' read -r f lg <<< "$e"; cartes+="<div class=\"c\"><img src=\"$SRC/3d-$f.jpg\"><span>$lg</span></div>"; done
{ entete 1280; cat <<HTML
<style>
.w{padding:14px 56px;display:grid;grid-template-columns:repeat($col,1fr);gap:14px}
.c{position:relative;aspect-ratio:$fmt;border-radius:14px;overflow:hidden;border:1px solid #34363D;background:#F1F1F0}
.c img{width:100%;height:100%;object-fit:cover;display:block}
span{position:absolute;left:12px;bottom:12px;font-family:'JetBrains Mono',monospace;font-weight:500;font-size:10.5px;letter-spacing:1.6px;text-transform:uppercase;
  color:#F5F5F7;background:#0D1117EB;border:1px solid #FFFFFF2A;border-radius:6px;padding:6px 10px}
</style></head><body><div class="w">$cartes</div>
HTML
pied; } > "$D/html/$nom.html"
rendre "$nom.html" "$DOCS/schemas/$nom.png"
p="$DOCS/schemas/$nom.png"; [ "$LANGUE" = en ] && p="$DOCS/en/schemas/$nom.png"
python -c "import sys,os;from PIL import Image;p=sys.argv[1];Image.open(p).convert('RGB').save(p[:-3]+'jpg',quality=90,optimize=True);os.remove(p)" "$p"
}

# ====================================================== les appels
galerie module-3d 1 2/1 "large|$(t "Le module sur son circuit : l'aiguillage, la voie déviée et le spike" 'The module on its layout: the switch, the diverging track and the spike')"
galerie plans-3d 2 3/2 "train|$(t "Le train s'engage sur l'aiguillage" 'The train enters the switch')" "spike|$(t 'Le train dans le spike' 'The train up the spike')" \
  "coupe|$(t 'Vue en coupe : la carte sur son support' 'Cutaway: the board on its mount')" "dessus|$(t 'Voie retirée : la carte et son câblage' 'Track removed: the board and its wiring')"

TITRES_FR=("Le module" "Comment il bascule" "La maquette 3D" "La carte électronique" "Le firmware" "Fichiers et mise en service" "Méthode, licences et auteur")
TITRES_EN=("The module" "How it switches" "The 3D model" "The electronics board" "Firmware" "Files and bring-up" "Method, licences and author")
n=1
for i in "${!TITRES_FR[@]}"; do bandeau "$(printf '%02d' $n)" "$(t "${TITRES_FR[$i]}" "${TITRES_EN[$i]}")" "$(printf '%02d' ${#TITRES_FR[@]})"; n=$((n+1)); done

python "$D/planches.py" $LANGUE
for p in reperes cotes couches energie charge mouvement; do rendre "$p.html" "$DOCS/schemas/$p.png"; done

# la version anglaise : le même script, avec LANGUE=en
[ -z "$LANGUE" ] && LANGUE=en bash "${BASH_SOURCE[0]}"
exit 0
