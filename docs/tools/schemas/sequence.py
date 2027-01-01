"""La séquence automatique : ses six étapes, l'état de repos, et ce qui fait passer de l'une à l'autre.

En haut, avant le changement de voie ; en bas, après, dans l'autre sens : la boucle se ferme sur l'attente.
Une liaison a la couleur de ce qui la déclenche : le détecteur (bleu), la table qui arrive (vérin), le temps (encre).
En gris, les raccourcis que donnent les réglages.

Tout vient de src/circuit.cpp :
  noms des étapes                               stageName()
  départ, `before` passages, `after` passages   Sequencer::countPass()
  voie dégagée, table arrivée, table revenue, `after` = 0, `returnHome` = false   Sequencer::tick()

Dans chaque boîte, l'aiguillage vu de dessus, dans le cas des réglages d'usine : le train passe, s'arrête plus loin,
puis revient en marche arrière par l'autre voie. La voie en place est le trait plein.
Avant de dessiner, controle() relit dans le programme les noms des étapes et chaque passage dessiné.
"""
import re

import style
from moteur import DOCS, Schema, SchemaRefuse, t

# ce que le programme doit contenir, espaces réduits : une ligne par liaison du schéma
PASSAGES = (
    "stage_ = seen_ >= cfg_.passesBeforeSwitch() ? Stage::Clearing : Stage::Counting;",
    "if (++seen_ >= cfg_.passesBeforeSwitch()) stage_ = Stage::Clearing;",
    "moveTarget_ = away(); moveAskedAt_ = now; stage_ = Stage::Switching;",
    "if (cfg_.after == 0 && cfg_.sensor2 != Sensor2Role::Release) { stop(SeqEvent::Done);",
    "stage_ = released_ ? Stage::Homing : Stage::Leaving;",
    "if (++left_ >= cfg_.after && cfg_.sensor2 != Sensor2Role::Release) stage_ = Stage::Homing;",
    "if (cfg_.returnHome) { wantMove_ = true; moveTarget_ = home_; moveAskedAt_ = now; stage_ = Stage::Returning; } else { stop(SeqEvent::Done); }",
    "if (!wantMove_ && !moving && position == home_) stop(SeqEvent::Done);",
)
REPOS = "idle"                          # stageName(), quand aucune séquence n'est en cours
ETAPES = ("counting", "clearing", "switching", "leaving", "homing", "returning")

L, H = 154, 106                         # une étape
COL = (206, 459, 712)
HAUT, BAS = 52, 236                     # le haut de chaque rangée
MILIEU = (HAUT + H + BAS) / 2


def controle():
    src = (DOCS.parent / "src" / "circuit.cpp").read_text(encoding="utf-8")
    noms = tuple(n for n in re.findall(r'case Stage::\w+: return "(\w+)"', src) if n != "idle")
    code = re.sub(r"\s+", " ", re.sub(r"//.*", "", src))
    manque = [p for p in PASSAGES if p not in code]
    if f'default: return "{REPOS}";' not in code[code.index("stageName("):code.index("seqEventName(")]:
        manque.append(f"l'état de repos ne s'appelle plus {REPOS}")
    if noms != ETAPES or manque:
        raise SchemaRefuse("sequence : le programme a changé\n  - " + "\n  - ".join([f"étapes : {noms}", *manque]))


def aiguillage(s, x, y, voie, train=None, mouvement=0):
    """L'aiguillage en petit. voie : 0 celle du départ, 1 l'autre ; train : sa place, de 0 (à gauche) à 1 (à droite) ; mouvement : ±1."""
    long, demi, coeur = 122, 11, 70
    branche = lambda v: f"M{x} {y + (demi if v else -demi)} H{x + 26} C{x + 46} {y + (demi if v else -demi)} {x + 48} {y} {x + coeur} {y} H{x + long}"
    trait = lambda v, c, e: s.brut(f'<path d="{branche(v)}" fill="none" stroke="var(--{c})" stroke-width="{e}" stroke-linecap="round"/>')
    trait(1 - voie, "filet", 2.5)
    if mouvement:                       # la table est entre les deux : aucune voie n'est en place
        trait(voie, "filet", 2.5)
        s.brut(f'<path d="M{x + coeur} {y} H{x + long}" stroke="var(--encre)" stroke-width="2.5" stroke-linecap="round"/>')
        bas = y + mouvement * 15
        s._fleche((x + 53, y - mouvement * 15), (x + 53, bas), "var(--vérin)")
        s.brut(f'<path d="M{x + 53} {y - mouvement * 15} V{bas - mouvement * 8}" stroke="var(--vérin)" stroke-width="{style.LIAISON}"/>')
    else:
        trait(voie, "encre", 2.5)
    if train is not None:               # trois wagons sur la voie en place
        gauche = x + 4 + train * (long - 46)
        v = y if gauche > x + coeur - 14 else y + (demi if voie else -demi)
        s.brut(f'<path d="M{gauche + 6:.1f} {v} h28" stroke="var(--surface)" stroke-width="6"/><path d="M{gauche + 6:.1f} {v} h28" stroke="var(--signal)" stroke-width="2.5"/>')
        for i in range(3):
            s.brut(f'<rect x="{gauche + i * 14:.1f}" y="{v - 4.5:.1f}" width="12" height="9" rx="2.5" fill="var(--signal)"/>')


