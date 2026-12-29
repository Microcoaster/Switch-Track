"""Les planches techniques du README : mouvement, repères, prises, plan coté,
couches, énergie, charge. Une seule grille : tout est posé entre les abscisses 56
et 1224, et la page est coupée là, pour que les planches tombent sur le bord du
texte de la page. Trois tailles de texte, deux épaisseurs de trait, du blanc.

    python docs/tools/planches.py [en]          # écrit les pages dans docs/tools/html
    bash docs/tools/atelier/planches.sh         # les écrit et les capture, dans les deux langues

Chaque texte porte ses deux langues, t(français, anglais). Les images de départ
(docs/tools/src/carte-*) sortent de atelier/photos.py, à l'échelle : 20 points
par millimètre et 8 mm de marge pour les vues à plat. Tous les repères sont
donnés en millimètres, comme dans les fichiers de fabrication : origine en bas à
gauche de la carte, prises en haut.
"""
import json, os, sys

EN = len(sys.argv) > 1 and sys.argv[1] == 'en'
t = lambda fr, en: en if EN else fr
ICI = os.path.dirname(os.path.abspath(__file__))
SRC = 'file:///' + ICI.replace('\\', '/') + '/src'
NOTES = json.load(open(os.path.join(ICI, 'src', 'carte-notes.json')))
FOND, BLANC, TEXTE, GRIS, FILET = '#0D1117', '#F5F5F7', '#C6CCD6', '#98A2B0', '#30363D'
MONO = "'JetBrains Mono',monospace"

TETE = '''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:#0D1117;color:#F5F5F7;font-family:'Space Grotesk',sans-serif}
.pl{position:relative;width:1168px;overflow:hidden}.pl>div{position:absolute;left:-56px;top:0;width:1280px;height:100%}
.pl.e{width:1280px}.pl.e>div{left:0}   /* une photo prend toute la largeur */
svg.d{position:absolute;left:0;top:0}
/* les traits : fort pour ce qui compte, fin pour ce qui mesure */
.g{fill:none;stroke:#F5F5F7;stroke-width:1.6;stroke-linejoin:round}
.f{fill:none;stroke:#98A2B0;stroke-width:1.1}
.h{fill:none;stroke:#30363D;stroke-width:1}
.o{fill:none;stroke:#0D1117;stroke-width:5;opacity:.7;stroke-linejoin:round}
.p{fill:#F5F5F7;stroke:#0D1117;stroke-width:2.2}
/* les textes : 20 pour un nom, 16 pour une phrase, 13 en chasse fixe pour une référence */
.e{position:absolute;white-space:nowrap;line-height:22px}
.e b,.b{display:block;font-weight:600;font-size:20px;line-height:26px;color:#F5F5F7}
.e i,.i{display:block;font-style:normal;font-size:16px;line-height:22px;color:#C6CCD6}
.e u,.u{display:block;text-decoration:none;font:400 13px/20px 'JetBrains Mono',monospace;color:#98A2B0;letter-spacing:.3px}
.q{position:absolute;font:500 15px/20px 'JetBrains Mono',monospace;color:#F5F5F7;white-space:nowrap;transform:translate(-50%,-50%);background:#0D1117;padding:0 8px}
.k{position:absolute;font:400 13px/20px 'JetBrains Mono',monospace;color:#98A2B0;letter-spacing:.3px;white-space:nowrap}
.fig{position:absolute;left:56px;font:400 13px/20px 'JetBrains Mono',monospace;color:#98A2B0;white-space:nowrap}
.fig b{color:#F5F5F7;font-weight:500;margin-right:14px}
</style></head><body>'''
PIED = '''<script>document.fonts.ready.then(()=>{setTimeout(()=>{
  document.title='H'+Math.ceil(document.documentElement.getBoundingClientRect().height);},300);});</script>
</body></html>'''


