# -*- coding: utf-8 -*-
"""Refait toutes les images du dépôt, en une commande.

    python docs/tools/tout.py                     tout, dans l'ordre : environ 1 h 15
    python docs/tools/tout.py schemas ecrans      seulement ces familles
    python docs/tools/tout.py --sauf animations   tout, sauf la famille la plus longue
    python docs/tools/tout.py --liste             les familles, leur durée et ce qu'elles écrivent
    python docs/tools/tout.py --a-blanc           contrôle les outils et montre les commandes, sans rien écrire

Chaque famille a son propre script, décrit dans README.md, qui sait aussi ne refaire qu'une image.
Une famille qui échoue n'arrête pas les autres ; le code de sortie vaut alors 1.
CHROME donne le chemin d'Edge ou de Chrome, s'il n'est pas à sa place habituelle.
"""
import argparse, importlib.util, os, re, shutil, subprocess, sys, time

ICI = os.path.dirname(os.path.abspath(__file__))
DEPOT = os.path.dirname(os.path.dirname(ICI))

# L'ordre compte : les schémas se servent des fonds, les écrans des images du poste, les documents de toutes les images.
# nom : ce que c'est, durée, où ça s'écrit, ce qu'il faut en plus de Pillow et du navigateur, les commandes.
FAMILLES = {
    'fonds': ('la carte ouverte et la carte à plat, pour les schémas', '1 min', 'docs/tools/schemas/sources', ('modules', 'numpy', 'pygerber', 'node', 'lettres', 'pymupdf'),
              ['schemas/sources/refaire.py']),
    'schemas': ('les douze schémas, en français et en anglais, clairs et sombres', '2 min', 'docs/img/schemas, docs/en/img/schemas', ('lettres',),
                ['schemas/tout.py']),
    'boutons': ('les boutons des pages, en français et en anglais, clairs et sombres, et les pastilles des LED', '5 s', 'docs/img/boutons, docs/en/img/boutons, docs/img/led', ('lettres',),
                ['boutons.py', 'pastilles.py']),
    'module': ('le module en 3D, dix images', '2 min', 'docs/img/3d', ('modules',),
               ['scene3d/images.py']),
    'carte': ('la carte seule en 3D, cinq images', '1 min', 'docs/img/3d', ('modules', 'pygerber'),
              ['atelier/photos.py']),
    'pupitre': ('les images fixes du premier pupitre', '1 min', 'tools/pupitre/images', ('modules',),
                ['scene3d/images.py pupitre']),
    'poste': ("l'aiguillage vu de dessus, 201 vues pour le poste", '1 min', 'tools/poste/images', ('modules',),
              ['scene3d/images.py poste']),
    'ecrans': ("les écrans de l'application web", '2 min', 'docs/img/interface', ('modules', 'node'),
               ['captures.py']),
    'apercus': ("les copies légères des images de la page d'accueil, et les images à cliquer de ses documents", '40 s', 'docs/img/web, docs/en/img/web, docs/img/vignettes, docs/en/img/vignettes', (),
                ['apercus.py', 'vignettes.py']),
    'vue3d': ('la vue 3D de la carte, à ouvrir dans un navigateur', '1 min', 'hardware/vue3d', ('modules', 'pygerber', 'node'),
              ['atelier/vue3d.py']),
    'animations': ('les quatre animations', '1 h', 'docs/anim, docs/en/anim', ('modules', 'numpy', 'pygerber', 'pymupdf', 'lettres', 'node', 'ffmpeg'),
                   ['scene3d/monter.py tout', 'scene3d/couches.py film']),
    'documents': ('le manuel, la fiche et le schéma en PDF, avec les images du moment', '1 à 2 min', 'hardware/manuel, hardware/schema', ('pymupdf',),
                  ['../../hardware/manuel/source/construire.py']),
}
MANQUE = {
    'pillow': 'Pillow : pip install pillow',
    'numpy': 'numpy : pip install numpy',
    'pygerber': 'pygerber : pip install pygerber',
    'pymupdf': 'PyMuPDF : pip install pymupdf',
    'lettres': 'fontTools et brotli : pip install fonttools brotli',
    'ffmpeg': 'ffmpeg, avec libaom, libwebp et libx265 : https://ffmpeg.org',
    'node': 'Node.js 22.19 ou plus : https://nodejs.org',
    'modules': 'les modules du serveur : npm ci --ignore-scripts, dans tools/banc',
    'navigateur': 'Edge ou Chrome ; CHROME donne le chemin du programme',
}


