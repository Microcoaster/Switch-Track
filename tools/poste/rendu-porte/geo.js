// la géométrie commune au rendu des revers et à porte.js (unités : u)
export const EP=2.4,doux=x=>x*x*(3-2*x),rad=a=>a*Math.PI/180;
// la prise de vue à l'angle a : d'où l'œil part (s0, ox0), où il est quand il a fini de reculer (s, oxf), à l'angle loin
export function oeil(P,a){const d=doux(Math.min(1,a/(P.loin||140))),s0=P.s0||1,ox0=P.ox0??P.l/2,s=s0+(P.s-s0)*d;return{p:P.p/s,ox:ox0+(P.oxf-ox0)*d}}
// l'œil vu depuis le volet : es le long de lui depuis les gonds, h au-dessus du plan de son rebord intérieur
export function vu(P,a){const{p,ox}=oeil(P,a),c=Math.cos(rad(a)),n=Math.sin(rad(a));return{es:ox*c+(p+EP/2)*n,h:ox*n-(p+EP/2)*c-EP/2}}
