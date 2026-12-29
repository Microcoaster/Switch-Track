// Le haut de la page : une phrase qui dit l'état de tout le circuit, et « Tout arrêter ».
import { $, ecrit, pose, cache, classe, aLAppui } from '../outils.js';
import { change } from '../etat.js';
import { toutArreter } from '../ordres.js';
import { lit } from './annonce.js';

const bandeau = $('situation'), phrase = $('phrase'), sous = $('sous-phrase'), FONDS = { calme: '#d8dedb', attente: '#d8dedb', attend: '#0d1416', perdu: '#0d1416', arret: '#cf2018' };
aLAppui($('tout'), toutArreter); aLAppui($('barre-tout'), toutArreter);

let montree = null, candidate = '', depuis = 0;
export function dessineBandeau({ x, sit, ms }) {
  // Une phrase ne change que si la nouvelle tient 400 ms. Un arrêt ou un serveur perdu se dit tout de suite.
  const t = performance.now(), presse = !montree || montree.n === 1 || (sit.n >= 2 && sit.n <= 6);
  if (!presse && montree.phrase !== sit.phrase) {
    if (candidate !== sit.phrase) { candidate = sit.phrase; depuis = t; }
    if (t - depuis < 400) { setTimeout(change, 410 - (t - depuis)); return; }
  }
  candidate = ''; montree = sit;
  pose(bandeau, 'data-ton', sit.ton); pose(bandeau, 'data-doute', !!sit.doute); pose($('couleur'), 'content', FONDS[sit.ton]);
  ecrit(phrase, sit.phrase); classe(phrase, 'long', sit.phrase.length > 24); ecrit(sous, sit.sous);
  lit(sit.n === 2 ? sit.phrase : [sit.phrase, sit.sous].filter(Boolean).join('. '), sit.n >= 2 && sit.n <= 5);   // la durée ne se lit pas à voix haute à chaque seconde

  const enLigne = ms.filter(m => m.status?.online), tous = enLigne.length > 0 && enLigne.every(m => m.state?.stopped || (m.arret && !m.arret.echec)), rien = !ms.length || !x.recus;
  for (const b of [$('tout'), $('barre-tout')]) { cache(b, rien); classe(b, 'bas', tous); }
  cache($('barre'), rien);
}
