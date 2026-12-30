"""Complète le schéma exporté d'EasyEDA : page de garde, cartouche au propre, et feuilles d'information.

    python hardware/schema/completer.py                     refait les PDF à partir de l'export déjà rangé ici
    python hardware/schema/completer.py <export.pdf>        range d'abord un nouvel export

Pour obtenir l'export : EasyEDA Pro, ouvrir le schéma, Fichier > Exporter > PDF, les trois pages, en vectoriel.
Le script n'ouvre jamais le projet EasyEDA.

    Schema_SwitchTrack_v1.0_brut.pdf      l'export, sans nom de personne ni nom de fichier interne
    Schema_SwitchTrack_v1.0.pdf           le schéma complété, en français
    Schematic_SwitchTrack_v1.0_EN.pdf     le même, en anglais

Les feuilles d'information sont écrites dans complement.fr.md et complement.en.md. Le style, les tableaux
et la fabrication du PDF viennent de hardware/manuel/source.
"""
import re
import sys
import tempfile
from pathlib import Path

import pymupdf

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent / "manuel" / "source"))
import construire  # noqa: E402

BRUT = ICI / "Schema_SwitchTrack_v1.0_brut.pdf"
SORTIES = {
    "fr": (ICI / "complement.fr.md", ICI / "Schema_SwitchTrack_v1.0.pdf", "Schéma du Switch Track v1.0"),
    "en": (ICI / "complement.en.md", ICI / "Schematic_SwitchTrack_v1.0_EN.pdf", "Switch Track v1.0 schematic"),
}
CARTOUCHE = pymupdf.Rect(682.6, 709.8, 1188.4, 839.8)  # celui d'EasyEDA, en points, le même sur les trois pages
LARGEUR = 1198.08                                     # celle du cadre ; l'export ajoute parfois une bande vide à droite
A3 = pymupdf.Rect(0, 0, 1190.55, 841.89)
MM = 72 / 25.4


def range_export(export: Path):
    """Garde l'export tel quel, moins ce qui ne doit pas être publié : le nom du dessinateur et celui du fichier interne."""
    d = pymupdf.open(export)
    for p in d:
        if p.rect.width > LARGEUR + 1:
            p.set_cropbox(pymupdf.Rect(0, 0, LARGEUR, p.rect.height))
        for b in p.get_text("dict", clip=CARTOUCHE)["blocks"]:
            for ligne in b.get("lines", []):
                for s in ligne["spans"]:
                    r, texte = pymupdf.Rect(s["bbox"]), s["text"].strip()
                    # la case à droite de « Drawn » et « Reviewed », et le nom du projet
                    if (740 < r.x0 < 850 and 753 < r.y0 < 785) or re.search(r"(?i)switchtrack-v", texte):
                        p.add_redact_annot(r)
        p.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
    d.set_metadata({"title": "MicroCoaster Switch Track v1.0", "author": "", "subject": "", "keywords": "", "creator": "EasyEDA Pro", "producer": ""})
    octets = d.tobytes(garbage=4, deflate=True)
    noms = [m for p in d for m in re.findall(r"(?i)switchtrack-v\S*", p.get_text())] + [t for p in d if (t := p.get_text(clip=pymupdf.Rect(740, 753, 850, 785)).strip())]
    d.close()
    if noms:
        sys.exit(f"Restent dans le cartouche : {noms}. Rien n'est écrit.")
    BRUT.write_bytes(octets)
    print(f"{BRUT.name} : rangé")


def cadre_feuille(p):
    """Où tombe la page EasyEDA, un peu plus grande que l'A3, une fois posée sur une feuille A3."""
    e = min(A3.width / p.rect.width, A3.height / p.rect.height)
    x, y = (A3.width - p.rect.width * e) / 2, (A3.height - p.rect.height * e) / 2
    return e, pymupdf.Rect(x, y, x + p.rect.width * e, y + p.rect.height * e)


def cartouches(html, doc):
    """Remplit les cartouches : {{cartouche}} en bas des feuilles d'information, {{cartouche-schema}} sur le schéma."""
    fr = doc.l == "fr"
    e, r = cadre_feuille(pymupdf.open(BRUT)[0])
    c = CARTOUCHE * pymupdf.Matrix(e, e) + (r.x0, r.y0, r.x0, r.y0)
    feuilles = re.findall(r"\{\{cartouche(?:-schema)? ?([^}]*)\}\}", html)
    n = 0

    def un(m):
        nonlocal n
        n += 1
        cases = [("Projet" if fr else "Project", "MicroCoaster Switch Track"), ("Feuille" if fr else "Sheet", m[2]), ("Révision" if fr else "Revision", "v1.0"),
                 ("Date", "30/12/2026" if fr else "30 Dec 2026"), ("Licence", "CERN-OHL-S v2"), ("Page", f"{n} / {len(feuilles)}")]
        corps = "".join(f"<div><span>{a}</span><b>{doc.ligne(b)}</b></div>" for a, b in cases)
        if m[1]:
            logo = '<div class="lg"><img src="{{logo-noir}}" alt="MicroCoaster"></div>'
            return (f'<div class="cartouche-schema" style="left:{c.x0 / MM:.2f}mm;top:{c.y0 / MM:.2f}mm;width:{c.width / MM:.2f}mm;height:{c.height / MM:.2f}mm">{logo}{corps}</div>')
        return f'<div class="cartouche">{corps}</div>'
    return re.sub(r"\{\{cartouche(-schema)? ?([^}]*)\}\}", un, html)


def pose_feuilles(d, doc):
    """Glisse les pages du schéma, en vectoriel, sous les feuilles 2, 3 et 4."""
    brut = pymupdf.open(BRUT)
    for p in brut:
        p.add_redact_annot(CARTOUCHE + (1, 1, -1, -1))
        p.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
    for i in range(len(brut)):
        d[i + 1].show_pdf_page(cadre_feuille(brut[i])[1], brut, i, overlay=False)


def pose(d, doc):
    """Dans le manuel : les feuilles du schéma complété, dans leurs pages A3."""
    s = pymupdf.open(SORTIES[doc.l][1])
    for i, p in enumerate([p for p in d if p.rect.width > 1000]):
        p.show_pdf_page(pymupdf.Rect(8 * MM, 15 * MM, 412 * MM, 285 * MM), s, i + 1)


def main(arguments, atelier: Path):
    if arguments:
        range_export(Path(arguments[0]).resolve())
    for langue, (source, pdf, titre) in SORTIES.items():
        construire.fabrique(langue, source, pdf, titre, atelier, pose_feuilles, cartouches)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="switchtrack-", ignore_cleanup_errors=True) as t:
        main(sys.argv[1:], Path(t))
