"""Les deux schémas animés du README : l'aiguillage et l'énergie.

    python docs/tools/anime.py

Des SVG plutôt que des GIF : quelques kilo-octets, nets à toute taille. Les
animations sont en SMIL et en CSS, que GitHub joue dans une balise <img>.
Aucune police externe : un SVG affiché en <img> n'a pas le droit d'aller la
chercher, on s'en tient aux familles du système, comme dans AESTHETICS.
Noir, gris et blanc ; seules les deux LED gardent leur vraie couleur.
"""
import os
ICI = os.path.dirname(os.path.abspath(__file__)); DOCS = os.path.dirname(ICI)
AC = '#FFFFFF'
MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'
SANS = 'system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif'


def svg(largeur, hauteur, corps, style, titre):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {largeur} {hauteur}" width="{largeur}" height="{hauteur}" role="img" aria-label="{titre}"><title>{titre}</title>'
            f'<defs><pattern id="grille" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#FFFFFF" stroke-opacity="0.035"/></pattern></defs>'
            f'<style>text{{font-family:{SANS};fill:#9A9AA2}}.s{{font-weight:700;fill:#F5F5F7}}.j{{font-family:{MONO};letter-spacing:.6px}}{style}</style>'
            f'<rect width="{largeur}" height="{hauteur}" rx="16" fill="#0D1117"/><rect width="{largeur}" height="{hauteur}" rx="16" fill="url(#grille)"/>{corps}</svg>')