def navigateur():
    for c in (os.environ.get('CHROME'), os.environ.get('NAVIGATEUR'),
              r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Google\Chrome\Application\chrome.exe',
              '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
              *(shutil.which(n) for n in ('microsoft-edge', 'google-chrome', 'chromium', 'chrome', 'msedge'))):
        if c and os.path.exists(c):
            return c


def node():
    try:
        v = subprocess.run(['node', '--version'], capture_output=True, text=True).stdout
        return tuple(map(int, re.findall(r'\d+', v)[:2])) >= (22, 19)
    except OSError:
        return False


def manquants(noms):
    """Ce qu'il faut installer avant de lancer ces familles."""
    besoins = {'pillow', 'navigateur'}.union(*(FAMILLES[n][3] for n in noms))
    present = {
        'pillow': lambda: importlib.util.find_spec('PIL'),
        'numpy': lambda: importlib.util.find_spec('numpy'),
        'pygerber': lambda: importlib.util.find_spec('pygerber'),
        'pymupdf': lambda: importlib.util.find_spec('pymupdf'),
        'lettres': lambda: importlib.util.find_spec('fontTools') and importlib.util.find_spec('brotli'),
        'ffmpeg': lambda: shutil.which('ffmpeg'),
        'node': node,
        'modules': lambda: os.path.isdir(os.path.join(DEPOT, 'tools', 'banc', 'node_modules', 'three')),
        'navigateur': navigateur,
    }
    return [MANQUE[b] for b in MANQUE if b in besoins and not present[b]()]


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    p = argparse.ArgumentParser(description='Refait toutes les images du dépôt.')
    p.add_argument('familles', nargs='*', metavar='famille', help=', '.join(FAMILLES) + ' ; toutes par défaut')
    p.add_argument('--sauf', nargs='+', default=[], metavar='famille', help='les familles à laisser')
    p.add_argument('--liste', action='store_true', help='montrer les familles')
    p.add_argument('--a-blanc', action='store_true', help='montrer les commandes sans les lancer')
    a = p.parse_args()
    inconnues = [n for n in a.familles + a.sauf if n not in FAMILLES]
    if inconnues:
        p.error('famille inconnue : %s. Au choix : %s' % (', '.join(inconnues), ', '.join(FAMILLES)))
    if a.liste:
        for n, (quoi, duree, ou, _, _) in FAMILLES.items():
            print('  %-11s %-10s %s\n  %-22s %s' % (n, duree, quoi, '', ou))
        return 0

    noms = [n for n in FAMILLES if (not a.familles or n in a.familles) and n not in a.sauf]
    for m in (absents := manquants(noms)):
        print('Il manque', m)
    if absents:
        return 1
    env = dict(os.environ, CHROME=navigateur(), NAVIGATEUR=navigateur(), PYTHONDONTWRITEBYTECODE='1', PYTHONIOENCODING='utf-8')
    rates = []
    for n in noms:
        print('\n%s : %s (%s)' % (n, FAMILLES[n][0], FAMILLES[n][1]), flush=True)
        debut = time.time()
        for c in FAMILLES[n][4]:
            script, *reste = c.split()
            chemin = os.path.normpath(os.path.join(ICI, script))
            print('  python', os.path.relpath(chemin, DEPOT).replace(os.sep, '/'), *reste, flush=True)
            if not os.path.exists(chemin):
                rates.append(n); print('  script absent'); break
            if not a.a_blanc and subprocess.run([sys.executable, chemin, *reste], cwd=DEPOT, env=env).returncode:
                rates.append(n); break                       # la suite de la famille a besoin de ce qui vient d'échouer
        if not a.a_blanc and n not in rates:
            print('  fait en %d s' % (time.time() - debut))
    print('\nÀ revoir : ' + ', '.join(rates) if rates else '\nRien n’a été écrit.' if a.a_blanc else '\nTout est refait. Regarder les images avant de les publier.')
    return 1 if rates else 0


if __name__ == '__main__':
    sys.exit(main())
