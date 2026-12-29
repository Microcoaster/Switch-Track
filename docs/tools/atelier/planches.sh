#!/bin/bash
# Les images de la carte seule, dans docs/img/3d : un raccourci vers photos.py, avec les mêmes réglages.
# Les schémas (brochage, cotes, couches, énergie, charge) viennent de ../schemas.
#
#   bash docs/tools/atelier/planches.sh                # les quatre photos
#   bash docs/tools/atelier/planches.sh carte-detail   # seulement celle-là
exec python "$(dirname "${BASH_SOURCE[0]}")/photos.py" "$@"
