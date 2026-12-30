# Rend chaque couche des Gerber dans le même cadre : celui du contour de la carte.
# Quatre couches de cuivre, puis les ouvertures du vernis dessus et dessous.
import sys, os, re
from pygerber.gerberx3.api.v2 import GerberFile, ColorScheme, PixelFormatEnum
from pygerber.common.rgba import RGBA
from PIL import Image, ImageDraw
src, dst = sys.argv[1], sys.argv[2]; DP = 48
blanc = RGBA.from_rgba(255, 255, 255, 255); vide = RGBA.from_rgba(0, 0, 0, 0)
cs = ColorScheme(background_color=vide, clear_color=vide, solid_color=blanc, clear_region_color=vide, solid_region_color=blanc)
def lire(nom):
    p = GerberFile.from_file(os.path.join(src, nom)).parse(); i = p.get_info()
    t = os.path.join(dst, '_tmp.png'); p.render_raster(t, dpmm=DP, color_scheme=cs, pixel_format=PixelFormatEnum.RGBA)
    return Image.open(t).convert('RGBA'), float(i.min_x_mm), float(i.min_y_mm), float(i.max_x_mm), float(i.max_y_mm)
_, x0, y0, x1, y1 = lire('Gerber_BoardOutlineLayer.GKO'); print('contour', x0, y0, x1, y1)
SURFACE = 100 * 60 - (4 - 3.1416) * 2 ** 2            # mm² : 100 × 60, coins de 2 mm
W, H = round((x1 - x0) * DP), round((y1 - y0) * DP)
for nom, out in [('TopLayer.GTL', 'top'), ('InnerLayer1.G1', 'in1'), ('InnerLayer2.G2', 'in2'), ('BottomLayer.GBL', 'bottom')]:
    im, a, b, c, d = lire('Gerber_' + nom)
    cv = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cv.alpha_composite(im, (round((a - x0) * DP), round((y1 - d) * DP))) if a >= x0 and d <= y1 else cv.paste(im, (round((a - x0) * DP), round((y1 - d) * DP)))
    al = cv.split()[3]; cv.save(os.path.join(dst, out + '.png')); print(out, im.size, a, b, c, d, '%.1f %% de la carte' % (100 * sum(al.histogram()[128:]) / DP ** 2 / SURFACE))
os.remove(os.path.join(dst, '_tmp.png'))


# pygerber ne sait pas rendre les pastilles à coins ronds d'EasyEDA : les deux couches
# de vernis, faites seulement de pastilles et de quelques surfaces, sont lues ici.
def ouvertures(nom, out):
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im); X = lambda v: (v - x0) * DP; Y = lambda v: (y1 - v) * DP
    rond = lambda x, y, r: d.ellipse((X(x - r), Y(y + r), X(x + r), Y(y - r)), fill=255)
    trait = lambda a, b, l: (d.line((X(a[0]), Y(a[1]), X(b[0]), Y(b[1])), fill=255, width=round(l * DP)), rond(*a, l / 2), rond(*b, l / 2))
    formes = {}; f = None; x = y = 0; surface = None
    for l in open(os.path.join(src, 'Gerber_' + nom)):
        l = l.strip()
        if m := re.match(r'%ADD(\d+)(\w+),([^*]*)', l): formes[m[1]] = (m[2], [float(v) for v in m[3].split('X')]); continue
        if l == 'G36*': surface = []; continue
        if l == 'G37*': d.polygon([(X(a), Y(b)) for a, b in surface], fill=255); surface = None; continue
        if m := re.match(r'(?:G54)?D([1-9]\d+)\*', l): f = formes[m[1]]; continue
        m = re.match(r'(?:G\d+)?(?:X(-?\d+))?(?:Y(-?\d+))?(?:I-?\d+)?(?:J-?\d+)?D0([123])\*', l)
        if not m: continue
        ax, ay = x, y; x = int(m[1]) / 1e5 if m[1] else x; y = int(m[2]) / 1e5 if m[2] else y
        if surface is not None: surface.append((x, y))
        elif m[3] == '1': trait((ax, ay), (x, y), f[1][0])
        elif m[3] == '3':
            t, v = f
            if t == 'C': rond(x, y, v[0] / 2)
            elif t == 'O': k = min(v); a, b = (v[0] - k) / 2, (v[1] - k) / 2; trait((x - a, y - b), (x + a, y + b), k)
            else:
                q = [(x + v[1], y + v[2]), (x + v[3], y + v[4]), (x - v[1], y - v[2]), (x - v[3], y - v[4])]
                d.polygon([(X(a), Y(b)) for a, b in q], fill=255)
                for k in range(4): trait(q[k], q[(k + 1) % 4], v[0])
    cv = Image.new('RGBA', (W, H), (255, 255, 255, 0)); cv.putalpha(im); cv.save(os.path.join(dst, out + '.png')); print(out)


ouvertures('TopSolderMaskLayer.GTS', 'vtop'); ouvertures('BottomSolderMaskLayer.GBS', 'vbottom')
