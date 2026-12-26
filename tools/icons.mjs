// Wyciąga z zestawu Game-icons (CC BY 3.0) tylko te znaki, których używa gra.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const all = createRequire(import.meta.url)('@iconify-json/game-icons/icons.json').icons;
const use = ['eagle-emblem', 'lion', 'fleur-de-lys', 'harp', 'trident', 'castle', 'crown', 'queen-crown', 'imperial-crown', 'keyring', 'house-keys', 'byzantin-temple', 'griffin-symbol', 'high-shot', 'crescent-blade', 'moon', 'star-formation', 'drakkar-dragon', 'spiked-dragon-head', 'church', 'coins', 'wheat', 'village', 'anchor', 'white-tower', 'sharp-axe', 'jerusalem-cross', 'laurel-crown', 'samara-mosque', 'skeleton-key', 'bow-arrow', 'crossed-swords', 'windmill', 'shop', 'mine-wagon', 'barracks', 'archery-target', 'horseshoe', 'trebuchet', 'scroll-quill', 'stone-wall', 'drakkar', 'primitive-torch', 'peace-dove', 'spyglass', 'hourglass', 'black-flag'];
const out = {};
for (const n of use) { if (!all[n]) throw new Error('brak ' + n); out[n] = [...all[n].body.matchAll(/ d="([^"]+)"/g)].map(m => m[1]).join(' '); }
writeFileSync('src/gen/icons.json', JSON.stringify(out)); console.log(use.length, 'ikon');
