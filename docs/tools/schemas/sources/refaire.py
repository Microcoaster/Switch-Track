"""Refait les images de départ des schémas, rangées ici. À lancer quand la carte change, pas avant.

    python docs/tools/schemas/sources/refaire.py            # le cuivre, les couches et la carte à plat
    python docs/tools/schemas/sources/refaire.py cuivre
    python docs/tools/schemas/sources/refaire.py couches
    python docs/tools/schemas/sources/refaire.py carte

  cuivre-1.png à cuivre-4.png   le cuivre de chaque couche, en gris, 24 points par mm, trous percés.
                                Tiré des Gerber par ../../atelier/cuivre.py (pygerber).
  couches.png, couches.json     les quatre couches l'une sur l'autre, en 3D, et où poser leurs repères.
                                Rendues par ../../scene3d/couches.py à partir des quatre cuivres.
  carte-dessus.png, carte-prises.png
                                la carte vue de dessus sans perspective, et son bord des prises de plus
                                près, fond transparent. Tirées du modèle 3D par ../../atelier/photos.py.
"""
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw

sys.dont_write_bytecode = True
ICI = Path(__file__).resolve().parent
OUTILS = ICI.parents[1]
sys.path.insert(0, str(ICI.parent))
from sources.fabrication import FAB, MARGE, perce, percages  # noqa: E402

PPM = 24                                                # points par mm des cuivres
# x0, x1, y0, y1 en mm, et points par mm
CADRES = {"dessus": (-7, 101, -1, 62, 20), "prises": (22, 101, 44, 62, 36)}


def cuivre():
    with tempfile.TemporaryDirectory(prefix="cuivre-") as d:
        g, r = Path(d) / "gerber", Path(d) / "rendu"
        r.mkdir()
        with zipfile.ZipFile(FAB / "Gerber_SwitchTrack_v1.0.zip") as z:
            z.extractall(g)
        subprocess.run([sys.executable, "-I", str(OUTILS / "atelier" / "cuivre.py"), str(g), str(r)], check=True)
        for i, nom in enumerate(("top", "in1", "in2", "bottom"), 1):
            im = Image.open(r / f"{nom}.png").getchannel("A")
            k = im.width / (100 + 2 * MARGE)            # points par mm du rendu
            t = ImageDraw.Draw(im)
            perce(t, percages(), k)
            perce(t, percages(3), k, 0.1)               # les trous de vis : pas de liseré de cuivre
            im = im.resize((round(im.width * PPM / k), round(im.height * PPM / k)), Image.BOX)
            im.save(ICI / f"cuivre-{i}.png", optimize=True)
            print(f"  cuivre-{i}.png", im.size)


def carte():
    """Demande deux vues à plat à l'atelier, avec nos cadres."""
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
    voulu = sys.argv[1:] or ["cuivre", "couches", "carte"]
    if "cuivre" in voulu:
        cuivre()
    if "couches" in voulu:
        subprocess.run([sys.executable, str(OUTILS / "scene3d" / "couches.py"), "fixe"], check=True)
    if "carte" in voulu:
        carte()
