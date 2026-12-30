"""Refait les images de départ des schémas, rangées ici. À lancer quand la carte change, pas avant.

    python docs/tools/schemas/sources/refaire.py            # les couches et la carte à plat
    python docs/tools/schemas/sources/refaire.py couches
    python docs/tools/schemas/sources/refaire.py carte

  couches.png, couches.json     la carte ouverte en étages, en 3D, et où poser leurs repères.
                                Rendue par ../../scene3d/couches.py à partir des Gerber et du modèle 3D.
  carte-dessus.png              la carte vue de dessus sans perspective, fond transparent.
                                Tirée du modèle 3D par ../../atelier/photos.py.
"""
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True
ICI = Path(__file__).resolve().parent
OUTILS = ICI.parents[1]

# x0, x1, y0, y1 en mm, et points par mm
CADRES = {"dessus": (-7, 101, -1, 62, 40)}


def carte():
    """Demande la vue à plat à l'atelier, avec notre cadre."""
    sys.path.insert(0, str(OUTILS / "atelier"))
    import photos
    vues = {}
    for nom, (x0, x1, y0, y1, ppm) in CADRES.items():
        vues[nom] = {**photos.PLATS["dessus"], "taille": [round((x1 - x0) * ppm), round((y1 - y0) * ppm)],
                     "plat": [x0, x1, y0, y1], "lumiere": [0.75, 0.65], "reflets": 0.35}
    photos.PLATS.clear()
    photos.PLATS.update(vues)
    sys.argv = ["photos.py", "--plat", *vues, "--sortie", str(ICI)]
    photos.main()


if __name__ == "__main__":
    voulu = sys.argv[1:] or ["couches", "carte"]
    if "couches" in voulu:
        subprocess.run([sys.executable, str(OUTILS / "scene3d" / "couches.py"), "fixe"], check=True)
    if "carte" in voulu:
        carte()
