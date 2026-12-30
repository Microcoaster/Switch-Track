// node rendu.mjs [volet] [images…]     volets : large, proche, haute (la porte), volet-large, volet-haute (le second) ; sans argument, tout est refait
//   PAGE   l'adresse de boitier.html servi avec three (ou http://localhost:8455/poste/boitier.html)      SORTIE   le dossier des images
import{ouvre}from'./cdp.mjs';import{EP,vu}from'./geo.js';import{readFileSync,writeFileSync,mkdirSync}from'node:fs';import{fileURLToPath}from'node:url';
const ici=n=>fileURLToPath(new URL(n,import.meta.url)),S=process.env.SORTIE||ici('../images/porte/'),PAGE=process.env.PAGE||'http://localhost:8455/poste/boitier.html',[,,quel,...lesquelles]=process.argv;mkdirSync(S,{recursive:true});
const L={W:130,H:65.2,P:2200,P1:14000,ox:65,oy:.5*65.2,X0:-124,X1:8,Y0:-.05*65.2,Y1:1.05*65.2,px:7,kd:1,ret:2.1,fen:[5.2,5.2,63.52,59.96],ecran:[6.1,53.46,62.62,59.06],plaque:[66.12,5.2,122.2,59.96],left:[76.03,27.57],right:[94.25,27.57],mode:[112.39,28.02],libre:[76.03,49.52],stop:[103.27,49.52],loquet:[126.1,28.05],
 tronc:38.6,chemin:[[114,38.6,1.05],[108,38.6,1.05],[96,38.6,1.05],[80,38.6,1.05],[70,38.75,1.05],[66.9,40.2,1.05],[65.6,43.4,1.05],[65.6,48,1.05],[65.6,55,1.05],[64.6,59,1.05],[61,60.8,1.05],[55,60.9,1.05],[40,60.9,1.05],[25,60.9,1.05],[18.4,60.9,1.05]],rayon:4.6,coin:62,xAff:53,affS:46.5,aff:[[52.7,58.9,1.3],[51.4,60.3,1.1]],colliers:[[101,38.6],[92.5,38.6],[84,38.6],[75.5,38.6],[65.6,46],[65.6,54.5],[55.5,60.9],[47,60.9],[38.5,60.9],[30,60.9],[21.5,60.9]],dosFen:[8.4,58.6],
 gaine:{r:.92,m:3.4,pts:[[15.4,60.9,1.3],[12,60.9,1.2],[8.6,60.6,1.1],[5.9,58.7,1.15],[4.8,55.2,1.35],[4.6,51.4,1.3],[4.5,48,1]]},
 poignee:{s:123.6,y:32.6,d:3.5,h:19,l:8,lb:13,lt:2.7},etats:[.5,-.7],angles:0};
const T={W:62,H:104.3,P:1050,P1:7000,ox:31,oy:.5*104.3,X0:-60,X1:6,Y0:-.05*104.3,Y1:1.05*104.3,px:7,kd:.5,haut:true,ret:1.5,fen:[4,4,54.2,40.73],ecran:[4.9,34.23,53.3,39.83],plaque:[4,43.33,54.2,100.34],left:[13,66.5],right:[29.27,66.5],mode:[45.36,66.9],libre:[13,89.4],stop:[37.23,89.4],loquet:[58.1,46.8],
 tronc:77.6,chemin:[[47,77.6,1],[42,77.6,1],[35,77.6,1],[22,77.6,1],[14,77.6,1],[9.4,77.7,1],[6.2,78.9,1],[4.7,81.8,1],[4.6,84.2,1]],rayon:4,coin:0,xAff:44.3,affS:32.6,aff:[[43.8,40.5,1.7],[42.4,45,.5],[38.4,49.5,.4],[37.2,54,.35],[37.2,64,.35],[37.2,73.6,.5],[36.2,76.2,.9]],colliers:[[37.8,77.6],[31,77.6],[24.2,77.6],[17.4,77.6],[10.6,77.6]],clips:[[37.2,54.5],[37.2,63.5]],cote:{left:1,libre:1},dosFen:[6.2,40.73],
 gaine:{r:.72,m:2.6,pts:[[4.6,86.6,1.12],[4.5,88.4,1.05],[4.2,90.6,1.1],[3.7,92.8,1],[3.4,94.6,.85]]},
 poignee:{s:55.6,y:54,d:2.85,h:15,l:7,lb:10.4,lt:2.4},etats:[.5,-.7],angles:0};
