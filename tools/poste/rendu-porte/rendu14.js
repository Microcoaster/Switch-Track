// Le revers de la porte, rendu en 3D : évalué dans une page du poste (carte d'import three), image par image.
async (F)=>{
const T=await import('three');const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js');const {RoundedBoxGeometry}=await import('three/addons/geometries/RoundedBoxGeometry.js');
const {W,H,kd}=F,EP=2.4,TOLE=.4;
const R=window.__R||(window.__R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}));R.setPixelRatio(1);R.setClearColor(0,0);
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.74;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const sc=new T.Scene();const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(new RoomEnvironment(),.03).texture;sc.environmentIntensity=.62;
const M=(c,r=.55,m=0,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o});
const mt={tole:M('#aab0b2',.5,.15),pli:M('#c3c8c9',.42,.25),joint:M('#0d0f10',.8),noir:M('#17191b',.5),gris:M('#4c5356',.55),acier:M('#cfd3d4',.28,.95),alu:M('#b7bdbf',.38,.75),laiton:M('#c9a24e',.35,.9),vert:M('#2a6b49',.55),rouge:M('#93302a',.55),blanc:M('#b4b8b6',.6),bleu:M('#33568c',.55),pcb:M('#1c5a3c',.5),collier:M('#1a1c1e',.5),gaine:M('#24282a',.48),thermo:M('#0f1112',.38),jaune:M('#a87c22',.55)};
const porte=new T.Group();sc.add(porte);const B=new T.Group();B.rotation.y=Math.PI;B.position.z=EP/2;porte.position.z=-EP/2;porte.add(B);   // B : x=-s, y=-haut, z=profondeur vers l'intérieur
const ajoute=(g,m,p=B)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const boite=(s,y,d,ls,ly,ld,m,r=.25)=>{const o=ajoute(new RoundedBoxGeometry(ls,ly,ld,3,Math.min(r,ls/2.1,ly/2.1,ld/2.1)),m);o.position.set(-s,-y,d+ld/2);return o};
const cyl=(s,y,d,r,h,m,seg=40,r2=r)=>{const g=new T.CylinderGeometry(r2,r,h,seg);g.rotateX(Math.PI/2);const o=ajoute(g,m);o.position.set(-s,-y,d+h/2);return o};
const rr=(x0,y0,x1,y1,r)=>{const f=new T.Shape();f.moveTo(x0+r,y0);f.lineTo(x1-r,y0);f.quadraticCurveTo(x1,y0,x1,y0+r);f.lineTo(x1,y1-r);f.quadraticCurveTo(x1,y1,x1-r,y1);f.lineTo(x0+r,y1);f.quadraticCurveTo(x0,y1,x0,y1-r);f.lineTo(x0,y0+r);f.quadraticCurveTo(x0,y0,x0+r,y0);return f};
const cadre=(e0,e1,r,d0,d1,m,bev=.12)=>{const f=rr(-W+e0,-H+e0,-e0,-e0,Math.max(.4,r-e0));if(e1){const t=rr(-W+e1,-H+e1,-e1,-e1,Math.max(.4,r-e1));f.holes.push(t)}const g=new T.ExtrudeGeometry(f,{depth:d1-d0-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:2,curveSegments:48});const o=ajoute(g,m);o.position.z=d0+bev;return o};
const RET=F.ret;cadre(0,0,3.4,0,TOLE,mt.tole);cadre(0,.35,3.4,0,EP,mt.pli,.08);cadre(0,RET,3.4,EP-.3,EP,mt.pli,.08);cadre(RET*.36,RET*.8,3.4,EP,EP+.5,mt.joint,.2);
const vis=(s,y,d,r=.55)=>{cyl(s,y,d,r,.35,mt.acier,20);const f=boite(s,y,d+.3,r*1.3,.16,.08,mt.noir,.02);f.rotation.z=(s*7+y)%3};
// raidisseurs de la tôle
const D0=TOLE;
// la fenêtre : cadre noir, tôle de fond nervurée, carte de l'afficheur
{const [,b,c]=F.fen,a=F.dosFen[0],e=F.dosFen[1];boite((a+c)/2,(b+e)/2,D0,c-a,e-b,1.5,mt.noir,.7);const eb=F.ecran[1]-.7;boite((a+c)/2,(b+eb)/2,D0+1.5,c-a-2.4,eb-b-2,.5,mt.alu,.3);
 const n=F.haut?5:7;for(let i=0;i<n;i++){const y=b+(eb-b)*(i+1.2)/(n+1.4);boite((a+c)/2,y,D0+2,(c-a)*.62,.75,.32,mt.alu,.3)}
 for(const s of [a+2.2,c-2.2])for(const y of [b+2,eb-2])vis(s,y,D0+2);
 const ye=(F.ecran[1]+F.ecran[3])/2;boite((a+c)/2,ye,D0+1.5,(c-a)*.8,3.9,.35,mt.pcb,.12);for(let i=0;i<6;i++)boite(a+(c-a)*(.2+i*.1),ye-.3,D0+1.85,2.4,1.5,.5,mt.noir,.08);for(const s of [a+(c-a)*.13,a+(c-a)*.87])vis(s,ye,D0+1.85,.45);boite(a+(c-a)*.8,ye,D0+1.85,4,1.7,1,mt.blanc,.1)}
