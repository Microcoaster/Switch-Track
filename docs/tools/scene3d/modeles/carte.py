# -*- coding: utf-8 -*-
"""Refait carte.json et carte.bin, le modèle 3D de la carte, depuis l'export d'EasyEDA Pro.

    python docs/tools/scene3d/modeles/carte.py <dossier>            # écrit à côté de ce fichier
    python docs/tools/scene3d/modeles/carte.py <dossier> --sortie <autre dossier>

<dossier> contient carte3d.zip et pads.json : carte.js, à côté, dit comment les obtenir. À refaire quand le
placement change ; ensuite, verifier.mjs compare le modèle au fichier de placement.

EasyEDA numérote les matières dans l'ordre où il les rencontre : ce numéro change à chaque export. Ici, une
matière garde toujours le même nom, retrouvé par ses couleurs, parce que les images les règlent par leur nom.

Repère : millimètres, coin bas gauche de la carte vue de dessus, dessus de la carte à z = -0,1.
"""
import argparse, array, io, json, math, os, zipfile

ICI = os.path.dirname(os.path.abspath(__file__))
# nom : couleur diffuse et couleur du reflet, telles qu'EasyEDA les écrit
MATIERES = {
    "mtl1": (0.59, 0.46, 0.0, 0.29, 0.23, 0.0), "mtl2": (0.85, 0.85, 0.85, 0.43, 0.43, 0.43), "mtl3": (1.0, 1.0, 1.0, 0.88, 0.88, 0.88),
    "mtl4": (1.0, 1.0, 1.0, 0.5, 0.5, 0.5), "mtl5": (0.25, 0.25, 0.25, 0.13, 0.13, 0.13), "mtl6": (1.0, 1.0, 1.0, 0.0, 0.0, 0.0),
    "mtl7": (0.0, 0.0, 0.0, 0.0, 0.0, 0.0), "mtl8": (0.97, 0.88, 0.6, 0.68, 0.62, 0.42), "mtl9": (0.11, 0.11, 0.11, 0.08, 0.08, 0.08),
    "mtl10": (0.41, 0.41, 0.41, 0.2, 0.2, 0.2), "mtl11": (0.79, 0.82, 0.93, 0.4, 0.41, 0.47), "mtl12": (0.25, 0.25, 0.25, 0.07, 0.07, 0.07),
    "mtl13": (0.45, 0.43, 0.42, 0.03, 0.03, 0.03), "mtl14": (1.0, 0.65, 0.0, 0.5, 0.33, 0.0), "mtl15": (0.22, 0.22, 0.22, 0.11, 0.11, 0.11),
    "mtl16": (0.85, 0.85, 0.85, 0.42, 0.42, 0.42), "mtl17": (0.78, 0.78, 0.78, 0.39, 0.39, 0.39), "mtl18": (1.0, 1.0, 1.0, 0.7, 0.7, 0.7),
    "mtl19": (0.77, 0.77, 0.77, 0.62, 0.62, 0.62), "mtl20": (0.65, 0.65, 0.65, 0.32, 0.32, 0.32), "mtl21": (1.0, 0.83, 0.42, 0.5, 0.41, 0.21),
    "mtl22": (0.49, 0.49, 0.49, 0.24, 0.24, 0.24), "mtl23": (0.7, 0.7, 0.7, 0.75, 0.75, 0.75), "mtl24": (0.64, 0.67, 0.69, 0.75, 0.75, 0.75),
    "mtl25": (0.64, 0.68, 0.7, 0.75, 0.75, 0.75), "mtl26": (0.21, 0.44, 0.7, 0.75, 0.75, 0.75), "mtl27": (1.0, 1.0, 1.0, 0.75, 0.75, 0.75),
    "mtl28": (1.0, 1.0, 1.0, 0.3, 0.3, 0.3), "mtl29": (0.83, 0.67, 0.13, 0.67, 0.54, 0.1), "mtl30": (0.93, 0.93, 0.93, 0.46, 0.46, 0.46),
    "mtl31": (0.0, 1.0, 0.0, 0.0, 0.5, 0.0), "mtl32": (0.5, 0.25, 0.25, 0.44, 0.22, 0.22), "mtl33": (0.75, 1.0, 0.75, 0.38, 0.5, 0.38),
    "mtl34": (0.5, 0.5, 0.5, 0.25, 0.25, 0.25), "mtl35": (1.0, 1.0, 0.0, 0.5, 0.5, 0.0), "mtl36": (0.5, 0.25, 0.0, 0.44, 0.22, 0.0),
    "mtl37": (0.75, 0.75, 0.75, 0.38, 0.38, 0.38), "mtl38": (0.67, 0.67, 0.67, 0.33, 0.33, 0.33), "mtl39": (0.3, 0.3, 0.3, 0.09, 0.09, 0.09),
    "mtl40": (0.95, 0.76, 0.18, 0.76, 0.61, 0.15), "mtl41": (0.83, 0.84, 0.83, 0.5, 0.5, 0.5), "mtl42": (0.07, 0.07, 0.07, 0.0, 0.0, 0.0),
    "mtl43": (0.81, 0.81, 0.81, 0.75, 0.75, 0.75), "mtl44": (0.25, 0.25, 0.25, 0.75, 0.75, 0.75), "mtl45": (0.32, 0.32, 0.32, 0.75, 0.75, 0.75),
    "mtl46": (0.96, 0.96, 0.96, 0.75, 0.75, 0.75), "mtl47": (0.21, 0.21, 0.21, 0.02, 0.02, 0.02), "mtl48": (0.65, 0.52, 0.0, 0.45, 0.36, 0.0),
    "mtl49": (0.65, 0.62, 0.59, 0.45, 0.44, 0.41), "mtl50": (0.35, 0.35, 0.35, 0.02, 0.02, 0.02), "mtl51": (0.85, 0.85, 0.85, 0.68, 0.68, 0.68),
    "mtl52": (0.18, 0.18, 0.18, 0.01, 0.01, 0.01), "mtl53": (0.25, 0.49, 0.27, 0.02, 0.04, 0.02), "mtl54": (0.83, 0.83, 0.82, 0.67, 0.67, 0.65),
    "mtl55": (0.5, 1.0, 0.5, 0.25, 0.5, 0.25), "mtl56": (0.75, 0.75, 0.75, 0.75, 0.75, 0.75), "mtl57": (0.99, 1.0, 0.99, 0.99, 1.0, 0.99),
    "mtl58": (1.0, 1.0, 1.0, 1.0, 1.0, 1.0), "mtl59": (0.62, 0.62, 0.36, 0.62, 0.62, 0.36), "mtl60": (0.44, 0.44, 0.44, 0.22, 0.22, 0.22),
}
NOMS = {tuple(v): n for n, v in MATIERES.items()}
CIRCUIT, SERIGRAPHIE, SOUS_VERNIS = 'mtl59', 'mtl58', 'mtl33'
DESSUS, DESSOUS = -0.1, -1.7
ORIGINE, PAS = (-8.0, -2.0, -24.0), 112.0 / 65535
MIL = 0.0254


