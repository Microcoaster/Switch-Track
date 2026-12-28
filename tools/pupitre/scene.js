// Maquette 3D du Switch Track, pilotée en direct par l'état du module.
// Issue de la scène du film du dépôt (docs/schemas/cycle.webp).
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';import {wagon} from './parts/wagon.js';import {build as plaqueC,ANNEAU_X,DISQUE_X} from './parts/plaque_c.js';import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const CACHE='1017-1STEP,=>011233'.split(',');
const cv=document.getElementById('scene');const R=new T.WebGLRenderer({canvas:cv,antialias:true});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.92;
const sc=new T.Scene();const BG=new T.Color('#F1F1F0');sc.background=BG;sc.fog=new T.Fog(BG,2200,4200);
sc.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.75;
const cam=new T.PerspectiveCamera(21,2,10,9000);window.sc=sc;window.T=T;cam.up.set(0,0,1);
window.cam=cam;window.cadre=(px,py,pz,tx,ty,tz)=>{cam.position.set(px,py,pz);cam.lookAt(tx,ty,tz)};
sc.add(new T.HemisphereLight('#ffffff','#e4e4e2',1.25));const sun=new T.DirectionalLight('#ffffff',1.9);sun.position.set(-150,-250,620);sun.target.position.set(200,390,0);sc.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-650,right:650,top:500,bottom:-500,near:10,far:1800});sun.shadow.bias=-0.0005;sun.shadow.normalBias=.6;sun.shadow.radius=9;sun.shadow.blurSamples=24;
const rim=new T.DirectionalLight('#ffffff',.6);rim.position.set(300,900,300);sc.add(rim);
// pour les photos : le rendu est accessible (plan de coupe), et une lumière d'appoint éteinte par défaut éclaire la carte sous la voie
window.R=R;window.T3=T;const ap=new T.DirectionalLight('#ffffff',0);ap.target.position.set(215,395,30);sc.add(ap,ap.target);window.appoint=(i,x,y,z)=>{ap.intensity=i;ap.position.set(x,y,z)};window.coupe=z=>{R.clippingPlanes=z?[new T.Plane(new T.Vector3(0,0,-1),z)]:[]};
const sol=new T.Mesh(new T.PlaneGeometry(6000,6000),new T.MeshStandardMaterial({color:'#F1F1F0',roughness:1,metalness:0,envMapIntensity:.1}));sol.receiveShadow=true;sc.add(sol);
const gr=new T.GridHelper(6000,150,'#D2D1CC','#DAD9D4');gr.rotation.x=Math.PI/2;gr.position.z=.2;
const M=(c,m,r,e)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,...(e?{emissive:c,emissiveIntensity:e}:{})});
const mat={mobile:M('#F4F5F7',.15,.38,.06),fixe:M('#8E949E',.3,.45),struct:M('#3A404A',.35,.5),sombre:M('#20242B',.3,.6),alu:M('#CDD1D8',.8,.28),tige:M('#F5F5F7',.95,.15),passerelle:M('#69707B',.4,.5),vis:M('#8C929C',.7,.35),pcb:M('#1C5A37',.1,.6),rail:M('#E4E7EC',.5,.3),auge:new T.MeshStandardMaterial({color:'#5C636E',metalness:.3,roughness:.5,side:T.DoubleSide})};
const Y0=397, ZR=101.8, G=9.5, DEC=30.1, CARTE=[210,395,73];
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
function recopie(mod,places){const o=new T.Object3D();for(const {m,g} of mod){const im=new T.InstancedMesh(g,m,places.length);im.castShadow=true;im.receiveShadow=true;
  const m4=new T.Matrix4(),a4=new T.Matrix4();places.forEach(([x,y,ang,z,p],j)=>{if(p===undefined){o.position.set(x,y,0);o.rotation.set(0,0,ang);o.updateMatrix();im.setMatrixAt(j,o.matrix)}else{m4.makeTranslation(x,y,z).multiply(a4.makeRotationZ(ang)).multiply(a4.makeRotationY(p)).multiply(a4.makeTranslation(0,0,-ZR));im.setMatrixAt(j,m4)}});sc.add(im)}}