// Le second volet. Les places sont celles de sa face, mesurées dans la page, depuis ses gonds et son bord haut.
// lampes [s, y, bord de la goulotte où vont ses fils, couleur, côté où passent les retours]   roues, depart, levier [s, y, bord de la goulotte]   goulottes [s0, y0, s1, y1, largeur]
const V={W:126.2,H:61.4,kd:.8,volet:true,ret:2,ec:.76,loquet:[122.6,30.7],titre:[12.2,8.4,5.6],ecranV:[41.3,5.6,35.9,6,1,12.2],xnappe:60,fixe:[36.3,17.9],
 lampes:[[13.1,17.9,22.6,'bleu',1],[43.5,17.9,22.6,'vert',-1],[54.2,17.9,22.6,'bleu',-1],[13.1,50.4,44,'jaune',1],[48.8,50.4,44.2,'vert',-1],[75.6,50.4,44.2,'rouge',-1],[102.4,50.4,44.2,'vert',1]],
 depart:[75.6,14.4,22],levier:[102.8,15.5,22],roues:[[71.2,32.8,26.8],[89,32.8,26.8],[106.9,32.8,26.8]],roue:[14.6,5.6],goulottes:[[11,24.4,57,24.4,3.6],[62,24.4,115,24.4,4.4],[60,12.6,60,41.6,4.2],[13,41.6,115,41.6,4.8]],
 rail:{s0:27,s1:54,y:32.8,n:14,h:6.4,bords:[26.2,39.2]},ecrous:[[4.4,12.4],[4.4,57],[57.6,57],[62.4,57],[62.4,5.4],[115.4,5.4],[115.4,57],[29,57],[89,57]],
 sortie:[[11.5,41.7,.95],[9.8,41.7,.95],[8.4,41.6,1]],gaine:{r:.8,m:2.2,pts:[[8.6,41.6,1],[7,41.2,1.05],[5.4,39.7,1.1],[4.7,37,1.2],[4.5,33.8,1.2],[4.5,31,1]]},
 poignee:{s:119.8,y:32.9,d:3.1,h:12,l:7.4,lb:8.4,lt:2.4},etats:[.5,-.7],angles:0};
const VH={W:59.3,H:101.4,kd:.5,volet:true,haut:true,ret:1.5,ec:.84,loquet:[56.3,50.7],titre:[13.1,9.4,5.9],ecranV:[38.9,5.9,26,6.6,1,12.8],xnappe:53,fixe:[31.1,19.6],
 lampes:[[11.8,19.6,24.2,'bleu',1],[38.3,19.6,24.2,'vert',-1],[47.6,19.6,24.2,'bleu',-1],[11.8,31.7,27.2,'jaune',1],[42.9,31.7,27.2,'vert',-1],[15.7,88.7,80.5,'rouge',1],[39.1,88.7,80.5,'vert',-1]],
 depart:[15.7,52.5,59.2],levier:[39.5,52.5,59.2],roues:[[11.8,68.2,62.2],[27.4,68.2,62.2],[43,68.2,62.2]],roue:[12.8,6.6],goulottes:[[8,25.7,53,25.7,2.8],[53,13.5,53,78.8,2.6],[12,60.7,53,60.7,3],[8,78.8,53,78.8,3]],
 rail:{s0:19.4,s1:47.4,y:41.6,n:15,h:6.2,bords:[27,null],fils:34},ecrous:[[3.4,11.4],[3.4,75],[28,11.6],[27.4,97],[3.4,97],[51,97]],
 sortie:[[10.6,60.8,.65],[9.9,60.8,.68],[9,60.8,.8]],gaine:{r:.68,m:2.2,pts:[[8.6,60.8,.9],[7,60.4,.95],[5.3,58.8,1],[4.6,56,1.05],[4.4,53,.85]]},
 poignee:{s:52.9,y:50.7,d:2.85,h:12.6,l:6.4,lb:8.8,lt:2.2},etats:[.5,-.7],angles:0};