def lit(dossier):
    """Les matières et les triangles de l'export : nom -> positions, normales, indices."""
    z = zipfile.ZipFile(os.path.join(dossier, 'carte3d.zip'))
    texte = lambda fin: io.TextIOWrapper(z.open(next(n for n in z.namelist() if n.endswith(fin))), 'utf-8', 'replace')
    couleurs, nom = {}, None
    for l in texte('.mtl'):
        p = l.split()
        if p and p[0] == 'newmtl':
            nom = p[1]; couleurs[nom] = {}
        elif p and p[0] in ('Kd', 'Ks'):
            couleurs[nom][p[0]] = tuple(round(float(v), 2) for v in p[1:4])
    noms, V, N, groupes, g = {}, [], [], {}, None
    for ancien, c in couleurs.items():
        cle = c['Kd'] + c['Ks']
        if cle not in NOMS:
            raise SystemExit("matière inconnue : %s %s. L'ajouter à MATIERES, sous un nom libre." % (ancien, cle))
        noms[ancien] = NOMS[cle]
    for l in texte('.obj'):
        debut = l[:2]
        if debut == 'v ':
            V.append(tuple(map(float, l.split()[1:4])))
        elif debut == 'vn':
            N.append(tuple(map(float, l.split()[1:4])))
        elif debut == 'us':
            g = groupes.setdefault(noms[l.split()[1]], {'vus': {}, 'pos': [], 'nor': [], 'idx': []})
        elif debut == 'f ':
            for t in l.split()[1:4]:
                a, _, b = t.split('/'); cle = int(a), int(b); i = g['vus'].get(cle)
                if i is None:
                    i = g['vus'][cle] = len(g['pos']); g['pos'].append(V[cle[0] - 1]); g['nor'].append(N[cle[1] - 1])
                g['idx'].append(i)
    return groupes