// la courbe mobile (relevée sur le modèle), décalée dans l'axe
const COURBE=[[150,334.2],[160,340.6],[170,345.2],[180,350.3],[190,354.8],[200,358.5],[210,361.3],[220,363.6],[230,365.2],[240,366.4],[250,366.9],[254,366.9]].map(p=>[p[0],p[1]+DEC]);
// bout du tronçon courbe et bout de voie fixe en biais de la base, mesurés sur le modèle : pente 0,703, la base s'arrête à 46,5 mm
const XB=148.59;COURBE[0]=[XB,362.11];
const PENTE=.703, u=1/Math.hypot(1,PENTE);const dev=d=>[XB-d*u,COURBE[0][1]-d*PENTE*u];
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
const DX=292;const det=new T.Mesh(new T.BoxGeometry(9,5,2.6),M('#1b1b1d',.2,.55));det.position.set(DX,Y0,94.6);det.castShadow=true;sc.add(det);
const mLed=new T.MeshStandardMaterial({color:'#2c3038',emissive:'#2BE06A',emissiveIntensity:0});const led=new T.Mesh(new T.SphereGeometry(1.5,16,12),mLed);led.position.set(DX,Y0-15.5,ZR-.4);led.visible=false;sc.add(led);
const lum=new T.PointLight('#2BE06A',0,90,1.6);lum.position.set(DX,Y0-20,ZR+10);sc.add(lum);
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
// Tout ce qui bouge ici vient du module : la table suit sa position, le train
// passe quand le détecteur le voit, les LED de la carte recopient les siennes.
const CENTRE=new T.Vector3(226,366,92);
const ctl=new OrbitControls(cam,cv);ctl.target.copy(CENTRE);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.minDistance=300;ctl.maxDistance=3200;ctl.minPolarAngle=.02;ctl.maxPolarAngle=1.5;ctl.zoomSpeed=.7;ctl.rotateSpeed=.6;
let sale=true;const salir=()=>{sale=true};ctl.addEventListener('change',salir);
// vues : cible, distance, hauteur (0 = à la verticale), tour d'horizon
// vues : le point regardé, puis la place de la caméra
const VUES0={dessus:[[226,366,92],[226,345,1132]],module:[[215,368,60],[640,-400,450]],circuit:[[10,397,170],[820,-1750,760]],carte:[[236,352,45],[392,170,250]]};
const VUES={};for(const n in VUES0){const [c,p]=VUES0[n],s=new T.Spherical().setFromVector3(new T.Vector3(p[0]-c[0],p[1]-c[1],p[2]-c[2]).applyAxisAngle(new T.Vector3(1,0,0),-Math.PI/2));VUES[n]=[c,s.radius,s.phi,s.theta]}
const sph=new T.Spherical();let vueAnim=null;
const versVue=(v,d=700)=>{const [c,r,phi,th]=VUES[v]||VUES.dessus;sph.setFromVector3(cam.position.clone().sub(ctl.target).applyAxisAngle(new T.Vector3(1,0,0),-Math.PI/2));
  vueAnim={t0:performance.now(),d,c0:ctl.target.clone(),c1:new T.Vector3(...c),r0:sph.radius,r1:r,p0:sph.phi,p1:phi,h0:sph.theta,h1:th};{const a=vueAnim;a.h1=a.h0+Math.atan2(Math.sin(a.h1-a.h0),Math.cos(a.h1-a.h0))}salir()};
