import{ouvre,dors}from'./cdp.mjs';import{EP,vu}from'./geo.js';import{readFileSync,writeFileSync,mkdirSync}from'node:fs';
const S='D:/Documents/EasyEDA-Pro/projects/Microcoaster_claude/github/Switch-Track/tools/poste/images/porte/';mkdirSync(S,{recursive:true});
const L={W:130,H:65.2,P:2200,P1:14000,ox:65,oy:.5*65.2,X0:-124,X1:8,Y0:-.05*65.2,Y1:1.05*65.2,px:7,kd:1,ret:2.1,fen:[5.2,5.2,63.52,59.96],ecran:[6.1,53.46,62.62,59.06],plaque:[66.12,5.2,122.2,59.96],left:[76.03,27.57],right:[94.25,27.57],mode:[112.39,28.02],libre:[76.03,49.52],stop:[103.27,49.52],loquet:[126.1,28.05],
 tronc:38.6,chemin:[[114,38.6,1.05],[108,38.6,1.05],[96,38.6,1.05],[80,38.6,1.05],[70,38.75,1.05],[66.9,40.2,1.05],[65.6,43.4,1.05],[65.6,48,1.05],[65.6,55,1.05],[64.6,59,1.05],[61,60.8,1.05],[55,60.9,1.05],[40,60.9,1.05],[25,60.9,1.05],[18.4,60.9,1.05]],rayon:4.6,coin:62,xAff:53,affS:46.5,aff:[[52.7,58.9,1.3],[51.4,60.3,1.1]],colliers:[[101,38.6],[92.5,38.6],[84,38.6],[75.5,38.6],[65.6,46],[65.6,54.5],[55.5,60.9],[47,60.9],[38.5,60.9],[30,60.9],[21.5,60.9]],dosFen:[8.4,58.6],
 gaine:{r:.92,m:3.4,pts:[[15.4,60.9,1.3],[12,60.9,1.2],[8.6,60.6,1.1],[5.9,58.7,1.15],[4.8,55.2,1.35],[4.6,51.4,1.3],[4.5,48,1]]},
 poignee:{s:123.6,y:32.6,d:3.5,h:19,l:8,lb:13,lt:2.7},etats:[.5,-.7],angles:0};
const T={W:62,H:104.3,P:1050,P1:7000,ox:31,oy:.5*104.3,X0:-60,X1:6,Y0:-.05*104.3,Y1:1.05*104.3,px:7,kd:.5,haut:true,ret:1.5,fen:[4,4,54.2,40.73],ecran:[4.9,34.23,53.3,39.83],plaque:[4,43.33,54.2,100.34],left:[13,66.5],right:[29.27,66.5],mode:[45.36,66.9],libre:[13,89.4],stop:[37.23,89.4],loquet:[58.1,46.8],
 tronc:77.6,chemin:[[47,77.6,1],[42,77.6,1],[35,77.6,1],[22,77.6,1],[14,77.6,1],[9.4,77.7,1],[6.2,78.9,1],[4.7,81.8,1],[4.6,84.2,1]],rayon:4,coin:0,xAff:44.3,affS:32.6,aff:[[43.8,40.5,1.7],[42.4,45,.5],[38.4,49.5,.4],[37.2,54,.35],[37.2,64,.35],[37.2,73.6,.5],[36.2,76.2,.9]],colliers:[[37.8,77.6],[31,77.6],[24.2,77.6],[17.4,77.6],[10.6,77.6]],clips:[[37.2,54.5],[37.2,63.5]],cote:{left:1,libre:1},dosFen:[6.2,40.73],
 gaine:{r:.72,m:2.6,pts:[[4.6,86.6,1.12],[4.5,88.4,1.05],[4.2,90.6,1.1],[3.7,92.8,1],[3.4,94.6,.85]]},
 poignee:{s:10.6,y:51.6,d:.9,h:15,l:7,lb:10.4,lt:2.4},etats:[.5,-.7],angles:0};
const B={...L,poignee:{s:36,y:29.4,d:3,h:19,l:8,lb:13,lt:2.7}};

// les prises de vue de référence (les mêmes nombres que dans porte.js)
const PLANS={large:{l:130,p:300,s:.57,oxf:0},bord:{l:130,p:300,s:.86,oxf:27},haute:{l:62,p:170,s:.78,oxf:12}};
const PAS=[0,2,4.5,7.5,11,15,20,26,33,41,50,60,71,82];
const o=await ouvre();const bilan={};try{await o.taille(1200,800);await o.va('http://localhost:8455/poste/boitier.html?demo=1',2500);
 const f=readFileSync('rendu14.js','utf-8').replace(/^\/\/.*\n/,'');
 for(const [n,F] of [['large',L],['bord',B],['haute',T]]){if(process.argv[2]&&process.argv[2]!==n)continue;const P=PLANS[n],H=F.H,my=.05*H;
  let a0=60;while(vu(P,a0).h<(F.haut?9:14))a0+=.1;const angles=[...PAS.map(x=>+(a0+x).toFixed(1)).filter(a=>a<174),180];
  const D=F.haut?[-72,14]:[-141,24],prises=angles.map((A,i)=>{const v=vu(P,A);return i<angles.length-1?{n:String(i+1),A,...v,cadre:[...D,-my,H+my],px:24,dl:6.5*Math.min(1,Math.max(.3,2.6*v.h/Math.hypot(v.h,v.es-F.W/2))),dh:6.5}:{n:'fin',A,...v,cadre:[-F.W-2,2,-my,H+my],px:28,dl:7,dh:7,q:.92}});
  const v=vu(P,180),r=F.poignee.d+.25-EP,pr=(s,y)=>[-(s-(v.es-s)*r/(v.h-r)),y+(y-H/2)*r/(v.h-r)],{s,y,l,h}=F.poignee,[x0,y0]=pr(s+l/2,y-h/2),[x1,y1]=pr(s-l/2,y+h/2);
  for(const e of['survol','appui'])prises.push({n:e,A:180,...v,cadre:[x0,x1,y0,y1],px:60,dl:7,dh:7});
  bilan[n]={angles,poignee:{left:+x0.toFixed(2),top:+(y0/H*100).toFixed(2)+'%',width:+(x1-x0).toFixed(2),height:+((y1-y0)/H*100).toFixed(2)+'%'}};
  const r2=await o.js(`(${f})(${JSON.stringify({...F,prises,tour:+(process.env.TOUR||.7)})})`);let t=0;for(const [k,u] of Object.entries(r2)){const b=Buffer.from(u.split(',')[1],'base64');t+=b.length;writeFileSync(S+n+'-'+k+'.webp',b)}console.log(n,Object.keys(r2).length,'images',t>>10,'Ko',JSON.stringify(bilan[n]))}
}catch(e){console.log('ÉCHEC',e.message)}finally{console.log(o.erreurs.slice(0,5));await o.ferme()}