// ── fils
const COUL=['#b3261e','#1c1e20','#2c5fb0','#c9971a','#2b8a4b','#c65f17','#dcdcd6','#6b4226','#7a3f8f'];const mf=COUL.map(c=>M(c,.45));
const pt=(s,y,d)=>new T.Vector3(-s,-y,d);const fil=(pts,i,r=.2,p=B,seg=90)=>{const c=new T.CatmullRomCurve3(pts,false,'centripetal');return ajoute(new T.TubeGeometry(c,seg,r,9),typeof i==='number'?mf[i%mf.length]:i,p)};

// ── les commandes : écrou, corps, embase, blocs de contact et leurs bornes
const contact=(s,y,blocs,ec=1)=>{const k=kd,d=D0;cyl(s,y,d,4.5*ec,.9*k+.1,mt.gris,56);cyl(s,y,d,3.3*ec,2.5*k,mt.noir);const h=6.6*ec;boite(s,y,d+2.2*k,h,h,1.2*k,mt.gris,.4);
 const lb=2.05*ec,n=blocs.length,sorties=[];blocs.forEach((m,i)=>{const x=s+(i-(n-1)/2)*(lb+.18);boite(x,y,d+3.4*k,lb,h*.98,3.5*k,mt[m],.22);boite(x,y,d+6.9*k,lb*.66,h*.4,.12,mt.blanc,.05);
  for(const c of [-1,1]){boite(x,y+c*h*.37,d+6.9*k,lb*.72,h*.17,.1,mt.noir,.04);cyl(x,y+c*h*.37,d+6.95*k,lb*.27,.16,mt.laiton,18);sorties.push({x,y:y+c*h*.5,d:d+5*k,c,i,m,s,ec})}});return sorties};