const poseCam=(c,r,phi,th)=>{ctl.target.copy(c);cam.position.setFromSphericalCoords(r,phi,th).applyAxisAngle(new T.Vector3(1,0,0),Math.PI/2).add(c);cam.lookAt(c)};
poseCam(new T.Vector3(...VUES.dessus[0]),VUES.dessus[1],VUES.dessus[2],VUES.dessus[3]);
// taille : la scène remplit son cadre
const cadreEl=cv.parentElement;const taille=()=>{const w=cadreEl.clientWidth,h=cadreEl.clientHeight;if(!w||!h)return;R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();salir()};
new ResizeObserver(taille).observe(cadreEl);taille();
// ── le second détecteur : le même boîtier, posé là où le réglage le dit
const det2=det.clone();det2.visible=false;sc.add(det2);const lum2=new T.PointLight('#2BE06A',0,90,1.6);sc.add(lum2);
const PLACES={direction:{P:'D',x:DX+118},'zone-left':{P:'D',x:118},'zone-right':{P:'C',d:26},release:{P:'D',x:500}};
let place2=null;const lieu2=()=>{if(!place2)return null;const q=PLACES[place2];if(q.P==='D')return[q.x,Y0,ZR];const p=dev(q.d);return[p[0],p[1],ZR]};
// ── l'état reçu du module
const E={enLigne:false,position:'unknown',cible:null,moving:false,train:false,erreur:false,arret:false};
let k=0,kAnim=null;   // 0 = voie directe (LEFT), 1 = voie déviée (RIGHT)
const kDe=p=>p==='right'?1:p==='left'?0:null;
// ── le train : on ne connaît que ses passages devant le détecteur. Un passage le fait changer de côté.
const XLOIN=1150,XSPIKE=-613;
const tr={P:PD,s:PD.L,cote:'loin',anim:null};
const repos=()=>{if(tr.cote==='loin'){tr.s=tr.P.L}else if(tr.P===PD){tr.s=sX(PD,XSPIKE)}else tr.s=0};
const lance=(vers,now)=>{  // vers : 'table' ou 'loin'
  if(tr.anim){tr.s=tr.anim.s1;tr.anim=null}
  if(vers==='table'){tr.P=k>.5?PC:PD;const s0=sX(tr.P,XLOIN-5),sd=sX(tr.P,DX+LT/2),s1=tr.P===PD?sX(PD,XSPIKE):0;
    tr.anim={t0:now,d:tr.P===PD?2600:2100,f:u=>{const a=.14;return u<a?s0+(sd-s0)*(u/a):sd+(s1-sd)*(tr.P===PD?1-(1-(u-a)/(1-a))**2:(u-a)/(1-a))},s1}}
  else{if(!(tr.P===PD&&tr.cote==='table'&&tr.s>1))tr.P=k>.5?PC:PD;const s0=tr.P===PD?sX(PD,XSPIKE):0,s1=tr.P.L;
    if(tr.cote!=='table')tr.s=s0;const de=tr.s;tr.anim={t0:now,d:tr.P===PD?2300:1900,f:u=>de+(s1-de)*(tr.P===PD?u*u:u),s1}}
  tr.cote=vers;salir()};