def aspect(nom):
    """Couleur, éclat et genre (0 mat, 1 circuit, 2 métal)."""
    kd, ks = MATIERES[nom][:3], MATIERES[nom][3:]
    if nom == CIRCUIT:
        return (0.0, 0.125, 0.065), 0.45, 1
    if nom == SERIGRAPHIE:
        return (0.93, 0.93, 0.90), 0.05, 0
    if nom == SOUS_VERNIS:
        return (0.02, 0.22, 0.11), 0.4, 0
    if (max(kd) - min(kd) < 0.06 and sum(kd) / 3 > 0.6 and max(ks) > 0.3) or (kd[0] > 0.55 and kd[1] > 0.4 and kd[2] < 0.25):
        return kd, 0.9, 2
    return kd, max(ks) * 0.6, 0


def forme(s, x, y, tour):
    """Le contour d'une pastille ou d'un trou, en millimètres."""
    if s[0] == 'POLYGON':
        a = [v for v in s[1] if not isinstance(v, str)]
        return [(a[i] * MIL, a[i + 1] * MIL) for i in range(0, len(a) - 1, 2)][:-1]
    l, h = s[1] * MIL, s[2] * MIL
    if s[0] == 'RECT':
        pts = [(-l / 2, -h / 2), (l / 2, -h / 2), (l / 2, h / 2), (-l / 2, h / 2)]
    elif s[0] == 'ELLIPSE':
        pts = [(l / 2 * math.cos(t * math.pi / 12), h / 2 * math.sin(t * math.pi / 12)) for t in range(24)]
    else:                                                       # un trou ou une pastille oblongs
        r = min(l, h) / 2; d = max(l, h) / 2 - r
        pts = [(d + r * math.cos((t - 6) * math.pi / 12), r * math.sin((t - 6) * math.pi / 12)) for t in range(13)]
        pts += [(-d + r * math.cos((t + 6) * math.pi / 12), r * math.sin((t + 6) * math.pi / 12)) for t in range(13)]
        if h > l:
            pts = [(-b, a) for a, b in pts]
    c, s = math.cos(math.radians(tour)), math.sin(math.radians(tour))
    return [(x + a * c - b * s, y + a * s + b * c) for a, b in pts]


def pastilles(dossier):
    """Les pastilles dorées et les trous : deux paquets de triangles à plat."""
    or_, trous = [], []

    def pose(pts, z, haut, ou):
        cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        for a, b in zip(pts, pts[1:] + pts[:1]):
            if not haut:
                a, b = b, a
            ou += [((cx, cy, z), (0, 0, 1 if haut else -1)), ((*a, z), (0, 0, 1 if haut else -1)), ((*b, z), (0, 0, 1 if haut else -1))]
    for repere, _, couche, x, y, tour, s, trou, _ in json.load(open(os.path.join(dossier, 'pads.json'), encoding='utf-8')):
        if couche == 12 and trou and trou[0] == 'ROUND' and s[1] <= trou[1] + .01:
            continue                                            # un trou de fixation : pas de cuivre
        pts = forme(s, x, y, tour or 0)
        if couche in (1, 12):
            pose(pts, DESSUS + 0.035, True, or_)
        if couche in (2, 12):
            pose(pts, DESSOUS - 0.035, False, or_)
        if trou and couche == 12:
            h = forme(['SLOT', trou[1], trou[2]] if trou[0] == 'SLOT' else ['ELLIPSE', trou[1], trou[1]], x, y, tour or 0)
            pose(h, DESSUS + 0.05, True, trous); pose(h, DESSOUS - 0.05, False, trous)
    return or_, trous


