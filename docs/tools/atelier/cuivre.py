# Rend chaque couche des Gerber dans le même cadre : celui du contour de la carte.
import sys, os
from pygerber.gerberx3.api.v2 import GerberFile, ColorScheme, PixelFormatEnum
from pygerber.common.rgba import RGBA
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]; DP = 24
blanc = RGBA.from_rgba(255, 255, 255, 255); vide = RGBA.from_rgba(0, 0, 0, 0)
cs = ColorScheme(background_color=vide, clear_color=vide, solid_color=blanc, clear_region_color=vide, solid_region_color=blanc)
def lire(nom):
    p = GerberFile.from_file(os.path.join(src, nom)).parse(); i = p.get_info()
    t = os.path.join(dst, '_tmp.png'); p.render_raster(t, dpmm=DP, color_scheme=cs, pixel_format=PixelFormatEnum.RGBA)
    return Image.open(t).convert('RGBA'), float(i.min_x_mm), float(i.min_y_mm), float(i.max_x_mm), float(i.max_y_mm)
_, x0, y0, x1, y1 = lire('Gerber_BoardOutlineLayer.GKO'); print('contour', x0, y0, x1, y1)
W, H = round((x1 - x0) * DP), round((y1 - y0) * DP)
for nom, out in [('TopLayer.GTL', 'top'), ('InnerLayer1.G1', 'in1'), ('InnerLayer2.G2', 'in2'), ('BottomLayer.GBL', 'bottom'), ('TopSilkscreenLayer.GTO', 'silk')]:
    im, a, b, c, d = lire('Gerber_' + nom)
    cv = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cv.alpha_composite(im, (round((a - x0) * DP), round((y1 - d) * DP))) if a >= x0 and d <= y1 else cv.paste(im, (round((a - x0) * DP), round((y1 - d) * DP)))
    al = cv.split()[3]; cv.save(os.path.join(dst, out + '.png')); print(out, im.size, a, b, c, d, 'couvert %.0f %%' % (100 * sum(al.histogram()[128:]) / (W * H)))
os.remove(os.path.join(dst, '_tmp.png'))
