"""La carte qui tourne, à partir des images d'un tour complet de la vue 3D.

    python docs/tools/vues.py <dossier des images du tour>

Les images viennent de hardware/vue3d/SwitchTrack_3D.html : fond transparent,
un tour en 72 pas (window.pcbView(azimut, 0.74, 178) puis canvas.toBlob).
Sortie : docs/schemas/rotation.webp, sur le fond des autres figures.
"""
import os, sys
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); src = sys.argv[1]
noms = sorted(os.listdir(src)); ims = []
boite = None
for n in noms:   # même cadrage pour toutes : la boîte englobante du tour entier
    b = Image.open(os.path.join(src, n)).convert('RGBA').getbbox()
    boite = b if boite is None else (min(boite[0], b[0]), min(boite[1], b[1]), max(boite[2], b[2]), max(boite[3], b[3]))
for i, n in enumerate(noms):
    im = Image.open(os.path.join(src, n)).convert('RGBA')
    im = im.crop(boite); im.thumbnail((980, 560), Image.LANCZOS)
    p = Image.new('RGBA', (1280, im.height + 60), '#0D1117'); p.alpha_composite(im, ((1280 - im.width) // 2, 30)); ims.append(p.convert('RGB'))
sortie = os.path.join(ICI, '..', 'schemas', 'rotation.webp')
ims[0].save(sortie, save_all=True, append_images=ims[1:], duration=100, loop=0, quality=70, method=6)
print('schemas/rotation.webp', ims[0].size, len(ims), 'images', os.path.getsize(sortie) // 1024, 'Ko')
