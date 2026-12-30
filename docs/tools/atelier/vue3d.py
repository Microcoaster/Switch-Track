# -*- coding: utf-8 -*-
"""Refait hardware/vue3d/SwitchTrack_3D.html, la vue 3D de la carte à ouvrir dans un navigateur.

    python docs/tools/atelier/vue3d.py
    python docs/tools/atelier/vue3d.py --sortie essai.html

La page est écrite dans vue3d.html ; ce script y range le modèle (vue3d.mjs) et le cuivre des deux
faces, tiré des Gerber. Le résultat tient dans un seul fichier, sans rien demander au réseau.
Il faut ce que demandent photos.py et Node 22 ou plus.
"""
import argparse, base64, io, os, subprocess, tempfile
from PIL import Image

import photos

ICI = photos.ICI
SORTIE = os.path.join(photos.DEPOT, 'hardware', 'vue3d', 'SwitchTrack_3D.html')


def face(nom):
    """Une face : le cuivre en rouge, les ouvertures du vernis en vert."""
    cu, ouvert = (Image.open(os.path.join(photos.OUTILS, 'html', 'cu', n + '.png')).getchannel('A').resize((2412, 1452), Image.BOX) for n in (nom, 'v' + nom))
    f = io.BytesIO(); Image.merge('RGB', (cu, ouvert, Image.new('L', cu.size))).quantize(64, dither=Image.Dither.NONE).save(f, 'PNG', optimize=True)
    return base64.b64encode(f.getvalue()).decode()


def main():
    p = argparse.ArgumentParser(description='La vue 3D de la carte.'); p.add_argument('--sortie', default=SORTIE); a = p.parse_args()
    photos.cuivre()
    with tempfile.TemporaryDirectory(prefix='vue3d-') as d:
        j, b = os.path.join(d, 'm.json'), os.path.join(d, 'm.bin')
        subprocess.run(['node', '--import', './docs/tools/scene3d/trois.mjs', 'docs/tools/atelier/vue3d.mjs', j, b], cwd=photos.DEPOT, check=True)
        pose = {'MODELE': open(j, encoding='utf-8').read(), 'GEOMETRIE': base64.b64encode(open(b, 'rb').read()).decode(), 'DESSUS': face('top'), 'DESSOUS': face('bottom')}
    t = open(os.path.join(ICI, 'vue3d.html'), encoding='utf-8').read()
    for n, v in pose.items():
        assert t.count('{{%s}}' % n) == 1, n
        t = t.replace('{{%s}}' % n, v)
    open(a.sortie, 'w', encoding='utf-8', newline='\n').write(t)
    print('  %s  %.1f Mo' % (a.sortie, os.path.getsize(a.sortie) / 1e6))


if __name__ == '__main__':
    main()