// La poignée de chaque volet : s depuis les gonds, y depuis le haut, d au-dessus de la tôle. Au bord libre, devant le dos du loquet, sur ses quatre entretoises.
// les prises de vue de référence (les mêmes nombres que dans porte.js). proche : la porte de large, l'œil restant plus près, quand ouverte elle sort de l'écran
const PLANS={large:{l:130,p:300,s:.57,oxf:0},proche:{l:130,p:300,s:.86,oxf:27},haute:{l:62,p:170,s:.78,oxf:12},'volet-large':{l:126.2,p:300,s0:1,ox0:52,s:.79,oxf:38.5,loin:50},'volet-haute':{l:59.3,p:170,s0:.82,ox0:22.5,s:.82,oxf:22.5,loin:50}};
const PAS=[0,2,4.5,7.5,11,15,20,26,33,41,50,60,71,82];
const o=await ouvre();const bilan={};try{await o.taille(1200,800);await o.va(PAGE+'?demo=1',2500);
 const f=readFileSync(ici('rendu.js'),'utf-8').replace(/^\/\/.*\n/,'');
 for(const [n,F] of [['large',L],['proche',L],['haute',T],['volet-large',V],['volet-haute',VH]]){if(quel&&quel!==n)continue;const P=PLANS[n],H=F.H,my=.05*H;
  let a0=60;while(vu(P,a0).h<(F.haut?9:14))a0+=.1;const angles=[...PAS.map(x=>+(a0+x).toFixed(1)).filter(a=>a<174),180];
  const D=F.haut?[-F.W-10,14]:[-F.W-11,24],prises=angles.map((A,i)=>{const v=vu(P,A);return i<angles.length-1?{n:String(i+1),A,...v,cadre:[...D,-my,H+my],px:24,dl:6.5*Math.min(1,Math.max(.3,2.6*v.h/Math.hypot(v.h,v.es-F.W/2))),dh:6.5}:{n:'fin',A,...v,cadre:[-F.W-2,2,-my,H+my],px:28,dl:7,dh:7,q:.92}});
  const v=vu(P,180),r=F.poignee.d+.25-EP,pr=(s,y)=>[-(s-(v.es-s)*r/(v.h-r)),y+(y-H/2)*r/(v.h-r)],{s,y,l,h}=F.poignee,[x0,y0]=pr(s+l/2,y-h/2),[x1,y1]=pr(s-l/2,y+h/2);
  for(const e of['survol','appui'])prises.push({n:e,A:180,...v,cadre:[x0,x1,y0,y1],px:60,dl:7,dh:7});
  bilan[n]={a0:angles[0],poignee:{left:+x0.toFixed(2),top:+(y0/H*100).toFixed(2)+'%',width:+(x1-x0).toFixed(2),height:+((y1-y0)/H*100).toFixed(2)+'%'}};
  const r2=await o.js(`(${f})(${JSON.stringify({...F,prises:lesquelles.length?prises.filter(p=>lesquelles.includes(p.n)):prises,tour:+(process.env.TOUR||.7)})})`);let t=0;for(const [k,u] of Object.entries(r2)){if(k==='gond'&&(lesquelles.length||F.volet||n==='proche'))continue;const b=Buffer.from(u.split(',')[1],'base64');t+=b.length;writeFileSync(S+n+'-'+k+'.webp',b)}console.log(n,Object.keys(r2).length,'images',t>>10,'Ko',JSON.stringify(bilan[n]))}
}catch(e){console.log('ÉCHEC',e.message)}finally{console.log(o.erreurs.slice(0,5));await o.ferme()}
