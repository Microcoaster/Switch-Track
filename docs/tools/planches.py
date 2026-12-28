"""Les planches techniques du README : repères, plan coté, couches, énergie,
charge, mouvement. Des traits fins, des cotes et les vrais rendus de la
maquette 3D, comme sur un plan d'ingénieur. Pas de cartes ni de pastilles.

    python docs/tools/planches.py [en]

Écrit une page HTML par planche dans docs/tools/html ; figures.sh les
capture ensuite. Chaque texte porte ses deux langues, t(français, anglais).
Les images de départ (docs/tools/src/carte-*.png) sortent de la maquette 3D,
à l'échelle : 20 points par millimètre, 8 mm de marge autour de la carte.
"""
import os, sys, math

EN = len(sys.argv) > 1 and sys.argv[1] == 'en'
t = lambda fr, en: en if EN else fr
ICI = os.path.dirname(os.path.abspath(__file__))
SRC = 'file:///' + ICI.replace('\\', '/') + '/src'

TETE = '''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1280px;background:#0D1117;color:#F0F1F3;font-family:'Space Grotesk',sans-serif}
.pl{position:relative;width:1280px}
svg{position:absolute;left:0;top:0;overflow:visible}
.f{fill:none;stroke:#8B94A3;stroke-width:1.1}            /* trait de rappel */
.c{fill:none;stroke:#5C6573;stroke-width:1}               /* trait de cote */
.g{fill:none;stroke:#F0F1F3;stroke-width:1.6}             /* trait fort */
.p{fill:#0D1117;stroke:#F0F1F3;stroke-width:1.5}          /* point visé */
.e{position:absolute;line-height:1.3;white-space:nowrap}
.e b{display:block;font-weight:600;font-size:15.5px;color:#F0F1F3;letter-spacing:.1px}
.e i{display:block;font-style:normal;font-size:13px;color:#8B94A3}
.e u{text-decoration:none;font:400 11.5px 'JetBrains Mono',monospace;color:#6B7482;letter-spacing:.6px;margin-left:7px}
.q{position:absolute;font:400 12.5px 'JetBrains Mono',monospace;color:#AEB6C2;letter-spacing:.4px;white-space:nowrap;transform:translate(-50%,-50%);background:#0D1117;padding:1px 6px}
.fig{position:absolute;left:56px;font:400 11.5px 'JetBrains Mono',monospace;letter-spacing:1.8px;color:#5C6573;text-transform:uppercase}
.fig b{color:#AEB6C2;font-weight:500}
</style></head><body>'''
PIED = '''<script>document.fonts.ready.then(()=>{setTimeout(()=>{
  document.title='H'+Math.ceil(document.documentElement.getBoundingClientRect().height);},300);});</script>
</body></html>'''