# ── l'aiguillage : le vérin déplace la lame, le train suit ──
def aiguillage(l):
    F = l == 'fr'
    def bez(t): return ((1 - t) ** 3 * 270 + 3 * (1 - t) ** 2 * t * 360 + 3 * (1 - t) * t * t * 450 + t ** 3 * 730, (1 - t) ** 3 * 230 + 3 * (1 - t) ** 2 * t * 230 + 3 * (1 - t) * t * t * 196 + t ** 3 * 84)
    L, p, t = 0, bez(0), 0
    while L < 132: t += .0005; q = bez(t); L += ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2) ** .5; p = q
    gx, gy = round(p[0], 1), round(p[1], 1)   # bout de la lame, côté voie déviée
    D = 14
    KT = '0;0.36;0.46;0.86;0.96;1'            # gauche, bascule, droite, bascule
    def pas(attr, a, b): return f'<animate attributeName="{attr}" dur="{D}s" repeatCount="indefinite" calcMode="spline" keyTimes="{KT}" keySplines="{";".join(["0.4 0 0.2 1"] * 5)}" values="{a};{a};{b};{b};{a};{a}"/>'
    def vis(vals, kt): return f'<animate attributeName="opacity" dur="{D}s" repeatCount="indefinite" calcMode="discrete" keyTimes="{kt}" values="{vals}"/>'
    def train(chemin, t0, t1):
        return (f'<g opacity="0"><rect x="-27" y="-11" width="54" height="22" rx="10" fill="#F5F5F7"/><rect x="7" y="-6" width="12" height="12" rx="3" fill="#0D1117"/>'
                f'<animateMotion dur="{D}s" repeatCount="indefinite" rotate="auto" calcMode="linear" keyTimes="0;{t0};{t1};1" keyPoints="0;0;1;1" path="{chemin}"/>{vis("0;1;0", f"0;{t0};{t1}")}</g>')
    def etat(v, kt, titre, a, b, op='0'):
        return f'<g opacity="{op}">{vis(v, kt)}<text class="s" x="0" y="150" style="font-size:19px">{titre}</text><text x="0" y="180" style="font-size:14.5px">{a}</text><text x="0" y="202" style="font-size:14.5px">{b}</text></g>'
    X = 56
    c = f'''<g transform="translate({X} 20)">
    <g stroke="#3A3A3F" stroke-width="5" stroke-linecap="round">{"".join(f'<path d="M{x} 214V246"/>' for x in list(range(50, 300, 36)) + list(range(446, 730, 36)))}</g>
    <g fill="none" stroke-width="9" stroke-linecap="round"><path stroke="#2A2B30" d="M30 230H730"/><path stroke="#2A2B30" d="M270 230C360 230 450 196 730 84"/>
    <path stroke="#8A8A92" d="M30 230H270"/>
    <path stroke="#8A8A92" d="M{gx} {gy}C{450 - (450 - gx) * .2:.0f} {196 + (gy - 196) * .3:.0f} 520 168 730 84">{vis("1;0;0;1", "0;0.36;0.96;1")}</path>
    <path stroke="#8A8A92" d="M402 230H730" opacity="0">{vis("0;1;0", "0;0.46;0.86")}</path></g>
    <rect x="380" y="296" width="44" height="58" rx="6" fill="#15171C" stroke="#33353C" stroke-width="1.5"/>
    <line x1="402" y1="298" x2="{gx}" y2="{gy + 5}" stroke="#6A6A72" stroke-width="6" stroke-linecap="round">{pas("x2", gx, 402)}{pas("y2", gy + 5, 235)}</line>
    <line x1="270" y1="230" x2="{gx}" y2="{gy}" stroke="{AC}" stroke-width="9" stroke-linecap="round">{pas("x2", gx, 402)}{pas("y2", gy, 230)}</line>
    <circle cx="270" cy="230" r="7" fill="#0D1117" stroke="{AC}" stroke-width="3"/>
    <circle cx="120" cy="266" r="8" fill="#15171C" stroke="#3A3A3F" stroke-width="1.5"/><circle cx="120" cy="266" r="8" fill="{AC}" opacity="0">{vis("0;1;0;1;0", "0;0.06;0.11;0.56;0.61")}</circle>
    <circle cx="560" cy="266" r="8" fill="#15171C" stroke="#3A3A3F" stroke-width="1.5"/><circle cx="560" cy="266" r="8" fill="{AC}" opacity="0">{vis("0;1;0", "0;0.70;0.75")}</circle>
    <g class="j" style="font-size:11px" text-anchor="middle"><text class="j" x="120" y="298" fill="#6A6A72" style="fill:#6A6A72">SENSOR 1</text><text class="j" x="560" y="298" style="fill:#6A6A72">SENSOR 2</text><text class="j" x="402" y="376" style="fill:#6A6A72">ACTUATOR</text></g>
    {train("M30 230H270C360 230 450 196 730 84", 0.03, 0.34)}{train("M30 230H730", 0.49, 0.84)}
    <g transform="translate(30 20)"><rect width="250" height="84" rx="11" fill="#15171C" stroke="#26282E"/>
      <text class="j" x="17" y="29" style="font-size:11px;letter-spacing:2px;fill:#E6E6EA">SWITCH TRACK</text>
      <circle cx="26" cy="57" r="7" fill="#26282E"/><circle cx="26" cy="57" r="7" fill="#3FD06A" opacity="0">{vis("1;0;0;1", "0;0.36;0.96;1")}</circle><text class="j" x="42" y="61" style="font-size:11.5px;fill:#9A9AA2">LEFT</text>
      <circle cx="136" cy="57" r="7" fill="#26282E"/><circle cx="136" cy="57" r="7" fill="#FFD24A" opacity="0">{vis("0;1;0", "0;0.46;0.86")}</circle><text class="j" x="152" y="61" style="font-size:11.5px;fill:#9A9AA2">RIGHT</text></g>
    <g transform="translate(790 0)">
      {etat("1;0;0;1", "0;0.36;0.96;1", "Voie déviée" if F else "Diverging route", "La lame est à gauche," if F else "The blade is to the left,", "la LED LEFT est allumée." if F else "the LEFT LED is lit.", "1")}
      {etat("0;1;0;1;0", "0;0.36;0.46;0.86;0.96", "En mouvement" if F else "Moving", "Le vérin déplace la lame," if F else "The actuator moves the blade,", "son courant est mesuré." if F else "its current is measured.")}
      {etat("0;1;0", "0;0.46;0.86", "Voie directe" if F else "Straight route", "La lame est à droite," if F else "The blade is to the right,", "la LED RIGHT est allumée." if F else "the RIGHT LED is lit.")}
      <text class="j" x="0" y="262" style="font-size:10.5px;letter-spacing:1.6px;fill:#6A6A72">{"ANIMATION DE PRINCIPE" if F else "ILLUSTRATIVE ANIMATION"}</text></g></g>'''
    return svg(1280, 420, c, '', "Le vérin déplace la lame de l'aiguillage, le train suit la voie choisie" if F else 'The actuator moves the switch blade, the train follows the selected route')


