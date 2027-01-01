"""Les pastilles du tableau des LED, dans docs/img/led : fixes, ou qui clignotent au rythme de la vraie LED.

    python docs/tools/pastilles.py

Les mêmes fichiers servent aux deux langues et aux deux thèmes : l'anneau gris détoure la blanche sur fond clair.
Les rythmes sont ceux de src/lights.h ; CHARGE est commandée par le chargeur, à 1 Hz.
Si le lecteur a demandé moins d'animations à son système, la pastille reste allumée.
"""
from pathlib import Path

SORTIE = Path(__file__).resolve().parents[1] / "img" / "led"
COULEURS = {"blanche": "#ffffff", "rouge": "#ff3b30", "verte": "#2ecc4f", "jaune": "#ffc400"}

# nom du fichier : couleur, puis (temps allumé, période) en millisecondes, ou rien si elle est fixe
PASTILLES = {
    "blanche": ("blanche", None),
    "rouge": ("rouge", None),
    "verte": ("verte", None),
    "jaune": ("jaune", None),
    "rouge-clignote": ("rouge", (500, 1000)),      # CHARGE
    "rouge-eclair": ("rouge", (100, 2000)),        # ERR, accus faibles
    "verte-lente": ("verte", (800, 1600)),         # WIFI, attend sa mise en route
    "verte-rapide": ("verte", (150, 300)),         # WIFI sans serveur, LEFT en mouvement
    "jaune-rapide": ("jaune", (150, 300)),         # RIGHT en mouvement
}


def dessin(couleur, rythme):
    style = ""
    if rythme:
        allume, periode = rythme
        p = 100 * allume / periode
        style = (f"<style>@keyframes c{{0%{{opacity:1}}{p:g}%,100%{{opacity:0}}}}"
                 f".l{{animation:c {periode}ms step-end infinite}}"
                 "@media (prefers-reduced-motion:reduce){.l{animation:none}}</style>")
    c = COULEURS[couleur]
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">' + style +
            f'<circle cx="16" cy="16" r="11" fill="#6e7681" fill-opacity=".25"/>'
            f'<g class="l"><circle cx="16" cy="16" r="15.5" fill="{c}" fill-opacity=".28"/>'
            f'<circle cx="16" cy="16" r="11" fill="{c}"/></g>'
            '<circle cx="16" cy="16" r="11" fill="none" stroke="#7d8590" stroke-width="1.5"/></svg>\n')


def main():
    SORTIE.mkdir(parents=True, exist_ok=True)
    for nom, (couleur, rythme) in PASTILLES.items():
        (SORTIE / f"{nom}.svg").write_text(dessin(couleur, rythme), encoding="utf-8", newline="\n")
        print(f"  docs/img/led/{nom}.svg")


if __name__ == "__main__":
    main()