def dessin(s):
    controle()

    def etape(col, y, nom, quoi, *glyphe, **options):
        b = s.boite(COL[col], y, L, H)
        s.texte(b.x + style.MARGE, y + 26, nom, "titre", gras=True, mono=True)
        s.texte(b.x + style.MARGE, y + 45, quoi, couleur="second")
        aiguillage(s, b.x + style.MARGE, y + 77, *glyphe, **options)
        return b

    compte = etape(0, HAUT, "counting", t("compte les passages", "counts the passes"), 0, 0)
    degage = etape(1, HAUT, "clearing", t("le train dégage", "the train clears"), 0, 1)
    change = etape(2, HAUT, "switching", t("la table change", "the table switches"), 0, 1, mouvement=1)
    part = etape(2, BAS, "leaving", t("compte les passages", "counts the passes"), 1, 1)
    libere = etape(1, BAS, "homing", t("le train dégage", "the train clears"), 1, 0)
    revient = etape(0, BAS, "returning", t("la table revient", "the table returns"), 1, 0, mouvement=-1)
    attente = s.boite(14, MILIEU - 28, 116, 56)
    s.texte(attente.cx, MILIEU - 4, REPOS, "titre", gras=True, mono=True, ancre="m")
    s.texte(attente.cx, MILIEU + 15, t("attend un train", "waits for a train"), couleur="second", ancre="m")

    # la boucle
    x0, y1, y2 = attente.cx, compte.cy, revient.cy
    s.lien([attente.h(), (x0, y1), compte.g()], "signal")
    s.lignes(x0 + 13, y1 - 27, [t("un passage,", "one pass,"), t("table sur `entry`", "table at `entry`")])
    s.lien([compte.d(), degage.g()], "signal")
    s.texte((compte.x2 + degage.x) / 2, y1 - 27, "`before`", ancre="m")
    s.texte((compte.x2 + degage.x) / 2, y1 - 9, "passages" if t(1, 0) else "passes", ancre="m")
    s.lien([degage.d(), change.g()])
    s.lignes((degage.x2 + change.x) / 2, y1 - 27, [t("voie", "track"), t("dégagée", "clear")], ancre="m")
    s.lien([change.b(), part.h()], "vérin")
    s.lignes(change.cx + 11, MILIEU - 4, [t("table", "table"), t("arrivée", "in place")])
    s.lien([part.g(), libere.d()], "signal")
    s.texte((libere.x2 + part.x) / 2, y2 - 27, "`after`", ancre="m")
    s.texte((libere.x2 + part.x) / 2, y2 - 9, "passages" if t(1, 0) else "passes", ancre="m")
    s.lien([libere.g(), revient.d()])
    s.lignes((revient.x2 + libere.x) / 2, y2 - 27, [t("voie", "track"), t("dégagée", "clear")], ancre="m")
    s.lien([revient.g(), (x0, y2), attente.b()], "vérin")
    s.lignes((x0 + revient.x) / 2, y2 - 27, [t("table", "table"), t("revenue", "back")], ancre="m")

    # les raccourcis
    s.lien([(x0, y1), (x0, 24), (degage.cx, 24), degage.h()], "second", epaisseur=style.BORD)
    s.noeud(x0, y1, "signal")
    s.texte(compte.cx, 15, "`before` = 1", ancre="m")
    xs = change.x + 34
    s.lien([change.b(xs), (xs, MILIEU), attente.d()], "second", epaisseur=style.BORD)
    s.texte((libere.x2 + change.x) / 2, MILIEU - 9, "`after` = 0", ancre="m")
    s.lien([libere.h(), (libere.cx, MILIEU)], "second", fleche=None, epaisseur=style.BORD)
    s.noeud(libere.cx, MILIEU, "second")
    s.texte(libere.cx + 11, MILIEU + 23, "`returnHome` = `false`")


SCHEMA = Schema("sequence", hauteur=BAS + H + 18, dessin=dessin)