const S={};S.left=contact(F.left[0],F.left[1],['blanc','vert']);S.right=contact(F.right[0],F.right[1],['blanc','jaune']);S.mode=contact(F.mode[0],F.mode[1],['vert','vert']);S.libre=contact(F.libre[0],F.libre[1],['blanc','bleu']);S.stop=contact(F.stop[0],F.stop[1],['vert','rouge','rouge'],1.22);
// la platine rayée, tenue par quatre écrous
for(const a of [-1,1])for(const b of [-1,1])cyl(F.stop[0]+a*(F.haut?13:15.6),F.stop[1]+b*4,D0,.75,.6,mt.acier,6);
for(const s of [F.plaque[0]+1.6,F.plaque[2]-1.6])for(const y of [F.plaque[1]+1.6,F.plaque[3]-1.6])cyl(s,y,D0,.7,.6,mt.acier,6);
// ── le câblage : un fil par borne, d'un seul tenant jusqu'à la gaine. Ils se rangent côte à côte dans le chemin, sans se croiser ni passer sur un organe.
// Une couleur par fonction : celle du bouton pour le signal, blanc pour le voyant, noir pour les retours.
const rf=F.haut?.17:.2,pasF=rf*2.12,DT=D0+(F.haut?1.12:1.3),ym=F.tronc,ch=new T.CatmullRomCurve3(F.chemin.map(([s,y])=>pt(s,y,DT)),false,'centripetal'),LC=ch.getLength(),NC=600;
const PL=[];for(let i=0;i<=NC;i++)PL.push(ch.getPointAt(i/NC));   // le chemin, échantillonné
const Z=new T.Vector3(0,0,1),places=[];for(let q=-3;q<=3;q++)for(let p=-3;p<=3;p++){const a=(q+p/2)*pasF,b=p*pasF*.866;places.push([a,b,Math.hypot(a,b)])}places.sort((u,v)=>u[2]-v[2]||u[1]-v[1]);
const auChemin=(s,y)=>{let k=0,m=1e9;PL.forEach((p,i)=>{const e=Math.hypot(p.x+s,p.y+y);if(e<m){m=e;k=i}});return k};
const TEINTE={left:'#2b8a4b',right:'#d09a1a',mode:'#c65f17',libre:'#2c5fb0',stop:'#b3261e',voyant:'#dcdcd6',retour:'#202325'},mat={};for(const [k,c] of Object.entries(TEINTE))mat[k]=M(c,.42);
const L_=[];
for(const [nom,l] of Object.entries(S)){const bas=nom==='stop'||nom==='libre'?-1:1;const loin=l.filter(o=>o.c!==bas),n=loin.length;
 for(const o of l){const pres=o.c===bas,{x,y,d,c}=o,sig=o.m==='blanc'?'voyant':nom,dir=bas;
  // côté chemin : tout droit vers lui, puis un large arrondi ; de l'autre côté : le fil contourne l'organe à plat sur la tôle, puis descend au chemin
  if(pres){const s1=x-F.rayon*1.55;L_.push({m:mat[sig],cote:-dir*-1,s:s1,avant:[pt(x,y-.15*c,d),pt(x,y+c*.9,d),pt(x-.25,y+c*2.1,(d+DT)/2+.2),pt(x-F.rayon*.45,ym-dir*F.rayon*.62,DT+.15)]})}
  else{const sg=F.cote?.[nom]||-1,k=sg<0?loin.indexOf(o):n-1-loin.indexOf(o),h=1.7+k*rf*2.7,v=o.s+sg*(4.5*o.ec+.75+k*rf*2.7),s1=v-F.rayon*1.1-k*.2;
   L_.push({m:mat.retour,cote:-dir*-1,s:s1,avant:[pt(x,y-.15*c,d),pt(x,y+c*.8,d),pt(x+sg*.35,y+c*h*.9,(d+D0)/2+.3),pt((x+v)/2+sg*.6,y+c*h,D0+.7),pt(v-sg*.35,y+c*(h-1),D0+rf+.05),pt(v,y+c*(h-3),D0+rf+.05),pt(v,y-c*6,D0+rf+.05),pt(v,ym-dir*(F.rayon*.95),D0+rf+.15),pt(v-F.rayon*.32,ym-dir*F.rayon*.36,DT-.3)]})}
  const g=ajoute(new T.CylinderGeometry(rf*1.5,rf*1.5,.75,16),pres?mt.blanc:mt.noir);g.position.copy(pt(x,y+c*.42,d))}}
{const a=F.dosFen[0],c=F.fen[2],ye=(F.ecran[1]+F.ecran[3])/2,x=a+(c-a)*.8+(F.fen[0]-a)*.2;['stop','retour','libre','voyant'].forEach((t,i)=>{const e=(1.5-i)*rf*2.7,X=F.xAff+(i-1.5)*.72,g=(j)=>pt(...j);
 L_.push({m:mat[t],cote:1,s:F.affS-i*.1,avant:[pt(X,ye+.2,D0+2.4),pt(X,ye+1.2,D0+2.6),...F.aff.map(([s,y,d])=>g([s-e*(d<0?0:1),y+(d<0?e:0),D0+Math.abs(d)]))]})})}
L_.sort((a,b)=>b.s-a.s);   // les plus lointains au cœur du toron
const ks=[];L_.forEach((o,n)=>{const libres=places.filter(p=>!p[3]).slice(0,7),pl=libres.reduce((u,v)=>o.cote*v[0]-v[2]*.75>o.cote*u[0]-u[2]*.75?v:u);pl[3]=true;const [a,b]=pl,k0=auChemin(o.s,o.s>F.coin?ym:F.chemin.at(-1)[1]);ks.push([k0,pl]);const p=[...o.avant];
 for(let k=k0;k<=NC;k+=4){const q=PL[Math.min(NC,k)],t=PL[Math.min(NC,k+2)].clone().sub(PL[Math.max(0,k-2)]).normalize(),nr=new T.Vector3().crossVectors(Z,t);p.push(q.clone().addScaledVector(nr,a).addScaledVector(Z,b))}
 const c0=new T.CatmullRomCurve3(p,false,'centripetal'),nb=Math.round(c0.getLength()*2.5);let q=c0.getSpacedPoints(nb);
 for(let t=0;t<26;t++)q=q.map((v,i)=>i<3||i>nb-2?v:v.clone().multiplyScalar(.5).addScaledVector(q[i-1],.25).addScaledVector(q[i+1],.25));
 ajoute(new T.TubeGeometry(new T.CatmullRomCurve3(q),nb*2,rf,14),o.m)});
