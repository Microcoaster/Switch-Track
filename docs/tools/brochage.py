"""La planche du brochage : l'ESP32 de la carte, broche par broche.

    python docs/tools/brochage.py [en]

Comme planches.py : écrit une page HTML, docs/tools/html/brochage.html, que
rendu.sh capture ensuite. Chaque texte porte ses deux langues, t(français,
anglais). Pour refaire les deux images, depuis la racine du dépôt :

    source docs/tools/rendu.sh
    for LANGUE in "" en; do
      python docs/tools/brochage.py $LANGUE
      rendre brochage.html "$DOCS/schemas/brochage.png" 1168
    done

Les broches viennent de hardware/fabrication_v1/Netlist_SwitchTrack_v1.0.net
(composant U1, broches 1 à 38). Le module est dessiné à l'échelle, d'après
ses cotes : 18 × 25,5 mm, une broche tous les 1,27 mm.
"""
import os, sys

EN = len(sys.argv) > 1 and sys.argv[1] == 'en'
t = lambda fr, en: en if EN else fr
ICI = os.path.dirname(os.path.abspath(__file__))
FIG = 8                                   # le numéro de la figure dans le README

# ─────────────────────────────────── les familles, cinq teintes et deux gris
VERIN, ENERGIE, ENTREES, LED, PROG, ALIM, LIBRE = range(7)
TEINTE = ['#8FB1D9', '#D8CE9A', '#84BDB9', '#ECEEF2', '#D3A2B0', '#5C6573', '#5C6573']
FAMILLE = [t('Vérin', 'Actuator'), t('Accus et énergie', 'Cells and power'), t('Boutons et détecteurs', 'Buttons and detectors'),
           t('LED', 'LEDs'), t('Programmation', 'Programming'), t('Alimentation', 'Supply'), t('Ne pas utiliser', 'Do not use')]

