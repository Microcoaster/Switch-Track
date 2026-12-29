// Ce que les deux studios de l'atelier ont en commun : les matières de la carte et ses deux accus.
// studio.html (la carte seule) et ../vues3d.html (le module entier) s'en servent tous les deux :
// la carte a donc la même tête dans toutes les images.
// réglages de matière : [métal, rugosité, couleur], là où la maquette d'origine est trop plate
export const MAT={mtl53:[0,.42,'#2f7a3c'],mtl26:[0,.42,'#2a5f9e'],mtl28:[0,.45,'#ececea'],mtl5:[0,.55,'#26272a'],mtl15:[0,.6,'#1d1e21'],mtl52:[0,.6,'#141416'],mtl7:[0,.6,'#0a0a0b'],mtl12:[0,.5,'#1b1c1f'],mtl13:[0,.5,'#26272a'],
  mtl58:[0,.65,'#f1f2f0'],mtl14:[0,.55,'#a9793a'],mtl35:[0,.55,'#a08a4a'],mtl36:[0,.6,'#4a3520'],pads:[1,.28,'#dcb45c'],mtl51:[1,.22,'#d3d5d8'],mtl4:[1,.24,'#e3e4e6'],mtl45:[0,.55,'#2a2b2e'],mtl44:[0,.55,'#2a2b2e'],mtl47:[0,.55,'#17181a'],mtl50:[0,.6,'#4a4b4e']};
// le capot de l'ESP32 est en métal : ce qui, dans la matière mtl49, tombe dans cette boîte
export const CAPOT={nom:'mtl49',couleur:'#c9cac9',metal:1,rugosite:.36,dedans:(x,y,z)=>x>.5&&x<20&&y>21&&y<39.5&&z>-.2&&z<4};
// deux accus propres, à la place des cylindres à facettes de la maquette ; BT1 : + à gauche, BT2 : + à droite
export function accus(T){const g=new T.Group(),r=9.05,gaine=new T.MeshPhysicalMaterial({color:'#b3b7be',roughness:.36,clearcoat:.5,clearcoatRoughness:.25,envMapIntensity:.8}),noir=new T.MeshStandardMaterial({color:'#15161a',roughness:.5}),acier=new T.MeshStandardMaterial({color:'#d2d4d8',metalness:1,roughness:.24}),joint=new T.MeshStandardMaterial({color:'#e9eaec',roughness:.6});
  for(const [y,s,x0] of [[41.6,-1,60.85],[17.5,1,60.85]]){const a=new T.Group();
    // profil d'un 18650, de la borne − (x = -32,5) à la borne + (x = +33,7), tourné autour de son axe
    const tour=(pts,m)=>{const o=new T.Mesh(new T.LatheGeometry(pts.map(p=>new T.Vector2(p[1],p[0])),96),m);o.castShadow=o.receiveShadow=true;m.side=T.DoubleSide;a.add(o)};
    tour([[-32.5,0],[-32.5,7.4],[-32.35,7.7]],acier);tour([[-32.35,7.7],[-32.45,8.6],[-32.1,r],[27.2,r]],gaine);tour([[27.2,r],[30.6,r]],noir);tour([[30.6,r],[32.1,r],[32.45,8.6],[32.4,7.4]],gaine);tour([[32.4,7.4],[32.2,4.2]],joint);tour([[32.2,4.4],[33.4,4.1],[33.55,3.6],[33.55,0]],acier);
    a.rotation.z=s>0?-Math.PI/2:Math.PI/2;const b=new T.Group();b.add(a);b.position.set(x0,y,-12.55);b.name='accu';g.add(b)}
  return g}
