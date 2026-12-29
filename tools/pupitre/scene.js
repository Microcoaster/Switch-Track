// Maquette 3D du Switch Track, pilotée en direct par l'état du module.
// Issue de la scène du film du dépôt (docs/schemas/cycle.webp).
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';import {wagon} from './parts/wagon.js';import {build as plaqueC,ANNEAU_X,DISQUE_X} from './parts/plaque_c.js';import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {FOV,CENTRE,Y0,ZR,DEC,XB,PENTE,COURBE,dev,cadrage,Table} from './geometrie.js';
const CACHE='1017-1STEP,=>011233'.split(',');
const cv=document.getElementById('scene');const R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.92;
const sc=new T.Scene();   // pas de fond : la page met le sien derrière la vue
sc.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.75;
const cam=new T.PerspectiveCamera(FOV,2,10,9000);window.sc=sc;window.T=T;cam.up.set(0,0,1);
window.cam=cam;window.cadre=(px,py,pz,tx,ty,tz)=>{cam.position.set(px,py,pz);cam.lookAt(tx,ty,tz)};
sc.add(new T.HemisphereLight('#ffffff','#e4e4e2',1.25));const sun=new T.DirectionalLight('#ffffff',1.9);sun.position.set(120,300,900);sun.target.position.set(200,390,0);sc.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-650,right:650,top:500,bottom:-500,near:10,far:1800});sun.shadow.bias=-0.0005;sun.shadow.normalBias=.6;sun.shadow.radius=9;sun.shadow.blurSamples=24;
const rim=new T.DirectionalLight('#ffffff',.6);rim.position.set(300,900,300);sc.add(rim);
// pour les photos : le rendu est accessible (plan de coupe), et une lumière d'appoint éteinte par défaut éclaire la carte sous la voie
window.R=R;window.T3=T;const ap=new T.DirectionalLight('#ffffff',0);ap.target.position.set(215,395,30);sc.add(ap,ap.target);window.appoint=(i,x,y,z)=>{ap.intensity=i;ap.position.set(x,y,z)};window.coupe=z=>{R.clippingPlanes=z?[new T.Plane(new T.Vector3(0,0,-1),z)]:[]};
const sol=new T.Mesh(new T.PlaneGeometry(6000,6000),new T.ShadowMaterial({opacity:.35}));sol.receiveShadow=true;sc.add(sol);
const gr=new T.GridHelper(6000,150,'#D2D1CC','#DAD9D4');gr.rotation.x=Math.PI/2;gr.position.z=.2;
const M=(c,m,r,e)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,...(e?{emissive:c,emissiveIntensity:e}:{})});
const mat={mobile:M('#F4F5F7',.15,.38,.06),fixe:M('#8E949E',.3,.45),struct:M('#3A404A',.35,.5),sombre:M('#20242B',.3,.6),alu:M('#CDD1D8',.8,.28),tige:M('#F5F5F7',.95,.15),passerelle:M('#69707B',.4,.5),vis:M('#8C929C',.7,.35),pcb:M('#1C5A37',.1,.6),rail:M('#E4E7EC',.5,.3),auge:new T.MeshStandardMaterial({color:'#5C636E',metalness:.3,roughness:.5,side:T.DoubleSide})};
const G=9.5, CARTE=[210,395,73];
// ── voie ajoutée au-delà du modèle : les vrais tronçons droits du modèle, mis bout à bout, sur des poteaux
const LTR=105, attente=[], pieds=[];
function voie(x0,y0,dx,dy,nb,dep=2){attente.push([x0,y0,dx,dy,nb]);const g=new T.Group();const ang=Math.atan2(dy,dx);
  for(let i=dep;i<nb;i+=2)pieds.push([x0+dx*LTR*i,y0+dy*LTR*i,ang,pieds.length]);
  return g}
// un module = des pièces du modèle regroupées par couleur ; on le recopie à plusieurs endroits
function module(noeuds,garde,ox,oy){const par=new Map(),b=new T.Box3();
  for(const nd of noeuds)nd.traverse(o=>{if(!o.isMesh)return;b.setFromObject(o);if(!garde(b,nd.name))return;const ge=o.geometry.clone();for(const k of Object.keys(ge.attributes))if(k!=='position'&&k!=='normal')ge.deleteAttribute(k);
    if(!ge.attributes.normal)ge.computeVertexNormals();ge.applyMatrix4(o.matrixWorld);ge.translate(-ox,-oy,0);const e=par.get(o.material)||[];e.push(ge.index?ge.toNonIndexed():ge);par.set(o.material,e)});
  return [...par].map(([m,l])=>({m,g:mergeGeometries(l,false)}))}
function recopie(mod,places){return;const o=new T.Object3D();for(const {m,g} of mod){const im=new T.InstancedMesh(g,m,places.length);im.castShadow=true;im.receiveShadow=true;
  const m4=new T.Matrix4(),a4=new T.Matrix4();places.forEach(([x,y,ang,z,p],j)=>{if(p===undefined){o.position.set(x,y,0);o.rotation.set(0,0,ang);o.updateMatrix();im.setMatrixAt(j,o.matrix)}else{m4.makeTranslation(x,y,z).multiply(a4.makeRotationZ(ang)).multiply(a4.makeRotationY(p)).multiply(a4.makeTranslation(0,0,-ZR));im.setMatrixAt(j,m4)}});sc.add(im)}}