# ── l'énergie : trois situations qui s'enchaînent ──
def energie(l):
    F = l == 'fr'
    B = {'usb': (20, 96, 'USB-C', '5 V'), 'sel': (400, 96, 'Sélecteur' if F else 'Selector', 'TPS2121'), 'bus': (590, 96, 'BUS', '5 – 8,4 V' if F else '5 – 8.4 V'), 'hb': (760, 96, 'Pont en H' if F else 'H-bridge', 'DRV8876'),
         'chg': (150, 216, 'Chargeur' if F else 'Charger', 'BQ25886'), 'reg': (590, 216, 'Régulateur' if F else 'Regulator', '3,3 V' if F else '3.3 V'), 'ver': (760, 216, 'Vérin' if F else 'Actuator', '6 V · 1,1 A' if F else '6 V · 1.1 A'),
         'acc': (150, 336, 'Accus' if F else 'Cells', '2 × 18650'), 'prot': (400, 336, 'Protection', 'F1 F2 U7'), 'esp': (590, 336, 'ESP32', 'Wi-Fi')}
    W = {'usb-sel': 'M150 123H400', 'sel-bus': 'M530 123H590', 'bus-hb': 'M720 123H760', 'hb-ver': 'M825 150V216', 'bus-reg': 'M655 150V216', 'reg-esp': 'M655 270V336',
         'usb-chg': 'M85 150V243H150', 'chg-acc': 'M215 270V336', 'acc-prot': 'M280 363H400', 'prot-sel': 'M465 336V150', 'esp-chg': 'M655 390V424H112V259H150'}
    commun = ['sel', 'bus', 'reg', 'esp', 'hb', 'ver']; fc = ['sel-bus', 'bus-reg', 'reg-esp', 'bus-hb', 'hb-ver']
    MODES = [(['usb', 'chg'] + commun, ['usb-sel'] + fc), (['usb', 'chg', 'acc'] + commun, ['usb-sel', 'usb-chg', 'chg-acc', 'esp-chg'] + fc), (['acc', 'prot'] + commun, ['acc-prot', 'prot-sel'] + fc)]
    NOMS = [('SUR USB', 'ON USB'), ('USB · CHARGE AUTORISÉE', 'USB · CHARGING ENABLED'), ('SUR ACCUS', 'ON CELLS')]
    TXT = [("Le sélecteur donne la priorité à l'USB. Le chargeur est sous tension, mais la charge reste bloquée.", 'The selector gives USB priority. The charger is powered, but charging stays blocked.'),
           ("L'ESP32 a mesuré chaque accu et donne ses deux autorisations : le chargeur charge les accus.", 'The ESP32 has measured each cell and gives both enables: the charger charges the cells.'),
           ('Le courant traverse la protection puis le sélecteur. Le BUS suit la tension des accus.', 'Current goes through the protection then the selector. The BUS follows the cell voltage.')]
    D = 15
    def cle(m): return ''.join(f'{i * 100 / 3:.2f}%,{(i + 1) * 100 / 3 - .01:.2f}%{{opacity:{1 if m[i] else 0}}}' for i in range(3))
    masques = {}
    def classe(m):
        k = 'm' + ''.join('1' if x else '0' for x in m); masques[k] = m; return k
    fils = ''.join(f'<path d="{d}" fill="none" stroke="#33353C" stroke-width="{1.6 if k != "esp-chg" else 1.2}" {"stroke-dasharray=\'3 5\'" if k == "esp-chg" else ""}/>'
                   f'<path class="flux {classe([k in MODES[i][1] for i in range(3)])}" d="{d}"/>' for k, d in W.items())
    boites = ''
    for k, (x, y, a, b) in B.items():
        m = classe([k in MODES[i][0] for i in range(3)])
        boites += (f'<rect x="{x}" y="{y}" width="130" height="54" rx="10" fill="#15171C" stroke="#26282E"/>'
                   f'<rect class="{m}" x="{x}" y="{y}" width="130" height="54" rx="10" fill="{AC}" fill-opacity=".1" stroke="{AC}" stroke-opacity=".7" stroke-width="1.3"/>'
                   f'<text x="{x + 65}" y="{y + 24}" text-anchor="middle" style="font-size:14.5px;fill:#EDEDF0">{a}</text><text class="j" x="{x + 65}" y="{y + 42}" text-anchor="middle" style="font-size:10.5px;fill:#85858D">{b}</text>')
    onglets, x = '', 20
    for i, (fr, en) in enumerate(NOMS):
        n = fr if F else en; w = 26 + len(n) * 8.2; m = classe([j == i for j in range(3)])
        onglets += (f'<g transform="translate({x} 26)"><rect width="{w:.0f}" height="30" rx="6" fill="#15171C" stroke="#2A2A2E"/><rect class="{m}" width="{w:.0f}" height="30" rx="6" fill="{AC}" fill-opacity=".12" stroke="{AC}" stroke-opacity=".6"/>'
                    f'<text class="j" x="{w / 2:.0f}" y="19.5" text-anchor="middle" style="font-size:11px;letter-spacing:1.4px;fill:#6A6A72">{n}</text><text class="j {m}" x="{w / 2:.0f}" y="19.5" text-anchor="middle" style="font-size:11px;letter-spacing:1.4px;fill:{AC}">{n}</text></g>')
        x += w + 10
    legendes = ''.join(f'<text class="{classe([j == i for j in range(3)])}" x="20" y="470" style="font-size:14.5px">{fr if F else en}</text>' for i, (fr, en) in enumerate(TXT))
    st = (f'.flux{{fill:none;stroke:{AC};stroke-width:2.6;stroke-dasharray:8 7;animation:c .7s linear infinite}}@keyframes c{{to{{stroke-dashoffset:-15}}}}'
          + ''.join(f'.{k}{{opacity:0;animation:{k} {D}s linear infinite}}.flux.{k}{{animation:c .7s linear infinite,{k} {D}s linear infinite}}@keyframes {k}{{{cle(m)}}}' for k, m in masques.items()))
    c = f'<g transform="translate(175 0)">{onglets}{fils}{boites}<text class="j" x="384" y="416" text-anchor="middle" style="font-size:10.5px;fill:#6A6A72">IO17 + IO2</text>{legendes}</g>'
    return svg(1280, 500, c, st, "Circulation de l'énergie sur la carte, selon la source" if F else 'Power flow on the board, depending on the source')


for nom, f in (('aiguillage', aiguillage), ('energie', energie)):
    for l in ('fr', 'en'):
        chemin = os.path.join(DOCS, *(['en'] if l == 'en' else []), 'schemas', nom + '.svg')
        os.makedirs(os.path.dirname(chemin), exist_ok=True); contenu = f(l)
        open(chemin, 'w', encoding='utf-8', newline='\n').write(contenu)
        print(os.path.relpath(chemin, DOCS), f'{len(contenu) / 1024:.1f} Ko')
