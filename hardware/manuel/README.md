# Le manuel et les documents à imprimer

| Document | Français | English |
|---|---|---|
| Manuel du module | [Manuel_SwitchTrack_v1.0.pdf](Manuel_SwitchTrack_v1.0.pdf) | [Manual_SwitchTrack_v1.0_EN.pdf](Manual_SwitchTrack_v1.0_EN.pdf) |
| Fiche de mise en service, à remplir | [Fiche_mise_en_service_SwitchTrack_v1.0.pdf](Fiche_mise_en_service_SwitchTrack_v1.0.pdf) | [Commissioning_sheet_SwitchTrack_v1.0_EN.pdf](Commissioning_sheet_SwitchTrack_v1.0_EN.pdf) |
| Schéma complété, en A3 | [Schema_SwitchTrack_v1.0.pdf](../schema/Schema_SwitchTrack_v1.0.pdf) | [Schematic_SwitchTrack_v1.0_EN.pdf](../schema/Schematic_SwitchTrack_v1.0_EN.pdf) |

## Tout refaire

Depuis la racine du dépôt :

    python hardware/manuel/source/construire.py

Il faut Python 3.10 ou plus récent, `pip install pillow pymupdf`, et Edge ou Chrome (version 131 ou plus récente). Rien n'est téléchargé. À relancer dès qu'un texte, une image de `docs/img` ou un fichier de `hardware/fabrication` change.

| Pour refaire | Commande |
|---|---|
| seulement le manuel, ou la fiche | `python hardware/manuel/source/construire.py manuel` ou `fiche` |
| seulement le schéma complété | `python hardware/schema/completer.py` |
| le schéma, à partir d'un nouvel export d'EasyEDA | `python hardware/schema/completer.py <export.pdf>` |

## Où est quoi

| Fichier | Contenu |
|---|---|
| `source/manuel.fr.md`, `manuel.en.md` | Le texte du manuel. |
| `../FICHE_TESTS_SwitchTrack_v1.0.md`, `../en/TEST_SHEET_SwitchTrack_v1.0.md` | La fiche : la même source pour GitHub et pour le PDF. |
| `../schema/complement.fr.md`, `complement.en.md` | Les feuilles ajoutées au schéma. |
| `source/donnees.py` | Les tableaux communs, dans les deux langues, et les dessins. Brochage, points de test et compte des pièces sont comparés aux fichiers de fabrication à chaque construction : une différence l'arrête. |
| `source/document.css` | Le style de tous ces documents. |
| `source/polices/` | Instrument Sans et JetBrains Mono, avec leur licence OFL. |
| `points-de-test.svg` | La carte des points de test, tirée des fichiers de fabrication. |