const u=1/Math.hypot(1,PENTE);   // la courbe mobile et le bout de voie déviée sont dans geometrie.js
// ── spike du rollback : au bout de la voie directe, les tronçons de 105 mm montent en arc (rayon 420) puis filent tout droit
const XS=-113,RS=230,LARC=RS*Math.PI/2,NSP=5;
// point du spike à la distance d le long de la voie et à la hauteur h au-dessus de l'axe des rails : quart de cercle, puis vertical
const spk=(d,h)=>{if(d<=0)return[XS-d,ZR+h,0];if(d<LARC){const a=d/RS;return[XS-(RS-h)*Math.sin(a),ZR+RS-(RS-h)*Math.cos(a),a]}return[XS-(RS-h),ZR+RS+(d-LARC),Math.PI/2]};
const profil=x=>{const q=spk(Math.max(0,XS-x),0);return x>=XS?[x,ZR]:[q[0],q[1]]};
const dv=dev(46.5);sc.add(voie(97,Y0,-1,0,2),voie(305,Y0,1,0,10),voie(dv[0],dv[1],-u,-PENTE*u,11,3));
// ── le train
const pl=(pts)=>{const d=[0];for(let i=1;i<pts.length;i++)d.push(d[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{p:pts,d,L:d[d.length-1]}};
const PC=pl([dev(1100),dev(0),...COURBE.slice(1),[1300,Y0]]), PD=pl([[-900,Y0],[1300,Y0]]);
const at=(P,s)=>{s=Math.max(0,Math.min(P.L-.01,s));let i=1;while(P.d[i]<s)i++;const k=(s-P.d[i-1])/(P.d[i]-P.d[i-1]);return[P.p[i-1][0]+(P.p[i][0]-P.p[i-1][0])*k,P.p[i-1][1]+(P.p[i][1]-P.p[i-1][1])*k]};
const sX=(P,x)=>{let lo=0,hi=P.L;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(at(P,m)[0]<x)lo=m;else hi=m}return lo};
const NW=3,LW=43,LT=(NW-1)*LW,train=new T.Group();sc.add(train);const wag=[];
for(let i=0;i<NW;i++){const g=wagon(T,i,NW);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});train.add(g);wag.push(g)}
// chaque wagon est posé sur ses deux points d'appui réels : son essieu (13,5 mm derrière son origine) et l'essieu de devant (43 mm plus loin) ; l'essieu lui-même suit la tangente du rail
const XE=-13.5,pt=(P,s)=>{const a=at(P,s);if(P===PD){const p=profil(a[0]);return[p[0],Y0,p[1]]}return[a[0],a[1],ZR]};
function pose(P,s){let vu=false;for(let i=0;i<NW;i++){const so=s-i*LW,R=pt(P,so+XE),F=pt(P,so+XE+(i?LW:40.8)),g=wag[i],dx=F[0]-R[0],dy=F[1]-R[1],dz=F[2]-R[2],L=Math.hypot(dx,dy,dz);
    g.position.set(R[0]-XE*dx/L,R[1]-XE*dy/L,R[2]-XE*dz/L);const a1=pt(P,so+XE-3),a2=pt(P,so+XE+3),bo=g.getObjectByName('bogie');
    if(P===PD){const th=Math.atan2(-dz,dx);g.rotation.set(0,th,0);if(bo)bo.rotation.set(0,Math.atan2(a1[2]-a2[2],a2[0]-a1[0])-th,0)}
    else{const th=Math.atan2(dy,dx);g.rotation.set(0,0,th);if(bo)bo.rotation.set(0,0,Math.atan2(a2[1]-a1[1],a2[0]-a1[0])-th)}
    const x=at(P,so)[0];g.visible=x>-700&&x<1150;vu=vu||g.visible}return vu}
