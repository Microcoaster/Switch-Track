// Ce que la vue 3D (scene.js) et la page (app.js) partagent : le cadrage, le tracé
// des deux voies relevé sur le modèle, et la façon dont la table glisse.
// Toutes les cotes sont en millimètres, vues de dessus.

export const FOV = 21, CENTRE = [194, 389, 92], LARGE = 270, HAUT = 164;   // ce que la vue doit montrer
export const Y0 = 397, ZR = 101.8, DEC = 30.1;                             // axe de la voie directe, dessus des rails, course de la table
export const XB = 148.59, PENTE = .703;                                    // bout de la table côté sorties, pente de la voie déviée
const U = 1 / Math.hypot(1, PENTE);

// la courbe portée par la table, amenée dans l'axe quand la table est sur RIGHT
export const COURBE = [[XB, 362.11], [160, 370.7], [170, 375.3], [180, 380.4], [190, 384.9], [200, 388.6], [210, 391.4], [220, 393.7], [230, 395.3], [240, 396.5], [250, Y0], [254, Y0]];
// un point du bout de voie fixe déviée, à la distance d de la table
export const dev = d => [XB - d * U, COURBE[0][1] - d * PENTE * U];

// les trois morceaux de chaque voie : la sortie, la table, le tronc commun
const COMMUN = [[256, Y0], [303, Y0]];
export const ROUTES = {
  left: { sortie: [[97, Y0], [147, Y0]], table: [[150, Y0], [253, Y0]], commun: COMMUN },
  right: { sortie: [dev(45), dev(2)], table: COURBE, commun: COMMUN },
};
export const PLAQUES = { left: [93, Y0], right: [110, 335] };              // les bouts de voie que désignent LEFT et RIGHT
export const DET1 = [267, Y0];
export const PLACES2 = { direction: [292, Y0], 'zone-left': [112, Y0], 'zone-right': dev(34), release: [322, Y0] };

// Le cadrage ne dépend que de la taille du cadre : jamais de ce qui est ouvert ou choisi.
export function cadrage(w, h) {
  const ext = Math.max(HAUT, LARGE * h / w), recul = ext / 2 / Math.tan(FOV * Math.PI / 360), e = h / ext * recul / (recul - (ZR - CENTRE[2]));
  return { recul, ecran: ([x, y]) => [w / 2 + (x - CENTRE[0]) * e, h / 2 - (y - CENTRE[1]) * e] };
}

const doux = u => u * u * (3 - 2 * u);
// le départ : la table prend sa vitesse puis file droit ; elle ne ralentit qu'à l'arrivée
const lance = u => u * u * (2 - u);
const freine = u => 1 - (1 - u) * (1 - u);
const PRES = .9, FIN = .97, RALENTI = .16;   // où elle en est quand le module devrait avoir fini, où elle l'attend, le temps qu'elle met à s'y poser

// La table, de 0 (LEFT) à 1 (RIGHT). Elle suit ce que le module publie, sans jamais le devancer :
// tant qu'il dit « ça bouge », elle attend juste avant l'arrivée ; s'il ne sait plus où elle est, elle se fige.
export class Table {
  k = null; a = null; versK = null;
  suit({ position, moving, target }, sansGlisser = false, t = performance.now()) {
    const but = p => (p === 'right' ? 1 : p === 'left' ? 0 : null);
    const c = moving ? but(target) : but(position), ici = this.valeur(t);
    if (c === null) { this.a = null; this.k = ici ?? .5; this.versK = null; return; }
    if (ici === null) { this.k = moving ? 1 - c : c; if (!moving) return; }
    else this.k = ici;
    if (moving) {
      if (this.versK === c) return;
      this.versK = c;
      this.a = sansGlisser ? null : { t0: t, d: 1200, k0: this.k, k1: c, attend: true };
    } else {
      const arrivee = this.versK === c; this.versK = null;
      if (Math.abs(this.k - c) < .001 || sansGlisser) { this.k = c; this.a = null; }
      else if (!this.a || this.a.attend || this.a.k1 !== c) this.a = { t0: t, d: arrivee ? 240 : 700, k0: this.k, k1: c, e: arrivee ? freine : doux };
    }
  }
  valeur(t = performance.now()) {
    if (!this.a) return this.k;
    const a = this.a, u = Math.max(0, (t - a.t0) / a.d), course = a.k1 - a.k0;
    if (a.attend) {   // le module bouge encore : elle avance sans jamais arriver avant lui
      if (u < 1) this.k = a.k0 + course * PRES * lance(u);
      else { const v = Math.min(1, (u - 1) / RALENTI); this.k = a.k0 + course * (PRES + (FIN - PRES) * freine(v)); if (v >= 1) this.a = null; }
      return this.k;
    }
    this.k = a.k0 + course * (a.e || doux)(Math.min(1, u));
    if (u >= 1) { this.k = a.k1; this.a = null; }
    return this.k;
  }
  get glisse() { return !!this.a; }
}
