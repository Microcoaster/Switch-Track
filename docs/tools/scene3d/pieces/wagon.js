// Assemblage : un wagon = caisse + quatre sièges + châssis noir (bloc vissé, timon, crochet) + porte-roues arrière
// (+ pour le wagon de tête : chariot avant, qui porte le nez et reçoit l'axe à deux roulements du wagon).
// Repère : rails à z=0 (centres y=±9,5), +X avant. Pas entre wagons : 43 mm.
import {build as caisse} from './caisse.js';import {build as siege} from './siege.js';import {build as bogie} from './bogie.js';
import {build as nez} from './nez.js';import {build as chassis,avant,XR} from './chassis.js';
export const PAS=43;
const DZ=8.3;      // dessus du plancher : le dessous du plancher (z=6,3) passe juste au-dessus des roues porteuses (6,2)
const NZ=-3.0;     // le nez est porté par le chariot avant, un peu plus bas que le plancher
export function wagon(T,i,n,opt={}){const g=new T.Group();
  const c=caisse(T),b=new T.Box3().setFromObject(c),dz=DZ;c.position.z=dz;g.add(c);
  const mFil=new T.MeshStandardMaterial({color:'#26272B',metalness:0,roughness:.5});
  for(const x of [-11.5,6.5])for(const y of [-6.3,6.3]){const s=siege(T);const h=s.getObjectByName('harnais');if(h)h.parent.remove(h);
    // harnais simple : un axe à travers la tête, deux branches qui passent devant le buste, refermées en bas
    const AX=-2.5,AZ=13.05,cy=(r,l,px,pz)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,l,10),mFil);m.position.set(px,0,pz);return m};
    s.add(cy(.42,8.4,AX,AZ));
    for(const c of [-1,1]){const q=[[AX,c*3.8,AZ],[AX+3.6,c*3.7,AZ+.3],[AX+6.2,c*3.5,AZ-1.6],[AX+7,c*3.3,AZ-5.4],[AX+6.6,c*3,AZ-8.6],[AX+5.2,c*2.2,AZ-10]].map(v=>new T.Vector3(...v));
      s.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(q),28,.42,8,false),mFil))}
    s.add(cy(.42,4.6,AX+5.2,AZ-10));
    s.position.set(x,y,dz+.85);g.add(s)}                                          // posé SUR son socle (0,85)
  // roues comme sur les photos du dessous : un porte-roues sous l'arrière de chaque caisse, plus le chariot de tête sous le nez
  const XN=b.max.x+7.4;                                                           // sous l'arche de roue du nez
  {const bo=bogie(T);bo.position.x=XR;bo.name='bogie';g.add(bo)}
  // châssis noir : bloc à quatre vis, crochet en C à l'arrière, timon rigide vers le wagon de devant (une seule articulation)
  g.add(chassis(T,i==0?{tete:true,xn:XN}:{pas:PAS}));
  if(i==0){const ch=new T.Group();ch.name='chariotAvant';ch.position.x=XN;g.add(ch);
    ch.add(bogie(T));ch.add(avant(T,dz+NZ+1.3));
    const z=nez(T);z.position.set(b.max.x-XN+.5,0,dz+NZ);ch.add(z)}                 // 0,5 mm de jeu avec la caisse
  return g}
export function build(T){const g=new T.Group();for(let i=0;i<3;i++){const w=wagon(T,i,3);w.position.x=-PAS*i;g.add(w)}return g}