// ── détecteur : un boîtier au bord de la voie, côté lancement
const DX=267;const det=new T.Mesh(new T.BoxGeometry(9,5,2.6),M('#1b1b1d',.2,.55));det.position.set(DX,Y0,94.6);det.castShadow=true;sc.add(det);
const mLed=new T.MeshStandardMaterial({color:'#2c3038',emissive:'#f3efe8',emissiveIntensity:0});const led=new T.Mesh(new T.SphereGeometry(1.5,16,12),mLed);led.position.set(DX,Y0-15.5,ZR-.4);led.visible=false;sc.add(led);
const lum=new T.PointLight('#f3efe8',0,90,1.6);lum.position.set(DX,Y0-20,ZR+10);sc.add(lum);
const ss=u=>u*u*(3-2*u),acc=u=>u*u,lam=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
const RB=450;window.DUR=16;let mobiles=[],tigeM=null;
// ── LED de la carte : POWER blanche, CHARGE, WIFI verte, TRAIN blanche, ERR rouge, LEFT verte, RIGHT jaune
const LEDS=[['POWER','#ffffff'],['CHARGE','#ff3b30'],['WIFI','#35e06f'],['TRAIN','#ffffff'],['ERR','#ff3b30'],['LEFT','#35e06f'],['RIGHT','#ffd21f']],leds={};
const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.75)');g.addColorStop(.45,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
function poseLeds(carte){LEDS.forEach(([n,c],i)=>{const m=new T.MeshStandardMaterial({color:'#e9e9e4',emissive:c,emissiveIntensity:0,roughness:.4});const b=new T.Mesh(new T.BoxGeometry(1.5,.8,.55),m);b.position.set(26.9+4.165*i,4.62,1.05);
  const s=new T.Sprite(new T.SpriteMaterial({map:halo,color:c,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));s.scale.set(9,9,1);s.position.set(26.9+4.165*i,4.62,1.9);carte.add(b,s);leds[n]={m,s}})}
function allume(n,on){const l=leds[n];if(!l)return;l.m.emissiveIntensity=on?6:0;l.s.material.opacity=on?.95:0}

// colonnes du spike : deux tubes en A sous chaque raccord, pied rond au sol, collier sous la poutre
function colonnes(){const mN=new T.MeshStandardMaterial({color:'#252528',metalness:0,roughness:.78}),mV=new T.MeshStandardMaterial({color:'#8d9096',metalness:.6,roughness:.4});
  const V=(x,y,z)=>new T.Vector3(x,y,z),RT=4,X=V(1,0,0),Yv=V(0,1,0),Z=V(0,0,1);
  const cyl=(a,b,r,m=mN,n=28)=>{const d=new T.Vector3().subVectors(b,a),me=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),n),m);me.position.copy(a).addScaledVector(d,.5);me.quaternion.setFromUnitVectors(Yv,d.clone().normalize());me.castShadow=true;me.receiveShadow=true;sc.add(me)};
  // poutre du kit : les tubes n'existent qu'en 23, 37, 59, 96 et 155 mm ; une grande longueur est faite de tubes mis bout à bout par des Joint-C (deux embouts et une collerette)
  const LG=[96,59,37,23,155],JC=2.4,comb=(()=>{const R=[];const f=(i,s,l)=>{if(l.length)R.push([s+JC*(l.length-1),l.slice()]);if(l.length<6)for(let j=i;j<5;j++){l.push(LG[j]);f(j,s+LG[j],l);l.pop()}};f(0,0,[]);return R})();
  window.kk=[];window.jj=[];window.cc=[];
  // choisit l'assemblage de tubes standard le plus proche de la longueur voulue (tubes de 96 mm au plus pour les grandes longueurs, 155 seulement si demandé)
  const poutre=(a,b,sym=false,max=96)=>{const d=new T.Vector3().subVectors(b,a),Lt=d.length(),u=d.clone().normalize(),at=s=>a.clone().addScaledVector(u,s);
    let best=null;for(const [s,l] of comb){if(l.some(x=>x>max))continue;const e=Math.abs(s-Lt)+l.length*1.5;if(!best||e<best[0])best=[e,s,l]}
    let seg=best[2].slice().sort((x,y)=>y-x);if(sym&&seg.length>2){const r=[];seg.forEach((s,i)=>i%2?r.unshift(s):r.push(s));seg=r}const k=Lt/best[1];window.kk.push([Math.round(Lt),seg.join('+'),+k.toFixed(3)]);(window.pp=window.pp||[]).push([a.clone(),b.clone()]);let p=0;
    seg.forEach((s,i)=>{cyl(at(p),at(p+s*k),RT);p+=s*k;if(i<seg.length-1){cyl(at(p-1.6),at(p+JC*k+1.6),RT+.7);cyl(at(p),at(p+JC*k),RT+2.1,mN,36);window.jj.push(at(p+JC*k/2));p+=JC*k}})};
  // deux têtes rondes de Joint-A / Joint-B accolées sur un boulon M3 d'axe ax : chacune a le diamètre du tube et la moitié de sa largeur
  const oeils=(p,ax,n=2)=>{for(let i=0;i<n;i++){const o=(i-(n-1)/2)*4.05;cyl(p.clone().addScaledVector(ax,o-1.95),p.clone().addScaledVector(ax,o+1.95),RT,mN,32)}
    const h=n*2.02;cyl(p.clone().addScaledVector(ax,-h-1),p.clone().addScaledVector(ax,-h),1.7,mV,6);cyl(p.clone().addScaledVector(ax,h),p.clone().addScaledVector(ax,h+1),1.7,mV,6)};
  // bague d'un Joint-B ou d'un Joint-E glissée sur un tube
  const collier=(p,d)=>{const u=d.clone().normalize();window.cc.push(p.clone());cyl(p.clone().addScaledVector(u,-4),p.clone().addScaledVector(u,4),RT+1.4,mN,32)};
  // Joint-B + Joint-A : bague sur le tube porteur (centre c, axe d), patte à tête ronde tournée vers le tube qui arrive, tête du Joint-A accolée, un boulon.
  // Renvoie le centre du boulon, d'où part le tube.
  const articul=(c,d,vers)=>{const u=d.clone().normalize(),b0=vers.clone().sub(c),r=b0.addScaledVector(u,-b0.dot(u)).normalize(),ax=new T.Vector3().crossVectors(u,r).normalize(),P=c.clone().addScaledVector(r,2*RT+2),b=vers.clone().sub(P).normalize();
    collier(c,u);cyl(c.clone().addScaledVector(r,RT).addScaledVector(ax,2.02),P.clone().addScaledVector(ax,2.02),2.5);
    cyl(P.clone().addScaledVector(b,RT+1.4),P.clone().addScaledVector(b,RT+3),RT+.7);oeils(P,ax,2);return P};
  // Joint-E : bague avec un départ de tube sur le côté, de c vers p
  const jointE=(c,d,p)=>{const r=p.clone().sub(c).normalize();collier(c,d);cyl(c.clone().addScaledVector(r,RT),c.clone().addScaledVector(r,RT+3.4),RT+.7);cyl(c.clone().addScaledVector(r,RT),p,RT-.5)};
  // embase dans une douille de la chaîne : collerette, six ergots, fût
  const embase=x=>{const c=(r1,r2,h,z)=>{const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,36),mN);m.rotation.x=Math.PI/2;m.position.set(x,Y0,z);m.castShadow=true;m.receiveShadow=true;sc.add(m)};c(11.5,12.5,4,9);c(7.2,8.6,9,15);
    for(let k=0;k<6;k++){const e=new T.Mesh(new T.CylinderGeometry(1.5,1.5,5,12),mN);e.rotation.x=Math.PI/2;e.position.set(x+9.2*Math.cos(k*Math.PI/3),Y0+9.2*Math.sin(k*Math.PI/3),11.5);sc.add(e)}return new T.Vector3(x,Y0,12)};
  // pied latéral comme sur le lift : disque à ergots posé au sol, relié à la chaîne par une barrette, chape où se boulonne l'œil de la jambe
  const piedLat=(x,c,w)=>{const y=Y0+c*w;cyl(V(x,y,0),V(x,y,5),13.8,mN,40);
    for(let k=0;k<6;k++)cyl(V(x+9.6*Math.cos(k*Math.PI/3),y+9.6*Math.sin(k*Math.PI/3),4),V(x+9.6*Math.cos(k*Math.PI/3),y+9.6*Math.sin(k*Math.PI/3),8),1.6,mN,12);
    const b=new T.Mesh(new T.BoxGeometry(7,w-22,3.4),mN);b.position.set(x,Y0+c*(w/2+2),2.2);b.castShadow=true;b.receiveShadow=true;sc.add(b);
    cyl(V(x,y,5),V(x,y,10),5.8,mN,28);const p=V(x,y,14.5);oeils(p,X,2);return p};
  // chevalet en A en travers de la voie : deux jambes depuis les pieds latéraux jusqu'à leur tête, et des traverses tenues par des colliers
  // longueur standard la plus proche (assemblage de tubes de 96 mm au plus)
  const std=L=>{let b=null;for(const [s,l] of comb){if(l.some(x=>x>96))continue;const e=Math.abs(s-L)+l.length*1.5;if(!b||e<b[0])b=[e,s]}return b[1]};
  // eg (facultatif) : c => [centre de la bague, axe du tube porteur]. Les deux jambes reçoivent alors exactement le même assemblage de tubes,
  // et chaque pied s'écarte de ce qu'il faut pour que sa jambe tombe juste : les bagues des deux jambes sont à la même hauteur.
  const chevalet=(x,tete,w,niv,eg)=>{const W={[-1]:w,1:w};
    if(eg){const lg=(c,ww)=>{const [cc,d]=eg(c),u=d.clone().normalize(),p=V(x,Y0+c*ww,14.5),b0=p.clone().sub(cc),r=b0.addScaledVector(u,-b0.dot(u)).normalize();return p.distanceTo(cc.clone().addScaledVector(r,2*RT+2))};
      const S=std((lg(-1,w)+lg(1,w))/2);for(const c of [-1,1])for(let i=0;i<12;i++)W[c]+=(S-lg(c,W[c]))*1.05}
    const J=[-1,1].map(c=>{const p=piedLat(x,c,W[c]),t=tete(c,p);poutre(p,t);return[p,t]});
    for(const f of niv){const zc=14.5+f*((J[0][1].z+J[1][1].z)/2-14.5),[a,b]=J.map(([p,t])=>p.clone().lerp(t,(zc-p.z)/(t.z-p.z)));poutre(articul(a,J[0][1].clone().sub(J[0][0]),b),articul(b,J[1][1].clone().sub(J[1][0]),a),true,155)}};
  // traverse porteuse ronde du kit, posée perpendiculairement à la voie à la distance d : socle cannelé, collerette à ergots, œil du câble central, fourche
  const gP=(()=>{const P=[],vz=(r1,r2,h,z,n=36)=>new T.CylinderGeometry(r1,r2,h,n).rotateX(Math.PI/2).translate(0,0,z);
    P.push(vz(4.6,4.6,7,-22.8,28),vz(7.6,5.6,6.6,-17,40),vz(8.8,8.8,1.6,-12.9,44),new T.BoxGeometry(5.2,7,3.4).translate(0,0,-10.7),new T.CylinderGeometry(4,4,5.2,32).rotateZ(Math.PI/2).translate(0,0,-5.9));
    for(let k=0;k<14;k++)P.push(new T.BoxGeometry(1.1,1.5,6.4).rotateY(.29).translate(6.9,0,-17).rotateZ(k*Math.PI/7));
    for(let k=0;k<10;k++){const a=k*Math.PI/5+.3;P.push(new T.CylinderGeometry(.85,.85,1.2,10).rotateX(Math.PI/2).translate(7.3*Math.cos(a),7.3*Math.sin(a),-11.6))}
    for(const c of [-1,1]){P.push(new T.BoxGeometry(5.2,7.6,2.2).rotateX(c*Math.atan2(3.4,6)).translate(0,c*4.9,-3.1));P.push(new T.BoxGeometry(5.2,1.9,3).translate(0,c*7.35,-1.1))}
    return mergeGeometries(P.map(g=>g.toNonIndexed()),false)})();
  const porteuse=d=>{const q=spk(d,-.3),a=q[2],tt=V(-Math.cos(a),0,Math.sin(a)),n=V(Math.sin(a),0,Math.cos(a)),b=new T.Vector3().crossVectors(n,tt),me=new T.Mesh(gP,mN);me.applyMatrix4(new T.Matrix4().makeBasis(tt,b,n).setPosition(q[0],Y0,q[1]));me.castShadow=true;me.receiveShadow=true;sc.add(me)};
  // sous l'arrondi : un poteau dans la douille, le support rond emboîté dessus, et un chevalet latéral boulonné sur un collier à deux œils
  for(const x of [-232.5,-302.5]){const a=Math.asin((XS-x)/(RS+26.3)),q=spk(a*RS,-26.3),h=V(q[0],Y0,q[1]),pd=embase(x),u=h.clone().sub(pd).normalize(),hc=h.clone().addScaledVector(u,-13);
    porteuse(a*RS);poutre(h,pd);const bg=c=>hc.clone().addScaledVector(u,c>0?0:-9.5);chevalet(x,(c,p)=>articul(bg(c),u,p),42+h.z*.3,[],c=>[bg(c),u])}
  // partie verticale : un chevalet monté comme le cadre du lift (planches 9 à 11) : deux jambes depuis les pieds latéraux, en tubes de 155 mm raccordés par des Joint-C,
  // une petite barre en haut entre les deux jambes, des traverses à colliers, et au milieu des traverses un départ de tube vers la voie qui porte le support rond
  {const xm=XS-RS-24-9,zt=ZR+RS+NSP*105-LARC-46,xv=XS-RS-24,e=11.5,Lj=4*96+59+4*JC,w=e+Math.sqrt(Lj*Lj-(zt-14.5)*(zt-14.5)),fL=L=>(w-(L+4*RT+4)/2)/(w-e),zB=14.5+(zt-14.5)*fL(59);
   const T2=[-1,1].map(c=>V(xm,Y0+c*e,zt));chevalet(xm,c=>{const p=T2[(c+1)/2];oeils(p,X,2);return p},w,[fL(155),fL(59)]);
   poutre(T2[0],T2[1]);
   for(const z of [zB,zt]){jointE(V(xm,Y0,z),Yv,V(xv,Y0,z));porteuse(LARC+z-ZR-RS)}
   // jambe de force vers l'arrière : de la chaîne au milieu de la traverse basse
   {const z=14.5+(zt-14.5)*fL(155),pe=embase(-442.5);poutre(pe,articul(V(xm,Y0,z),Yv,pe))}}}