const presents=k=>ks.filter(([k0])=>k0<=k-6).map(([,p])=>p);
const enveloppe=(l,r)=>{const q=l.flatMap(p=>Array.from({length:16},(_,i)=>[p[0]+r*Math.cos(i*Math.PI/8),p[1]+r*Math.sin(i*Math.PI/8)])).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),m=L=>{const h=[];for(const p of L){while(h.length>1&&x(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}h.pop();return h};return[...m(q),...m([...q].reverse())].map(p=>new T.Vector2(...p))};
const rT=Math.max(...ks.map(([,p])=>p[2]))+rf;
// colliers : un ruban plat au contour du toron et sa tête, à intervalles réguliers, posés sur une embase
const ruban=(v,dir,l,r=rf,L=.5)=>{const sh=new T.Shape(enveloppe(l,r+.11));sh.holes.push(new T.Path(enveloppe(l,r+.01)));
 const t=dir.clone().normalize(),nr=new T.Vector3().crossVectors(Z,t),o=ajoute(new T.ExtrudeGeometry(sh,{depth:L,bevelEnabled:false}),mt.collier);o.matrixAutoUpdate=false;o.matrix.makeBasis(nr,Z,t).setPosition(v.clone().addScaledVector(t,-L/2));
 const haut=l.reduce((a,b)=>b[1]>a[1]?b:a),h=ajoute(new RoundedBoxGeometry(.56,.6,.36,2,.08),mt.collier);h.position.copy(v).addScaledVector(nr,haut[0]).addScaledVector(Z,haut[1]+r+.22);h.rotation.z=Math.atan2(t.y,t.x)};
for(const [s,y] of F.colliers){const k=auChemin(s,y),v=PL[k],l=presents(k);ruban(v,PL[Math.min(NC,k+2)].clone().sub(PL[k-2]),l);const h=DT+Math.min(...l.map(p=>p[1]))-rf-D0;if(h>.05)boite(s,y,D0,1.1,1.1,h,mt.noir,.1)}
for(const [s,y] of F.clips||[])boite(s,y,D0,rf*2.7*4+.35,.5,rf*2+.5,mt.noir,.1);
// ── le loquet et sa gâche
{const [s,y]=F.loquet;boite(s,y,D0,F.haut?3.6:4.4,8,2.2*Math.max(kd,.7),mt.acier,.3);cyl(s,y,D0+2.2*Math.max(kd,.7),1.1,.5,mt.gris);boite(s+(F.haut?1.6:2.4),y,D0+.6,2.6,2.2,1.1,mt.laiton,.2);for(const c of [-1,1])vis(s,y+c*3,D0+2.2*Math.max(kd,.7),.5)}
// ── la poignée : une équerre d'aluminium, quatre vis, et sa barre ; elle s'enfonce un peu quand on la presse
{const p=F.poignee,g=new T.Group();g.position.set(-p.s,-p.y,p.d);B.add(g);
 for(const a of [-1,1])for(const b of [-1,1]){const q=new T.CylinderGeometry(.42,.42,p.d-TOLE,16);q.rotateX(Math.PI/2);const o=ajoute(q,mt.acier,g);o.position.set(a*(p.l/2-.9),b*(p.h/2-.9),-(p.d-TOLE)/2)}
 ajoute(new RoundedBoxGeometry(p.l,p.h,.5,4,.24),mt.alu,g);const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*p.h/p.l);const x=c.getContext('2d');
 const gr=x.createLinearGradient(0,0,0,c.height);gr.addColorStop(0,'#d4d8d9');gr.addColorStop(1,'#b4babc');x.fillStyle=gr;x.fillRect(0,0,512,c.height);for(let i=0;i<900;i++){x.fillStyle=`rgba(${i%2?255:60},${i%2?255:70},${i%2?255:74},.05)`;x.fillRect(0,Math.random()*c.height,512,1+Math.random()*1.5)}
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const pl=new T.Mesh(new T.PlaneGeometry(p.l-.5,p.h-.5),new T.MeshStandardMaterial({map:tx,roughness:.42,metalness:.45}));pl.position.z=.262;pl.receiveShadow=true;g.add(pl);
 const lb=p.lb,barre=[];for(const k of [-1,1]){const q=new T.CylinderGeometry(.6,.7,2.2,24);q.rotateX(Math.PI/2);const o=ajoute(q,mt.noir,g);o.position.set(0,k*(lb/2-1),1.2);barre.push(o)}
 const q=ajoute(new RoundedBoxGeometry(p.lt,lb,1.5,8,.7),M('#4a5256',.34,.7),g);q.position.z=2.6;barre.push(q);const z0=barre.map(o=>o.position.z);F.bouge=d=>{barre.forEach((o,i)=>{o.position.z=z0[i]+d});q.material.color.set(d===0?'#4a5256':d>0?'#7d888d':'#5c666a')};
 for(const a of [-1,1])for(const b of [-1,1]){const v=new T.CylinderGeometry(.36,.36,.14,16);v.rotateX(Math.PI/2);const o=ajoute(v,mt.acier,g);o.position.set(a*(p.l/2-.9),b*(p.h/2-.9),.3)}}