def accus():
    """Deux 18650 simplifiés, pour la vue du pupitre : gaine, acier, anneau. BT1 : + à gauche ; BT2 : + à droite."""
    gaine, acier, anneau, z = [], [], [], DESSOUS - 1.6 - 9.2

    def cylindre(x0, x1, y, r, ou, bouts=True, n=48):
        for i in range(n):
            a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            p = lambda x, a: (x, y + r * math.cos(a), z + r * math.sin(a))
            m = (0, math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2))
            ou += [(p(x0, a0), m), (p(x1, a0), m), (p(x1, a1), m), (p(x0, a0), m), (p(x1, a1), m), (p(x0, a1), m)]
            if bouts:
                g, d = (-1, 0, 0), (1, 0, 0)
                ou += [((x0, y, z), g), (p(x0, a1), g), (p(x0, a0), g), ((x1, y, z), d), (p(x1, a0), d), (p(x1, a1), d)]
    a, b = 60.85 - 32.5, 60.85 + 32.5
    for y, plus_a_gauche in ((41.6, True), (17.5, False)):
        cylindre(a + 1.2, b - 1.2, y, 9.2, gaine, False); cylindre(a, b, y, 9.05, acier)
        if plus_a_gauche:
            cylindre(a - 1.2, a, y, 3.2, acier); cylindre(a + 1.2, a + 4.2, y, 9.24, anneau, False)
        else:
            cylindre(b, b + 1.2, y, 3.2, acier); cylindre(b - 4.2, b - 1.2, y, 9.24, anneau, False)
    return gaine, acier, anneau


def main():
    p = argparse.ArgumentParser(description='Le modèle 3D de la carte.')
    p.add_argument('dossier', help='où sont carte3d.zip et pads.json'); p.add_argument('--sortie', default=ICI)
    a = p.parse_args()
    blocs = []                                                  # (nom, couleur, éclat, genre, positions, normales, indices)
    groupes = lit(a.dossier)
    for nom in sorted(groupes, key=lambda n: int(n[3:])):
        g = groupes[nom]; blocs.append((nom, *aspect(nom), g['pos'], g['nor'], g['idx']))
    simple = lambda nom, c, s, k, pts: blocs.append((nom, c, s, k, [q[0] for q in pts], [q[1] for q in pts], range(len(pts))))
    or_, trous = pastilles(a.dossier); gaine, acier, anneau = accus()
    simple('pads', (0.86, 0.66, 0.22), 0.9, 2, or_); simple('holes', (0.03, 0.03, 0.03), 0.0, 0, trous)
    simple('cell_wrap', (0.05, 0.36, 0.62), 0.35, 0, gaine); simple('cell_steel', (0.78, 0.78, 0.80), 0.9, 2, acier)
    simple('cell_ring', (0.92, 0.92, 0.92), 0.2, 0, anneau)
    brut, liste = bytearray(), []

    def pose(t):
        brut.extend(bytes(-len(brut) % 4)); ici = len(brut); brut.extend(t.tobytes()); return ici
    for nom, couleur, eclat, genre, P, N, I in blocs:
        pos, nor = array.array('h'), array.array('b')
        for v in P:
            pos.extend(int(round((v[k] - ORIGINE[k]) / PAS)) - 32768 for k in range(3))
        for v in N:
            l = math.sqrt(sum(c * c for c in v)) or 1; nor.extend([int(round(c / l * 127)) for c in v] + [0])
        liste.append({'n': nom, 'c': [round(v, 3) for v in couleur], 's': round(eclat, 2), 'k': genre, 'v': len(P), 'i': len(I), 'o': [pose(pos), pose(nor), pose(array.array('I', I))]})
    with open(os.path.join(a.sortie, 'carte.bin'), 'wb') as f:
        f.write(brut)
    with open(os.path.join(a.sortie, 'carte.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'off': ORIGINE, 'sc': PAS, 'g': liste, 'zt': DESSUS, 'zb': DESSOUS}, f)
    print('%d matières, %d triangles, %.1f Mo' % (len(liste), sum(b['i'] for b in liste) // 3, len(brut) / 1e6))


if __name__ == '__main__':
    main()