// ───────────── la scène en direct ─────────────
// Le module seul, vu de dessus. La table suit la position que le module publie,
// les LED de la carte recopient les siennes, le détecteur s'allume au passage.
train.visible=false;
let sale=true;const salir=()=>{sale=true};
const cadreEl=cv.parentElement;
// la caméra ne dépend que de la taille du cadre
const vise=(w,h,ratio)=>{R.setPixelRatio(ratio);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();cam.up.set(0,1,0);cam.position.set(CENTRE[0],CENTRE[1],CENTRE[2]+cadrage(w,h).recul);cam.lookAt(...CENTRE)};
const taille=()=>{const w=cadreEl.clientWidth,h=cadreEl.clientHeight;if(!w||!h)return;vise(w,h,Math.min(devicePixelRatio||1,2));salir();if(window.pret)image(performance.now())};
new ResizeObserver(taille).observe(cadreEl);taille();
const calme=matchMedia('(prefers-reduced-motion: reduce)');
const E={enLigne:false,position:'unknown',target:null,moving:false,train:false,erreur:false,stopped:false};
const table=new Table();let flash=0;
const api={
  // l'état publié par le module : enLigne, position, moving, target, train, erreur, stopped
  etat(e){Object.assign(E,e);table.suit(E,calme.matches);salir()},
  // un autre module s'ouvre dans la même vue : sa table est posée d'emblée à sa place
  change(){table.k=null;table.a=null;table.versK=null;flash=0;salir()},
  passage(){flash=performance.now()+1600;salir()},
  // une image fixe de la vue, table à k (0 = LEFT, 1 = RIGHT), rendue au double puis réduite : sert à fabriquer images/
  photo(k,w=640,h=360,q=.82){vise(w*2,h*2,1);dessine(k,{POWER:1,WIFI:1,LEFT:k===0,RIGHT:k===1},false);
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,0,0,w,h);taille();return q?c.toDataURL('image/webp',q):c},
};
window.scene3d=api;
// Le modèle arrive en près de 20 000 petites pièces : dessinées une par une, la vue rame. Une fois tout en place, les pièces sont soudées
// par matière en deux blocs, ce qui ne bouge pas et la table mobile, et la table glisse d'un seul tenant.
let glisseur=null;const pas=new T.Vector3();
function fusionne(){
  for(const m of mobiles)m.o.position.y=m.y0;sc.updateMatrixWorld(true);
  const mob=new Set();for(const m of mobiles)m.o.traverse(o=>{if(o.isMesh)mob.add(o)});
  if(mobiles.length){const o=mobiles[0].o,a=new T.Vector3(),b=new T.Vector3();o.getWorldPosition(a);o.position.y=mobiles[0].y0+DEC/1000;o.updateMatrixWorld(true);o.getWorldPosition(b);o.position.y=mobiles[0].y0;o.updateMatrixWorld(true);pas.subVectors(b,a)}
  const vu=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true},dansTrain=o=>{for(let p=o;p;p=p.parent)if(p===train)return true;return false};
  const lots=new Map(),faits=[];
  sc.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o===sol||o===led||dansTrain(o))return;const m=o.material;if(Array.isArray(m)||m.transparent||m.isShadowMaterial||!o.geometry.attributes.position)return;
    if(!vu(o)){faits.push(o);return}
    const uv=!!(m.map&&o.geometry.attributes.uv),cle=m.uuid+(mob.has(o)?'|m':'|f')+(uv?'|uv':''),src=o.geometry,ge=new T.BufferGeometry();
    ge.setAttribute('position',src.attributes.position.clone());if(src.attributes.normal)ge.setAttribute('normal',src.attributes.normal.clone());if(uv)ge.setAttribute('uv',src.attributes.uv.clone());
    const n=src.attributes.position.count;let ix=src.index?Array.from(src.index.array):Array.from({length:n},(_,i)=>i);
    if(o.matrixWorld.determinant()<0)for(let i=0;i+2<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t}   // pièce en miroir : ses faces sont remises à l'endroit
    ge.setIndex(new T.BufferAttribute(new Uint32Array(ix),1));if(!ge.attributes.normal)ge.computeVertexNormals();ge.applyMatrix4(o.matrixWorld);
    const l=lots.get(cle)||{m,mobile:mob.has(o),g:[]};l.g.push(ge);lots.set(cle,l);faits.push(o)});
  glisseur=new T.Group();const fixe=new T.Group();sc.add(fixe,glisseur);
  for(const l of lots.values()){const g=mergeGeometries(l.g,false);if(!g)continue;for(const x of l.g)x.dispose();const me=new T.Mesh(g,l.m);me.castShadow=true;me.receiveShadow=true;(l.mobile?glisseur:fixe).add(me)}
  for(const o of faits){o.parent&&o.parent.remove(o);o.geometry.dispose()}
  window.nbBlocs=fixe.children.length+glisseur.children.length}