def page(nom, haut, corps, entiere=False):
    with open(os.path.join(ICI, 'html', nom + '.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(TETE + '<div class="pl%s" style="height:%dpx"><div>%s</div></div>' % (' e' if entiere else '', haut, corps) + PIED)


def dessin(haut, svg):
    return '<svg class="d" width="1280" height="%d">%s</svg>' % (haut, svg)


def fig(n, texte, haut):
    """La légende, au même endroit sur toutes les planches : un filet, un numéro, une phrase."""
    return '<div style="position:absolute;left:56px;right:56px;top:%dpx;height:1px;background:%s"></div><div class="fig" style="top:%dpx"><b>FIG. %d</b>%s</div>' % (haut - 52, FILET, haut - 38, n, texte.replace("'", '’'))


def texte(x, y, html, cale='g', largeur=None, style=''):
    """Un bloc de texte ; cale : g, c ou d (à gauche, centré, à droite de x)."""
    tr = {'g': '', 'c': 'transform:translateX(-50%);text-align:center;', 'd': 'transform:translateX(-100%);text-align:right;'}[cale]
    w = 'width:%dpx;white-space:normal;' % largeur if largeur else ''
    return '<div class="e" style="left:%.1fpx;top:%.1fpx;%s%s%s">%s</div>' % (x, y, tr, w, style, html)


def nom3(nm, ref, tx=''):
    return '<b>%s</b><u>%s</u>%s' % (nm, ref, '<i>%s</i>' % tx if tx else '')


point = lambda x, y: '<circle class="p" cx="%.1f" cy="%.1f" r="5"/>' % (x, y)
rappel = lambda d: '<path class="o" d="%s"/><path class="g" d="%s"/>' % (d, d)
FLECHE = '<defs><marker id="fl" viewBox="0 0 10 10" refX="8.6" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 1.2L9 5L0 8.8z" fill="#F5F5F7"/></marker>' \
         '<marker id="fc" viewBox="0 0 10 10" refX="8.6" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 1.2L9 5L0 8.8z" fill="#98A2B0"/></marker></defs>'


def cote_h(x1, x2, y, tx, ya=None, yb=None):
    """Cote horizontale : attaches fines, une ligne, deux flèches, le nombre au milieu."""
    s = ''
    for x, a in ((x1, ya), (x2, yb if yb is not None else ya)):
        if a is not None: s += '<path class="f" d="M%.1f %.1fV%.1f"/>' % (x, a, y + (7 if y > a else -7))
    s += '<path class="f" d="M%.1f %.1fH%.1f"/>' % (x1, y, x2)
    s += '<path d="M%.1f %.1fl8 -3.4v6.8zM%.1f %.1fl-8 -3.4v6.8z" fill="%s"/>' % (x1, y, x2, y, GRIS)
    return s, '<div class="q" style="left:%.1fpx;top:%.1fpx">%s</div>' % ((x1 + x2) / 2, y, tx)


def cote_v(y1, y2, x, tx, xa=None, dehors=0):
    s = ''
    if xa is not None: s += '<path class="f" d="M%.1f %.1fH%.1fM%.1f %.1fH%.1f"/>' % (xa, y1, x + (7 if x > xa else -7), xa, y2, x + (7 if x > xa else -7))
    s += '<path class="f" d="M%.1f %.1fV%.1f"/>' % (x, y1, y2)
    s += '<path d="M%.1f %.1fl-3.4 8h6.8zM%.1f %.1fl-3.4 -8h6.8z" fill="%s"/>' % (x, y1, x, y2, GRIS)
    return s, '<div class="q" style="left:%.1fpx;top:%.1fpx;%s">%s</div>' % (x + dehors, (y1 + y2) / 2, 'transform:translate(0,-50%);padding:0;' if dehors else '', tx)


# ═══════════════════════════════ 1. un mouvement, vu par le courant du vérin
def mouvement():
    x0, x1, yb, yh = 176, 1224, 300, 70
    s = '<path class="f" d="M%d %dV%dH%d"/>' % (x0, yh - 20, yb, x1)
    s += '<path class="f" d="M%d %dH%dM%d %dH%d" stroke-dasharray="5 6"/>' % (x0, yh, x1, x0, yb - 18, x1)
    etapes = [(260, t('Ordre reçu', 'Command received'), t('bouton SWITCH, bouton<br>déporté ou WebApp', 'SWITCH button, remote<br>button or WebApp')),
              (476, t('Le pont se réveille', 'The bridge wakes up'), t('il alimente le vérin<br>dans le bon sens', 'it drives the actuator<br>in the right direction')),
              (846, t('Fin de course', 'End of travel'), t('le vérin se coupe sur sa butée :<br>moins de 50 mA pendant 50 ms', 'the actuator cuts out on its stop:<br>under 50 mA for 50 ms')),
              (1112, t('Repos', 'Rest'), t('le pont se rendort,<br>LEFT ou RIGHT reste allumée', 'the bridge sleeps again,<br>LEFT or RIGHT stays lit'))]
    tx = ''
    for x, nm, ph in etapes:
        s += '<path class="h" d="M%d %dV%d" style="stroke:#4A525E"/>%s' % (x, yh - 20, yb + 30, point(x, yb + 30))
        tx += texte(x, yb + 48, '<b>%s</b><i>%s</i>' % (nm, ph), 'c')
    s += '<path class="g" style="stroke-width:2.6" d="M%d %dH468C478 %d 478 %d 490 %dC512 %d 530 172 570 172H834C842 172 844 %d 858 %dH%d"/>' % (x0, yb, yb, yh + 14, yh + 14, yh + 18, yb, yb, x1)
    for y, v in ((yh, t('1,1 A', '1.1 A')), (yb - 18, '50 mA')):
        tx += '<div class="q" style="left:%dpx;top:%dpx;transform:translate(-100%%,-50%%);background:none">%s</div>' % (x0 - 6, y, v)
    tx += '<div class="k" style="left:%dpx;top:%dpx;transform:translateX(-100%%)">%s</div>' % (x0 - 14, yh + 12, t('limite', 'limit'))
    tx += '<div class="k" style="left:%dpx;top:%dpx">%s</div>' % (56, (yb + yh) // 2 - 10, t('courant', 'current'))
    tx += '<div class="k" style="left:%dpx;top:%dpx;transform:translateX(-100%%)">%s</div>' % (x1, yb + 8, t('temps →', 'time →'))
    tx += texte(708, 134, '<i>%s</i>' % t('la voie glisse', 'the track slides'), 'c')
    H = 488
    page('mouvement', H, dessin(H, s) + tx + fig(1, t('Un changement de voie, vu par le courant du vérin. Allure attendue, pas encore mesurée.', 'One track change, seen through the actuator current. Expected shape, not measured yet.'), H))


# ══════════════════════════════════════════════ 2. la carte et ses repères
def reperes():
    E = 6.5; L = 345; H0 = 178
    X = lambda x: L + x * E
    Y = lambda y: H0 + (60 - y) * E
    s = ''; tx = ''; pts = ''

    def trait(d, x, y):
        nonlocal s, pts
        s += rappel(d); pts += point(X(x), Y(y))
    # en haut : les cinq prises, avec le nom imprimé sur la carte
    haut = [(31.5, 57, t('Prise USB-C', 'USB-C connector'), 'USB1', t('courant et programme', 'power and programming')), (45.5, 58.6, 'BUTTONS', 'J2', t('deux boutons déportés', 'two remote buttons')),
            (58.2, 58.6, 'SENSOR 1', 'J3', t('le détecteur de train', 'the train detector')), (70.2, 58.6, 'SENSOR 2', 'J4', t('second détecteur,<br>facultatif', 'second detector,<br>optional')),
            (85.5, 58.6, 'ACTUATOR', 'J1', t('le vérin, 6 V', 'the actuator, 6 V'))]
    for i, (x, y, nm, rf, ph) in enumerate(haut):
        lx = 274 + i * 194
        trait('M%.1f 106V116L%.1f %.1fV%.1f' % (lx, X(x), H0 - 26, Y(y)), x, y); tx += texte(lx, 28, nom3(nm, rf, ph), 'c')
    # en bas : ce qu'on touche et ce qu'on regarde. Les traits passent entre les noms imprimés.
    yb = Y(0)
    bas = [(41.5, 4.6, t('Sept LED', 'Seven LEDs'), 'POWER … RIGHT', t('état, voie, défauts', 'status, track, faults')), (49.3, 18, t('Choix de la source', 'Source selection'), 'POWER SELECT · U3', t('USB ou accus', 'USB or cells')),
           (59.2, 4.5, t('Interrupteur', 'Power switch'), 'OFF ON · SW3', t('allume la carte', 'turns the board on')), (63.9, 15.7, t('Programmation', 'Programming'), 'BOOT RESET', t('inutile en usage normal', 'not needed in normal use')),
           (69.3, 4.5, 'SWITCH', 'SW4', t('bascule la voie', 'switches the track'))]
    for i, (x, y, nm, rf, ph) in enumerate(bas):
        lx = 274 + i * 194
        trait('M%.1f %.1fV%.1fL%.1f %.1fV%.1f' % (lx, yb + 66, yb + 58, X(x), yb + 20, Y(y)), x, y); tx += texte(lx, yb + 72, nom3(nm, rf, ph), 'c')
    # à gauche et à droite : les circuits, chacun dans son cadre imprimé
    gauche = [(3.2, 47.5, 60, t('Chargeur', 'Charger'), 'BATTERY CHARGER · U101', t('recharge les accus', 'recharges the cells')),
              (26.2, 40.0, 48.4, t('Liaison USB', 'USB link'), 'USB - UART · U9', t('programme l\'ESP32', 'programs the ESP32')),
              (-6, 30, 36.8, 'ESP32', 'U1', t('le programme, le Wi-Fi', 'program and Wi-Fi')),
              (21.3, 20.3, 25.2, t("Protection d'entrée", 'Input protection'), 'INPUT PROTECTION · U7', t('fusibles, accu à l\'envers', 'fuses, reversed cell')),
              (27.2, 13.75, 13.75, t('Protection des accus', 'Cell protection'), 'CELL PROTECTION · U20', t('surcharge, décharge', 'overcharge, discharge')),
              (4.2, 9, 2, t('Alimentation 3,3 V', '3.3 V supply'), '3.3V SUPPLY · U4', t('ESP32 et capteurs', 'ESP32 and sensors'))]
    xg = 262
    for x, y, ly, nm, rf, ph in gauche:
        trait('M%d %.1fH%dL%.1f %.1fH%.1f' % (xg + 12, Y(ly), xg + 20, X(-7.4) if x > -6 else X(-6.6), Y(y), X(x)), x, y); tx += texte(xg, Y(ly) - 13, nom3(nm, rf, ph), 'd')
    droite = [(94.5, 47.8, 52, t('Pont en H', 'H-bridge'), 'H-BRIDGE · U10', t('pousse ou tire le vérin', 'drives the actuator')),
              (85.4, 33.3, 36, t('Réserve de courant', 'Current reserve'), t('470 µF · C88', '470 µF · C88'), t('pour les démarrages', 'for start-ups')),
              (90, 19.15, 20, t('Équilibreurs', 'Balancers'), 'BALANCER 1 et 2' if not EN else 'BALANCER 1 and 2', t('un pour chaque accu', 'one for each cell')),
              (96, 3.5, 4, 'Fixation' if not EN else 'Mounting', t('4 trous de 3,2 mm', '4 holes, 3.2 mm'), t('pour vis M3', 'for M3 screws'))]
    xd = 1034
    for x, y, ly, nm, rf, ph in droite:
        trait('M%d %.1fH%dL%.1f %.1fH%.1f' % (xd - 12, Y(ly), xd - 20, X(101.4), Y(y), X(x)), x, y); tx += texte(xd, Y(ly) - 13, nom3(nm, rf, ph))
    H = int(yb + 72 + 68 + 76)
    im = '<img src="%s/carte-dessus.png" style="position:absolute;left:%.1fpx;top:%.1fpx;width:%.1fpx">' % (SRC, X(-14.2), Y(68.3), 122.2 * E)
    page('reperes', H, im + dessin(H, s + pts) + tx + fig(2, t('La carte vue de dessus. En capitales : les noms imprimés sur la carte. U, J, SW : les repères du schéma.', 'The board from above. In capitals: the names printed on the board. U, J, SW: the schematic references.'), H))


# ═════════════════════════════════════════════════════ 7. les prises, broche par broche
def ports():
    larg, gout, hp = 368, 32, 214; s = ''; corps = ''
    E = 18.0                                                    # points par mm dans les gros plans
    V29 = t('sortie, 2,9 V environ', 'output, about 2.9 V'); MASSE = t('masse', 'ground')
    capteur = [('3', 'S', t('signal : 0 V = train détecté', 'signal: 0 V = train detected')), ('2', '3V', V29), ('1', 'G', MASSE)]
    prises = [('USB-C', 'USB1', t('chargeur USB 5 V, 2 A conseillés, ou ordinateur', 'USB 5 V charger, 2 A advised, or a computer'), 31.5, 9.4, [],
               [('', 'VBUS', t('entrée 5 V : alimente et recharge', '5 V input: powers and charges')), ('', 'D+ D−', t("programmation de l'ESP32", 'ESP32 programming')), ('', 'CC1 CC2', t('demandent 5 V, jamais plus', 'ask for 5 V, never more')), ('', 'GND', MASSE)]),
              ('BUTTONS', t('J2 · JST XH, pas 2,5 mm', 'J2 · JST XH, 2.5 mm pitch'), t('deux boutons poussoirs déportés', 'two remote push buttons'), 45.5, 12.9, [41.75, 44.25, 46.75, 49.25],
               [('4', 'B', t('bouton B, à relier à G', 'button B, to be wired to G')), ('3', 'A', t('bouton A, à relier à G', 'button A, to be wired to G')), ('2', '3V', V29), ('1', 'G', MASSE)]),
              ('SENSOR 1', t('J3 · vis, pas 3,5 mm', 'J3 · screws, 3.5 mm pitch'), t('le détecteur de train : ILS ou effet Hall 3 V', 'the train detector: reed or 3 V Hall sensor'), 58.2, 11.7, [54.7, 58.2, 61.7], capteur),
              ('SENSOR 2', t('J4 · vis, pas 3,5 mm', 'J4 · screws, 3.5 mm pitch'), t('facultatif, même câblage que SENSOR 1', 'optional, wired like SENSOR 1'), 70.2, 11.7, [66.7, 70.2, 73.7], capteur),
              ('ACTUATOR', t('J1 · vis, pas 5 mm', 'J1 · screws, 5 mm pitch'), t('le vérin 6 V, deux fils', 'the 6 V actuator, two wires'), 85.5, 12.6, [83.0, 88.0],
               [('2', 'OUT2', t('un fil du vérin', 'one actuator wire')), ('1', 'OUT1', t("l'autre fil du vérin", 'the other actuator wire')), ('', '+ / −', t('sans objet : la carte inverse le sens', 'none: the board reverses it')), ('', 'MAX', t('1,1 A, limité par la carte', '1.1 A, limited by the board'))])]
    for i in range(6):
        cx = 56 + (i % 3) * (larg + gout); cy = 32 + (i // 3) * 494
        if i < 5: nm, rf, ph, x, l, br, rangs = prises[i]
        else:
            nm, rf, ph = t('Accus', 'Cells'), t('BT1 BT2 · sous la carte', 'BT1 BT2 · under the board'), t('deux 18650 sans protection intégrée', 'two 18650 without built-in protection')
            rangs = [('', 'BT1', t("+ du côté de l'antenne", '+ on the antenna side')), ('', 'BT2', t("+ à l'opposé de l'antenne", '+ away from the antenna')), ('', t('SÉRIE', 'SERIES'), t('6 à 8,4 V au total', '6 to 8.4 V in total'))]
        corps += texte(cx, cy, '<b>%s</b>' % nm) + '<div class="k" style="left:%dpx;top:%dpx;transform:translateX(-100%%)">%s</div>' % (cx + larg, cy + 4, rf) + texte(cx, cy + 28, '<i>%s</i>' % ph)
        yp = cy + 100
        if i < 5:
            g = (88.3 if nm == 'ACTUATOR' else x) - larg / 2 / E                                 # abscisse de la carte au bord gauche de la fenêtre
            haut = 61.5
            corps += '<div style="position:absolute;left:%dpx;top:%dpx;width:%dpx;height:%dpx;border-radius:8px;border:1px solid %s;background:url(%s/carte-bornes.jpg) %.1fpx %.1fpx/%.1fpx auto"></div>' % (cx, yp, larg, hp, FILET, SRC, -(g - 21) * E - 1, -(62 - haut) * E - 1, 80 * E)
            for a, b in ((0, (x - l / 2 - g) * E), ((x + l / 2 - g) * E, larg))[:1 if nm == 'ACTUATOR' else 2]:   # les voisines, assombries
                corps += '<div style="position:absolute;left:%.1fpx;top:%dpx;width:%.1fpx;height:%dpx;background:linear-gradient(to %s,rgba(13,17,23,.76) calc(100%% - 16px),rgba(13,17,23,0))"></div>' % (cx + a + (1 if a == 0 else 0), yp + 1, b - a - 1, hp - 2, 'right' if a == 0 else 'left')
            for k, bx in enumerate(br):
                px = cx + (bx - g) * E; py = yp + (haut - 56.2) * E
                s += rappel('M%.1f %dV%.1f' % (px, yp - 8, py)) + point(px, py)
                n, b, _ = rangs[k]
                corps += '<div style="position:absolute;left:%.1fpx;top:%dpx;transform:translateX(-50%%);font:500 16px/22px %s;color:%s">%s</div>' % (px, yp - 31, MONO, BLANC, b)
            if not br: corps += '<div class="k" style="left:%dpx;top:%dpx;transform:translateX(-50%%)">%s</div>' % (cx + larg // 2, yp - 30, t('le câble entre par ici', 'the cable goes in here')); s += '<path class="g" d="M%d %dV%d" marker-end="url(#fl)"/>' % (cx + larg // 2, yp - 8, yp + 12)
        else:
            e = larg / 80.6; h0 = 53.2                           # vue de dessous : la carte est retournée, x va de droite à gauche
            corps += '<div style="position:absolute;left:%dpx;top:%dpx;width:%dpx;height:%dpx;border-radius:8px;border:1px solid %s;background:%s url(%s/carte-dessous.png) %.1fpx %.1fpx/%.1fpx auto"></div>' % (cx, yp, larg, hp, FILET, FOND, SRC, -(108 - 100.6) * e - 1, -(68.3 - h0) * e - 1, 122.2 * e)
            for cel, y, plus, moins in (('BT1', 41.6, 38.5, 87.5), ('BT2', 17.5, 83.2, 34.5)):
                for v, sg in ((plus, '+'), (moins, '−')):
                    px, py = cx + (100.6 - v) * e, yp + (h0 - y) * e
                    s += '<circle cx="%.1f" cy="%.1f" r="14" fill="%s"/>' % (px, py, FOND)
                    corps += '<div style="position:absolute;left:%.1fpx;top:%.1fpx;transform:translate(-50%%,-50%%);z-index:2;font:600 22px/22px Space Grotesk,sans-serif;color:%s">%s</div>' % (px, py - 1, BLANC, sg)
                corps += '<div style="position:absolute;left:%.1fpx;top:%.1fpx;transform:translate(-50%%,-50%%);font:500 15px/20px %s;color:%s">%s</div>' % (cx + (100.6 - 60.85) * e, yp + (h0 - y) * e, MONO, FOND, cel)
            corps += '<div class="k" style="left:%dpx;top:%dpx;transform:translateX(-50%%)">%s</div>' % (cx + larg // 2, yp - 30, t('vue de dessous, prises en haut', 'seen from below, connectors at the top'))
        for r, (n, b, ph) in enumerate(rangs):
            y = yp + hp + 14 + r * 29
            if r: s += '<path class="h" d="M%d %dH%d"/>' % (cx, y - 3, cx + larg)
            corps += '<div class="k" style="left:%dpx;top:%dpx;line-height:24px">%s</div>' % (cx, y, n)
            corps += '<div style="position:absolute;left:%dpx;top:%dpx;font:500 15px/24px %s;white-space:nowrap">%s</div><div class="i" style="position:absolute;left:%dpx;top:%dpx;line-height:24px;white-space:nowrap">%s</div>' % (cx + (24 if n else 0), y, MONO, b, cx + 84, y, ph)
    H = 32 + 494 * 2 + 40
    page('ports', H, corps + dessin(H, FLECHE + s) + fig(7, t('Les prises, broche par broche. A, B, S, 3V et G sont imprimés sur la carte. Les trois sorties 3V se partagent 60 mA.', 'The connectors, pin by pin. A, B, S, 3V and G are printed on the board. The three 3V outputs share 60 mA.'), H))


# le bord des prises, vu de face : la photo, et le nom de chacune
def prises():
    H = 520; s = ''; tx = ''; n = NOTES['carte-prises']; yl = 446
    for nm, (u, v) in n.items():
        x, y = u * 1280, v * 520 + (6 if nm == 'USB-C' else 24)      # au bas de la prise, sur sa pièce
        s += rappel('M%.1f %.1fV%d' % (x, y, yl - 6)) + point(x, y)
        tx += texte(x, yl, '<b>%s</b>' % nm, 'c')
    page('carte-prises', H, '<img src="%s/carte-prises.jpg" style="position:absolute;left:0;top:0;width:1280px">' % SRC + dessin(H, s) + tx, entiere=True)


# ══════════════════════════════════════════════════════ 3. le plan coté
def cotes():
    E = 4.4; s = ''; tx = ''
    def ajoute(r): nonlocal s, tx; s += r[0]; tx += r[1]
    # vue de dessous : la carte est retournée, x va de droite à gauche
    xb, yb = 128, 126; Xb = lambda x: xb + (100 - x) * E; Yb = lambda y: yb + (60 - y) * E
    tx += texte(56, 24, '<b>%s</b>' % t('Vue de dessous', 'Bottom view'))
    ajoute(cote_h(Xb(96), Xb(4), yb - 34, '92', Yb(56.5) - 9)); ajoute(cote_h(Xb(100), Xb(0), Yb(0) + 36, '100', Yb(0) + 6))
    ajoute(cote_v(Yb(60), Yb(0), xb - 44, '60', xb - 6)); ajoute(cote_v(Yb(56.5), Yb(3.5), Xb(-6.1) + 34, '53', Xb(4) + 9))
    for x in (4, 96):
        for y in (3.5, 56.5): s += '<circle class="g" cx="%.1f" cy="%.1f" r="9"/>' % (Xb(x), Yb(y))
    tx += texte(xb, Yb(0) + 62, '<i>%s</i>' % t('4 trous de 3,2 mm pour vis M3, à 4 et 3,5 mm des bords', '4 holes, 3.2 mm, for M3 screws, 4 and 3.5 mm from the edges'))
    # vue de côté, depuis le bord des LED
    xa, za = 712, 176; Xa = lambda x: xa + x * E; Za = lambda z: za + (10.1 - z) * E
    tx += texte(xa - 27, 24, '<b>%s</b>' % t('Vue de côté, accus en place', 'Side view, cells fitted'))
    ajoute(cote_h(Xa(0), Xa(100), Za(-21.6) + 36, '100', Za(-1.7) + 6, Za(-16.6) + 6))
    # l'antenne : 6 mm, trop peu pour deux flèches dedans, elles viennent de l'extérieur
    g, d, yf = Xa(-6.1), Xa(0), Za(10.1) - 14
    s += '<path class="f" d="M%.1f %.1fV%.1fM%.1f %.1fV%.1fM%.1f %.1fH%.1fM%.1f %.1fH%.1f"/>' % (g, Za(1.6), yf - 7, d, Za(3.4), yf - 7, g - 22, yf, g, d, yf, d + 22)
    s += '<path d="M%.1f %.1fl-8 -3.4v6.8zM%.1f %.1fl8 -3.4v6.8z" fill="%s"/>' % (g, yf, d, yf, GRIS)
    tx += '<div class="q" style="left:%.1fpx;top:%.1fpx;transform:translate(0,-50%%);padding:0">%s</div>' % (d + 30, yf, t('antenne, 6', 'antenna, 6'))
    xv = Xa(100) + 26
    for z1, z2, v in ((10.1, 0, '≈ 10'), (-1.7, -21.6, '≈ 20')): ajoute(cote_v(Za(z1), Za(z2), xv, v, Xa(100) + 5, 11))
    s += '<path class="f" d="M%.1f %.1fH%.1f"/>' % (xv, Za(0), xv + 12); tx += '<div class="q" style="left:%.1fpx;top:%.1fpx;transform:translate(0,-50%%);padding:0">1,6</div>'.replace('1,6', t('1,6', '1.6')) % (xv + 18, Za(-.85))
    tx += texte(xa, Za(-21.6) + 62, '<i>%s</i>' % t('Hauteur totale : 32 environ. Sans accus, les logements<br>descendent à 14,9 sous la carte.', 'Total height: about 32. Without cells, the holders<br>reach 14.9 below the board.'))
    H = int(Yb(0) + 62 + 22 + 76)
    im = '<img src="%s/carte-dessous.png" style="position:absolute;left:%.1fpx;top:%.1fpx;width:%.1fpx">' % (SRC, xb - 8 * E, yb - 8.3 * E, 122.2 * E)
    # un liseré clair : sans lui, l'antenne et les logements, noirs, se perdent dans le fond
    lisere = ' '.join('drop-shadow(%s 0 #7E8896)' % o for o in ('.9px 0', '-.9px 0', '0 .9px', '0 -.9px'))
    im += '<img src="%s/carte-chant.png" style="position:absolute;left:%.1fpx;top:%.1fpx;width:%.1fpx;filter:brightness(1.12) %s">' % (SRC, Xa(-14.2), Za(18.5), 122.2 * E, lisere)
    page('cotes', H, im + dessin(H, s) + tx + fig(3, t('Encombrement de la carte. Toutes les cotes sont en millimètres.', 'Overall size of the board. All dimensions are in millimetres.'), H))


# ═══════════════════════════════════ 4. les quatre couches, carte ouverte
def couches():
    k = 780 / (2163 - 345); dx, dy = 58 - 565 * k, 24 - 345 * k; n = NOTES['carte-eclatee']
    P = lambda p: (dx + p[0] * k, dy + p[1] * k)
    lignes = [(n['droite'][0], BLANC, t('Composants', 'Components'), t('189, dont 4 sous la carte', '189, 4 of them underneath'), t('Dessous : les deux logements d\'accus,<br>la sonde de température, un condensateur.', 'Underneath: the two cell holders,<br>the temperature probe, one capacitor.')),
              (n['droite'][1], '#E2504E', t('Couche 1, dessus', 'Layer 1, top'), t('75 % de cuivre', '75 % copper'), t('Les pastilles des composants,<br>la puissance et des signaux.', 'The component pads,<br>power and some signals.')),
              (n['droite'][2], '#CDB468', t('Couche 2, interne', 'Layer 2, inner'), t('93 % de cuivre', '93 % copper'), t("Un plan de masse d'un seul tenant :<br>le retour de tous les courants.", 'One unbroken ground plane:<br>the return path of every current.')),
              (n['droite'][3], '#4FB67C', t('Couche 3, interne', 'Layer 3, inner'), t('8 % de cuivre', '8 % copper'), t('Les signaux qui ne passent<br>ni dessus ni dessous.', 'The signals that fit<br>neither on top nor underneath.')),
              (n['droite'][4], '#5A8CE8', t('Couche 4, dessous', 'Layer 4, bottom'), t('86 % de cuivre', '86 % copper'), t('La puissance des accus, des signaux,<br>les soudures des deux logements.', 'Cell power, signals,<br>the solder joints of both holders.')),
              (n['bas'], BLANC, t('Deux accus 18650', 'Two 18650 cells'), t('en série, 6 à 8,4 V', 'in series, 6 to 8.4 V'), t('Dans leurs logements,<br>soudés sous la carte.', 'In their holders,<br>soldered under the board.'))]
    xl = 776; s = ''; tx = ''
    for i, (p, coul, nm, pc, ph) in enumerate(lignes):
        x, y = P(p); yl = 58 + i * 134
        s += rappel('M%.1f %.1fH%dL%d %.1fH%d' % (x, y, 676, 724, yl, xl - 16)) + point(x, y)
        s += '<rect x="%d" y="%.1f" width="4" height="88" rx="2" fill="%s"/>' % (xl, yl - 14, coul)
        tx += texte(xl + 22, yl - 16, nom3(nm, pc, ph))
    H = 24 + 780 + 78
    im = '<img src="%s/carte-eclatee.png" style="position:absolute;left:%.1fpx;top:%.1fpx;width:%.1fpx">' % (SRC, dx, dy, 2400 * k)
    page('couches', H, im + dessin(H, s) + tx + fig(4, t('La carte ouverte. Le cuivre de chaque couche vient des fichiers de fabrication ; les couleurs servent à les distinguer.', 'The board opened up. The copper of each layer comes from the fabrication files; colours only tell them apart.'), H))


# ═════════════════════════════════════════════ 5. le chemin de l'énergie
def energie():
    s = FLECHE; tx = ''
    def bloc(x, y, w, nm, ref, ph, h=88):
        nonlocal s, tx
        s += '<rect class="g" x="%d" y="%d" width="%d" height="%d" rx="6" style="fill:#12161E"/>' % (x, y, w, h)
        tx += texte(x + w / 2, y + (h - 70) / 2, nom3(nm, ref, ph), 'c')
    def fil(d, cl='g', deb='', fin='fl', plus=''):
        nonlocal s
        s += '<path class="%s" d="%s" %s marker-end="url(#%s)" %s/>' % (cl, d, 'marker-start="url(#%s)"' % deb if deb else '', fin, plus)
    noeud = lambda x, y: '<circle cx="%d" cy="%d" r="4" fill="%s"/>' % (x, y, BLANC)
    # une grille de quatre colonnes et trois rangs
    A, B, C, D = 56, 336, 616, 984; l = 200; L = 240; y1, y2, y3 = 116, 270, 424
    bloc(A, y1, l, 'USB-C', 'USB1', t('5 V', '5 V'))
    bloc(C, y1, l, t('Choix de la source', 'Source selection'), 'TPS2121 · U3', t('USB ou accus', 'USB or cells'))
    bloc(D, 62, L, t('Pont en H, puis vérin', 'H-bridge, actuator'), 'DRV8876 · U10', t('1,1 A au plus', '1.1 A at most'))
    bloc(D, 172, L, t('Alimentation 3,3 V', '3.3 V supply'), 'TPS62130 · U4', t('LED et capteurs aussi', 'LEDs and sensors too'))
    bloc(D, 304, L, 'ESP32', 'WROOM-32E · U1', t('le programme, le Wi-Fi', 'program and Wi-Fi'))
    bloc(A, y2, l, t('Chargeur', 'Charger'), 'BQ25886 · U101', t('5 V vers 8,4 V', '5 V to 8.4 V'))
    bloc(C, y2, l, t('Coupure à 2 A', '2 A cut-off'), 'TPS2595 · U7', t('fusible électronique', 'electronic fuse'))
    bloc(B, y3, l, 'Protections', 'HY2120 · F1 F2', t('fusibles et coupure', 'fuses and cut-off'))
    bloc(C, y3, l, t('Deux accus 18650', 'Two 18650 cells'), t('6 à 8,4 V · HY2213', '6 to 8.4 V · HY2213'), t('équilibrés un par un', 'balanced one by one'))
    m1, m2, m3 = y1 + 44, y2 + 44, y3 + 44; xn, xb = B + l // 2, 900
    fil('M%d %dH%d' % (A + l, m1, C - 1)); fil('M%d %dV%d' % (A + l // 2, y1 + 88, y2 - 1)); fil('M%d %dH%d' % (A + l, m2, C - 1))
    fil('M%d %dV%d' % (xn, m2 + 5, y3 - 1), deb='fl'); fil('M%d %dH%d' % (B + l + 1, m3, C - 1), deb='fl')
    fil('M%d %dV%d' % (C + l // 2, y2, y1 + 89)); fil('M%d %dH%dV106H%d' % (C + l, m1, xb, D - 1)); fil('M%d %dV216H%d' % (xb, m1, D - 1)); fil('M%d 260V303' % (D + L // 2))
    s += noeud(xn, m2) + noeud(xb, m1)
    tx += texte(xb, 16, '<b>BUS</b><i>%s</i>' % t('5 V sur USB, sinon<br>la tension des accus', '5 V on USB, otherwise<br>the cell voltage'), 'c')
    # la commande : l'ESP32 autorise la charge, par deux fils
    xe = D + L // 2; ye = 556
    fil('M%d 392V%dH%dV%d' % (xe, ye, A + l // 2, y2 + 89), 'f', fin='fc', plus='stroke-dasharray="6 5" style="stroke-width:1.4"')
    tx += '<div class="k" style="left:%dpx;top:%dpx;color:%s">%s</div>' % (B, ye - 26, TEXTE, t("IO17 et IO2 : l’ESP32 donne ses deux autorisations de charge", 'IO17 and IO2: the ESP32 gives its two charging permissions'))
    H = ye + 84
    page('energie', H, dessin(H, s) + tx + fig(5, t("Le chemin de l'énergie. Trait plein : le courant. Tirets : une commande. Double flèche : charge et décharge.", 'The power path. Solid line: power. Dashes: a command. Double arrow: charging and discharging.'), H))


# ══════════════════════════════════════════ 6. la charge, double verrou
def charge():
    s = FLECHE; tx = ''
    # la porte ET
    s += '<path class="g" d="M250 62H306A52 52 0 0 1 306 166H250z" style="fill:#12161E"/><path class="g" d="M164 88H250M164 140H250"/><path class="g" d="M358 114H408" marker-end="url(#fl)"/>'
    tx += '<div class="b" style="position:absolute;left:286px;top:101px">%s</div>' % t('ET', 'AND')
    tx += texte(150, 65, '<b>IO17</b><u>CHG_EN</u>', 'd') + texte(150, 117, '<b>IO2</b><u>CHG_EN2</u>', 'd')
    tx += texte(422, 88, '<b>%s</b><i>%s</i>' % (t('Charge permise', 'Charging allowed'), t('si les deux sont à 1', 'if both are at 1')))
    tx += texte(56, 196, '<i>%s</i>' % t("Deux chemins séparés : IO17 agit sur la broche d'arrêt du chargeur, IO2 sur son entrée de température. Si l'un des deux reste bloqué, l'autre tient encore.",
                                       'Two separate paths: IO17 acts on the charger disable pin, IO2 on its temperature input. If one of them gets stuck, the other still holds.'), largeur=540)
    # la table
    x0, y0 = 698, 44; col = [0, 62, 116, 230]; lg = 46
    rangs = [('0', '0', t('bloquée', 'blocked'), t('état par défaut, ESP32 éteint', 'default state, ESP32 off'), 0), ('1', '0', t('suspendue', 'suspended'), t('pause, minuteries gardées', 'pause, timers kept'), 0),
             ('0', '1', t('arrêtée', 'stopped'), t('minuteries remises à zéro', 'timers reset'), 0), ('1', '1', t('en charge', 'charging'), t('le seul cas où elle démarre', 'the only case where it starts'), 1)]
    for i, h in enumerate(('IO17', 'IO2', t('Charge', 'Charging'), t('Ce que ça veut dire', 'What it means'))): tx += '<div class="k" style="left:%dpx;top:%dpx">%s</div>' % (x0 + col[i], y0, h)
    s += '<path class="g" d="M%d %dH1224"/>' % (x0 - 14, y0 + 28)
    s += '<rect x="%d" y="%d" width="%d" height="%d" rx="6" fill="#F5F5F7"/>' % (x0 - 14, y0 + 32 + 3 * lg, 1224 - x0 + 14, lg - 4)
    for r, (a, b, e, ph, ok) in enumerate(rangs):
        y = y0 + 30 + r * lg
        if r in (1, 2): s += '<path class="h" d="M%d %dH1224"/>' % (x0 - 14, y)
        c1, c2 = (FOND, FOND) if ok else (BLANC, TEXTE)
        for i, v in enumerate((a, b)): tx += '<div style="position:absolute;left:%dpx;top:%dpx;font:500 17px/24px %s;color:%s">%s</div>' % (x0 + col[i], y + 11, MONO, c1, v)
        tx += '<div style="position:absolute;left:%dpx;top:%dpx;font-weight:600;font-size:17px;line-height:24px;color:%s">%s</div><div class="i" style="position:absolute;left:%dpx;top:%dpx;color:%s;line-height:24px;white-space:nowrap">%s</div>' % (x0 + col[2], y + 11, c1, e, x0 + col[3], y + 11, c2, ph)
    # l'échelle de tension d'un accu
    ya = 412; xa, xb = 56, 1224; v0, v1 = 2.6, 4.4; V = lambda v: xa + (v - v0) / (v1 - v0) * (xb - xa)
    nb = lambda v: ('%.2f V' % v) if EN else ('%.2f V' % v).replace('.', ',')
    s += '<path class="h" d="M56 298H1224"/>'
    tx += texte(56, 314, '<i>%s</i>' % t("Tension de chaque accu, mesurée par l'ESP32, charge arrêtée", 'Voltage of each cell, measured by the ESP32 with charging stopped'))
    s += '<defs><pattern id="ha" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V8" stroke="#98A2B0" stroke-width="2"/></pattern></defs>'
    for a, b in ((v0, 3.0), (4.2, v1)): s += '<rect x="%.1f" y="%d" width="%.1f" height="14" fill="url(#ha)"/>' % (V(a), ya - 7, V(b) - V(a))
    s += '<rect x="%.1f" y="%d" width="%.1f" height="14" fill="#F5F5F7"/>' % (V(3.0), ya - 7, V(4.2) - V(3.0))
    for v, k in ((3.0, ''), (4.2, 'transform:translate(-10px,-50%)')): s += '<path class="g" d="M%.1f %dV%d"/>' % (V(v), ya - 7, ya + 24); tx += '<div class="q" style="left:%.1fpx;top:%dpx;%s">%s</div>' % (V(v), ya + 38, k, nb(v))
    s += '<path d="M%.1f %dV%d" stroke="%s" stroke-width="1.6"/><path class="g" d="M%.1f %dV%d"/>' % (V(4.15), ya - 7, ya + 7, FOND, V(4.15), ya + 7, ya + 24); tx += '<div class="q" style="left:%.1fpx;top:%dpx;transform:translate(-100%%,-50%%)">%s</div>' % (V(4.15) + 8, ya + 38, nb(4.15))
    for v, nm in ((2.8, t('trop bas', 'too low')), (3.6, t('charge permise', 'charging allowed')), (4.3, t('plein', 'full'))): tx += texte(V(v), ya - 46, '<b style="font-size:17px">%s</b>' % nm, 'c')
    tx += texte(V(3.0), ya + 50, '<i>%s</i>' % t('pas de charge normale en dessous', 'no normal charging below'), 'c') + texte(V(3.6), ya + 26, '<i>%s</i>' % t('douze heures au plus', 'twelve hours at most'), 'c')
    tx += texte(1224, ya + 50, '<i>%s</i>' % t('arrêt à 4,20 V, reprise sous 4,15 V', 'stops at 4.20 V, resumes below 4.15 V'), 'd')
    H = ya + 50 + 22 + 72
    page('charge', H, dessin(H, s) + tx + fig(6, t('La charge : deux autorisations, et une plage de tension que le programme doit respecter.', 'Charging: two permissions, and a voltage window the program must respect.'), H))


os.makedirs(os.path.join(ICI, 'html'), exist_ok=True)
for f in (mouvement, reperes, ports, prises, cotes, couches, energie, charge): f()
print('planches :', 'en' if EN else 'fr')
