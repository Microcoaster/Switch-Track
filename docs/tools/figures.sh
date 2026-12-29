#!/bin/bash
# Toutes les figures fixes du README : la bannière, les titres de section,
# le brochage de l'ESP32 (brochage.py), les planches de la carte
# (atelier/planches.sh) et celles de la maquette 3D (vues3d.py).
#
#   bash docs/tools/figures.sh
#
# Rien n'est rendu en 3D ici : les planches repartent des vues déjà faites,
# dans docs/tools/src. Pour refaire ces vues : vues3d.py et atelier/photos.py.
#
# Chaque texte porte ses deux langues, t <français> <anglais>.
source "$(dirname "${BASH_SOURCE[0]}")/rendu.sh"
[ -f "$CH" ] || CH="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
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
.mk sup{font:500 9px/1 'Space Grotesk',sans-serif;letter-spacing:.4px;color:#8A8A92;margin-left:5px;vertical-align:9px}
h1{font-family:Syne,sans-serif;font-weight:800;font-size:60px;line-height:1;letter-spacing:1px;color:#FFFFFF}
.sl{font-family:'Space Grotesk',sans-serif;font-size:25px;line-height:1.5;color:#C6CCD6;margin-top:20px}
.pl{display:flex;gap:8px;margin-top:24px}
.pl span{font-family:'Space Grotesk',sans-serif;font-size:12.5px;font-weight:500;letter-spacing:.6px;
  color:#D8D8DE;border:1px solid #FFFFFF2A;background:#FFFFFF0C;border-radius:6px;padding:6px 11px}
.ln{position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,#FFFFFF 0%,#8A8A92 40%,transparent 90%)}
</style></head><body>
<div class="w"><div class="grille"></div>
<div class="cat"><b>$(t 'CARTE' 'BOARD')</b><b>$(t 'MAQUETTE 3D' '3D MODEL')</b><b>FIRMWARE</b></div>
<div class="in"><div class="logo"><img src="$SRC/logo.png"></div>
<div><div class="mk">Micro<em>Coaster</em><sup>TM</sup></div><h1>SWITCH TRACK</h1>
<p class="sl">$(t "Le module d'aiguillage : sa carte, sa maquette 3D, son firmware." 'The track switch module: its board, its 3D model, its firmware.')</p>
<div class="pl"><span>ESP32</span><span>USB-C</span><span>2 × 18650</span><span>$(t '4 couches' '4 layers')</span><span>$(t '189 composants' '189 components')</span><span>$(t 'Matériel libre' 'Open hardware')</span><span>v1.0</span></div></div></div>
<div class="ln"></div></div>
HTML
pied; } > "$D/html/banniere.html"
rendre banniere.html "$DOCS/banniere.png"

# ------------------------------------------------------ titres de section
# Un titre, un filet, et sa place dans la page, à droite. Sans marge : le titre tombe sur
# le bord du texte. Grand, parce qu'un téléphone réduit l'image à 350 points de large.
bandeau () {
{ entete 1280; cat <<HTML
<style>
.w{height:150px;display:flex;flex-direction:column;justify-content:flex-end;gap:20px}
.l{display:flex;align-items:baseline;justify-content:space-between}
h2{font-family:Syne,sans-serif;font-weight:800;font-size:58px;line-height:1.15;letter-spacing:.2px;white-space:nowrap}
.n{font-family:'Space Grotesk',sans-serif;font-weight:500;font-size:30px;letter-spacing:2px;white-space:nowrap;color:#98A2B0;font-feature-settings:'tnum'}
.n b{color:#F0F1F3;font-weight:600}
.r{height:2px;background:linear-gradient(90deg,#F0F1F3 0,#F0F1F3 96px,#30363D 96px,#30363D 100%);margin-bottom:14px}
</style></head><body>
<div class="w"><div class="l"><h2>$2</h2><span class="n"><b>$1</b> / $3</span></div><div class="r"></div></div>
HTML
pied; } > "$D/html/s$1.html"
rendre "s$1.html" "$DOCS/sections/s$1.png"
}

# ====================================================== les appels
TITRES_FR=("Le module" "Comment il bascule" "La maquette 3D" "La carte électronique" "Prises et broches" "Le firmware" "Essayer sur un PC" "Fichiers et mise en service" "Méthode, licences et auteur")
TITRES_EN=("The module" "How it switches" "The 3D model" "The electronics board" "Connectors and pins" "The firmware" "Trying it on a PC" "Files and bring-up" "Method, licences and author")
n=1
for i in "${!TITRES_FR[@]}"; do bandeau "$(printf '%02d' $n)" "$(t "${TITRES_FR[$i]}" "${TITRES_EN[$i]}")" "$(printf '%02d' ${#TITRES_FR[@]})"; n=$((n+1)); done

python "$D/brochage.py" $LANGUE && rendre brochage.html "$DOCS/schemas/brochage.png" 1168

# la version anglaise : le même script, avec LANGUE=en. Puis ce qui fait déjà
# les deux langues d'un coup : les planches de la carte, celles de la maquette.
if [ -z "$LANGUE" ]; then
  LANGUE=en bash "${BASH_SOURCE[0]}"
  bash "$D/atelier/planches.sh"
  python "$D/vues3d.py" --planches
fi
exit 0
