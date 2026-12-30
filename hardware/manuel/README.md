# Le manuel et les documents à imprimer

<a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/projet-dark.svg"><img src="../../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/carte-dark.svg"><img src="../../docs/img/boutons/carte.svg" alt="Dossier de la carte" height="40"></picture></a>

Le manuel du module, la fiche de mise en service à remplir et le schéma complété, en A3.

**En français**

<a href="Manuel_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/manuel-dark.svg"><img src="../../docs/img/boutons/manuel.svg" alt="Manuel (PDF)" height="40"></picture></a>&nbsp; <a href="Fiche_mise_en_service_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/fiche-pdf-dark.svg"><img src="../../docs/img/boutons/fiche-pdf.svg" alt="Fiche à imprimer (PDF)" height="40"></picture></a>&nbsp; <a href="../schema/Schema_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/schema-dark.svg"><img src="../../docs/img/boutons/schema.svg" alt="Schéma électrique (PDF)" height="40"></picture></a>

**En anglais**

<a href="Manual_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/manuel-dark.svg"><img src="../../docs/en/img/boutons/manuel.svg" alt="Manual (PDF)" height="40"></picture></a>&nbsp; <a href="Commissioning_sheet_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/fiche-pdf-dark.svg"><img src="../../docs/en/img/boutons/fiche-pdf.svg" alt="Printable sheet (PDF)" height="40"></picture></a>&nbsp; <a href="../schema/Schematic_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/schema-dark.svg"><img src="../../docs/en/img/boutons/schema.svg" alt="Schematic (PDF)" height="40"></picture></a>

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
| `source/donnees.py` | Les tableaux communs, dans les deux langues. Brochage, points de test et compte des pièces sont comparés aux fichiers de fabrication à chaque construction : une différence l'arrête. |
| `source/document.css` | Le style de tous ces documents. |
| `source/polices/` | Instrument Sans et JetBrains Mono, avec leur licence OFL. |

<a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/projet-dark.svg"><img src="../../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#le-manuel-et-les-documents-à-imprimer"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/haut-dark.svg"><img src="../../docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