def page(nom, haut, corps):
    with open(os.path.join(ICI, 'html', nom + '.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(TETE + '<div class="pl" style="height:%dpx">%s</div>' % (haut, corps) + PIED)


def fig(n, texte, y):
    return '<div class="fig" style="top:%dpx"><b>FIG. %d</b> &nbsp;—&nbsp; %s</div>' % (y, n, texte)


def cote_h(x1, x2, y, texte, ya=None):
    """Cote horizontale : deux traits d'attache, une ligne, deux flèches, le texte au milieu."""
    s = ''
    if ya is not None:
        s += '<path class="c" d="M%.1f %.1fV%.1fM%.1f %.1fV%.1f"/>' % (x1, ya, y + (6 if y > ya else -6), x2, ya, y + (6 if y > ya else -6))
    s += '<path class="c" d="M%.1f %.1fH%.1f"/>' % (x1, y, x2)
    s += '<path class="c" d="M%.1f %.1fl7 -3.5v7zM%.1f %.1fl-7 -3.5v7z" style="fill:#5C6573"/>' % (x1, y, x2, y)
    return s, '<div class="q" style="left:%.1fpx;top:%.1fpx">%s</div>' % ((x1 + x2) / 2, y, texte)


def cote_v(y1, y2, x, texte, xa=None, dx=0):
    s = ''
    if xa is not None:
        s += '<path class="c" d="M%.1f %.1fH%.1fM%.1f %.1fH%.1f"/>' % (xa, y1, x + (6 if x > xa else -6), xa, y2, x + (6 if x > xa else -6))
    s += '<path class="c" d="M%.1f %.1fV%.1f"/>' % (x, y1, y2)
    s += '<path class="c" d="M%.1f %.1fl-3.5 7h7zM%.1f %.1fl-3.5 -7h7z" style="fill:#5C6573"/>' % (x, y1, x, y2)
    return s, '<div class="q" style="left:%.1fpx;top:%.1fpx">%s</div>' % (x + dx, (y1 + y2) / 2, texte)


# ══════════════════════════════════════════════ 1. la carte et ses repères
def trait(d):
    return '<path class="o" d="%s"/><path class="t" d="%s"/>' % (d, d)


def reperes():
    E = 6.6; L = (1280 - 122.2 * E) / 2; H0 = 104
    X = lambda x: L + (x + 14.2) * E
    Y = lambda y: H0 + (68.3 - y) * E
    svg = ''; txt = ''

    def point(x, y):
        return '<circle cx="%.1f" cy="%.1f" r="6.4" fill="#0D1117" opacity=".55"/><circle cx="%.1f" cy="%.1f" r="4" fill="#FFFFFF" stroke="#0D1117" stroke-width="1.6"/>' % (X(x), Y(y), X(x), Y(y))

    # en haut : les cinq prises, sur le même bord
    haut = [(31.5, 57.5, 300, 'USB-C', 'USB1', t('5 V et recharge', '5 V and charging')),
            (45.5, 57.5, 492, 'BUTTONS', 'J2', t('deux boutons déportés', 'two remote buttons')),
            (58.2, 57.5, 668, 'SENSOR 1', 'J3', t('le détecteur de train', 'the train detector')),
            (70.2, 57.5, 826, 'SENSOR 2', 'J4', t('en réserve', 'spare')),
            (85.5, 57.5, 980, 'ACTUATOR', 'J1', t('le vérin, 6 V', 'the actuator, 6 V'))]
    for x, y, lx, nm, rf, tx in haut:
        svg += trait('M%.1f 66V80L%.1f 100V%.1f' % (lx, X(x), Y(y))) + point(x, y)
        txt += '<div class="e" style="left:%dpx;top:18px;transform:translateX(-50%%);text-align:center"><b>%s<u>%s</u></b><i>%s</i></div>' % (lx, nm, rf, tx)
    # en bas : ce qu'on touche et ce qu'on regarde
    yb = Y(0) + 62
    bas = [(17.3, 8, 282, t('Régulateur 3,3 V', '3.3 V regulator'), 'U4', 'TPS62130'),
           (28.8, 13.4, 480, t('Protection des accus', 'Cell protection'), 'U20', t('HY2120 : surcharge, décharge', 'HY2120: overcharge, discharge')),
           (39.4, 3.6, 652, t('Sept LED', 'Seven LEDs'), '', t('nommées sur la carte', 'named on the board')),
           (58.5, 3.4, 818, t('Interrupteur général', 'Master switch'), 'SW3', 'OFF / ON'),
           (69.3, 2.6, 990, t('Bouton SWITCH', 'SWITCH button'), 'SW4', t('bascule la voie', 'toggles the track'))]
    for x, y, lx, nm, rf, tx in bas:
        svg += trait('M%.1f %.1fV%.1fL%.1f %.1fV%.1f' % (lx, yb - 6, yb - 20, X(x), yb - 40, Y(y))) + point(x, y)
        txt += '<div class="e" style="left:%dpx;top:%.0fpx;transform:translateX(-50%%);text-align:center"><b>%s<u>%s</u></b><i>%s</i></div>' % (lx, yb, nm, rf, tx)
    # à gauche et à droite : les circuits
    xg = L - 14
    gauche = [(14.2, 51.5, 51.5, None, t('Chargeur', 'Charger'), 'U101', t('BQ25886 : élève le 5 V<br>pour deux accus en série', 'BQ25886: boosts 5 V<br>for two cells in series')),
              (3, 31, 31, None, 'ESP32', 'U1', t('commande, mesures,<br>Wi-Fi et Bluetooth', 'control, measurements,<br>Wi-Fi and Bluetooth')),
              (24.5, 22.6, 17.2, 20.5, t("Protection d'entrée", 'Input protection'), 'U7', t('fusibles, accu à l\'envers,<br>coupure électronique à 2 A', 'fuses, reversed cell,<br>electronic cut-off at 2 A'))]
    for x, y, ly, coude, nm, rf, tx in gauche:
        d = 'M%.1f %.1fH%.1f' % (xg, Y(ly), X(coude if coude else x))
        if coude: d += 'L%.1f %.1f' % (X(x), Y(y))
        svg += trait('%s' % d) + point(x, y)
        txt += '<div class="e" style="right:%.0fpx;top:%.0fpx;text-align:right"><b><u style="margin:0 7px 0 0">%s</u>%s</b><i>%s</i></div>' % (1280 - xg + 10, Y(ly) - 11, rf, nm, tx)
    xd = 1280 - L + 14
    droite = [(84.6, 43.6, 46.5, None, t('Pont en H', 'H-bridge'), 'U10', t('DRV8876 : pousse ou tire<br>le vérin, mesure son courant', 'DRV8876: pushes or pulls<br>the actuator, senses its current')),
              (52.2, 27.2, 34.6, 56, t('Sélecteur de source', 'Source selector'), 'U3', t('TPS2121 : USB ou accus,<br>sans coupure', 'TPS2121: USB or cells,<br>without a break')),
              (71.6, 21, 21, None, 'BOOT · RESET', 'SW2 SW1', t('inutiles en usage normal', 'not needed in normal use')),
              (80.6, 13.2, 8, 86, t('Équilibreurs', 'Balancers'), 'U102 U103', t('HY2213 : un par accu,<br>au-dessus de 4,20 V', 'HY2213: one per cell,<br>above 4.20 V'))]
    for x, y, ly, coude, nm, rf, tx in droite:
        d = 'M%.1f %.1fH%.1f' % (xd, Y(ly), X(coude if coude else x))
        if coude: d += 'L%.1f %.1f' % (X(x), Y(y))
        svg += trait('%s' % d) + point(x, y)
        txt += '<div class="e" style="left:%.0fpx;top:%.0fpx"><b>%s<u>%s</u></b><i>%s</i></div>' % (xd + 10, Y(ly) - 11, nm, rf, tx)
    haut_total = int(yb + 84)
    corps = '<img src="%s/carte-dessus.png" style="position:absolute;left:%.1fpx;top:%dpx;width:%.1fpx;filter:drop-shadow(0 22px 34px #000B)">' % (SRC, L, H0, 122.2 * E)
    corps += '<style>.o{fill:none;stroke:#0D1117;stroke-width:4.4;opacity:.6;stroke-linejoin:round}.t{fill:none;stroke:#FFFFFF;stroke-width:1.5;stroke-linejoin:round}</style><svg width="1280" height="%d">%s</svg>%s' % (haut_total, svg, txt)
    corps += fig(2, t('la carte vue de dessus, grandeur réelle 100 × 60 mm', 'the board from above, actual size 100 × 60 mm'), haut_total - 24)
    page('reperes', haut_total, corps)


# ══════════════════════════════════════════════════════ 2. le plan coté
def cotes():
    E = 4.0; W = 122.2 * E
    xa, ya = 56, 130                      # vue de chant, en haut à gauche
    xb, yb = 1280 - 40 - W, 66            # vue de dessous, à droite
    svg = ''; txt = ''
    def ajoute(r): nonlocal svg, txt; svg += r[0]; txt += r[1]
    # vue de chant : x de -14,2 à 108, z de -30 à 18,5
    Xa = lambda x: xa + (x + 14.2) * E; Za = lambda z: ya + (18.5 - z) * E
    ajoute(cote_h(Xa(0), Xa(100), Za(-21.7) + 40, '100 mm', Za(-21.7) + 6))
    ajoute(cote_h(Xa(-6.1), Xa(0), Za(10.1) - 30, t('antenne 6', 'antenna 6'), Za(1)))
    xv = Xa(100) + 34
    ajoute(cote_v(Za(10.1), Za(0), xv, '10', Xa(100) + 4, 24))
    ajoute(cote_v(Za(-1.6), Za(-21.7), xv, '20', Xa(100) + 4, 24))
    ajoute(cote_v(Za(10.1), Za(-21.7), xv + 70, '31,8 mm' if not EN else '31.8 mm', None, 0))
    svg += '<path class="c" d="M%.1f %.1fH%.1fM%.1f %.1fH%.1f"/>' % (xv + 6, Za(10.1), xv + 76, xv + 6, Za(-21.7), xv + 76)
    txt += '<div class="e" style="left:%.0fpx;top:%.0fpx"><i>%s</i></div>' % (xa + 6, ya - 46, t('Vue de chant, côté LED et boutons', 'Edge view, LED and button side'))
    txt += '<div class="e" style="left:%.0fpx;top:%.0fpx"><i>%s</i></div>' % (xa + 6, Za(-21.7) + 66, t('Carte 1,6 mm · composants 10 mm au-dessus · logements d\'accus 20 mm dessous', 'Board 1.6 mm · components 10 mm above · cell holders 20 mm below'))
    # vue de dessous : x renversé, de 108 à -14,2 ; y de -8 à 68,3
    Xb = lambda x: xb + (108 - x) * E; Yb = lambda y: yb + (68.3 - y) * E
    ajoute(cote_h(Xb(100), Xb(0), Yb(0) + 34, '100 mm', Yb(0) + 4))
    ajoute(cote_v(Yb(60), Yb(0), Xb(100) - 34, '60 mm', Xb(100) - 4, -34))
    ajoute(cote_h(Xb(96), Xb(4), Yb(60) - 26, t('entraxe 92', 'hole spacing 92'), Yb(56)))
    for x in (4, 96):
        for y in (4, 56): svg += '<circle class="f" cx="%.1f" cy="%.1f" r="9.5"/>' % (Xb(x), Yb(y))
    txt += '<div class="e" style="left:%.0fpx;top:%.0fpx"><i>%s</i></div>' % (Xb(100), Yb(0) + 62, t('4 trous pour vis M3, entraxe 92 × 52 mm', '4 holes for M3 screws, 92 × 52 mm apart'))
    txt += '<div class="e" style="left:%.0fpx;top:%.0fpx"><i>%s</i></div>' % (Xb(100), yb - 30, t('Vue de dessous : deux accus 18650', 'Bottom view: two 18650 cells'))
    Ht = int(Yb(0) + 140)
    corps = '<img src="%s/carte-chant.png" style="position:absolute;left:%dpx;top:%dpx;width:%.1fpx">' % (SRC, xa, ya, W)
    corps += '<img src="%s/carte-dessous.png" style="position:absolute;left:%.1fpx;top:%dpx;width:%.1fpx">' % (SRC, xb, yb, W)
    corps += '<svg width="1280" height="%d">%s</svg>%s' % (Ht, svg, txt)
    corps += fig(3, t('encombrement de la carte avec ses accus', 'overall size of the board with its cells'), Ht - 24)
    page('cotes', Ht, corps)


# ═══════════════════════════════════ 3. les quatre couches, carte ouverte
def couches():
    Hh = 760; boite = (20.67, 12.46, 82.71, 96.08); Wd = Hh * 1489 / 2007; x0 = 70; y0 = 26
    P = lambda p, q: (x0 + (p - boite[0]) / (boite[2] - boite[0]) * Wd, y0 + (q - boite[1]) / (boite[3] - boite[1]) * Hh)
    lignes = [((83.1, 24.7), '#F0F1F3', t('Composants', 'Components'), '', t('189 composants, tous posés sur le dessus.<br>Seuls les deux logements d\'accus sont dessous.', '189 components, all on the top side.<br>Only the two cell holders sit underneath.')),
              ((82.18, 37.79), '#FF4D4D', t('Couche 1 · dessus', 'Layer 1 · top'), t('73 % de cuivre', '73 % copper'), t('Les pastilles de tous les composants,<br>la puissance et les signaux.', 'The pads of every component,<br>power and signals.')),
              ((81.37, 49.35), '#D4B24A', t('Couche 2 · interne', 'Layer 2 · inner'), t('91 % de cuivre', '91 % copper'), t('Un plan de masse d\'un seul tenant :<br>chaque courant revient juste sous sa piste.', 'One unbroken ground plane:<br>every current returns right under its trace.')),
              ((80.6, 60.35), '#3DDC84', t('Couche 3 · interne', 'Layer 3 · inner'), t('8 % de cuivre', '8 % copper'), t('Les signaux qui ne passent<br>ni dessus ni dessous.', 'The signals that fit<br>neither on top nor underneath.')),
              ((79.86, 70.81), '#4D8DFF', t('Couche 4 · dessous', 'Layer 4 · bottom'), t('84 % de cuivre', '84 % copper'), t('La puissance des accus, des signaux,<br>et les soudures des deux logements.', 'Cell power, signals,<br>and the solder joints of both holders.')),
              ((70.6, 87.6), '#F0F1F3', t('Deux accus 18650', 'Two 18650 cells'), '', t('En série, 6 à 8,4 V, dans leurs logements<br>soudés sous la carte.', 'In series, 6 to 8.4 V, in their holders<br>soldered under the board.'))]
    xl = 760; svg = ''; txt = ''
    for (p, q), coul, nm, pc, tx in lignes:
        x, y = P(p, q)
        svg += '<path class="f" d="M%.1f %.1fH%d"/><circle class="p" cx="%.1f" cy="%.1f" r="3.6"/>' % (x + 4, y, xl - 14, x + 4, y)
        svg += '<rect x="%d" y="%.1f" width="5" height="52" rx="2.5" fill="%s"/>' % (xl, y - 12, coul)
        txt += '<div class="e" style="left:%dpx;top:%.0fpx"><b>%s<u>%s</u></b><i>%s</i></div>' % (xl + 20, y - 14, nm, pc, tx)
    corps = '<img src="%s/carte-eclatee.png" style="position:absolute;left:%dpx;top:%dpx;height:%dpx">' % (SRC, x0, y0, Hh)
    Ht = y0 + Hh + 62
    corps += '<svg width="1280" height="%d">%s</svg>%s' % (Ht, svg, txt)
    corps += fig(4, t('la carte ouverte : le vrai cuivre de chaque couche, tiré des fichiers de fabrication', 'the board opened up: the real copper of each layer, from the fabrication files'), Ht - 24)
    page('couches', Ht, corps)


# ═════════════════════════════════════════════ 4. le chemin de l'énergie
def energie():
    svg = '<defs><marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path d="M0 1L9 5L0 9z" fill="#F0F1F3"/></marker>' \
          '<marker id="fc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 1L9 5L0 9z" fill="#8B94A3"/></marker></defs>'
    txt = ''

    def bloc(x, y, w, nm, tx, h=62):
        nonlocal svg, txt
        svg += '<rect class="g" x="%d" y="%d" width="%d" height="%d" rx="3" style="fill:#0D1117"/>' % (x, y, w, h)
        txt += '<div class="e" style="left:%dpx;top:%dpx;width:%dpx;text-align:center;white-space:normal"><b>%s</b><i>%s</i></div>' % (x, y + (h - 40) // 2, w, nm, tx)

    def fil(d, cl='g', fin='fl', extra=''):
        nonlocal svg
        svg += '<path class="%s" d="%s" marker-end="url(#%s)" %s/>' % (cl, d, fin, extra)

    def note(x, y, tx, al='center'):
        nonlocal txt
        tr = {'center': 'translateX(-50%)', 'left': 'none', 'right': 'translateX(-100%)'}[al]
        txt += '<div class="q" style="left:%dpx;top:%dpx;transform:%s;background:none;padding:0">%s</div>' % (x, y, tr, tx)

    # ligne du haut : de la prise au vérin et à l'ESP32
    bloc(56, 96, 150, 'USB-C', '5 V')
    bloc(560, 96, 180, t('Sélecteur', 'Selector'), 'TPS2121')
    bloc(896, 46, 170, t('Pont en H', 'H-bridge'), 'DRV8876')
    bloc(1114, 46, 110, t('Vérin', 'Actuator'), '6 V · 1,1 A max' if not EN else '6 V · 1.1 A max')
    bloc(896, 146, 170, t('Régulateur', 'Regulator'), 'TPS62130 · 3,3 V' if not EN else 'TPS62130 · 3.3 V')
    bloc(1114, 146, 110, 'ESP32', t('et capteurs', 'and sensors'))
    fil('M206 127H558'); fil('M740 127H818V77H894'); fil('M818 127V177H894'); fil('M1066 77H1112'); fil('M1066 177H1112')
    svg += '<circle cx="818" cy="127" r="3.5" fill="#F0F1F3"/>'
    note(779, 108, 'BUS'); note(950, 244, t('BUS : 5 V sur USB, 5 à 8,4 V sur accus', 'BUS: 5 V on USB, 5 to 8.4 V on cells'))
    # ligne du bas : la charge, les accus, leurs protections
    bloc(196, 316, 170, t('Chargeur', 'Charger'), 'BQ25886')
    bloc(432, 316, 170, t('Deux accus 18650', 'Two 18650 cells'), t('en série · 6 à 8,4 V', 'in series · 6 to 8.4 V'))
    bloc(668, 316, 190, 'Protections', t('HY2120 · fusibles · 2 A', 'HY2120 · fuses · 2 A'))
    fil('M131 158V347H194'); fil('M366 347H430'); fil('M602 347H666'); fil('M763 316V200H650V160')
    note(517, 396, t('+ un équilibreur HY2213 par accu', '+ one HY2213 balancer per cell')); note(281, 396, t('+ sonde de température', '+ temperature sensor'))
    # la commande : l'ESP32 autorise la charge, par deux fils
    fil('M1169 208V456H281V382', 'f', 'fc', 'stroke-dasharray="6 5"')
    note(725, 476, t('IO17 et IO2 : la charge ne démarre que si l\'ESP32 donne ses deux autorisations', 'IO17 and IO2: charging only starts if the ESP32 gives both of its permissions'))
    # légende des traits
    svg += '<path class="g" d="M56 524H96"/><path class="f" d="M210 524H250" stroke-dasharray="6 5"/>'
    note(108, 516, t('énergie', 'power'), 'left'); note(262, 516, t('commande', 'control'), 'left')
    Ht = 590
    corps = '<svg width="1280" height="%d">%s</svg>%s' % (Ht, svg, txt) + fig(5, t("le chemin de l'énergie, de la prise et des accus jusqu'au vérin", 'the power path, from the socket and the cells to the actuator'), Ht - 24)
    page('energie', Ht, corps)


# ══════════════════════════════════════════ 5. la charge, double verrou
def charge():
    svg = '<defs><marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path d="M0 1L9 5L0 9z" fill="#F0F1F3"/></marker></defs>'
    txt = ''
    # la porte ET
    svg += '<path class="g" d="M250 70H300A46 46 0 0 1 300 162H250z"/>'
    svg += '<path class="g" d="M150 92H250M150 140H250"/><path class="g" d="M346 116H430" marker-end="url(#fl)"/>'
    txt += '<div class="e" style="left:258px;top:104px;font:700 17px Syne,sans-serif;letter-spacing:1.5px">%s</div>' % t('ET', 'AND')
    txt += '<div class="e" style="right:1140px;top:70px;text-align:right"><b>IO17</b><i>CHG_EN</i></div><div class="e" style="right:1140px;top:120px;text-align:right"><b>IO2</b><i>CHG_EN2</i></div>'
    txt += '<div class="e" style="left:444px;top:96px"><b>%s</b><i>%s</i></div>' % (t('Charge autorisée', 'Charging enabled'), t('seulement si les deux sont à 1', 'only if both are high'))
    txt += '<div class="e" style="left:56px;top:196px;white-space:normal;width:520px"><i>%s</i></div>' % t(
        "IO17 agit sur la broche d'arrêt du chargeur (par Q7), IO2 sur son entrée de température (par Q8 et Q9). Deux chemins différents : si un transistor lâche ou si une broche reste collée, l'autre verrou tient encore.",
        'IO17 acts on the charger disable pin (through Q7), IO2 on its temperature input (through Q8 and Q9). Two different paths: if a transistor fails or a pin gets stuck, the other lock still holds.')
    # la table de vérité
    x0, y0 = 668, 44; col = [0, 62, 124, 252]; lg = 44
    tete = ['IO17', 'IO2', t('Chargeur', 'Charger'), t('Ce que ça veut dire', 'What it means')]
    rangs = [('0', '0', t('bloqué', 'blocked'), t('par défaut : ESP32 éteint ou au démarrage', 'default: ESP32 off or starting up'), 0),
             ('1', '0', t('suspendu', 'suspended'), t('il se croit hors température', 'it believes it is out of temperature'), 0),
             ('0', '1', t('arrêté', 'stopped'), t('ses minuteries repartent de zéro', 'its timers restart from zero'), 0),
             ('1', '1', t('en charge', 'charging'), t('le seul cas où la charge démarre', 'the only case where charging starts'), 1)]
    svg += '<path class="g" d="M%d %dH1224"/>' % (x0, y0 + 30)
    for i, h in enumerate(tete):
        txt += '<div class="q" style="left:%dpx;top:%dpx;transform:none;background:none;padding:0;color:#6B7482">%s</div>' % (x0 + col[i], y0 + 4, h.upper())
    for r, (a, b, e, s, ok) in enumerate(rangs):
        y = y0 + 44 + r * lg
        if r: svg += '<path class="c" d="M%d %dH1224" style="stroke:#262C36"/>' % (x0, y - 8)
        cl = '#F0F1F3' if ok else '#8B94A3'
        for i, v in enumerate((a, b)):
            txt += '<div class="e" style="left:%dpx;top:%dpx;font:500 16px \'JetBrains Mono\',monospace;color:%s">%s</div>' % (x0 + col[i] + 8, y, cl, v)
        txt += '<div class="e" style="left:%dpx;top:%dpx"><b style="color:%s;font-weight:%d">%s</b></div>' % (x0 + col[2], y, cl, 700 if ok else 500, e)
        txt += '<div class="e" style="left:%dpx;top:%dpx"><i style="font-size:13.5px;color:%s">%s</i></div>' % (x0 + col[3], y + 1, '#AEB6C2' if ok else '#8B94A3', s)
    svg += '<rect x="%d" y="%d" width="%d" height="%d" class="f" rx="3" style="stroke:#F0F1F3"/>' % (x0 - 12, y0 + 44 + 3 * lg - 9, 1224 - x0 + 24, lg - 4)
    # l'échelle de tension d'un accu
    ya = 404; xa, xb = 110, 1170; v0, v1 = 2.6, 4.4
    V = lambda v: xa + (v - v0) / (v1 - v0) * (xb - xa)
    svg += '<path class="c" d="M%d %dH%d"/>' % (xa, ya, xb)
    svg += '<rect x="%.1f" y="%d" width="%.1f" height="10" fill="#FF453A" opacity=".8"/>' % (xa, ya - 5, V(3.0) - xa)
    svg += '<rect x="%.1f" y="%d" width="%.1f" height="10" fill="#F0F1F3"/>' % (V(3.0), ya - 5, V(4.2) - V(3.0))
    svg += '<rect x="%.1f" y="%d" width="%.1f" height="10" fill="#FF453A" opacity=".8"/>' % (V(4.2), ya - 5, xb - V(4.2))
    for v, lab in ((3.0, '3,00 V'), (3.7, '3,70 V'), (4.15, '4,15 V'), (4.2, '4,20 V')):
        lab = lab if not EN else lab.replace(',', '.')
        haut = v == 4.15
        svg += '<path class="f" d="M%.1f %dV%d" style="stroke:#F0F1F3"/>' % (V(v), ya - (30 if haut else 12), ya + (12 if haut else 30))
        txt += '<div class="q" style="left:%.1fpx;top:%dpx">%s</div>' % (V(v) - (24 if haut else 0), ya - 42 if haut else ya + 42, lab)
    def zone(v, y, nm, tx):
        nonlocal txt
        txt += '<div class="e" style="left:%.1fpx;top:%dpx;transform:translateX(-50%%);text-align:center"><b style="font-size:14px">%s</b><i>%s</i></div>' % (V(v), y, nm, tx)
    zone(2.8, ya - 64, t('Trop bas', 'Too low'), t('pas de charge', 'no charging'))
    zone(3.55, ya - 64, t('Charge permise', 'Charging allowed'), t('douze heures au plus', 'twelve hours at most'))
    zone(4.31, ya - 64, t('Plein', 'Full'), t('arrêt', 'stop'))
    txt += '<div class="e" style="left:%.1fpx;top:%dpx;transform:translateX(-50%%);text-align:center"><i>%s</i></div>' % (V(3.7), ya + 58, t('tension nominale', 'nominal voltage'))
    txt += '<div class="e" style="left:%.1fpx;top:%dpx;text-align:left"><i>%s</i></div>' % (V(4.2) + 14, ya + 58, t('arrêt à 4,20 V au repos,<br>reprise sous 4,15 V', 'stop at 4.20 V at rest,<br>resume below 4.15 V'))
    txt += '<div class="e" style="left:56px;top:%dpx"><i style="font:400 11.5px \'JetBrains Mono\',monospace;letter-spacing:1.6px;color:#6B7482">%s</i></div>' % (ya - 110, t('TENSION DE CHAQUE ACCU, MESURÉE PAR L\'ESP32', 'VOLTAGE OF EACH CELL, MEASURED BY THE ESP32'))
    Ht = 546
    corps = '<svg width="1280" height="%d">%s</svg>%s' % (Ht, svg, txt) + fig(6, t('la charge : deux autorisations, et une plage de tension par accu', 'charging: two permissions, and a voltage window per cell'), Ht - 24)
    page('charge', Ht, corps)


# ═══════════════════════════════ 6. un mouvement, vu par le courant du vérin
def mouvement():
    svg = ''; txt = ''
    x0, x1, yb, yh = 150, 1190, 300, 96
    # les axes
    svg += '<path class="c" d="M%d %dV%dH%d"/>' % (x0, yh - 20, yb, x1)
    # la courbe : repos, appel de courant, course, butée, repos
    T = [x0, 330, 345, 372, 420, 800, 812, 826, 1190]
    svg += '<path class="g" style="stroke-width:2.2" d="M%d %d H%d C%d %d %d %d %d %d C%d %d %d %d %d %d H%d C%d %d %d %d %d %d H%d"/>' % (
        x0, yb, 420, 426, yb, 430, yh, 442, yh + 4, 462, yh + 12, 482, 178, 520, 180, 800, 804, 180, 806, yb, 818, yb, x1)
    # le seuil
    ys = yb - 14
    svg += '<path class="f" d="M%d %dH%d" stroke-dasharray="5 5"/>' % (x0, ys, x1)
    txt += '<div class="q" style="left:%dpx;top:%dpx;transform:translate(-100%%,-50%%);background:none">50 mA</div>' % (x0 - 6, ys)
    txt += '<div class="q" style="left:%dpx;top:%dpx;transform:translate(-100%%,-50%%);background:none">1,1 A max</div>' % (x0 - 6, yh - 8) if not EN else '<div class="q" style="left:%dpx;top:%dpx;transform:translate(-100%%,-50%%);background:none">1.1 A max</div>' % (x0 - 6, yh - 8)
    svg += '<path class="c" d="M%d %dH%d" stroke-dasharray="2 6"/>' % (x0, yh - 8, x1)
    txt += '<div class="q" style="left:%dpx;top:%dpx;transform:translate(-50%%,-50%%) rotate(-90deg);background:none;color:#6B7482;letter-spacing:1.6px">%s</div>' % (72, (yb + yh) // 2, t('COURANT DU VÉRIN', 'ACTUATOR CURRENT'))
    txt += '<div class="q" style="left:%dpx;top:%dpx;transform:translate(-100%%,0);background:none;color:#6B7482;letter-spacing:1.6px">%s →</div>' % (x1, yb + 12, t('TEMPS', 'TIME'))
    # les quatre moments
    etapes = [(215, t('Ordre reçu', 'Order received'), t('bouton SWITCH, bouton déporté<br>ou contrôleur, par Wi-Fi', 'SWITCH button, remote button<br>or controller, over Wi-Fi')),
              (436, t('Le pont se réveille', 'The bridge wakes up'), t('le DRV8876 alimente le vérin<br>dans le bon sens', 'the DRV8876 drives the actuator<br>in the right direction')),
              (812, t('Fin de course', 'End of travel'), t('le vérin se coupe seul sur sa butée :<br>courant sous 50 mA pendant 50 ms', 'the actuator cuts out on its end stop:<br>current under 50 mA for 50 ms')),
              (1066, t('Repos', 'Rest'), t('le pont se rendort, la LED<br>LEFT ou RIGHT reste allumée', 'the bridge goes back to sleep,<br>the LEFT or RIGHT LED stays on'))]
    for i, (x, nm, tx) in enumerate(etapes):
        svg += '<path class="c" d="M%d %dV%d" stroke-dasharray="3 5"/><circle class="p" cx="%d" cy="%d" r="4.2"/>' % (x, yh - 20, yb + 46, x, yb + 46)
        txt += '<div class="e" style="left:%dpx;top:%dpx;transform:translateX(-50%%);text-align:center"><b>%s</b><i>%s</i></div>' % (x, yb + 62, nm, tx)
    txt += '<div class="e" style="left:%dpx;top:%dpx;transform:translateX(-50%%);text-align:center"><i>%s</i></div>' % (660, 148, t('la voie glisse : le vérin consomme', 'the track slides: the actuator draws current'))
    Ht = 480
    corps = '<svg width="1280" height="%d">%s</svg>%s' % (Ht, svg, txt) + fig(1, t("un changement de voie, vu par le courant du vérin (allure attendue, pas encore mesurée)", 'one track change, seen through the actuator current (expected shape, not yet measured)'), Ht - 24)
    page('mouvement', Ht, corps)


for f in (reperes, cotes, couches, energie, charge, mouvement): f()
print('planches :', 'en' if EN else 'fr')