// ── du toron à la gaine : un manchon thermo, puis la gaine annelée remonte la marge des gonds et passe dans le rebord de la porte par un coude à 90°
{const G=F.gaine,rg=G.r,c=new T.CatmullRomCurve3(G.pts.map(([s,y,d])=>pt(s,y,D0+d)),false,'centripetal'),L=c.getLength(),N=Math.round(L/(rg*.46));
 ajoute(new T.TubeGeometry(c,240,rg*.84,28),mt.gaine);for(let i=0;i<=N;i++){const o=ajoute(new T.TorusGeometry(rg*.88,rg*.15,10,36),mt.gaine);o.position.copy(c.getPointAt(i/N));o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),c.getTangentAt(i/N))}
 const t=c.getTangentAt(0),p=c.getPointAt(0),g=[],r0=rT*1.04,r1=rg*1.13,m=G.m;for(let i=0;i<=40;i++){const u=i/40,x=Math.min(1,Math.max(0,(u-.3)/.35));g.push(new T.Vector2(r0+(r1-r0)*x*x*(3-2*x),-m+u*(m+1.6)))}
 const man=ajoute(new T.LatheGeometry([new T.Vector2(.01,-m),new T.Vector2(r0-.1,-m),...g,new T.Vector2(r1-.1,1.6),new T.Vector2(.01,1.6)],48),mt.thermo);man.position.copy(p);man.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),t);
 for(const [l,r] of [[-m+.75,r0],[1.05,r1]])ruban(p.clone().addScaledVector(t,l),t,[[0,0]],r);
 const [se,ye,de]=G.pts.at(-1),h=rg*2.1,sens=Math.sign(ye-G.pts.at(-2)[1]);   // le coude : écrou, corps, et sa sortie dans le rebord
 const q=c.getTangentAt(1),e=c.getPointAt(1),ec=ajoute(new T.CylinderGeometry(rg*1.22,rg*1.22,rg*.9,6),mt.gris);ec.position.copy(e);ec.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q);
 boite((RET+se+rg*1.05)/2,ye+sens*(rg*.45+h/2),D0+de-rg*1.02,se+rg*1.05-RET,h,rg*2.04,mt.gris,rg*.55);
 const pl=boite(RET+.16,ye+sens*(rg*.45+h/2),D0+.02,.32,h*1.35,EP-D0-.3,mt.acier,.12)}

