// L'ancienne page des réglages : ils sont maintenant dans le boîtier, derrière sa porte.
const section = /\/module$/.test(location.hash) ? '/module' : '/sequence', id = location.hash.match(/MC-[A-Z]{2}-[0-9A-F]{6}/)?.[0];
location.replace('boitier.html' + location.search + (id ? '#/' + id + section : ''));