let flash1=0;
const api={
  etat(e){Object.assign(E,e);const c=kDe(E.moving?E.cible:E.position);if(c!==null&&c!==(kAnim?kAnim.k1:k)){kAnim={t0:performance.now(),d:1200,k0:k,k1:c}}salir()},
  passage(direction){const now=performance.now();flash1=now+700;const vers=direction==='forward'?'table':direction==='backward'?'loin':(tr.cote==='loin'?'table':'loin');
    if(vers===tr.cote){tr.cote=vers==='table'?'loin':'table';tr.anim=null;tr.P=k>.5?PC:PD;repos()}lance(vers,now)},
  trainAilleurs(){tr.anim=null;tr.cote=tr.cote==='loin'?'table':'loin';tr.P=k>.5?PC:PD;repos();salir()},
  detecteur2(p){place2=PLACES[p]?p:null;const l=lieu2();det2.visible=!!l;if(l){det2.position.set(l[0],l[1],94.6);det2.rotation.z=place2==='zone-right'?Math.atan2(PENTE,1):0;lum2.position.set(l[0],l[1]-18,ZR+10)}salir()},
  vue:versVue,
  etiquettes:null,   // fonction appelée à chaque image avec les points repérés à l'écran
  coteTrain:()=>tr.cote,
};
window.scene3d=api;
const v3=new T.Vector3();const ecran=(x,y,z)=>{v3.set(x,y,z).project(cam);return{x:(v3.x+1)/2*cv.clientWidth,y:(1-v3.y)/2*cv.clientHeight,vu:v3.z<1&&Math.abs(v3.x)<1.02&&Math.abs(v3.y)<1.02}};
const sur=(P,x)=>{if(tr.P!==P)return false;const sd=sX(P,x);return train.visible&&tr.s>=sd-22&&tr.s<=sd+LT+22};
function image(now){
  if(vueAnim){const u=Math.min(1,(now-vueAnim.t0)/vueAnim.d),e=ss(u),a=vueAnim;poseCam(a.c0.clone().lerp(a.c1,e),a.r0+(a.r1-a.r0)*e,a.p0+(a.p1-a.p0)*e,a.h0+(a.h1-a.h0)*e);if(u>=1)vueAnim=null;sale=true}
  else if(ctl.update())sale=true;
  if(kAnim){const u=Math.min(1,(now-kAnim.t0)/kAnim.d);k=kAnim.k0+(kAnim.k1-kAnim.k0)*ss(u);if(u>=1)kAnim=null;sale=true}
  if(tr.anim){const u=Math.min(1,(now-tr.anim.t0)/tr.anim.d);tr.s=tr.anim.f(u);if(u>=1){tr.s=tr.anim.s1;tr.anim=null}sale=true}
  const cli=Math.floor(now/160)%2===0;if(E.moving||E.arret||now<flash1+50)sale=true;
  if(!sale)return;sale=false;
  for(const m of mobiles)m.o.position.y=m.y0+k*DEC/1000;
  const hors=(tr.s>=tr.P.L-1||tr.s<=1);train.visible=!hors;if(!hors)pose(tr.P,tr.s);
  const on1=E.enLigne&&(now<flash1||sur(tr.P,DX));mLed.emissiveIntensity=on1?5:0;lum.intensity=on1?260:0;
  const l2=lieu2(),on2=!!l2&&E.enLigne&&(place2==='zone-right'?tr.P===PC&&sur(PC,l2[0]):tr.P===PD&&sur(PD,l2[0]));lum2.intensity=on2?260:0;
  const L=E.enLigne;allume('POWER',L);allume('WIFI',L);allume('CHARGE',false);allume('ERR',L&&(E.erreur||(E.arret&&cli)));allume('TRAIN',L&&E.train);
  const g=E.moving?E.cible:E.position;allume('LEFT',L&&g==='left'&&(!E.moving||cli));allume('RIGHT',L&&g==='right'&&(!E.moving||cli));
  R.render(sc,cam);
  if(api.etiquettes){const pts=[{nom:'det1',actif:on1,...ecran(DX,Y0,ZR+4)},{nom:'table',k,...ecran(201,Y0-22+k*DEC,ZR+4)}];if(l2)pts.push({nom:'det2',actif:on2,...ecran(l2[0],l2[1],ZR+4)});api.etiquettes(pts)}
}
function demarre(){const boucle=now=>{image(now);requestAnimationFrame(boucle)};requestAnimationFrame(boucle);salir();window.dispatchEvent(new Event('scene-prete'))}

