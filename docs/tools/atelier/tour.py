# La carte qui tourne : 96 images d'un tour complet, sans raccord, sur le fond de la page.
import sys, os
from PIL import Image, ImageDraw, ImageFilter
src, sortie = sys.argv[1], sys.argv[2]
ims = [Image.open(os.path.join(src, '%d.jpg' % (2000 + n))).convert('RGBA') for n in range(96)]
b = None
for i in ims:
    q = i.getbbox(); b = q if b is None else (min(b[0], q[0]), min(b[1], q[1]), max(b[2], q[2]), max(b[3], q[3]))
W, H = 1280, 640
fond = Image.new('RGB', (W, H), '#0D1117'); halo = Image.new('L', (W, H), 0)
ImageDraw.Draw(halo).ellipse((W * .16, H * .1, W * .84, H * .9), fill=46); halo = halo.filter(ImageFilter.GaussianBlur(120))
fond.paste(Image.new('RGB', (W, H), '#5B6577'), (0, 0), halo)
out = []
for i in ims:
    i = i.crop(b); i.thumbnail((W - 150, H - 70), Image.LANCZOS)
    p = fond.copy().convert('RGBA'); p.alpha_composite(i, ((W - i.width) // 2, (H - i.height) // 2)); out.append(p.convert('RGB'))
out[0].save(sortie, save_all=True, append_images=out[1:], duration=70, loop=0, quality=82, method=6)
print(sortie, len(out), os.path.getsize(sortie) // 1024, 'Ko'); out[0].save(src + '/../st_t0.jpg'); out[48].save(src + '/../st_t48.jpg')