// ── les gonds : la lame de la porte tourne avec elle ; le canon et la lame de la caisse sont une image à part, fixe
const HG=F.haut?8:7.4;
for(const f of [.17,.83]){const y=H*f;const o=ajoute(new RoundedBoxGeometry(1.75,HG*.96,.3,3,.12),mt.alu);o.position.set(-1.08,-y,EP+.55);for(const k of [-1,1])cyl(1.25,y+k*HG*.3,EP+.7,.27,.12,mt.gris,16)}
const cle=new T.DirectionalLight('#fff6e8',2.5);sc.add(cle,cle.target);cle.castShadow=true;cle.shadow.mapSize.set(8192,8192);Object.assign(cle.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:400});cle.shadow.bias=-.0004;cle.shadow.normalBias=.06;cle.shadow.radius=4;
const app=new T.DirectionalLight('#cfe0ff',.5);app.position.set(-60,20,200);sc.add(app);
const borne=x=>Math.min(1,Math.max(0,x)),doux=x=>x*x*(3-2*x);
const lumiere=A=>{const v=doux(borne((A-95)/85));cle.position.set(70-v*(70+W/2+70),60+v*50,110+v*10);cle.target.position.set(-10-v*(W/2-10),-H/2,60-v*60);sc.environmentIntensity=.62-.1*v;app.position.set(-60+v*260,20+v*160,200-v*60);cle.intensity=2.5+.2*v;cle.target.updateMatrixWorld()};
const red=(im,l,h)=>{const k=document.createElement('canvas');k.width=l;k.height=h;const x=k.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,l,h);return k};
const cam=new T.PerspectiveCamera();cam.matrixAutoUpdate=false;
// L'image est prise dans le plan du rebord de la porte : posée à plat puis tournée par la page, elle redonne ce que l'œil verrait, reliefs compris.
const prend=(A,es,h,[X0,X1,Y0,Y1],px)=>{porte.rotation.y=-A*Math.PI/180;porte.updateMatrixWorld(true);lumiere(A);
 const n=Math.max(.3,h-6.5),e=n/h;cam.projectionMatrix.makePerspective((X0+es)*e,(X1+es)*e,(H/2-Y0)*e,(H/2-Y1)*e,n,h+60);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 cam.matrixWorld.copy(B.matrixWorld).multiply(new T.Matrix4().makeTranslation(-es,-H/2,EP+h));cam.matrixWorldInverse.copy(cam.matrixWorld).invert();cam.matrixWorldAutoUpdate=false;
 R.setSize(Math.round((X1-X0)*px),Math.round((Y1-Y0)*px),false);R.render(sc,cam)};
const out={};
for(const {n,A,es,h,cadre,px,dl,dh,q} of F.prises){F.bouge(n==='survol'?.5:n==='appui'?-.7:0);prend(A,es,h,cadre,px);const L=Math.round((cadre[1]-cadre[0])*dl),M=Math.round((cadre[3]-cadre[2])*dh);
 let im=R.domElement;if(im.width>L*2.2)im=red(im,Math.max(L*2,im.width>>1),im.height>>1);out[n]=red(im,L,M).toDataURL('image/webp',q||.9);if(n==='fin'||n==='survol'||n==='appui')out[n+'-2x']=red(R.domElement,L*2,M*2).toDataURL('image/webp',.88)}
// le gond de la caisse, de face
{porte.visible=false;const G=new T.Group();sc.add(G);for(const [k,l] of [[-1,HG*.29],[0,HG*.36],[1,HG*.29]]){const o=ajoute(new T.CylinderGeometry(.68,.68,l,28),mt.acier,G);o.position.set(.7,k*HG*.345,.3)}
 const o=ajoute(new RoundedBoxGeometry(1.35,HG*.96,.3,3,.12),mt.alu,G);o.position.set(1.5,0,0);for(const k of [-1,1]){const g=new T.CylinderGeometry(.24,.24,.12,16);g.rotateX(Math.PI/2);ajoute(g,mt.gris,G).position.set(1.77,k*HG*.3,.2)}
 cle.position.set(-30,60,150);cle.target.position.set(0,0,0);cle.target.updateMatrixWorld();cle.shadow.camera.left=cle.shadow.camera.bottom=-20;cle.shadow.camera.right=cle.shadow.camera.top=20;cle.shadow.camera.updateProjectionMatrix();
 const om=new T.Mesh(new T.PlaneGeometry(20,20),new T.ShadowMaterial({opacity:.45}));om.position.z=-.3;om.receiveShadow=true;sc.add(om);
 const c2=new T.OrthographicCamera(0,3.2,HG/2+.6,-HG/2-.6,1,100);c2.position.z=50;R.setSize(3.2*80,(HG+1.2)*80,false);R.render(sc,c2);out.gond=red(R.domElement,3.2*20,(HG+1.2)*20).toDataURL('image/webp',.92)}
return out}