function dessine(k,lampes,vu){
  if(glisseur)glisseur.position.set(pas.x*k,pas.y*k,pas.z*k);else for(const m of mobiles)m.o.position.y=m.y0+k*DEC/1000;
  mLed.emissiveIntensity=vu?5:0;lum.intensity=vu?160:0;
  for(const [n] of LEDS)allume(n,!!lampes[n]);
  R.render(sc,cam)}
function image(now){
  const vu=E.enLigne&&(now<flash||E.train),clign=!calme.matches&&(E.moving||E.stopped);
  if(table.glisse||clign||flash&&now<flash+60)sale=true;
  if(!sale)return;sale=false;
  const L=E.enLigne,cli=!clign||Math.floor(now/300)%2===0,g=E.moving?E.target:E.position;
  dessine(table.valeur(now)??.5,{POWER:L,WIFI:L,ERR:L&&(E.erreur||(E.stopped&&cli)),TRAIN:L&&E.train,LEFT:L&&g==='left'&&(!E.moving||cli),RIGHT:L&&g==='right'&&(!E.moving||cli)},vu)}
function demarre(){const boucle=now=>{image(now);requestAnimationFrame(boucle)};requestAnimationFrame(boucle);salir();window.dispatchEvent(new Event('scene-prete'))}
new GLTFLoader().load(new URL('switch.glb',import.meta.url).href,gl=>{const root=gl.scene;root.scale.setScalar(1000);sc.add(root);root.updateMatrixWorld(true);const g=root.children[0];
  const vus=new Set();root.traverse(o=>{if(o.isMesh&&!vus.has(o.material)){vus.add(o.material);o.material.metalness=0;o.material.roughness=.78;o.material.envMapIntensity=.7;if(o.material.color.getHexString()==='1e1e1e')o.material.color.set('#252528');if(o.material.color.getHexString()==='8c8c8c')o.material.color.set('#d8dadd')}if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  const N=n=>g.children.find(c=>c.name===n),v=new T.Vector3();
  // tronçon droit de la table (au repos), recopié bout à bout
  const troncon=module([N('Switch-Trackstep')],b=>b.min.y>=384&&b.max.y<=411&&b.min.z>=90,201.5,Y0);
  const pose=l=>{const pl=[];for(const [x0,y0,dx,dy,nb] of l)for(let i=0;i<nb;i++)pl.push([x0+dx*LTR*(i+.5),y0+dy*LTR*(i+.5),Math.atan2(dy,dx)]);return pl};
  // ── voie MicroCoaster hors de l'aiguillage : câble central noir (spine), traverses clipsées tous les 14,2 mm, deux rails gris
  const support0mat=()=>new T.MeshStandardMaterial({color:'#252528',metalness:0,roughness:.78});
  {const mR=troncon.find(o=>o.m.color.getHexString()==='d8dadd').m,mB=support0mat(),ZC=101.5,ZSP=-5.9;
   const cx=(g)=>g,V=(a)=>new T.Vector3(a[0],a[1],a[2]);
   const tr=[new T.CylinderGeometry(3,3,2.4,28).rotateZ(Math.PI/2).translate(0,0,ZSP),new T.BoxGeometry(1.8,15.6,1.3).translate(0,0,-2.3)];
   for(const c of [-1,1]){tr.push(new T.BoxGeometry(1.8,7.2,1.5).rotateX(c*Math.atan2(3.2,6)).translate(0,c*4.5,ZSP+3.1));tr.push(new T.BoxGeometry(2.2,1.7,2.4).translate(0,c*7.35,-.9))}
   const gT=mergeGeometries(tr.map(g=>g.toNonIndexed()),false);
   const piste=(f,L)=>{return;const fr=s=>{const o=f(s),p=V(o.p),tt=V(o.t),n=V(o.n),b=new T.Vector3().crossVectors(n,tt);return{p,tt,n,b}};
     const tube=(dy,dz,r,m,ns)=>{class C extends T.Curve{getPoint(k,o=new T.Vector3()){const s=k*L,q=fr(s);o.copy(q.p).addScaledVector(q.b,dy).addScaledVector(q.n,dz);if(dy&&k===0)o.addScaledVector(q.tt,-1);return o}}
       const me=new T.Mesh(new T.TubeGeometry(new C(),Math.ceil(L/2.5),r,ns,false),m);me.castShadow=true;me.receiveShadow=true;sc.add(me)};
     tube(9.2,0,1.6,mR,16);tube(-9.2,0,1.6,mR,16);tube(0,ZSP,2,mB,16);
     {const q0=fr(0),q=fr(10.1),m4=new T.Matrix4().makeBasis(q.tt,q.b,q.n).setPosition(q.p),pb=[new T.CylinderGeometry(3.3,3.3,19,28).rotateZ(Math.PI/2).translate(-1.5,0,ZSP)];
      for(const c of [-1,1]){pb.push(new T.BoxGeometry(16,1.5,3.4).translate(0,c*7.35,-1.5));pb.push(new T.BoxGeometry(16,7.4,1.3).rotateX(c*Math.atan2(3.2,6)).translate(0,c*4.5,ZSP+3.1))}
      const me=new T.Mesh(mergeGeometries(pb.map(g=>g.toNonIndexed()),false),mB);me.applyMatrix4(m4);me.castShadow=true;me.receiveShadow=true;sc.add(me)}
     const n=Math.floor((L-6)/14.2)+1,im=new T.InstancedMesh(gT,mB,n),m4=new T.Matrix4();for(let j=0;j<n;j++){const q=fr(3+j*14.2);m4.makeBasis(q.tt,q.b,q.n).setPosition(q.p);im.setMatrixAt(j,m4)}im.castShadow=true;im.receiveShadow=true;sc.add(im)};
   // voie directe côté spike : 210 mm à plat depuis l'aiguillage, puis l'arrondi et la partie verticale
   piste(s=>{if(s<210)return{p:[97-s,Y0,ZC],t:[-1,0,0],n:[0,0,1]};const q=spk(s-210,ZC-ZR),a=q[2];return{p:[q[0],Y0,q[1]],t:[-Math.cos(a),0,Math.sin(a)],n:[Math.sin(a),0,Math.cos(a)]}},210+NSP*105);
   // butée en bout de spike : une platine qui ferme les deux rails et le câble central et arrête le train
   {const q=spk(NSP*105,ZC-ZR),g=mergeGeometries([new T.BoxGeometry(22.4,5,3).translate(0,0,1.5),new T.BoxGeometry(6,5,9).translate(-3.6,0,1.5),new T.CylinderGeometry(2.3,2.3,1.2,20).rotateX(Math.PI/2).translate(9.2,0,3.4),new T.CylinderGeometry(2.3,2.3,1.2,20).rotateX(Math.PI/2).translate(-9.2,0,3.4)].map(g=>g.toNonIndexed()),false);
    const me=new T.Mesh(g,mB);me.rotation.z=Math.PI/2;me.position.set(q[0],Y0,q[1]);me.castShadow=true}
   piste(s=>({p:[305+s,Y0,ZC],t:[1,0,0],n:[0,0,1]}),1050);
   piste(s=>({p:[dv[0]-u*s,dv[1]-PENTE*u*s,ZC],t:[-u,-PENTE*u,0],n:[0,0,1]}),1155)}
  // support de voie : la paire de pieds du bout droit du modèle, avec ses articulations, ses semelles et sa plaque au sol
  let sx=0,k=0;N('SLS_Jointsstep').traverse(o=>{if(o.isMesh){new T.Box3().setFromObject(o).getCenter(v);if(v.x>225){sx+=v.x;k++}}});sx/=k;
  const support=module([N('SLS_Supportsstep'),N('SLS_Jointsstep'),N('Ext'),],(b,nom)=>{b.getCenter(v);return v.x>225},sx,Y0);
  // chaîne de plaques au sol (Platform-A de la doc MicroCoaster) : un anneau, un corps à douille, un disque ; l'anneau coiffe le disque de la suivante
  let mPl;N('Base').traverse(o=>{if(o.isMesh&&!mPl&&o.material.color.getHexString()==='252528')mPl=o.material});
  const P=35,PAS=DISQUE_X-ANNEAU_X,AN=ANNEAU_X,DI=DISQUE_X,BD=DI-2*P;
  const plaque=(()=>{const src=plaqueC(T);src.updateMatrixWorld(true);const par=new Map();src.traverse(o=>{if(!o.isMesh)return;const ge=o.geometry.clone();for(const k of Object.keys(ge.attributes))if(k!=='position'&&k!=='normal')ge.deleteAttribute(k);if(!ge.attributes.normal)ge.computeVertexNormals();ge.applyMatrix4(o.matrixWorld);const e=par.get(o.material)||[];e.push(ge.index?ge.toNonIndexed():ge);par.set(o.material,e)});return [...par].map(([m,l])=>({m,g:mergeGeometries(l,false)}))})();
  const ch=[],sup=[];
  // à droite : l'anneau de la première plaque coiffe le disque de la base du switch (x = 316,5)
  for(let k=0;k<11;k++)ch.push([316.5-AN+PAS*k,Y0,0]);for(let m=0;m<10;m++)sup.push([316.5-AN+P*(2+4*m),Y0,0]);
  // à gauche : le disque de la première plaque entre dans l'anneau de la base (x = 82,5)
  for(let k=0;k<4;k++)ch.push([82.5-DI-PAS*k,Y0,0]);for(let m=0;m<1;m++)sup.push([82.5-BD-P*(4+6*m),Y0,Math.PI]);

  // voie déviée : même chose depuis le second anneau de la base, puis sous la voie
  {const R=[110,335],d=[-u,-PENTE*u],w=[R[0]-dv[0],R[1]-dv[1]],al=w[0]*d[0]+w[1]*d[1],ec=w[0]*-d[1]+w[1]*d[0],s0=al+Math.sqrt(Math.max(0,BD*BD-ec*ec)),pt=j=>[dv[0]+d[0]*(s0+P*j),dv[1]+d[1]*(s0+P*j)],an=Math.atan2(-d[1],-d[0]);
   window.ecart=ec;for(let k=0;k<11;k++){const q=pt(2+4*k);ch.push([q[0],q[1],an])}for(let m=0;m<7;m++){const q=pt(4+6*m);sup.push([q[0],q[1],Math.atan2(d[1],d[0])])}}
  recopie(plaque,ch);
  // tête de support : la traverse porteuse du kit (Track-B / Crosstie-C) : socle rond cannelé emmanché sur le support, collerette à ergots,
  // œil qui serre le câble central, fourche en Y jusqu'aux deux rails. Les jambes du support sont raccourcies de 14 mm pour lui laisser sa vraie hauteur.
  {const AB=14;for(const {g} of support){const p=g.attributes.position.array;for(let i=2;i<p.length;i+=3){const z=p[i];p[i]=z<20?z:z<79?20+(z-20)*(59-AB)/59:z-AB}g.attributes.position.needsUpdate=true}
   const mS=support[0].m,ZH=87.2-AB,P=[],cyY=(r,l,y,z,n=32)=>new T.CylinderGeometry(r,r,l,n).translate(0,y,z),vz=(r1,r2,h,z,n=36)=>new T.CylinderGeometry(r1,r2,h,n).rotateX(Math.PI/2).translate(0,0,z),bx=(a,b,c,y,z)=>new T.BoxGeometry(a,b,c).translate(0,y,z);
   P.push(cyY(4.2,20,0,ZH,24),cyY(6.4,6,0,ZH,40),vz(4.6,4.6,7,ZH+5.5,28),vz(7.6,5.6,6.6,ZH+11.3,40),vz(8.8,8.8,1.6,ZH+15.4,44),bx(5.2,7,3.4,0,ZH+17.6));
   for(let k=0;k<14;k++){const a=k*Math.PI/7;P.push(new T.BoxGeometry(1.1,1.5,6.4).rotateY(.29).translate(6.9,0,ZH+11.3).rotateZ(a))}
   for(let k=0;k<10;k++){const a=k*Math.PI/5+.3;P.push(new T.CylinderGeometry(.85,.85,1.2,10).rotateX(Math.PI/2).translate(7.3*Math.cos(a),7.3*Math.sin(a),ZH+16.7))}
   P.push(new T.CylinderGeometry(4,4,5.2,32).rotateZ(Math.PI/2).translate(0,0,95.6));
   for(const c of [-1,1]){P.push(new T.BoxGeometry(5.2,7.6,2.2).rotateX(c*Math.atan2(3.4,6)).translate(0,c*4.9,98.4));P.push(bx(5.2,1.9,3,c*7.35,100.4))}
   support.push({m:mS,g:mergeGeometries(P.map(g=>g.toNonIndexed()),false)})}
  {const mS=support[0].m,cy=(r,l,y,z,n=32)=>new T.CylinderGeometry(r,r,l,n).translate(0,y,z),bx=(a,b,c,y,z)=>new T.BoxGeometry(a,b,c).translate(0,y,z),ps=[cy(4.2,20,0,87.2,24),cy(6.4,6,0,87.2,40),bx(9,5.6,7,0,91),bx(22,12.4,2.2,0,94.9)];
   for(const c of [-1,1]){ps.push(bx(22,1.9,3.6,c*5.25,97.7));for(const x of [-7,7])ps.push(new T.CylinderGeometry(1.3,1.3,1.1,14).translate(x,c*6.6,97.9))}
   recopie([{m:mS,g:mergeGeometries(ps.map(g=>g.toNonIndexed()),false)}],[[124,Y0,0],[sx,Y0,0]])}
  window.infoSupport=[sx,support.length,sup.length,ch.length];window.dbg={sc,support,troncon,sup};recopie(support,sup);
  const boite=new T.Box3(new T.Vector3(147,317,70),new T.Vector3(256,410,120));
  for(const c of g.children){
    if(c.name==='Switch-Trackstep')mobiles.push({o:c,y0:c.position.y});   // la passerelle (Catwalk) est vissée sur les deux voies fixes, de part et d'autre de la table : elle ne bouge pas
    if(c.name==='M3_nutstep'||c.name==='M3x10_Screwstep')c.traverse(o=>{if(o.isMesh){new T.Box3().setFromObject(o).getCenter(v);if(boite.containsPoint(v))mobiles.push({o,y0:o.position.y})}});
    if(c.name==='LA-T8-6-30-3085-32STEP'){const r=c.children.find(q=>q.name.endsWith('_1'));if(r)mobiles.push({o:r,y0:r.position.y})}}
  // la carte Switch Track v1.0 (modèle de la visionneuse du dépôt) remplace l'ancienne électronique
  for(const n of ['XL4015_MODELO_PISTASstep','DRV8871_modulestp','esp32_Wroom_CP2102_USMmicrostep'])N(n).visible=false;
  // l'ancien support de piles du modèle, au-dessus de la carte : les accus sont maintenant sous la carte v1.0
  g.traverse(o=>{if(CACHE.includes(o.name))o.visible=false});
  {g.updateMatrixWorld(true);const zp=new T.Box3(new T.Vector3(171,366,47),new T.Vector3(250,428,72)),bb=new T.Box3();let nc=0;g.traverse(o=>{if(o.isMesh&&o.parent&&o.parent.name==='Lineare_Muster_01'){bb.setFromObject(o);if(zp.containsBox(bb)){o.visible=false;nc++}}});window.nCache=nc}
  Promise.all([fetch(new URL('carte.json',import.meta.url)).then(r=>r.json()),fetch(new URL('carte.bin',import.meta.url)).then(r=>r.arrayBuffer())]).then(([me,bin])=>{const carte=new T.Group();
    for(const q of me.g){if(q.n==='holes')continue;const p16=new Int16Array(bin,q.o[0],q.v*3),n8=new Int8Array(bin,q.o[1],q.v*4),pos=new Float32Array(q.v*3),nor=new Float32Array(q.v*3);
      for(let i=0;i<q.v*3;i++)pos[i]=(p16[i]+32768)*me.sc+me.off[i%3];for(let i=0;i<q.v;i++)for(let k=0;k<3;k++)nor[i*3+k]=n8[i*4+k]/127;
      const ge=new T.BufferGeometry();ge.setAttribute('position',new T.BufferAttribute(pos,3));ge.setAttribute('normal',new T.BufferAttribute(nor,3));ge.setIndex(new T.BufferAttribute(new Uint32Array(bin,q.o[2],q.i),1));
      const m=new T.MeshStandardMaterial({color:new T.Color().setRGB(q.c[0],q.c[1],q.c[2],T.SRGBColorSpace),metalness:q.k==2?.85:0,roughness:q.k==2?.32:(q.k==1?.45:.7),side:T.DoubleSide});
      const o=new T.Mesh(ge,m);o.castShadow=true;o.receiveShadow=true;carte.add(o)}
    // la carte est suspendue SOUS la table mobile, accrochée aux deux traverses du châssis : entre le vérin (à gauche) et les deux pieds de la voie commune (à droite),
    // les LED, l'interrupteur et le bouton vers l'avant, les borniers vers l'arrière. Rien dessous : les deux accus pendent à l'air libre.
    sc.traverse(o=>{if(o.name==='Lineare_Muster_04')o.visible=false});                                           // les restes de l'ancien support de piles, derrière la traverse
    const CX=179.3,CY=367.05,CZ=45.8;carte.position.set(CX,CY,CZ);sc.add(carte);window.carte=carte;poseLeds(carte);
    {const mP=new T.MeshStandardMaterial({color:'#17181a',roughness:.62}),mE=new T.MeshStandardMaterial({color:'#9a9da3',metalness:.8,roughness:.35});
      const wb=(x0,x1,y0,y1,z0,z1,m=mP)=>{const o=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),m);o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);o.castShadow=true;o.receiveShadow=true;sc.add(o);return o};
      const bx=(x0,x1,y0,y1,z0,z1)=>wb(CX+x0,CX+x1,CY+y0,CY+y1,z0,z1);                                          // en repère de la carte
      const vis=(x,y,z,r,h,axe)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,h,20),mE);if(axe==='z')o.rotation.x=Math.PI/2;o.position.set(x,y,z);o.castShadow=true;sc.add(o)};
      // le berceau : un vrai plateau imprimé. Un cadre sous les quatre bords de la carte, deux longerons dessous, un rebord qui la cale, quatre vis.
      bx(-2.5,91,-2.5,3,CZ-3,CZ);bx(-2.5,91,57,62.5,CZ-3,CZ);bx(-2.5,7,3,57,CZ-3,CZ);bx(85,91,3,57,CZ-3,CZ);
      bx(91,98.5,-.4,3,CZ-3,CZ);bx(91,98.5,57,61,CZ-3,CZ);bx(92.5,98.5,3,57,CZ-3,CZ);                             // le bout droit, rétréci : il passe entre les deux pieds sans les toucher
      bx(-2.5,91,-2.5,-.4,CZ,CZ+1.6);bx(-2.5,-.4,-.4,62.5,CZ,CZ+1.6);bx(-.4,24,60.4,62.5,CZ,CZ+1.6);              // rebords qui calent la carte, sans cacher les LED ni les borniers
      bx(7,22,26,32,CZ-3,CZ-.2);                                                                                  // une entretoise sous la partie sans accus
      for(const [x,y] of [[4,4],[96,4],[4,56],[96,56]])vis(CX+x,CY+y,CZ+2.4,2.6,1.6,'z');                       // les quatre vis de la carte
      // trois pattes de fixation : chacune monte du plateau, se pose à plat sous une traverse du châssis et s'y visse. Deux larges à gauche (avant et arrière),
      // une fine à l'avant droit, glissée entre l'interrupteur et le bouton. Rien devant les borniers, rien d'accroché aux pieds du kit.
      for(const [x0,x1,y0,y1,large] of [[184.5,198.5,362.2,364.4,1],[184.5,198.5,430.1,432.2,1],[241.9,244.7,362.0,364.4,0]]){const ym=(y0+y1)/2,dv=y0<400?-1:1,xm=(x0+x1)/2;
        wb(x0,x1,y0,y1,CZ-3,62.2);wb(large?x0:xm-4.5,large?x1:xm+4.5,ym-3.2,ym+3.2,62.2,63);                     // le montant et sa semelle sous la traverse
        if(large){for(const x of [x0,x1-2])wb(x,x+2,Math.min(y0,y0+dv*6),Math.max(y1,y1+dv*6),CZ-3,CZ+9);          // deux goussets, vers l'extérieur, raidissent le montant
          for(const x of [x0+3.5,x1-3.5])vis(x,ym,61.9,1.7,.9,'z')}
        else for(const x of [xm-3,xm+3])vis(x,ym,61.9,1.2,.9,'z')}
      const mF=new T.MeshStandardMaterial({color:'#c9ccd2',metalness:.9,roughness:.3});
      // un fil : au besoin un départ en courbe (Bézier), puis des tronçons droits reliés par des coudes de rayon net
      const fil=(pts,r,c,ray,dep)=>{const P=pts.map(p=>new T.Vector3(...p)),cp=new T.CurvePath();let d=P[0].clone();
        if(dep)cp.add(new T.CubicBezierCurve3(...dep.map(p=>new T.Vector3(...p)),d.clone()));
        for(let k=1;k<P.length-1;k++){const a=P[k-1],b=P[k],e=P[k+1],l1=b.distanceTo(a),l2=b.distanceTo(e),rr=Math.min(ray,l1*.45,l2*.45),p1=b.clone().lerp(a,rr/l1),p2=b.clone().lerp(e,rr/l2);
          cp.add(new T.LineCurve3(d,p1));cp.add(new T.QuadraticBezierCurve3(p1,b,p2));d=p2}
        cp.add(new T.LineCurve3(d,P[P.length-1]));const o=new T.Mesh(new T.TubeGeometry(cp,pts.length*40+(dep?80:0),r,14),new T.MeshStandardMaterial({color:c,roughness:.45}));o.castShadow=true;sc.add(o);(window.FILS=window.FILS||[]).push(cp.getSpacedPoints(160).map(v=>v.toArray()))};
      const YB=CY+57.5,ZW=CZ+3.3,TX=x=>CX+x;                                                                    // les trous des borniers, la hauteur des fils
      const embout=(x,r)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,1.7,14),mF);o.position.set(x,CY+60.1,ZW);sc.add(o)};
      // ── le vérin : ses deux fils sortent à la hauteur de la carte et longent son bord arrière sur une fine tablette, jusqu'au bornier ACTUATOR
      // deux fils souples : ils sortent du vérin, font une boucle douce derrière la carte et entrent dans le bornier. Pas de goulotte, pas d'angle droit.
      fil([[TX(83.1),CY+62,ZW],[TX(83.1),YB,ZW]],.75,'#b11919',2.4,[[161.05,447.9,47.5],[161.05,470,49.5],[TX(83.1),452,ZW-3.5]]);
      fil([[TX(87.5),CY+62,ZW],[TX(87.5),YB,ZW]],.75,'#18181a',2.4,[[159.55,447.9,47.5],[159.55,474,45.5],[TX(87.5),455,ZW-6]]);
      wb(158.3,162.3,447.7,450.4,46.2,48.8);embout(TX(83.1),1.0);embout(TX(87.5),1.0);
      // ── le détecteur de passage : logé au milieu du petit tronçon fixe de sortie, plaqué sous l'auge entre les deux rails.
      // Ses trois fils (S jaune, 3V rouge, G noir) sortent du flanc ARRIÈRE de l'auge, descendent tout de suite derrière la carte, sans la survoler, et entrent dans le bornier SENSOR 1.
      const q=new URLSearchParams(location.search),ys=+(q.get('ys')||Y0);
      {const mC=new T.MeshStandardMaterial({color:'#565b65',roughness:.5,metalness:.15}),bo=(a,b,c,x,y,z,m)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,c),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;sc.add(o)};
        bo(11,6.6,1.0,267,ys,100.0,mC);bo(4,4,.25,268.5,ys,100.55,new T.MeshStandardMaterial({color:'#15161a',roughness:.4}));                        // la face du capteur, affleurante au fond de l'auge, entre les deux rails
        for(const sx of [-4.2,4.2]){const o=new T.Mesh(new T.CylinderGeometry(.8,.8,.3,14),mF);o.rotation.x=Math.PI/2;o.position.set(267+sx,ys,100.6);sc.add(o)}
        }
      const ZD=96.5,XD=267.2;
      // les trois fils sortent du flanc arrière de l'auge et pendent en courbe jusqu'au bornier SENSOR 1, dans l'ordre : ils ne se croisent pas.
      for(const [d,lx,c] of [[-1.1,54.7,'#d9b21c'],[0,58.2,'#b11919'],[1.1,61.7,'#18181a']]){
        fil([[TX(lx),CY+62,ZW],[TX(lx),YB,ZW]],.5,c,2.2,[[XD+d,409.4,ZD],[XD+d,438+d,ZD-22],[TX(lx)+3,460-d,ZW-11]]);embout(TX(lx),.75)}
      wb(XD-1.9,XD+1.9,407.6,409.4,ZD-1.6,ZD+1.6);                                                              // la sortie de fils du capteur, au flanc arrière de l'auge
      {const bb=new T.Box3(),sz=new T.Vector3();sc.traverse(o=>{if(o.isMesh){bb.setFromObject(o);bb.getSize(sz);if(sz.length()<25&&bb.min.x>100&&bb.max.x<300&&bb.min.y>466&&bb.min.z>20&&bb.max.z<120)o.visible=false}})}   // une petite pièce du modèle flottait seule, hors du bloc
      sc.traverse(o=>{if(o.isMesh){let p=o;while(p){if(p.name&&p.name.startsWith('Part5^LA')){o.visible=false;break}p=p.parent}}});   // le bout de nappe du modèle est remplacé par les deux vrais fils
      }
    window.nbMobiles=mobiles.length;window.mobiles=mobiles;fusionne();window.pret=true;demarre()}).catch(e=>{window.err=String(e);window.dispatchEvent(new Event('scene-erreur'))})},undefined,e=>{window.err=String(e);window.dispatchEvent(new Event('scene-erreur'))});