new GLTFLoader().load(new URL('switch.glb',import.meta.url).href,gl=>{const root=gl.scene;root.scale.setScalar(1000);sc.add(root);root.updateMatrixWorld(true);const g=root.children[0];
  const vus=new Set();root.traverse(o=>{if(o.isMesh&&!vus.has(o.material)){vus.add(o.material);o.material.metalness=0;o.material.roughness=.78;o.material.envMapIntensity=.7;if(o.material.color.getHexString()==='1e1e1e')o.material.color.set('#252528')}if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  const N=n=>g.children.find(c=>c.name===n),v=new T.Vector3();
  // tronçon droit de la table (au repos), recopié bout à bout
  const troncon=module([N('Switch-Trackstep')],b=>b.min.y>=384&&b.max.y<=411&&b.min.z>=90,201.5,Y0);
  const pose=l=>{const pl=[];for(const [x0,y0,dx,dy,nb] of l)for(let i=0;i<nb;i++)pl.push([x0+dx*LTR*(i+.5),y0+dy*LTR*(i+.5),Math.atan2(dy,dx)]);return pl};
  // ── voie MicroCoaster hors de l'aiguillage : câble central noir (spine), traverses clipsées tous les 14,2 mm, deux rails gris
  const support0mat=()=>new T.MeshStandardMaterial({color:'#252528',metalness:0,roughness:.78});
  {const mR=troncon.find(o=>o.m.color.getHexString()==='8c8c8c').m,mB=support0mat(),ZC=101.5,ZSP=-5.9;
   const cx=(g)=>g,V=(a)=>new T.Vector3(a[0],a[1],a[2]);
   const tr=[new T.CylinderGeometry(3,3,2.4,28).rotateZ(Math.PI/2).translate(0,0,ZSP),new T.BoxGeometry(1.8,15.6,1.3).translate(0,0,-2.3)];
   for(const c of [-1,1]){tr.push(new T.BoxGeometry(1.8,7.2,1.5).rotateX(c*Math.atan2(3.2,6)).translate(0,c*4.5,ZSP+3.1));tr.push(new T.BoxGeometry(2.2,1.7,2.4).translate(0,c*7.35,-.9))}
   const gT=mergeGeometries(tr.map(g=>g.toNonIndexed()),false);
   const piste=(f,L)=>{const fr=s=>{const o=f(s),p=V(o.p),tt=V(o.t),n=V(o.n),b=new T.Vector3().crossVectors(n,tt);return{p,tt,n,b}};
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
    const me=new T.Mesh(g,mB);me.rotation.z=Math.PI/2;me.position.set(q[0],Y0,q[1]);me.castShadow=true;sc.add(me)}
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
  colonnes();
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
    // la carte tient dans le logement libre de la base, sous la table : 60 mm en travers, 100 mm en long, les LED et les boutons tournés vers la sortie.
    // Elle est portée par quatre entretoises M3 vissées dans le fond de la base, les deux logements d'accus pendus dessous.
    const FP=window.FP||10;carte.rotation.z=Math.PI/2;carte.position.set(245,345,33.2);sc.add(carte);window.carte=carte;poseLeds(carte);
    {// le berceau imprimé de la carte : un cadre sous les quatre bords, quatre pieds vissés sur la plateforme du bloc, la carte vissée dessus par ses quatre trous.
      const mP=new T.MeshStandardMaterial({color:'#17181a',roughness:.62}),mE=new T.MeshStandardMaterial({color:'#9a9da3',metalness:.8,roughness:.35});
      const bx=(x0,x1,y0,y1,z0,z1,m=mP)=>{const o=new T.Mesh(new T.BoxGeometry(y1-y0,x1-x0,z1-z0),m);o.position.set(245-(y0+y1)/2,345+(x0+x1)/2,(z0+z1)/2);o.castShadow=true;o.receiveShadow=true;sc.add(o);return o};
      const cy=(x,y,z,r,h,m=mE)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,h,20),m);o.rotation.x=Math.PI/2;o.position.set(245-y,345+x,z);o.castShadow=true;sc.add(o)};
      bx(-2.5,102.5,-2.5,3,29.2,33.2);bx(-2.5,102.5,57,62.5,29.2,33.2);bx(-2.5,7,3,57,29.2,33.2);bx(93,102.5,3,57,29.2,33.2);
      bx(-2.5,102.5,-2.5,-.4,33.2,35.6);bx(8,50,60.4,62.5,33.2,35.6);                                  // rebords qui calent la carte
      for(const [x,y] of [[4,4],[96,4],[4,56],[96,56]])cy(x,y,35.6,2.6,1.6);                               // les quatre vis de la carte
      // quatre pieds qui enfourchent les deux barres de la plateforme du bloc (dessus à 7 mm), chacun serré par une vis
      for(const x of [40,65])for(const y of [.25,59.75]){bx(x-3,x+3,y-2.75,y+2.75,9.4,29.2);bx(x-7.5,x+7.5,y-3.5,y+3.5,7,9.6);bx(x-7.5,x-4.6,y-3.5,y+3.5,2.6,7);bx(x+4.6,x+7.5,y-3.5,y+3.5,2.6,7);cy(x-5.6,y,10,1.5,1);cy(x+5.6,y,10,1.5,1)}
      bx(40-3,65+3,-2.5,-.2,16,18.5);bx(40-3,65+3,60.2,62.5,16,18.5);                                     // une entretoise entre les deux pieds de chaque côté
      // les câbles : deux fils du vérin jusqu'au bornier ACTUATOR, le câble du détecteur jusqu'au bornier SENSOR 1, tenus par des clips le long de la structure
      // les câbles : des tronçons droits et des coudes nets, couchés dans une goulotte fixée au berceau
      const cab=(pts,r,c,ray=2.6)=>{const P=pts.map(p=>new T.Vector3(...p)),cp=new T.CurvePath();let d=P[0].clone();
        for(let k=1;k<P.length-1;k++){const a=P[k-1],b=P[k],e=P[k+1],l1=b.distanceTo(a),l2=b.distanceTo(e),rr=Math.min(ray,l1*.45,l2*.45),p1=b.clone().lerp(a,rr/l1),p2=b.clone().lerp(e,rr/l2);
          cp.add(new T.LineCurve3(d,p1));cp.add(new T.QuadraticBezierCurve3(p1,b,p2));d=p2}
        cp.add(new T.LineCurve3(d,P[P.length-1]));const o=new T.Mesh(new T.TubeGeometry(cp,pts.length*26,r,12),new T.MeshStandardMaterial({color:c,roughness:.5}));o.castShadow=true;sc.add(o)};
      const wb=(x0,x1,y0,y1,z0,z1)=>{const o=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),mP);o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);o.castShadow=true;o.receiveShadow=true;sc.add(o)};
      // ── le câblage, visible : les fils courent à plat sur une fine tablette le long du bord des borniers, tenus par de petits cavaliers, et tournent à angle net dans chaque bornier.
      const XA=177.6,XB=182.4,ZT=35.5,ZW=36.5;                                                                 // tablette : bords et dessus ; hauteur des fils
      const mF=new T.MeshStandardMaterial({color:'#c9ccd2',metalness:.9,roughness:.3});
      // un fil : au besoin un départ en courbe (Bézier), puis des tronçons droits reliés par des coudes de rayon net
      const fil=(pts,r,c,ray,dep)=>{const P=pts.map(p=>new T.Vector3(...p)),cp=new T.CurvePath();let d=P[0].clone();
        if(dep)cp.add(new T.CubicBezierCurve3(...dep.map(p=>new T.Vector3(...p)),d.clone()));
        for(let k=1;k<P.length-1;k++){const a=P[k-1],b=P[k],e=P[k+1],l1=b.distanceTo(a),l2=b.distanceTo(e),rr=Math.min(ray,l1*.45,l2*.45),p1=b.clone().lerp(a,rr/l1),p2=b.clone().lerp(e,rr/l2);
          cp.add(new T.LineCurve3(d,p1));cp.add(new T.QuadraticBezierCurve3(p1,b,p2));d=p2}
        cp.add(new T.LineCurve3(d,P[P.length-1]));const o=new T.Mesh(new T.TubeGeometry(cp,pts.length*40+(dep?80:0),r,14),new T.MeshStandardMaterial({color:c,roughness:.45}));o.castShadow=true;sc.add(o)};
      const lisse=(pts,r,c)=>{const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal'),pts.length*30,r,14),new T.MeshStandardMaterial({color:c,roughness:.45}));o.castShadow=true;sc.add(o)};
      const embout=(y,r)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,1.7,14),mF);o.rotation.z=Math.PI/2;o.position.set(184.9,y,ZW);sc.add(o)};
      const cavY=(y,x0,x1,h)=>{wb(x0-.6,x1+.6,y-.8,y+.8,ZW+h,ZW+h+.6);wb(x0-.6,x0,y-.8,y+.8,ZT,ZW+h);wb(x1,x1+.6,y-.8,y+.8,ZT,ZW+h)};   // cavalier en travers d'un fil qui file en y
      const cavX=(x,y0,y1,h)=>{wb(x-.8,x+.8,y0-.6,y1+.6,ZW+h,ZW+h+.6);wb(x-.8,x+.8,y0-.6,y0,ZT,ZW+h);wb(x-.8,x+.8,y1,y1+.6,ZT,ZW+h)};
      // la tablette : une lame de 0,7 mm le long du bord des borniers ; trois pattes la tiennent au berceau
      wb(XA,XB,366,455,ZT-.7,ZT);for(const y of [372,415,444])wb(XA,182.5,y-1.5,y+1.5,29.2,ZT-.7);
      // vérin : les deux fils partent du bout de fil d'origine, font une boucle franche jusqu'à la tablette, la suivent côte à côte, puis tournent chacun dans son trou du bornier ACTUATOR
      fil([[179.35,452,ZW],[179.35,428.1,ZW],[187.5,428.1,ZW]],.75,'#b11919',2.6,[[161.05,447.9,47.5],[161.05,469,47.5],[179.35,465.5,ZW]]);
      fil([[180.85,452,ZW],[180.85,432.5,ZW],[187.5,432.5,ZW]],.75,'#18181a',2.6,[[159.55,447.9,47.5],[159.55,472.5,47.5],[180.85,469,ZW]]);
      wb(158.3,162.3,447.7,450.4,46.2,48.8);      embout(432.5,1.0);embout(428.1,1.0);cavY(448,179.35-.75,180.85+.75,.75);cavY(438,179.35-.75,180.85+.75,.75);
      // détecteur de passage : logé au milieu du petit tronçon fixe de sortie, plaqué sous l'auge entre les deux rails.
      // Son câble file sous l'auge, descend en courbe douce juste après la table, passe sous la carte (là où il n'y a pas d'accu) et ressort devant SENSOR 1,
      // où la gaine s'arrête et trois fils se séparent (S jaune, 3V rouge, G noir). Il ne touche plus au pied du support.
      const q=new URLSearchParams(location.search),xs=+(q.get('xs')||271),ys=+(q.get('ys')||Y0),zs=+(q.get('zs')||91.6),XC=180.1,YC=368,ZU=28;
      {const mC=new T.MeshStandardMaterial({color:'#565b65',roughness:.5,metalness:.15}),bo=(a,b,c,x,y,z,m)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,c),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;sc.add(o)};
        bo(11,6.6,1.0,267,ys,100.0,mC);bo(4,4,.25,268.5,ys,100.55,new T.MeshStandardMaterial({color:'#15161a',roughness:.4}));                        // la face du capteur, affleurante au fond de l'auge, entre les deux rails
        for(const sx of [-4.2,4.2]){const o=new T.Mesh(new T.CylinderGeometry(.8,.8,.3,14),mF);o.rotation.x=Math.PI/2;o.position.set(267+sx,ys,100.6);sc.add(o)}
        }
      // les trois fils du détecteur (S jaune, 3V rouge, G noir), d'un seul tenant, sans jamais traverser le bloc des accus :
      // du bornier ils longent le bord, plongent au coin, passent sous la carte dans la bande libre côté antenne (y = 362, le bloc des accus commence à 366),
      // remontent le couloir entre le bloc des accus et le pied du berceau, sortent de sous la carte, montent droit le long d'une tige jusqu'à la voie, puis filent dessous jusqu'au capteur.
      const XT=264.5,YF=427.4,YU=362,XK=240.5,ZS=27.4;   // la tige est tout à droite, après le bouton SWITCH, au bord de la passerelle : elle ne cache ni les LED ni l'interrupteur
      wb(XT-1.2,XT+1.2,YF+.6,YF+3,25.8,108.5);                                                                       // la tige, du berceau jusqu'au bord de la passerelle
      wb(246.5,XT-1.2,YF+.6,YF+3,29.2,31.6);                                                                         // un seul bras droit, du berceau à la tige
      for(const z of [90,68,46])wb(XT-1.9,XT+1.9,YF-.8,YF+.6,z-.7,z+.7);                                             // trois brides sur la tige
      for(const [d,yt,c] of [[-1.1,399.7,'#d9b21c'],[0,403.2,'#b11919'],[1.1,406.7,'#18181a']])
        fil([[XT+d,404.6,90.5],[XT+d,404.6,98.6],[XT+d,YF,98.6],[XT+d,YF,ZS-d],[XK,YF,ZS-d],[XK,YU,ZS-d],[XC-d,YU,ZS-d],[XC-d,YU,ZW],[XC-d,yt,ZW],[187.5,yt,ZW]],.5,c,2.2);
      wb(XT-1.9,XT+1.9,403.3,405.9,88,91.6);                                                                         // la sortie de fils du capteur, sous la voie
      for(const [y,h] of [[415,102.5],[422,107.5]]){wb(XT-1.9,XT+1.9,y-.7,y+.7,97.5,98);wb(XT-1.9,XT-1.65,y-.7,y+.7,98,h);wb(XT+1.65,XT+1.9,y-.7,y+.7,98,h)}   // deux suspentes sous la passerelle
      for(const y of [400,420]){wb(XK-1.3,XK+1.3,y-.8,y+.8,ZS-2.2,ZS-1.7);wb(XK-1.3,XK-.7,y-.8,y+.8,ZS-1.7,31.6);wb(XK+.7,XK+1.3,y-.8,y+.8,ZS-1.7,31.6)}
      for(const x of [228,202]){wb(x-.8,x+.8,YU-1.3,YU+1.3,ZS-2.2,ZS-1.7);wb(x-.8,x+.8,YU-1.3,YU-.7,ZS-1.7,31.6);wb(x-.8,x+.8,YU+.7,YU+1.3,ZS-1.7,31.6)}   // deux étriers sous la carte
      {const y=377;wb(XK-1.3,XK+1.3,y-.8,y+.8,ZS-2.2,ZS-1.7);wb(XK-1.3,XK-.7,y-.8,y+.8,ZS-1.7,31.6);wb(XK+.7,XK+1.3,y-.8,y+.8,ZS-1.7,31.6)}                   // un étrier dans le couloir
      for(const y of [399.7,403.2,406.7])embout(y,.75);
      cavY(384,XC-1.6,XC+1.6,.5);
      {const bb=new T.Box3(),sz=new T.Vector3();sc.traverse(o=>{if(o.isMesh){bb.setFromObject(o);bb.getSize(sz);if(sz.length()<25&&bb.min.x>100&&bb.max.x<300&&bb.min.y>466&&bb.min.z>20&&bb.max.z<120)o.visible=false}})}   // une petite pièce du modèle flottait seule, hors du bloc
      sc.traverse(o=>{if(o.isMesh){let p=o;while(p){if(p.name&&p.name.startsWith('Part5^LA')){o.visible=false;break}p=p.parent}}});   // le bout de nappe du modèle est remplacé par les deux vrais fils
      }
    window.nbMobiles=mobiles.length;window.mobiles=mobiles;window.pret=true;demarre()}).catch(e=>{window.err=String(e);window.dispatchEvent(new Event('scene-erreur'))})},undefined,e=>{window.err=String(e);window.dispatchEvent(new Event('scene-erreur'))});