# broche du module : (étiquette, nom, ce qu'elle fait, famille, sens, démarrage)
# sens : -1 entrée, +1 sortie, 0 ni l'un ni l'autre. démarrage : broche lue à la mise sous tension.
zero = t('allumée à 0', 'on at 0')
bas = t('actif à 0', 'active at 0')
BROCHES = {
    1: ('GND', '', t('masse', 'ground'), ALIM, 0, 0),
    2: ('3V3', '', t('alimentation 3,3 V', '3.3 V supply'), ALIM, 0, 0),
    3: ('EN', 'EN', t('bouton RESET · 0 = arrêt', 'RESET button · 0 = halt'), PROG, -1, 0),
    4: ('36', 'I_SENSE', t('courant du vérin', 'actuator current'), VERIN, -1, 0),
    5: ('39', 'VBAT_SENSE', t('tension des deux accus', 'voltage of both cells'), ENERGIE, -1, 0),
    6: ('34', 'N_FAULT', t('pont en H · 0 = défaut', 'H-bridge · 0 = fault'), VERIN, -1, 0),
    7: ('35', 'MUX_ST', t('source · 1 = USB, 0 = accus', 'source · 1 = USB, 0 = cells'), ENERGIE, -1, 0),
    8: ('32', 'CELL_SENSE', t("tension de l'accu du bas", 'voltage of the lower cell'), ENERGIE, -1, 0),
    9: ('33', 'LED_RIGHT', t('jaune', 'yellow') + ' · ' + zero, LED, 1, 0),
    10: ('25', 'IN1', t('vérin, premier sens', 'actuator, first direction'), VERIN, 1, 0),
    11: ('26', 'IN2', t('vérin, second sens', 'actuator, second direction'), VERIN, 1, 0),
    12: ('27', 'NSLEEP', t('pont en H · 1 = réveillé', 'H-bridge · 1 = awake'), VERIN, 1, 0),
    13: ('14', 'DET1', 'SENSOR 1 · ' + bas, ENTREES, -1, 0),
    14: ('12', '', t('laissée libre exprès', 'left free on purpose'), LIBRE, 0, 1),
    15: ('GND', '', t('masse', 'ground'), ALIM, 0, 0),
    16: ('13', 'LED_LEFT', t('verte', 'green') + '<br>' + zero, LED, 1, 0),
    23: ('15', 'LED_ERR', t('rouge', 'red') + '<br>' + zero, LED, 1, 1),
    24: ('2', 'CHG_EN2', t('charge, 2<sup>e</sup><br>autorisation', 'charging, 2nd<br>permission'), ENERGIE, 1, 1),
    25: ('0', 'BOOT', t('bouton BOOT · ', 'BOOT button · ') + bas, PROG, -1, 1),
    26: ('4', 'BTN_TOGGLE', t('bouton SWITCH · ', 'SWITCH button · ') + bas, ENTREES, -1, 0),
    27: ('16', 'EFUSE_FLT', t('coupure 2 A · 0 = défaut', '2 A cut-off · 0 = fault'), ENERGIE, -1, 0),
    28: ('17', 'CHG_EN', t('charge, 1<sup>re</sup> autorisation', 'charging, 1st permission'), ENERGIE, 1, 0),
    29: ('5', 'DET2', 'SENSOR 2 · ' + bas, ENTREES, -1, 1),
    30: ('18', 'BTN_A', 'BUTTONS, A · ' + bas, ENTREES, -1, 0),
    31: ('19', 'BTN_B', 'BUTTONS, B · ' + bas, ENTREES, -1, 0),
    32: ('NC', '', t('non reliée dans le module', 'not connected in the module'), LIBRE, 0, 0),
    33: ('21', 'CHG_STAT', t('chargeur · 0 = en charge', 'charger · 0 = charging'), ENERGIE, -1, 0),
    34: ('3', 'RXD', t('reçoit du port USB', 'receives from the USB port'), PROG, -1, 0),
    35: ('1', 'TXD', t('envoie vers le port USB', 'sends to the USB port'), PROG, 1, 0),
    36: ('22', 'LED_WIFI', t('verte', 'green') + ' · ' + zero, LED, 1, 0),
    37: ('23', 'LED_TRAIN', t('blanche', 'white') + ' · ' + zero, LED, 1, 0),
    38: ('GND', '', t('masse', 'ground'), ALIM, 0, 0),
}

TETE = '''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:#0D1117;color:#F0F1F3;font-family:'Space Grotesk',sans-serif}
.pl{position:relative;width:1168px;overflow:hidden}.pl>div{position:absolute;left:-56px;top:0;width:1280px;height:100%}
svg{position:absolute;left:0;top:0;overflow:visible}
.f{fill:none;stroke-width:1.5;stroke-linejoin:round}      /* le fil d'une broche */
.c{fill:none;stroke:#5C6573;stroke-width:1}
.g{fill:none;stroke:#F0F1F3;stroke-width:1.6}
.k{position:absolute;width:52px;height:31px;border-radius:4px;font:700 17px/31px 'JetBrains Mono',monospace;text-align:center;color:#0D1117}
.k.v{background:none;border:1px solid #566070;color:#98A2B0;font-weight:500;font-size:14.5px;line-height:29px}
.e{position:absolute;line-height:1.22;white-space:nowrap}
.e b{display:block;font:500 17px/1.22 'JetBrains Mono',monospace;color:#F0F1F3}
.e i{display:block;font-style:normal;font-size:16px;color:#A3ACB9}
.e sup{font-size:10px;line-height:0}
.n{position:absolute;font:400 14px/14px 'JetBrains Mono',monospace;color:#98A2B0;transform:translate(-50%,-50%)}
.l{position:absolute;font-size:14.5px;line-height:21px;color:#C3C9D3;white-space:nowrap}
.fig{position:absolute;left:56px;font:400 13px/20px 'JetBrains Mono',monospace;color:#98A2B0;white-space:nowrap}
.fig b{color:#F5F5F7;font-weight:500;margin-right:14px}
</style></head><body>'''
PIED = '''<script>document.fonts.ready.then(()=>{setTimeout(()=>{
  document.title='H'+Math.ceil(document.documentElement.getBoundingClientRect().height);},300);});</script>
</body></html>'''


