# -*- coding: utf-8 -*-
"""Fait les animations du dépôt, dans docs/anim.

    python docs/tools/scene3d/monter.py bascule      la table va à droite et revient        docs/anim/bascule.webp
    python docs/tools/scene3d/monter.py cycle        le train, le spike, les deux bascules  docs/anim/cycle.webp
    python docs/tools/scene3d/monter.py carte        la carte fait un tour sur elle-même    docs/anim/carte.webp
    python docs/tools/scene3d/monter.py tout         les trois

    --brouillon        petites images, peu de passes : pour juger le mouvement en quelques secondes
    --sortie dossier   écrire ailleurs que dans docs/anim
    --images dossier   garder les images, ou reprendre celles d'un montage précédent

Le mouvement et la caméra sont dans films.js ; rendre.py fait les images ; ce fichier les assemble.
Les images identiques qui se suivent n'en font qu'une, montrée plus longtemps : un arrêt ne pèse rien.
Il faut ce que demande rendre.py, numpy et Node.
"""
import argparse, io, os, re, shutil, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageFilter

ICI = os.path.dirname(os.path.abspath(__file__))
DEPOT = os.path.dirname(os.path.dirname(os.path.dirname(ICI)))
CARRE, ECART = 16, 2                                 # le côté d'un carré ; la différence, sur 255, au-delà de laquelle on le récrit
# ips : images par seconde ; qualite : celle du WebP, de 0 à 100. entieres : écrire chaque image en entier,
# pour un film où tout bouge ; il pèse plus, sa qualité est plus basse.
ANIMATIONS = {
    'bascule': {'ips': 30, 'largeur': 1200, 'passes': 240, 'qualite': 90},
    'cycle': {'ips': 30, 'largeur': 1200, 'passes': 240, 'qualite': 90},
    'carte': {'ips': 25, 'largeur': 1200, 'passes': 240, 'qualite': 62, 'entieres': True},
}
FOND = (233, 234, 236)                               # celui de studio.js
LIMITE = 5e6                                         # au-delà, une page GitHub devient lente


def duree(film):
    """La durée du film, demandée à films.js lui-même."""
    code = "import('./films.js').then(m => console.log(m.FILMS['%s'].duree))" % film
    r = subprocess.run(['node', '--import', './trois.mjs', '--input-type=module', '-e', code], cwd=ICI, capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr)
    return float(r.stdout)


def images(film, reglages, secondes, dossier):
    n = round(secondes * reglages['ips'])
    if len([f for f in os.listdir(dossier) if re.fullmatch(r'\d{4}\.png', f)]) != n:
        subprocess.run([sys.executable, os.path.join(ICI, 'rendre.py'), '--film', film, '--images', str(n), '--largeur', str(reglages['largeur']),
                        '--passes', str(reglages['passes']), '--sortie', dossier], check=True, stdout=subprocess.DEVNULL)
    return [os.path.join(dossier, '%04d.png' % i) for i in range(n)]


def morceaux(octets):
    """Les blocs d'un WebP d'une image, sans son en-tête : ALPH et VP8, ou VP8L."""
    i, l = 12, b''
    while i < len(octets):
        n = struct.unpack('<I', octets[i + 4:i + 8])[0]; n += n & 1
        if octets[i:i + 4] in (b'ALPH', b'VP8 ', b'VP8L'):
            l += octets[i:i + 8 + n]
        i += 8 + n
    return l


