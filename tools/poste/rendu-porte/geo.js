// la géométrie commune au rendu du revers et à porte.js (unités : u)
export const EP=2.4,doux=x=>x*x*(3-2*x),rad=a=>a*Math.PI/180;
export function oeil(P,a){const d=doux(Math.min(1,a/140)),s=1-(1-P.s)*d;return{p:P.p/s,ox:P.l/2+(P.oxf-P.l/2)*d}}
// l'œil vu depuis la porte : es le long de la porte depuis les gonds, h au-dessus du plan de son rebord intérieur
export function vu(P,a){const{p,ox}=oeil(P,a),c=Math.cos(rad(a)),n=Math.sin(rad(a));return{es:ox*c+(p+EP/2)*n,h:ox*n-(p+EP/2)*c-EP/2}}
