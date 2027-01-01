# -*- coding: utf-8 -*-
"""Le train seul, ou une de ses pièces, dans le studio des autres images 3D.

    python docs/tools/scene3d/train.py --liste
    python docs/tools/scene3d/train.py --vue ensemble dessous --sortie dossier/
    python docs/tools/scene3d/train.py --vue roulement --largeur 1200 --passes 64 --sortie essai.png

Les vues sont dans vues_train.json ; leur format est décrit en tête de train.html. --vues en lit un autre en plus,
--avec change quelques réglages pour un essai. Il faut ce que demande rendre.py.
"""
import argparse, json, os, shutil, subprocess, sys, tempfile

sys.dont_write_bytecode = True
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import rendre                                                                                      # noqa: E402


def main():
    p = argparse.ArgumentParser(description='Le train et ses pièces.')
    p.add_argument('--vue', nargs='+', default=[], help='une ou plusieurs vues, ou « tout »')
    p.add_argument('--largeur', type=int, default=1800)
    p.add_argument('--passes', type=int, help='passes par image : 400 par défaut, 48 pour un essai')
    p.add_argument('--format', help='au lieu de celui de la vue')
    p.add_argument('--sortie', default='.', help='un fichier .png ou .jpg, ou un dossier')
    p.add_argument('--vues', help='un autre fichier de vues, lu en plus')
    p.add_argument('--avec', help='réglages ajoutés à la vue, en JSON')
    p.add_argument('--liste', action='store_true')
    p.add_argument('--three', default=os.environ.get('THREE', os.path.join(rendre.DEPOT, 'tools', 'banc', 'node_modules', 'three')))
    p.add_argument('--attente', type=int, default=3600)
    a = p.parse_args()
    vues = {}
    for f in [os.path.join(ICI, 'vues_train.json')] + ([a.vues] if a.vues else []):
        with open(f, encoding='utf-8') as g:
            vues.update(json.load(g))
    if a.liste or not a.vue:
        for n, v in vues.items():
            print('%-24s %s' % (n, json.dumps(v, ensure_ascii=False)))
        return
    noms = list(vues) if a.vue == ['tout'] else a.vue
    if a.avec:
        for n in noms:
            vues[n] = {**vues[n], **json.loads(a.avec)}
    fichier = a.sortie.lower().endswith(('.png', '.jpg', '.jpeg'))
    if fichier and len(noms) > 1:
        p.error('plusieurs vues : --sortie doit être un dossier')
    commandes = [{'n': i, 'vue': v, 'largeur': a.largeur, 'format': a.format, 'passes': a.passes, 'sortie': a.sortie, 'dossier': not fichier, 'motif': v + '.png%.0s'} for i, v in enumerate(noms)]
    r = rendre.Rendu(vues, commandes, a.three, range(8460, 8500))
    profil = tempfile.mkdtemp(prefix='train3d-')
    nav = subprocess.Popen([rendre.navigateur(), '--headless=new', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--no-first-run',
                            '--disable-background-timer-throttling', '--user-data-dir=' + profil, 'http://127.0.0.1:%d/docs/tools/scene3d/train.html' % r.port],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        ok = r.fini.wait(a.attente)
    finally:
        rendre.ferme(nav, os.path.basename(profil))
        r.serveur.shutdown(); r.serveur.server_close()
        shutil.rmtree(profil, ignore_errors=True)
    if r.erreurs or not ok:
        sys.exit(1)


if __name__ == '__main__':
    main()