def monte(fichiers, ips, qualite, sortie, entieres=False):
    """Assemble les images en un WebP animé.

    Une image ne contient que ses carrés de 16 px qui ont changé ; le reste est transparent et laisse voir
    ce qui est déjà là. « Changé » se mesure depuis la dernière fois où le carré a été écrit, et non depuis
    l'image d'avant : une ombre qui passe lentement est suivie, elle ne laisse pas de trace.
    Le temps est compté en millisecondes entières depuis le début : aucun retard ne s'accumule."""
    instant = lambda i: round(1000 * i / ips)
    taches, debuts, vu = [], [], None
    for i, f in enumerate(fichiers):
        im = np.asarray(Image.open(f).convert('RGB')).astype(np.int16)
        h, l, _ = im.shape; H, L = -(-h // CARRE), -(-l // CARRE)
        if vu is None:
            vu = im.copy(); taches.append((0, 0, im.astype(np.uint8), None)); debuts.append(0); continue
        ecart = np.zeros((H * CARRE, L * CARRE), np.int16); ecart[:h, :l] = np.abs(im - vu).max(2)
        change = ecart.reshape(H, CARRE, L, CARRE).max((1, 3)) > ECART
        if not change.any():
            continue
        if entieres:
            change[:] = True
        masque = change.repeat(CARRE, 0).repeat(CARRE, 1)[:h, :l]; vu[masque] = im[masque]
        ys, xs = np.flatnonzero(change.any(1)) * CARRE, np.flatnonzero(change.any(0)) * CARRE
        z = np.s_[ys[0]:min(h, ys[-1] + CARRE), xs[0]:min(l, xs[-1] + CARRE)]
        taches.append((xs[0], ys[0], im[z].astype(np.uint8), masque[z])); debuts.append(instant(i))
    durees = [b - a for a, b in zip(debuts, debuts[1:] + [instant(len(fichiers))])]

    def code(tache):
        _, _, rgb, masque = tache; o = io.BytesIO(); im = Image.fromarray(rgb)
        if masque is not None and not masque.all():
            # sous la partie transparente : un carré de marge tel quel, pour que le lissage de l'encodeur ne marque
            # pas le bord, puis une couleur unie qui ne pèse rien
            a = Image.fromarray(masque.astype(np.uint8) * 255); marge = np.asarray(a.filter(ImageFilter.MaxFilter(2 * CARRE - 1))) > 0
            im = Image.fromarray(np.where(marge[..., None], rgb, np.uint8(FOND))); im.putalpha(a)
        im.save(o, 'WEBP', quality=max(qualite, 95) if masque is None and not entieres else qualite, method=6, exact=True)
        return morceaux(o.getvalue())
    with ThreadPoolExecutor() as e:
        codes = list(e.map(code, taches))

    u24 = lambda v: struct.pack('<I', int(v))[:3]
    bloc = lambda nom, d: nom + struct.pack('<I', len(d)) + d + b'\0' * (len(d) & 1)
    corps = b'WEBP' + bloc(b'VP8X', b'\x12\0\0\0' + u24(l - 1) + u24(h - 1)) + bloc(b'ANIM', b'\xff\xff\xff\xff\0\0')
    for (x, y, rgb, _), c, ms in zip(taches, codes, durees):
        corps += bloc(b'ANMF', u24(x // 2) + u24(y // 2) + u24(rgb.shape[1] - 1) + u24(rgb.shape[0] - 1) + u24(ms) + b'\0' + c)
    os.makedirs(os.path.dirname(sortie), exist_ok=True)
    with open(sortie, 'wb') as g:
        g.write(b'RIFF' + struct.pack('<I', len(corps)) + corps)
    return len(taches), sum(durees)


def main():
    p = argparse.ArgumentParser(description='Les animations du dépôt.')
    p.add_argument('nom', nargs='+', choices=[*ANIMATIONS, 'tout'])
    p.add_argument('--brouillon', action='store_true')
    p.add_argument('--sortie', default=os.path.join(DEPOT, 'docs', 'anim'))
    p.add_argument('--images')
    a = p.parse_args()
    for nom in ANIMATIONS if 'tout' in a.nom else a.nom:
        r = {**ANIMATIONS[nom], **({'largeur': 480, 'passes': 24} if a.brouillon else {})}
        dossier = os.path.join(a.images, nom) if a.images else tempfile.mkdtemp(prefix='monter-')
        os.makedirs(dossier, exist_ok=True)
        try:
            s = duree(nom); sortie = os.path.join(os.path.abspath(a.sortie), nom + '.webp')
            n, ms = monte(images(nom, r, s, dossier), r['ips'], r['qualite'], sortie, r.get('entieres', False))
        finally:
            if not a.images:
                shutil.rmtree(dossier, ignore_errors=True)
        poids = os.path.getsize(sortie)
        print('%s  %.1f s, %d images, %.2f Mo%s' % (sortie, ms / 1000, n, poids / 1e6, '  TROP LOURD' if poids > LIMITE else ''), flush=True)


if __name__ == '__main__':
    main()
