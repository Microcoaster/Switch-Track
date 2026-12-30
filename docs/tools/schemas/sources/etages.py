"""Les étages de la carte ouverte, de haut en bas : les mêmes noms dans le schéma et dans l'animation.

    étage : ((nom, précision) en français, (nom, précision) en anglais)

Le rôle de chaque couche est relevé sur les Gerber de hardware/fabrication :

  1  TopLayer      pistes de puissance de 1,2 mm (BUS, accus), signaux, masse autour ; 205 composants dessus
  2  InnerLayer1   un plan de masse d'un seul morceau ; aucune piste
  3  InnerLayer2   des signaux de 0,2 mm, et 80 mm de pistes 3,3 V de 0,4 mm ; aucun plan
  4  BottomLayer   puissance des accus et de l'USB en 1 mm, signaux, masse autour ; 27 composants dessous
"""
ETAGES = {
    "composants": (("Composants", "sur le dessus"), ("Components", "on top")),
    "vernis": (("Vernis", "et sérigraphie"), ("Solder mask", "and silkscreen")),
    "cuivre1": (("Couche 1", "dessus"), ("Layer 1", "top")),
    "cuivre2": (("Couche 2", "masse"), ("Layer 2", "ground")),
    "cuivre3": (("Couche 3", "signaux et 3,3 V"), ("Layer 3", "signals and 3.3 V")),
    "cuivre4": (("Couche 4", "dessous"), ("Layer 4", "bottom")),
    "vernis_dessous": (("Vernis", "du dessous"), ("Solder mask", "bottom side")),
    "supports": (("Supports", "des accus"), ("Holders", "for the cells")),
    "accus": (("Accus", "18650"), ("Cells", "18650")),
}
