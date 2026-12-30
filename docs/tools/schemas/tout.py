"""Refait les schémas du dépôt.

    python docs/tools/schemas/tout.py                     # tous
    python docs/tools/schemas/tout.py energie charge      # ceux-là seulement
    python docs/tools/schemas/tout.py --apercu <dossier>  # et leurs aperçus, sur fond blanc et sombre, à la taille de l'écran
    python docs/tools/schemas/tout.py --sortie <dossier>  # essayer sans toucher à docs/

Un schéma = un fichier .py de ce dossier qui définit SCHEMA (ou SCHEMAS, une liste).
Le code de sortie vaut 1 si un schéma est refusé ; les autres sont faits quand même.
"""
import argparse
import importlib
import sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))
sys.dont_write_bytecode = True

import moteur  # noqa: E402

OUTILS = ("moteur", "style", "tout")


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    a = argparse.ArgumentParser(description="Refait les schémas du dépôt.")
    a.add_argument("noms", nargs="*", help="noms des fichiers, sans .py ; tous par défaut")
    a.add_argument("--apercu", help="dossier où poser les aperçus")
    a.add_argument("--sortie", help="dossier qui remplace docs/")
    o = a.parse_args()
    racine = Path(o.sortie).resolve() if o.sortie else moteur.DOCS
    noms = o.noms or sorted(f.stem for f in ICI.glob("*.py") if f.stem not in OUTILS)
    refus = 0
    for nom in noms:
        try:
            module = importlib.import_module(nom)
            for s in getattr(module, "SCHEMAS", None) or [module.SCHEMA]:
                for f in s.rendre(o.apercu, racine):
                    print(" ", f.relative_to(racine.parent).as_posix())
        except moteur.SchemaRefuse as e:
            refus += 1
            print("REFUSÉ", e)
    return 1 if refus else 0


if __name__ == "__main__":
    sys.exit(main())
