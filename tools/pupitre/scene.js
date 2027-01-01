// La vue 3D du pupitre et du poste de conduite : le module seul, vu de dessus, piloté en direct.
// La maquette elle-même est dans maquette.js. Ici : la lumière, la caméra et l'état du module.
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FOV, CENTRE, ZR, cadrage, Table } from './geometrie.js';
import { construit, VOYANTS, DETECTEUR } from './maquette.js';

const cv = document.getElementById('scene'), cadre = cv.parentElement;
const rendu = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });   // pas de fond : la page met le sien derrière la vue
rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFSoftShadowMap;
rendu.toneMapping = T.ACESFilmicToneMapping; rendu.toneMappingExposure = .92;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 2, 10, 9000);
scene.environment = new T.PMREMGenerator(rendu).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .75;

const soleil = new T.DirectionalLight('#ffffff', 1.9), contre = new T.DirectionalLight('#ffffff', .6);
soleil.position.set(120, 300, 900); soleil.target.position.set(200, 390, 0); soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -.0005; soleil.shadow.normalBias = .6; soleil.shadow.radius = 9;
Object.assign(soleil.shadow.camera, { left: -650, right: 650, top: 500, bottom: -500, near: 10, far: 1800 });
contre.position.set(300, 900, 300);
const sol = new T.Mesh(new T.PlaneGeometry(6000, 6000), new T.ShadowMaterial({ opacity: .35 })); sol.receiveShadow = true;
// la lueur du détecteur au passage d'un train
const lueur = new T.PointLight('#f3efe8', 0, 90, 1.6); lueur.position.set(DETECTEUR[0], DETECTEUR[1] - 20, ZR + 10);
scene.add(new T.HemisphereLight('#ffffff', '#e4e4e2', 1.25), soleil, soleil.target, contre, sol, lueur);

let maquette = null, sale = true, flash = 0;
const calme = matchMedia('(prefers-reduced-motion: reduce)'), table = new Table();
const E = { enLigne: false, position: 'unknown', target: null, moving: false, train: false, erreur: false, stopped: false };
const salir = () => { sale = true; };

// la caméra ne dépend que de la taille du cadre
function vise(w, h, ratio) {
  rendu.setPixelRatio(ratio); rendu.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.position.set(CENTRE[0], CENTRE[1], CENTRE[2] + cadrage(w, h).recul); camera.lookAt(...CENTRE);
}
function taille() {
  const w = cadre.clientWidth, h = cadre.clientHeight; if (!w || !h) return;
  vise(w, h, Math.min(devicePixelRatio || 1, 2)); salir(); if (maquette) image(performance.now());
}

function dessine(k, voyants, vu) {
  maquette.table(k); lueur.intensity = vu ? 160 : 0;
  for (const [nom] of VOYANTS) maquette.allume(nom, !!voyants[nom]);
  rendu.render(scene, camera);
}
function image(now) {
  const vu = E.enLigne && (now < flash || E.train), clignote = !calme.matches && (E.moving || E.stopped);
  if (table.glisse || clignote || (flash && now < flash + 60)) sale = true;
  if (!sale) return; sale = false;
  const L = E.enLigne, coup = !clignote || Math.floor(now / 300) % 2 === 0, voie = E.moving ? E.target : E.position;
  dessine(table.valeur(now) ?? .5, {
    POWER: L, WIFI: L, ERR: L && (E.erreur || (E.stopped && coup)), TRAIN: L && E.train,
    LEFT: L && voie === 'left' && (!E.moving || coup), RIGHT: L && voie === 'right' && (!E.moving || coup),
  }, vu);
}

window.scene3d = {
  // l'état publié par le module : enLigne, position, moving, target, train, erreur, stopped
  etat(e) { Object.assign(E, e); table.suit(E, calme.matches); salir(); },
  // un autre module s'ouvre dans la même vue : sa table est posée d'emblée à sa place
  change() { table.k = null; table.a = null; table.versK = null; flash = 0; salir(); },
  passage() { flash = performance.now() + 1600; salir(); },
  // une image fixe de la vue, table à k (0 = LEFT, 1 = RIGHT), rendue au double puis réduite : sert à fabriquer images/
  photo(k, w = 640, h = 360, q = .82) {
    vise(w * 2, h * 2, 1); dessine(k, { POWER: 1, WIFI: 1, LEFT: k === 0, RIGHT: k === 1 }, false);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, w, h); taille();
    return q ? c.toDataURL('image/webp', q) : c;
  },
};

new ResizeObserver(taille).observe(cadre); taille();
construit().then(m => {
  maquette = m; scene.add(m.groupe); salir(); window.pret = true;
  const boucle = now => { image(now); requestAnimationFrame(boucle); }; requestAnimationFrame(boucle);
  window.dispatchEvent(new Event('scene-prete'));
}).catch(e => { console.error(e); window.err = String(e); window.dispatchEvent(new Event('scene-erreur')); });
