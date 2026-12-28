#!/bin/bash
# Toutes les figures fixes du README : la bannière, les bandeaux de section,
# les tuiles du sommaire, les grilles, la séquence, le brochage, la carte et
# ses repères, la vue éclatée des couches, le double verrou de charge.
# C'est le seul fichier à ouvrir pour changer un texte des figures fixes.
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

# -------------------------------------------------------------- bandeaux
bandeau () {
{ entete 1280; cat <<HTML
<style>
.w{height:118px;display:flex;flex-direction:column;justify-content:center;gap:18px;padding:0 60px}
.l{display:flex;align-items:center;gap:20px;height:40px}
.ix{width:52px;height:40px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-family:'JetBrains Mono',monospace;
  font-size:15px;color:#F5F5F7;border:1.5px solid #FFFFFF66;background:#FFFFFF14;border-radius:6px}
h2{font-family:Syne,sans-serif;font-weight:800;font-size:29px;letter-spacing:5px;text-transform:uppercase;white-space:nowrap}
.r{height:2px;display:flex}.r .a{width:52px;background:#FFFFFF}.r .b{flex:1;background:linear-gradient(90deg,#4A4A52,#26282E 42%,transparent)}
</style></head><body>
<div class="w"><div class="l"><div class="ix">$1</div><h2>$2</h2></div><div class="r"><i class="a"></i><i class="b"></i></div></div>
HTML
pied; } > "$D/html/s$1.html"
rendre "s$1.html" "$DOCS/sections/s$1.png"
}

# --------------------------------------------------------------- sommaire
# Une tuile par section : son icône, son numéro, son titre. Une image
# chacune, pour que chaque tuile du README mène à sa section.
tuile () {
{ entete 250; echo "$ICONES"; cat <<HTML
<style>
.c{height:64px;display:flex;align-items:center;gap:13px;padding:0 14px;background:var(--carte);border:1px solid var(--bord);border-radius:14px}
.ic{font-family:'Material Symbols Rounded';font-size:22px;width:38px;height:38px;flex-shrink:0;border-radius:11px;
  display:flex;align-items:center;justify-content:center;color:#F5F5F7;background:#FFFFFF14;border:1px solid #FFFFFF40;box-shadow:0 0 16px #FFFFFF14}
.n{font-family:'JetBrains Mono',monospace;font-size:11px;color:#B4B4BC;letter-spacing:1px}
h3{font-family:'Space Grotesk',sans-serif;font-size:14.5px;font-weight:600;line-height:1.2;margin-top:2px}
</style></head><body>
<div class="c"><span class="ic">$2</span><div><div class="n">$1</div><h3>$3</h3></div></div>
HTML
pied; } > "$D/html/sommaire-$1.html"
rendre "sommaire-$1.html" "$DOCS/sommaire/$1.png" 250
}

# ------------------------------------------------------------- les grilles
# grille <nom> <colonnes> "icône|titre|texte" ...
grille () {
local nom="$1" cols="$2"; shift 2
local cartes="" e ic ti tx
for e in "$@"; do
  IFS='|' read -r ic ti tx <<< "$e"
  cartes+="<div class=\"c\"><span class=\"ic\">$ic</span><div><h3>$ti</h3><p>$tx</p></div></div>"
done
{ entete 1280; echo "$ICONES"; cat <<HTML
<style>
.w{padding:22px 56px;display:grid;grid-template-columns:repeat($cols,1fr);gap:14px}
.c{background:var(--carte);border:1px solid var(--bord);border-radius:14px;padding:18px;display:flex;gap:15px;align-items:flex-start}
.ic{font-family:'Material Symbols Rounded';font-size:24px;width:46px;height:46px;flex-shrink:0;border-radius:13px;
  display:flex;align-items:center;justify-content:center;color:#F5F5F7;background:#FFFFFF14;border:1px solid #FFFFFF40;
  box-shadow:0 0 18px #FFFFFF12}
h3{font-family:'Space Grotesk',sans-serif;font-size:16px;font-weight:700;margin:2px 0 5px}
p{font-family:'Space Grotesk',sans-serif;font-size:13.5px;line-height:1.5;color:var(--texte)}
code{font-family:'JetBrains Mono',monospace;font-size:12.5px;color:#C9C9D0}
</style></head><body><div class="w">$cartes</div>
HTML
pied; } > "$D/html/$nom.html"
rendre "$nom.html" "$DOCS/schemas/$nom.png"
}

# fiches <nom> <colonnes> "repère|titre|badge|texte" ... : la même carte,
# avec un repère en chiffres à la place de l'icône, et un badge facultatif.
# Un badge qui commence par ! est une alerte, par + une autorisation.
fiches () {
local nom="$1" cols="$2"; shift 2
local cartes="" e ix ti bd tx cl
for e in "$@"; do
  IFS='|' read -r ix ti bd tx <<< "$e"
  cl=""; case "$bd" in '!'*) cl=" al"; bd="${bd#!}";; '+'*) cl=" ok"; bd="${bd#+}";; esac
  cartes+="<div class=\"c\"><span class=\"ix\">$ix</span><div><h3>$ti"
  [ -n "$bd" ] && cartes+="<span class=\"bd$cl\">$bd</span>"
  cartes+="</h3><p>$tx</p></div></div>"
done
{ entete 1280; cat <<HTML
<style>
.w{padding:22px 56px;display:grid;grid-template-columns:repeat($cols,1fr);gap:14px}
.c{background:var(--carte);border:1px solid var(--bord);border-radius:14px;padding:16px 18px;display:flex;gap:14px;align-items:flex-start}
.ix{font-family:'JetBrains Mono',monospace;font-weight:500;font-size:13px;letter-spacing:.5px;min-width:42px;height:32px;padding:0 9px;flex-shrink:0;border-radius:9px;
  display:flex;align-items:center;justify-content:center;white-space:nowrap;color:#F5F5F7;background:#FFFFFF14;border:1px solid #FFFFFF40}
h3{font-family:'Space Grotesk',sans-serif;font-size:15.5px;font-weight:700;margin:5px 0 5px;display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.bd{font-family:'JetBrains Mono',monospace;font-weight:500;font-size:10px;letter-spacing:1.2px;text-transform:uppercase;color:#8A8A92;border:1px solid #33353C;border-radius:4px;padding:2.5px 7px}
.bd.al{color:var(--rouge);border-color:#FF453A66}.bd.ok{color:#5FD06A;border-color:#3FAE4A88}
p{font-family:'Space Grotesk',sans-serif;font-size:13.5px;line-height:1.5;color:var(--texte)}
code{font-family:'JetBrains Mono',monospace;font-size:12.5px;color:#C9C9D0}
</style></head><body><div class="w">$cartes</div>
HTML
pied; } > "$D/html/$nom.html"
rendre "$nom.html" "$DOCS/schemas/$nom.png"
}

# ------------------------------------------------------------ la séquence
# sequence <nom> "Titre|Texte" ... : des étapes reliées par une flèche.
sequence () {
local nom="$1"; shift
local corps="" i=1 e ti tx
for e in "$@"; do
  IFS='|' read -r ti tx <<< "$e"
  [ $i -gt 1 ] && corps+='<div class="ar"><svg width="24" height="14" viewBox="0 0 26 14" fill="none"><path d="M0 7h22M17 2l5 5-5 5" stroke="#4A4A52" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'
  corps+="<div class=\"c\"><div class=\"ix\">$(printf '%02d' $i)</div><h3>$ti</h3><p>$tx</p></div>"
  i=$((i+1))
done
{ entete 1280; cat <<HTML
<style>
.w{padding:22px 56px;display:flex;align-items:stretch}
.c{flex:1;min-width:0;background:var(--carte);border:1px solid var(--bord);border-radius:14px;padding:18px 20px;display:flex;flex-direction:column;gap:9px}
.ix{font-family:'JetBrains Mono',monospace;font-size:11.5px;letter-spacing:2px;color:#B4B4BC}
h3{font-family:'Space Grotesk',sans-serif;font-size:17px;font-weight:700}
p{font-family:'Space Grotesk',sans-serif;font-size:13.5px;line-height:1.5;color:var(--texte)}
code{font-family:'JetBrains Mono',monospace;font-size:12.5px;color:#E6E6EA}
.ar{width:44px;flex-shrink:0;display:flex;align-items:center;justify-content:center}
</style></head><body><div class="w">$corps</div>
HTML
pied; } > "$D/html/$nom.html"
rendre "$nom.html" "$DOCS/schemas/$nom.png"
}

# ------------------------------------------------------------ le brochage
# brochage <nom> <titre gauche> <titre droite> "GPIO|Nom|Rôle" ... -- ...
# La carte au centre, les sorties à gauche, les entrées à droite.
brochage () {
local nom="$1" capL="$2" capR="$3"; shift 3
local left=() right=() side=L e
for e in "$@"; do
  if [ "$e" = "--" ]; then side=R; continue; fi
  if [ "$side" = L ]; then left+=("$e"); else right+=("$e"); fi
done
local nl=${#left[@]} nr=${#right[@]} n i y g nm ro boxes="" traces=""
n=$nl; [ $nr -gt $n ] && n=$nr
local H=$(( n*62 + 110 )) boardH=$(( n*62 + 26 ))
for ((i=0;i<nl;i++)); do
  IFS='|' read -r g nm ro <<< "${left[$i]}"; y=$(( 104 + i*62 ))
  boxes+="<div class=\"bx l\" style=\"top:$(( y - 25 ))px\"><div class=\"nm\">${nm}</div><div class=\"ro\">${ro}</div></div><div class=\"pin l\" style=\"top:$(( y - 12 ))px\">${g}</div>"
  traces+="<path d=\"M386 ${y}h104\"/><circle cx=\"386\" cy=\"${y}\" r=\"3.5\"/>"
done
for ((i=0;i<nr;i++)); do
  IFS='|' read -r g nm ro <<< "${right[$i]}"; y=$(( 104 + i*62 ))
  boxes+="<div class=\"bx r\" style=\"top:$(( y - 25 ))px\"><div class=\"nm\">${nm}</div><div class=\"ro\">${ro}</div></div><div class=\"pin r\" style=\"top:$(( y - 12 ))px\">${g}</div>"
  traces+="<path d=\"M790 ${y}h104\"/><circle cx=\"894\" cy=\"${y}\" r=\"3.5\"/>"
done
{ entete 1280; cat <<HTML
<style>
.w{height:${H}px;position:relative}
.brd{position:absolute;left:490px;top:60px;width:300px;height:${boardH}px;background:linear-gradient(160deg,#1A1C22 0%,#121317 100%);
     border:1px solid #33353C;border-radius:14px;display:flex;flex-direction:column;gap:18px;align-items:center;justify-content:center;overflow:hidden}
.brd::before{content:"";position:absolute;inset:0;opacity:.6;
  background-image:linear-gradient(#FFFFFF08 1px,transparent 1px),linear-gradient(90deg,#FFFFFF08 1px,transparent 1px);background-size:22px 22px}
.brd img{position:relative;width:74px;opacity:.9}
.brd span{position:relative;font-family:'JetBrains Mono',monospace;font-weight:500;font-size:19px;letter-spacing:2.4px;color:#E6E6EA;text-align:center;line-height:1.55}
.pin{position:absolute;height:24px;min-width:42px;padding:0 9px;display:flex;align-items:center;justify-content:center;border-radius:6px;
     font-family:'JetBrains Mono',monospace;font-size:12px;letter-spacing:.6px;color:#F5F5F7;background:#0D1117;border:1px solid #FFFFFF55;z-index:2}
.pin.l{left:469px}.pin.r{right:469px}
.bx{position:absolute;width:330px;height:50px;padding:7px 15px;background:var(--carte);border:1px solid var(--bord);border-radius:10px;
    display:flex;flex-direction:column;justify-content:center;gap:2px}
.bx.l{left:56px;text-align:right}.bx.r{right:56px}
.nm{font-family:'Space Grotesk',sans-serif;font-size:14.5px;font-weight:500;color:#EDEDF0;line-height:1.2}
.ro{font-family:'Space Grotesk',sans-serif;font-size:12.5px;color:#85858D;line-height:1.2}
.ov{position:absolute;inset:0;pointer-events:none}
.cap{position:absolute;top:26px;width:330px;font-family:'JetBrains Mono',monospace;font-size:10.5px;letter-spacing:1.6px;color:#6A6A72}
.cap.l{left:56px;text-align:right}.cap.r{right:56px}
</style></head><body><div class="w">
<div class="cap l">${capL}</div><div class="cap r">${capR}</div>
<div class="brd"><img src="$SRC/symbole.svg"><span>ESP32<br>SWITCH TRACK</span></div>
${boxes}
<svg class="ov" viewBox="0 0 1280 ${H}"><g stroke="#3A3A3F" stroke-width="1.6" fill="#3A3A3F">${traces}</g></svg>
</div>
HTML
pied; } > "$D/html/$nom.html"
rendre "$nom.html" "$DOCS/schemas/$nom.png"
}

# ------------------------------------------------- la carte et ses repères
# Les positions sont en pourcentage de l'image de dessus de la carte.
reperes () {
local pts="37.1,13.6 47.8,13.6 65.1,13.6 85.1,15.2 14.7,51.2 18.4,24.6 36.2,49.6 58.5,55.9 81.0,33.9 85.6,68.3 22.1,87.2 43.6,83.2 59.9,83.2 70.0,81.6 66.0,57.4"
local marques="" n=1 p
for p in $pts; do marques+="<i style=\"left:${p%,*}%;top:${p#*,}%\">$(printf '%02d' $n)</i>"; n=$((n+1)); done
{ entete 1280; cat <<HTML
<style>
.w{padding:34px 0 46px;display:flex;justify-content:center}
.z{position:relative;width:900px}.z img{width:100%;display:block;filter:drop-shadow(0 26px 40px #000)}
i{position:absolute;min-width:40px;height:27px;margin:-13px 0 0 -20px;padding:0 8px;display:flex;align-items:center;justify-content:center;border-radius:8px;
  font:500 14px 'JetBrains Mono',monospace;font-style:normal;letter-spacing:.6px;color:#0D1117;background:#FFFFFF;box-shadow:0 0 0 3px #0D1117AA,0 6px 16px #000C}
</style></head><body><div class="w"><div class="z"><img src="$SRC/dessus.webp">$marques</div></div>
HTML
pied; } > "$D/html/carte.html"
rendre carte.html "$DOCS/schemas/carte.png"
}

# ---------------------------------------- les quatre couches, vue éclatée
# Le vrai cuivre de la carte, tiré des Gerber. Le dessus et le dessous en
# blanc, les deux couches internes en gris.
eclatee () {
local plans="" n=4 k z c
for e in "bottom|-1.5|#8E8E93" "in2|-0.5|#C9C9D0" "in1|0.5|#8E8E93" "top|1.5|#FFFFFF"; do
  IFS='|' read -r k z c <<< "$e"
  plans+="<div class=\"p\" style=\"--z:$z;--c:$c;--i:url($SRC/$k.png)\"><b>$n</b></div>"; n=$((n-1))
done
{ entete 1280; cat <<HTML
<style>
.w{height:700px;perspective:2400px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.a{position:relative;width:690px;aspect-ratio:1444/839;transform-style:preserve-3d;transform:translate(-30px,6px) rotateX(60deg) rotateZ(-34deg)}
.p{position:absolute;inset:0;transform-style:preserve-3d;transform:translateZ(calc(var(--z)*104px));background:#15171CF2;box-shadow:inset 0 0 0 2px #33353C}
.p::before{content:"";position:absolute;inset:0;background:var(--c);-webkit-mask:var(--i) center/100% 100% no-repeat}
.p b{position:absolute;right:-78px;bottom:-4px;width:46px;height:30px;display:flex;align-items:center;justify-content:center;border-radius:8px;
     font:500 15px 'JetBrains Mono',monospace;color:#0D1117;background:#FFFFFF;transform:rotateZ(34deg) rotateX(-60deg)}
</style></head><body><div class="w"><div class="a">$plans</div></div>
HTML
pied; } > "$D/html/couches-eclatees.html"
rendre couches-eclatees.html "$DOCS/schemas/couches-eclatees.png"
}

# ----------------------------------------- la charge sous double verrou
verrou () {
{ entete 1280; cat <<HTML
<style>
.w{padding:22px 56px;display:grid;grid-template-columns:1fr 150px 1fr;align-items:center}
.g{display:grid;gap:14px}
.c{background:var(--carte);border:1px solid var(--bord);border-radius:14px;padding:16px 18px;position:relative}
.nm{font:500 14px 'JetBrains Mono',monospace;letter-spacing:.3px;color:#F5F5F7}
.bd{position:absolute;right:18px;top:16px;font:500 10.5px 'JetBrains Mono',monospace;letter-spacing:1.2px;color:#5FD06A;border:1px solid #3FAE4A88;border-radius:4px;padding:2.5px 7px}
p{font-family:'Space Grotesk',sans-serif;font-size:13.5px;line-height:1.5;color:var(--texte);margin-top:6px}
.et{justify-self:center;width:78px;height:78px;border-radius:50%;border:1.5px solid #FFFFFF;background:#FFFFFF14;display:flex;align-items:center;justify-content:center;
    font:800 17px Syne,sans-serif;letter-spacing:2px;position:relative;box-shadow:0 0 24px #FFFFFF18}
.et::before,.et::after{content:"";position:absolute;top:50%;height:1.6px;width:36px;background:#4A4A52}.et::before{right:100%}.et::after{left:100%}
.r{border-color:#3FAE4A88}.r h3{font:700 19px 'Space Grotesk',sans-serif}
</style></head><body><div class="w">
<div class="g">
  <div class="c"><span class="nm">IO17 · CHG_EN</span><span class="bd">= 1</span><p>$(t "Broche d'arrêt du chargeur, par Q7." 'Charger disable pin, through Q7.')</p></div>
  <div class="c"><span class="nm">IO2 · CHG_EN2</span><span class="bd">= 1</span><p>$(t 'Entrée de la sonde de température, par Q8 et Q9.' 'Temperature sensor input, through Q8 and Q9.')</p></div></div>
<div class="et">$(t 'ET' 'AND')</div>
<div class="c r"><h3>$(t 'Charge autorisée' 'Charging enabled')</h3><p>$(t 'Il faut les deux, données par un logiciel en marche qui mesure chaque accu. Par défaut, les deux sont à 0 et la charge est bloquée.' 'Both are needed, given by running firmware that measures each cell. By default both are low and charging is blocked.')</p></div>
</div>
HTML
pied; } > "$D/html/verrou.html"
rendre verrou.html "$DOCS/schemas/verrou.png"
}

# ------------------------------------------------- les vues de la carte
# vues "fichier|légende" ... : quatre vues de la carte en 3D, côte à côte.
vues () {
local cartes="" e f lg
for e in "$@"; do IFS='|' read -r f lg <<< "$e"; cartes+="<div class=\"c\"><div class=\"im\"><img src=\"$SRC/vue-$f.png\"></div><span>$lg</span></div>"; done
{ entete 1280; cat <<HTML
<style>
.w{padding:22px 56px;display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.c{background:var(--carte);border:1px solid var(--bord);border-radius:14px;padding:14px 14px 13px;display:flex;flex-direction:column;gap:11px}
.im{height:158px;display:flex;align-items:center;justify-content:center}
.im img{max-width:100%;max-height:100%;filter:drop-shadow(0 10px 16px #000)}
span{font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#B4B4BC;text-align:center}
</style></head><body><div class="w">$cartes</div>
HTML
pied; } > "$D/html/vues.html"
rendre vues.html "$DOCS/schemas/vues.png"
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
galerie plans-3d 3 3/2 "aiguillage|$(t "Le train sur l'aiguillage" 'Train on the switch')" "train|$(t 'Le train' 'The train')" "spike|$(t 'Dans le spike' 'Up the spike')" \
  "carte|$(t 'La carte et ses LED' 'The board and its LEDs')" "table|$(t 'La carte sur son support' 'The board on its mount')" "dessus|$(t 'Les câbles du vérin et du détecteur' 'Actuator and sensor wiring')"

vues "dessus|$(t 'Dessus' 'Top')" "dessous|$(t 'Dessous, accus en place' 'Bottom, cells fitted')" "accus|$(t 'Les deux logements' 'The two holders')" "profil|$(t 'De profil' 'Side view')"

TITRES_FR=("La carte en bref" "Le principe" "Le module en 3D" "Le tour de la carte" "La carte en 3D" "L'énergie" "La charge" "Quatre couches" "Le brochage" "La méthode" "Les fichiers" "Le logiciel" "Le protocole" "Mise en service" "Écosystème, licences et auteur")
TITRES_EN=("The board at a glance" "How it works" "The module in 3D" "A tour of the board" "The board in 3D" "Power" "Charging" "Four layers" "Pinout" "Method" "Files" "Firmware" "Protocol" "Bringing it up" "Ecosystem, licences and author")
n=1
for i in "${!TITRES_FR[@]}"; do bandeau "$(printf '%02d' $n)" "$(t "${TITRES_FR[$i]}" "${TITRES_EN[$i]}")"; n=$((n+1)); done
bandeau "00" "$(t 'Sommaire' 'Contents')"

tuile 01 auto_awesome "$(t 'La carte en bref' 'At a glance')"
tuile 02 alt_route "$(t 'Le principe' 'How it works')"
tuile 03 attractions "$(t 'Le module en 3D' 'The module in 3D')"
tuile 04 explore "$(t 'Le tour de la carte' 'A tour of the board')"
tuile 05 view_in_ar "$(t 'La carte en 3D' 'The board in 3D')"
tuile 06 bolt "$(t "L'énergie" 'Power')"
tuile 07 battery_charging_full "$(t 'La charge' 'Charging')"
tuile 08 layers "$(t 'Quatre couches' 'Four layers')"
tuile 09 memory "$(t 'Le brochage' 'Pinout')"
tuile 10 fact_check "$(t 'La méthode' 'Method')"
tuile 11 folder_open "$(t 'Les fichiers' 'Files')"
tuile 12 code "$(t 'Le logiciel' 'Firmware')"
tuile 13 sync_alt "$(t 'Le protocole' 'Protocol')"
tuile 14 rocket_launch "$(t 'Mise en service' 'Bringing it up')"
tuile 15 gavel "$(t 'Écosystème et licences' 'Ecosystem and licences')"

grille en-bref 3 \
"alt_route|$(t 'Un aiguillage motorisé' 'A motorised switch')|$(t "Un vérin linéaire 6 V déplace la voie mobile. La carte l'alimente dans un sens ou dans l'autre, jusqu'à 1,1 A." 'A 6 V linear actuator moves the switch blade. The board feeds it one way or the other, up to 1.1 A.')" \
"touch_app|$(t 'Trois façons de commander' 'Three ways to control it')|$(t 'Le bouton <code>SWITCH</code> de la carte, deux boutons déportés, ou le contrôleur par Wi-Fi.' 'The on-board <code>SWITCH</code> button, two remote buttons, or the controller over Wi-Fi.')" \
"sensors|$(t 'Deux détecteurs de passage' 'Two train detectors')|$(t "Lame souple ou capteur à effet Hall 3 V, sur deux borniers protégés contre les erreurs de câblage." 'Reed switch or 3 V Hall-effect sensor, on two terminals protected against wiring mistakes.')" \
"battery_charging_full|$(t 'Deux accus, un chargeur' 'Two cells, one charger')|$(t "Deux accus 18650 en série sous la carte, rechargés par l'USB-C. La carte fonctionne pendant la charge." 'Two 18650 cells in series under the board, recharged over USB-C. The board keeps working while charging.')" \
"lock|$(t 'Une charge sous double verrou' 'Charging behind two locks')|$(t "Sans logiciel qui mesure chaque accu, la carte ne charge pas. Aucune panne unique ne lève ce blocage." 'Without firmware measuring each cell, the board does not charge. No single failure lifts that lock.')" \
"shield|$(t 'Des protections en série' 'Protection in depth')|$(t "Fusibles, accu monté à l'envers, surcharge, décharge profonde, court-circuit, température, équilibrage." 'Fuses, reversed cell, overcharge, deep discharge, short circuit, temperature, balancing.')" \
"lightbulb|$(t 'Sept LED' 'Seven LEDs')|$(t "L'état se lit sans écran : alimentation, charge, Wi-Fi, train, défaut, gauche, droite." 'The status reads without a screen: power, charging, Wi-Fi, train, fault, left, right.')" \
"straighten|100 × 60 mm|$(t 'Quatre couches, 189 composants, 87 références, toutes avec leur numéro LCSC.' 'Four layers, 189 components, 87 part numbers, each with its LCSC number.')" \
"verified|$(t 'Relue, pas encore fabriquée' 'Reviewed, not yet built')|$(t 'Zéro erreur aux contrôles, 113 liaisons sur 113 identiques entre schéma et cuivre. Aucune carte mise sous tension.' 'Zero errors in the checks, 113 nets out of 113 identical between schematic and copper. No board powered yet.')"

sequence principe \
"$(t 'Ordre reçu' 'Order received')|$(t 'Le bouton <code>SWITCH</code>, un bouton déporté ou le contrôleur, par Wi-Fi, demande un changement de voie.' 'The <code>SWITCH</code> button, a remote button or the controller, over Wi-Fi, asks for a change of route.')" \
"$(t 'Pont réveillé' 'Bridge woken')|$(t 'Le DRV8876 sort de veille et alimente le vérin dans le bon sens, courant limité.' 'The DRV8876 wakes up and feeds the actuator the right way round, current limited.')" \
"$(t 'Fin de course' 'End of travel')|$(t "Le vérin s'arrête seul sur sa butée. La carte voit son courant retomber : la position est atteinte." 'The actuator stops by itself on its limit switch. The board sees its current drop: the position is reached.')" \
"$(t 'Repos' 'At rest')|$(t 'Le pont se rendort, la LED <code>LEFT</code> ou <code>RIGHT</code> reste allumée. Sans ordre, rien ne bouge.' 'The bridge goes back to sleep, the <code>LEFT</code> or <code>RIGHT</code> LED stays lit. With no order, nothing moves.')"

reperes

fiches reperes 3 \
"01|$(t 'Prise USB-C' 'USB-C socket')|USB1|$(t "Entrée 5 V. Recharge les accus et programme l'ESP32." 'The 5 V input. Recharges the cells and programs the ESP32.')" \
"02|BUTTONS|J2|$(t 'Quatre contacts pour deux boutons déportés, A et B.' 'Four contacts for two remote buttons, A and B.')" \
"03|SENSOR 1, 2|J3 J4|$(t 'Deux détecteurs de passage : lame souple ou effet Hall 3 V.' 'Two train detectors: reed switch or 3 V Hall effect.')" \
"04|ACTUATOR|J1|$(t 'Sortie vers le vérin linéaire 6 V à deux fils.' 'Output to the two-wire 6 V linear actuator.')" \
"05|ESP32|U1|$(t "Commande, mesures et Wi-Fi. L'antenne dépasse du bord pour rayonner librement." 'Control, measurements and Wi-Fi. The antenna overhangs the edge to radiate freely.')" \
"06|$(t 'Chargeur' 'Charger')|U101|$(t "BQ25886 : élève le 5 V de l'USB pour charger les deux accus en série." 'BQ25886: boosts the USB 5 V to charge the two cells in series.')" \
"07|$(t "Protection d'entrée" 'Input protection')|F1 F2 U7|$(t "Fusibles, transistors contre un accu à l'envers, fusible électronique 2 A." 'Fuses, transistors against a reversed cell, 2 A electronic fuse.')" \
"08|$(t 'Sélecteur de source' 'Source selector')|U3|$(t "TPS2121 : choisit seul entre l'USB et les accus, sans coupure." 'TPS2121: picks between USB and the cells by itself, with no dropout.')" \
"09|$(t 'Pont en H' 'H-bridge')|U10|$(t "DRV8876 : alimente le vérin dans un sens ou dans l'autre et mesure son courant." 'DRV8876: feeds the actuator one way or the other and measures its current.')" \
"10|$(t 'Équilibreurs' 'Balancers')|U102 U103|$(t 'Un par accu : dérive le courant de charge au-dessus de 4,20 V.' 'One per cell: diverts the charge current above 4.20 V.')" \
"11|$(t 'Régulateur 3,3 V' '3.3 V regulator')|U4|$(t "TPS62130 : alimente l'ESP32, le convertisseur USB-série et les entrées." 'TPS62130: supplies the ESP32, the USB-to-serial converter and the inputs.')" \
"12|$(t 'Sept LED' 'Seven LEDs')||$(t 'POWER, CHARGE, WIFI, TRAIN, ERR, LEFT et RIGHT.' 'POWER, CHARGE, WIFI, TRAIN, ERR, LEFT and RIGHT.')" \
"13|OFF / ON|SW3|$(t 'Interrupteur général. Sur OFF, la charge devient impossible.' 'Master switch. When OFF, charging becomes impossible.')" \
"14|SWITCH|SW4|$(t "Commande locale de l'aiguillage, directement sur la carte." 'Local control of the switch, right on the board.')" \
"15|BOOT, RESET|SW2 SW1|$(t 'Inutiles en usage normal : le téléversement est automatique.' 'Not needed in normal use: uploading is automatic.')"

verrou

fiches charge 2 \
"0 · 0|IO17 = 0, IO2 = 0|!$(t 'bloquée' 'blocked')|$(t "L'état par défaut : ESP32 éteint, en réinitialisation, en téléversement, ou interrupteur sur OFF." 'The default state: ESP32 off, in reset, being uploaded to, or switch OFF.')" \
"1 · 0|IO17 = 1, IO2 = 0|!$(t 'suspendue' 'suspended')|$(t 'Le chargeur se croit hors température : il suspend la charge sans remettre ses minuteries à zéro.' 'The charger believes it is out of temperature range: it suspends charging without resetting its timers.')" \
"0 · 1|IO17 = 0, IO2 = 1|!$(t 'chargeur arrêté' 'charger stopped')|$(t "Le chargeur est à l'arrêt et ses minuteries sont remises à zéro." 'The charger is stopped and its timers are reset.')" \
"1 · 1|IO17 = 1, IO2 = 1|+$(t 'autorisée' 'enabled')|$(t 'Le seul cas où la charge démarre : un logiciel en marche, qui mesure chaque accu, donne les deux autorisations.' 'The only case where charging starts: running firmware, which measures each cell, gives both enables.')"

grille protections 3 \
"battery_alert|$(t 'Surcharge et décharge' 'Overcharge and discharge')|$(t 'HY2120 : surcharge, décharge profonde et court-circuit coupent le fil négatif des accus.' 'HY2120: overcharge, deep discharge and short circuit open the negative lead of the cells.')" \
"balance|$(t 'Équilibrage' 'Balancing')|$(t 'HY2213 : un circuit par accu dérive le courant au-dessus de 4,20 V.' 'HY2213: one circuit per cell diverts current above 4.20 V.')" \
"swap_vert|$(t "Accu à l'envers" 'Reversed cell')|$(t 'La liaison ne se ferme que si chaque accu est dans le bon sens.' 'The link only closes if each cell is the right way round.')" \
"device_thermostat|$(t 'Température' 'Temperature')|$(t 'Une sonde entre les deux logements réduit puis suspend la charge.' 'A sensor between the two holders reduces then suspends charging.')" \
"electric_bolt|$(t 'Fusibles' 'Fuses')|$(t '5 A, puis réarmable, puis électronique 2 A, avec une limite à 2,2 A au sélecteur.' '5 A, then resettable, then 2 A electronic, with a 2.2 A limit at the selector.')" \
"lock|$(t 'Verrous de charge' 'Charge locks')|$(t "Aucune panne unique d'un composant ne permet une charge sans surveillance." 'No single component failure allows unmonitored charging.')"

eclatee

fiches couches 4 \
"1|$(t 'Dessus' 'Top')||$(t 'Composants, puissance, signaux, plan de masse de remplissage.' 'Components, power, signals, ground fill.')" \
"2|$(t 'Interne 1' 'Inner 1')||$(t "Plan de masse continu, d'un seul tenant." 'A continuous, one-piece ground plane.')" \
"3|$(t 'Interne 2' 'Inner 2')||$(t 'Signaux.' 'Signals.')" \
"4|$(t 'Dessous' 'Bottom')||$(t "Puissance, signaux, plan de masse, logements d'accus." 'Power, signals, ground fill, cell holders.')"

brochage brochage \
"$(t 'SORTIES · CE QUE LA CARTE COMMANDE' 'OUTPUTS · WHAT THE BOARD DRIVES')" \
"$(t 'ENTRÉES · CE QUE LA CARTE MESURE' 'INPUTS · WHAT THE BOARD READS')" \
"25|DRV8876, IN1|$(t 'Vérin dans un sens' 'Actuator one way')" \
"26|DRV8876, IN2|$(t "Vérin dans l'autre sens" 'Actuator the other way')" \
"27|DRV8876, NSLEEP|$(t 'Réveil du pont, à 0 au repos' 'Bridge wake-up, low at rest')" \
"17|CHG_EN|$(t 'Première autorisation de charge' 'First charge enable')" \
"2|CHG_EN2|$(t 'Seconde autorisation de charge' 'Second charge enable')" \
"22|LED WIFI|$(t 'Verte, allumée à 0' 'Green, lit when low')" \
"23|LED TRAIN|$(t 'Blanche, allumée à 0' 'White, lit when low')" \
"15|LED ERR|$(t 'Rouge, allumée à 0' 'Red, lit when low')" \
"13|LED LEFT|$(t 'Verte, aiguillage à gauche' 'Green, switch to the left')" \
"33|LED RIGHT|$(t 'Jaune, aiguillage à droite' 'Yellow, switch to the right')" \
-- \
"36|$(t 'Courant du vérin' 'Actuator current')|$(t '2,2 V par ampère' '2.2 V per amp')" \
"34|$(t 'Défaut du pont' 'Bridge fault')|$(t '0 = défaut' 'Low = fault')" \
"21|$(t 'Témoin du chargeur' 'Charger status')|$(t '0 = en charge' 'Low = charging')" \
"39|$(t 'Tension des deux accus' 'Voltage of both cells')|$(t 'Mesure divisée par 5,545' 'Reading divided by 5.545')" \
"32|$(t "Tension de l'accu du bas" 'Lower cell voltage')|$(t 'Mesure divisée par 2' 'Reading divided by 2')" \
"35|$(t 'Source utilisée' 'Source in use')|$(t '1 = USB' 'High = USB')" \
"16|$(t 'Fusible électronique' 'Electronic fuse')|$(t '0 = défaut' 'Low = fault')" \
"4|$(t 'Bouton SWITCH' 'SWITCH button')|$(t '0 = appuyé' 'Low = pressed')" \
"18|$(t 'Bouton déporté A' 'Remote button A')|$(t '0 = appuyé' 'Low = pressed')" \
"19|$(t 'Bouton déporté B' 'Remote button B')|$(t '0 = appuyé' 'Low = pressed')" \
"14|$(t 'Détecteur 1' 'Detector 1')|$(t '0 = actif' 'Low = active')" \
"5|$(t 'Détecteur 2' 'Detector 2')|$(t '0 = actif' 'Low = active')"

fiches methode 3 \
"01|$(t 'Relire le schéma' 'Review the schematic')||$(t 'Chaque circuit comparé à la notice de son fabricant, puis corrigé dans une copie du projet.' "Every circuit checked against its manufacturer's datasheet, then fixed in a copy of the project.")" \
"02|$(t 'Décider' 'Decide')||$(t "Quatre couches, USB-C et deux accus, chargeur embarqué, interrupteur général : chaque choix est tranché par l'auteur." 'Four layers, USB-C and two cells, on-board charger, master switch: every choice is made by the author.')" \
"03|$(t 'Placer et router' 'Place and route')||$(t 'Par scripts dans EasyEDA Pro, avec son routeur puis des tracés calculés un par un.' 'By scripts in EasyEDA Pro, with its router then tracks computed one by one.')" \
"04|$(t 'Faire relire' 'Have it reviewed')||$(t 'Deux passes à dix relecteurs indépendants : charge, brochages, nomenclature, routage, thermique, mécanique.' 'Two passes by ten independent reviewers: charging, pinouts, bill of materials, routing, thermal, mechanical.')" \
"05|$(t 'Tout corriger' 'Fix everything')||$(t 'Un problème bloquant, une dizaine de sérieux, une vingtaine de mineurs : tous corrigés, puis relus.' 'One blocking issue, about ten serious, about twenty minor: all fixed, then reviewed again.')" \
"06|$(t 'Vérifier les fichiers' 'Check the files')||$(t 'Chaque liaison reconstruite à partir du cuivre des Gerber, puis comparée au schéma.' 'Every net rebuilt from the Gerber copper, then compared with the schematic.')"

grille exigences 2 \
"power_settings_new|$(t 'Au démarrage' 'At start-up')|$(t 'Les deux autorisations de charge à 0 avant toute autre chose, et le chien de garde activé.' 'Both charge enables low before anything else, and the watchdog enabled.')" \
"battery_charging_full|$(t 'Charger' 'Charging')|$(t 'Seulement si chaque accu est à 3,0 V ou plus. Arrêt à 4,20 V au repos, reprise sous 4,15 V, douze heures au plus.' 'Only if each cell is at 3.0 V or more. Stop at 4.20 V at rest, resume below 4.15 V, twelve hours at most.')" \
"swap_horiz|$(t 'Bouger' 'Moving')|$(t 'Le pont réveillé uniquement pendant un mouvement, et 6 V en moyenne au plus sur le vérin.' 'The bridge awake only during a move, and 6 V on average at most across the actuator.')" \
"last_page|$(t 'Fin de course' 'End of travel')|$(t 'Courant du vérin sous 50 mA pendant 50 ms, avec une durée maximale par mouvement.' 'Actuator current below 50 mA for 50 ms, with a maximum duration per move.')" \
"battery_low|$(t 'Sur accus' 'On cells')|$(t 'Aucun mouvement sous 7,0 V au total.' 'No move below 7.0 V in total.')" \
"warning|$(t 'Défaut' 'Fault')|$(t 'Arrêt immédiat et signalement si le pont ou le fusible électronique se plaint.' 'Immediate stop and report if the bridge or the electronic fuse complains.')"

fiches commandes 3 \
"←|switch_left||$(t 'Bascule la voie vers la gauche. Accepte aussi <code>left</code> et <code>switch_to_A</code>.' 'Throws the track to the left. Also accepts <code>left</code> and <code>switch_to_A</code>.')" \
"→|switch_right||$(t 'Bascule la voie vers la droite. Accepte aussi <code>right</code> et <code>switch_to_B</code>.' 'Throws the track to the right. Also accepts <code>right</code> and <code>switch_to_B</code>.')" \
"?|get_position||$(t 'Retourne la position courante sans actionner le vérin.' 'Returns the current position without driving the actuator.')"

# Puis la même chose en anglais, dans docs/en/.
if [ -z "$LANGUE" ]; then LANGUE=en bash "${BASH_SOURCE[0]}"; fi
