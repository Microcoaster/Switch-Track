#!/bin/bash
# Les images de la carte, dans les deux langues : les planches de planches.py,
# puis les deux photos sans texte. À lancer après photos.py si la maquette a changé.
#
#   bash docs/tools/atelier/planches.sh              # tout
#   bash docs/tools/atelier/planches.sh reperes ...  # seulement ces planches
source "$(dirname "${BASH_SOURCE[0]}")/../rendu.sh"
[ -f "$CH" ] || CH="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
noms="${*:-mouvement reperes ports carte-prises cotes couches energie charge}"
for LANGUE in fr en; do
  python "$D/planches.py" $LANGUE || exit 1
  for p in $noms; do
    l=1168; [ "$p" = carte-prises ] && l=1280
    rendre "$p.html" "$DOCS/schemas/$p.png" $l
    f="$DOCS/schemas/$p.png"; [ "$LANGUE" = en ] && f="$DOCS/en/schemas/$p.png"
    # une photo pèse trois fois moins en JPEG
    [ "$p" = carte-prises ] && python -c "import sys,os;from PIL import Image;p=sys.argv[1];Image.open(p).convert('RGB').save(p[:-3]+'jpg',quality=92,subsampling=0,optimize=True);os.remove(p)" "$f"
  done
done
# les noms des prises sont ceux imprimés sur la carte : la même photo sert aux deux langues
rm -f "$DOCS/en/schemas/carte-prises.jpg"
cp "$D/src/carte-face.jpg" "$D/src/carte-accus.jpg" "$DOCS/schemas/"
exit 0