def losange(x, y, r=5):
    return '<path d="M%.1f %.1fl%d %dl-%d %dl-%d -%dz" fill="none" stroke="#F0F1F3" stroke-width="1.4"/>' % (x, y - r, r, r, r, r, r, r)


def fleche(x, y, dx, dy, coul):
    """Une pointe de flèche de 9 points, posée en x,y et tournée vers dx,dy."""
    px, py = -dy, dx
    return '<path d="M%.1f %.1fL%.1f %.1fL%.1f %.1fz" fill="%s"/>' % (
        x + dx * 5, y + dy * 5, x - dx * 5 + px * 4.5, y - dy * 5 + py * 4.5, x - dx * 5 - px * 4.5, y - dy * 5 - py * 4.5, coul)


def brochage():
    E = 22.0                                       # points par millimètre
    W, H = 18 * E, 25.5 * E
    mx, my = 640 - W / 2, 74                       # coin haut gauche du module
    pas = 1.27 * E
    y1 = my + 7.49 * E                             # première broche des côtés
    x15 = 640 - 4.5 * pas                          # première broche du bas
    LIG = 43                                       # une ligne de texte par broche
    h1 = y1 + 6.5 * pas - 6.5 * LIG + 34      # un peu plus bas que les broches : le haut sert de légende
    svg = ''; txt = ''

    # ── le module : le circuit, l'antenne, le capot
    svg += '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="4" fill="#141A23" stroke="#F0F1F3" stroke-width="1.6"/>' % (mx, my, W, H)
    ax, ay, a = mx + 1.3 * E, my + 0.9 * E, 0
    larg, haut, n = W - 2.6 * E, 4.3 * E, 6
    p = 'M%.1f %.1fV%.1f' % (ax, ay + haut, ay)
    for i in range(n):
        x = ax + (i + 1) * larg / n
        p += 'H%.1fV%.1f' % (x, ay + haut * (.72 if i % 2 == 0 else 0))
    svg += '<path d="%s" fill="none" stroke="#5C6573" stroke-width="7" stroke-linejoin="miter"/>' % p
    cx, cy, cw, ch = mx + 1.55 * E, my + 6.5 * E, W - 3.1 * E, 17.2 * E
    svg += '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="5" fill="#1D2430" stroke="#5C6573" stroke-width="1.2"/>' % (cx, cy, cw, ch)
    txt += '<div style="position:absolute;left:%.1fpx;top:%.1fpx;width:%.1fpx;text-align:center;font:700 25px \'Space Grotesk\',sans-serif;letter-spacing:.2px">ESP32-WROOM-32E</div>' % (cx, cy + ch / 2 - 40, cw)
    txt += '<div style="position:absolute;left:%.1fpx;top:%.1fpx;width:%.1fpx;text-align:center;font-size:14.5px;line-height:21px;color:#98A1AF">%s</div>' % (
        cx, cy + ch / 2, cw, t('repère U1, vu de dessus<br>8 Mo de mémoire, sans PSRAM', 'reference U1, seen from above<br>8 MB of flash, no PSRAM'))

    def style(b):
        fam = BROCHES[b][3]
        return fam, TEINTE[fam], fam in (ALIM, LIBRE)

    def tuile(b, x, y):
        fam, coul, gris = style(b)
        return '<div class="k%s" style="left:%.1fpx;top:%.1fpx;%s">%s</div>' % (' v' if gris else '', x, y - 15.5, '' if gris else 'background:' + coul, BROCHES[b][0])

    def patte(x, y, l, h, b):
        fam, coul, gris = style(b)
        return '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="2" fill="%s"/>' % (x, y, l, h, '#566070' if gris else coul)

    # ── les deux côtés : quatorze broches chacun
    for i in range(14):
        for b, s in ((1 + i, -1), (38 - i, 1)):
            et, nom, quoi, fam, sens, dem = BROCHES[b]
            _, coul, gris = style(b)
            yp, yl = y1 + i * pas, h1 + i * LIG
            bord = 640 + s * W / 2
            xt = bord + s * 56                     # le bord de la tuile, côté module
            svg += patte(bord - 11, yp - 7, 22, 14, b)
            txt += '<div class="n" style="left:%.1fpx;top:%.1fpx">%d</div>' % (bord - s * 22, yp, b)
            svg += '<path class="f" stroke="%s" d="M%.1f %.1fH%.1fL%.1f %.1fH%.1f"/>' % ('#566070' if gris else coul, bord + s * 11, yp, bord + s * 15, bord + s * 38, yl, xt)
            if sens: svg += fleche(bord + s * 45, yl, s * sens, 0, coul)
            txt += tuile(b, xt if s > 0 else xt - 52, yl)
            xe = xt + s * 80                       # la place du losange, entre la case et le nom
            cote = 'left:%.1fpx' % xe if s > 0 else 'right:%.1fpx;text-align:right' % (1280 - xe)
            if nom:
                txt += '<div class="e" style="%s;top:%.1fpx"><b>%s</b><i>%s</i></div>' % (cote, yl - 21, nom, quoi)
            else:
                txt += '<div class="e" style="%s;top:%.1fpx"><i style="color:#98A2B0">%s</i></div>' % (cote, yl - 10, quoi)
            if dem: svg += losange(xt + s * 66, yl)

    # ── le bas : dix broches, dont six pour la mémoire du module
    yb = my + H; yt = yb + 116
    for b, xc in ((15, 442), (16, 534), (23, 740), (24, 842)):
        et, nom, quoi, fam, sens, dem = BROCHES[b]
        _, coul, gris = style(b)
        xp = x15 + (b - 15) * pas
        svg += patte(xp - 7, yb - 11, 14, 22, b)
        txt += '<div class="n" style="left:%.1fpx;top:%.1fpx">%d</div>' % (xp, yb - 20, b)
        svg += '<path class="f" stroke="%s" d="M%.1f %.1fV%.1fL%.1f %.1fV%.1f"/>' % ('#566070' if gris else coul, xp, yb + 11, yb + (15 if b in (15, 24) else 22), xc, yb + 80, yt - 16)
        if sens: svg += fleche(xc, yb + 90, 0, sens, coul)
        txt += tuile(b, xc - 26, yt)
        txt += '<div class="e" style="left:%.1fpx;top:%.1fpx;transform:translateX(-50%%);text-align:center">%s<i%s>%s</i></div>' % (
            xc, yt + 22, '<b>%s</b>' % nom if nom else '', '' if nom else ' style="color:#98A2B0"', quoi)
        if dem: svg += losange(xc - 40, yt)
    xa, xz = x15 + 2 * pas, x15 + 7 * pas
    for b in range(17, 23):
        xp = x15 + (b - 15) * pas
        svg += '<rect x="%.1f" y="%.1f" width="14" height="22" rx="2" fill="#566070"/>' % (xp - 7, yb - 11)
        txt += '<div class="n" style="left:%.1fpx;top:%.1fpx">%d</div>' % (xp, yb - 20, b)
    svg += '<path class="f" stroke="#566070" d="M%.1f %.1fV%.1fH%.1fV%.1fM640 %.1fV%.1f"/>' % (xa, yb + 15, yb + 24, xz, yb + 15, yb + 24, yt - 16)
    txt += '<div class="k v" style="left:597px;top:%.1fpx;width:86px">6 – 11</div>' % (yt - 15.5)
    txt += '<div class="e" style="left:640px;top:%.1fpx;transform:translateX(-50%%);text-align:center"><i style="color:#98A2B0">%s</i></div>' % (yt + 22, t('mémoire<br>du module', "the module's<br>own flash"))

    # ── en haut à gauche : où est le module sur la carte (100 × 60 mm)
    k = 1.42; ox, oy = 66, 30
    svg += '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="3" fill="none" stroke="#8B94A3" stroke-width="1.3"/>' % (ox, oy, 100 * k, 60 * k)
    svg += '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="#F0F1F3" stroke="#0D1117" stroke-width="2"/>' % (ox - 6 * k, oy + 21 * k, 25.5 * k, 18 * k)
    svg += '<path d="M%.1f %.1fv%.1f" stroke="#0D1117" stroke-width="1.4"/>' % (ox + 0.3 * k, oy + 21 * k, 18 * k)
    svg += '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="#0D1117" stroke="#8B94A3" stroke-width="1.3"/>' % (ox + 27 * k, oy - 1.5 * k, 9 * k, 7.5 * k)
    txt += '<div class="n" style="left:%.1fpx;top:%.1fpx;color:#98A1AF">USB</div>' % (ox + 31.5 * k, oy + 12 * k)
    txt += '<div class="l" style="left:%.1fpx;top:%.1fpx;color:#98A1AF">%s</div>' % (ox + 100 * k + 20, oy + 1,
        t("Sur la carte, l'antenne<br>dépasse à gauche.<br>Ici, le module est tourné<br>d'un quart de tour.", 'On the board, the antenna<br>sticks out on the left.<br>Here the module is turned<br>by a quarter turn.'))

    # ── en haut à droite : les familles
    for i, fam in enumerate((VERIN, ENERGIE, ENTREES, LED, PROG, LIBRE)):
        x = 860 + (i // 3) * 212; y = 42 + (i % 3) * 29
        if fam == LIBRE: svg += '<rect x="%.1f" y="%.1f" width="25" height="15" rx="3" fill="none" stroke="#566070"/>' % (x + .5, y - 7.5)
        else: svg += '<rect x="%d" y="%.1f" width="26" height="16" rx="3" fill="%s"/>' % (x, y - 8, TEINTE[fam])
        txt += '<div class="l" style="left:%dpx;top:%dpx">%s</div>' % (x + 37, y - 10, FAMILLE[fam] if fam != LIBRE else t('Réservées', 'Reserved'))

    # ── en bas : les signes
    ys = yt + 124
    svg += '<path class="c" d="M56 %.1fH1224" style="stroke:#262C36"/>' % (ys - 26)
    svg += '<path class="f" stroke="#AEB6C2" d="M56 %.1fH90"/>' % ys + fleche(73, ys, 1, 0, '#AEB6C2')
    txt += '<div class="l" style="left:104px;top:%.1fpx">%s</div>' % (ys - 10, t('flèche vers le module : entrée ; vers la case : sortie', 'arrow towards the module: input; towards the tile: output'))
    svg += losange(560, ys)
    txt += '<div class="l" style="left:578px;top:%.1fpx">%s</div>' % (ys - 10, t("lue par l'ESP32 à la mise sous tension", 'read by the ESP32 at power-up'))
    Ht = int(ys + 80)
    svg += '<path class="c" d="M56 %dH1224" style="stroke:#30363D"/>' % (Ht - 52)
    corps = '<svg width="1280" height="%d">%s</svg>%s' % (Ht, svg, txt)
    corps += '<div class="fig" style="top:%dpx"><b>FIG. %d</b>%s</div>' % (Ht - 38, FIG, t('Les broches de l’ESP32 et leur numéro GPIO.', 'The ESP32 pins and their GPIO numbers.'))
    os.makedirs(os.path.join(ICI, 'html'), exist_ok=True)
    with open(os.path.join(ICI, 'html', 'brochage.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(TETE + '<div class="pl" style="height:%dpx"><div>%s</div></div>' % (Ht, corps) + PIED)


brochage()
print('brochage :', 'en' if EN else 'fr')
