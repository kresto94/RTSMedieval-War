// Formacje i ulepszenia właściwe jednemu państwu. Nazwy historyczne, liczby to wartości gry.
import { TECH0, TECHS } from './techs.ts';
import type { BT, UType } from './battle.ts';
export type EId = `e_${string}`;
type D = [f: string, base: BT, name: string, one: string, fire: number, charge: number, melee: number, def: number, mor: number, cost: number, up: number, hint: string];
const E: D[] = [
  ['pol', 'knight', 'Drużyna książęca', 'Drużyna', 0, 19, 14, 11, 80, 78, 7, 'Rycerze na utrzymaniu księcia. Rzadko uciekają.'],
  ['hre', 'knight', 'Ministeriałowie', 'Minister.', 0, 18, 13, 14, 72, 84, 7, 'Ciężkozbrojni służebni cesarza. Najlepszy pancerz jazdy.'],
  ['fra', 'knight', 'Rycerze królewscy', 'Królewscy', 0, 24, 13, 12, 76, 84, 8, 'Najgroźniejsza szarża w Europie.'],
  ['eng', 'spear', 'Wybrany fyrd', 'Fyrd', 0, 3, 9, 13, 68, 30, 3, 'Doborowa piechota hrabstw. Trzyma linię.'],
  ['sco', 'spear', 'Włócznicy z Galloway', 'Galloway', 0, 7, 10, 9, 70, 26, 2, 'Piechota, która sama szarżuje.'],
  ['den', 'axe', 'Tinglid', 'Tinglid', 0, 6, 12, 9, 74, 40, 4, 'Przyboczni króla z długimi toporami.'],
  ['nor', 'spear', 'Hird', 'Hird', 0, 3, 10, 11, 74, 34, 3, 'Drużyna królewska. Mur tarcz, który umie iść naprzód.'],
  ['swe', 'axe', 'Ledung z Roden', 'Ledung', 2, 6, 11, 8, 62, 24, 2, 'Wojownicy z łodzi. Tani i liczni.'],
  ['hun', 'harch', 'Szeklerzy', 'Szeklerzy', 10, 5, 7, 6, 60, 50, 4, 'Konni strażnicy granic. Celni i szybcy.'],
  ['rus', 'harch', 'Czarni Kłobucy', 'Kłobucy', 9, 6, 8, 6, 58, 50, 4, 'Stepowi sprzymierzeńcy książąt kijowskich.'],
  ['byz', 'axe', 'Gwardia wareska', 'Waregowie', 0, 5, 12, 10, 78, 56, 5, 'Najtwardsza piechota świata. Droga i nieustępliwa.'],
  ['ven', 'xbow', 'Kusznicy okrętowi', 'Okrętowi', 14, 0, 7, 7, 62, 44, 3, 'Strzelcy z galer. Przebijają kolczugi.'],
  ['cas', 'light', 'Caballeros villanos', 'Villanos', 2, 10, 9, 8, 66, 44, 4, 'Konni osadnicy z pogranicza.'],
  ['egy', 'bow', 'Gwardia sudańska', 'Sudańska', 9, 1, 6, 6, 60, 36, 3, 'Łucznicy, którzy nie boją się zwarcia.'],
  ['rum', 'harch', 'Gulamowie', 'Gulamowie', 8, 5, 8, 7, 64, 60, 5, 'Pancerni łucznicy konni sułtana.'],
  ['pap', 'knight', 'Rycerze świętego Piotra', 'Piotrowi', 0, 17, 12, 12, 84, 76, 7, 'Wasale Stolicy Apostolskiej. Walczą z przekonania.'],
  ['sic', 'knight', 'Konnica z Apulii', 'Apulia', 0, 21, 13, 11, 76, 82, 7, 'Potomkowie wikingów w siodle.'],
  ['alm', 'spear', 'Falanga Lamtuna', 'Lamtuna', 1, 2, 8, 12, 76, 30, 3, 'Zwarta piechota pustyni z długimi włóczniami.'],
  ['wal', 'bow', 'Łucznicy z Gwent', 'Gwent', 12, 0, 5, 4, 54, 28, 2, 'Łuki z wiązu, które przebijają drzwi.'],
  ['ire', 'axe', 'Ceithern', 'Ceithern', 6, 5, 11, 7, 64, 28, 3, 'Szybka piechota. Rzuca oszczepami przed zwarciem.'],
  ['zak', 'knight', 'Bracia rycerze', 'Bracia', 0, 19, 13, 12, 82, 84, 7, 'Śluby zakonne i żelazna karność. Nie łamią szyku.'],
  ['mon', 'harch', 'Tumen chana', 'Tumen', 9, 6, 7, 6, 66, 54, 4, 'Trzy konie na jeźdźca. Strzelają w pełnym galopie.'],
];
const NEED: Partial<Record<BT, [string, number]>> = { spear: ['kosz', 1], axe: ['kosz', 1], bow: ['luk', 1], xbow: ['luk', 1], light: ['staj', 1], harch: ['staj', 1], knight: ['staj', 2] };
const KIND: Partial<Record<BT, UType['kind']>> = { spear: 'inf', axe: 'inf', bow: 'mis', xbow: 'mis', light: 'cav', harch: 'cav', knight: 'cav' };
export const ELITE = Object.fromEntries(E.map(([f, base, name, one, fire, charge, melee, def, mor, cost, up, hint]) => ['e_' + f, { name, one, fire, charge, melee, def, mor, cost, up, kind: KIND[base]!, need: NEED[base], hint, base, only: f }])) as Record<EId, UType>;
export const eliteOf = (f: string) => ('e_' + f) as EId;

export type SK = 'fire' | 'charge' | 'melee' | 'def' | 'mor';
export const SKN: Record<SK, string> = { fire: 'ostrzał', charge: 'szarża', melee: 'zwarcie', def: 'obrona', mor: 'morale' };
export interface Up { name: string; b: BT[]; s: SK; v: number }
const u = (name: string, b: BT[], s: SK, v: number): Up => ({ name, b, s, v });
/** Trzy ulepszenia na państwo, w dowolnej kolejności. Obejmują też unikalną formację o tej samej podstawie. */
export const UPS: Record<string, [Up, Up, Up]> = {
  pol: [u('Kopie z proporcami', ['knight', 'light'], 'charge', 6), u('Pawęże mazowieckie', ['spear', 'levy'], 'def', 2), u('Łuki z rogu', ['bow'], 'fire', 2)],
  hre: [u('Kolczugi z Nadrenii', ['knight', 'axe'], 'def', 2), u('Miejskie cechy kuszników', ['xbow', 'bow'], 'fire', 2), u('Pokój ziemski', ['spear', 'levy'], 'mor', 10)],
  fra: [u('Kopia pod pachą', ['knight'], 'charge', 8), u('Turnieje', ['knight', 'light'], 'melee', 2), u('Milicje komun', ['spear', 'levy'], 'mor', 10)],
  eng: [u('Księga powinności', ['spear', 'levy'], 'melee', 2), u('Ćwiczenia łucznicze', ['bow'], 'fire', 3), u('Tarcze migdałowe', ['spear', 'axe'], 'def', 2)],
  sco: [u('Szyk jeża', ['spear'], 'def', 3), u('Okrzyk klanów', ['spear', 'levy', 'axe'], 'mor', 10), u('Topory z Hebrydów', ['axe'], 'melee', 3)],
  den: [u('Długie topory', ['axe'], 'melee', 3), u('Prawo drużyny', ['axe', 'spear'], 'mor', 10), u('Okrągłe tarcze', ['axe', 'spear'], 'def', 2)],
  nor: [u('Mur tarcz', ['spear', 'axe'], 'def', 2), u('Oszczepy przed zwarciem', ['spear', 'axe'], 'charge', 6), u('Sława skaldów', ['spear', 'axe', 'levy'], 'mor', 10)],
  swe: [u('Żelazo z Bergslagen', ['axe', 'spear'], 'melee', 2), u('Łuki myśliwskie', ['bow', 'axe'], 'fire', 2), u('Przysięga wiecu', ['axe', 'spear', 'levy'], 'mor', 10)],
  hun: [u('Łuki refleksyjne', ['harch', 'bow'], 'fire', 2), u('Pozorna ucieczka', ['harch', 'light'], 'charge', 6), u('Pancerze łuskowe', ['light', 'harch'], 'def', 2)],
  rus: [u('Hełmy i łuski', ['harch', 'light', 'knight'], 'def', 2), u('Czerwone tarcze', ['spear'], 'def', 3), u('Tabory', ['bow', 'spear', 'levy'], 'mor', 10)],
  byz: [u('Podręczniki wojskowe', ['spear', 'axe', 'xbow'], 'mor', 10), u('Katafrakci', ['knight'], 'def', 3), u('Ostrzał nad głowami', ['bow', 'harch'], 'fire', 2)],
  ven: [u('Hartowane bełty', ['xbow'], 'fire', 3), u('Pawęże galerowe', ['xbow', 'spear'], 'def', 2), u('Zaciąg dalmatyński', ['spear', 'light'], 'melee', 2)],
  cas: [u('Jazda na modłę pogranicza', ['light'], 'charge', 6), u('Przywileje osadnicze', ['spear', 'light', 'levy'], 'mor', 10), u('Stal z Toledo', ['knight', 'light', 'axe'], 'melee', 2)],
  egy: [u('Łuki kompozytowe', ['bow', 'harch'], 'fire', 2), u('Kwatery gwardii', ['bow', 'spear'], 'mor', 10), u('Damasceńskie ostrza', ['spear', 'light', 'axe'], 'melee', 2)],
  rum: [u('Pierścień łucznika', ['harch', 'bow'], 'fire', 2), u('Zbroje lamelkowe', ['harch', 'light'], 'def', 2), u('Duch gazi', ['harch', 'light', 'levy'], 'mor', 10)],
  pap: [u('Święte chorągwie', ['knight', 'spear', 'levy'], 'mor', 12), u('Zaciąg lombardzki', ['spear', 'xbow'], 'def', 2), u('Kondotierzy', ['knight', 'light'], 'melee', 2)],
  sic: [u('Konie z Apulii', ['knight', 'light'], 'charge', 6), u('Saraceńscy łucznicy', ['bow'], 'fire', 3), u('Długie kolczugi', ['knight', 'spear'], 'def', 2)],
  alm: [u('Bębny wojenne', ['spear', 'levy', 'light'], 'mor', 12), u('Tarcze z antylopy', ['spear', 'light'], 'def', 2), u('Oszczepnicy', ['spear', 'levy'], 'fire', 2)],
  wal: [u('Wiązowe łuki', ['bow'], 'fire', 3), u('Zasadzki', ['spear', 'light'], 'charge', 6), u('Pieśni bardów', ['bow', 'spear', 'levy'], 'mor', 10)],
  zak: [u('Płaszcze z krzyżem', ['knight', 'spear'], 'mor', 14), u('Warsztaty zamkowe', ['xbow'], 'fire', 4), u('Turkopole', ['light'], 'charge', 6)],
  mon: [u('Jedwabne koszule', ['harch', 'light'], 'def', 2), u('Wielkie polowania', ['harch'], 'fire', 2), u('Prawo stepu', ['harch', 'light', 'levy'], 'mor', 12)],
  ire: [u('Osadnicy z Dublina', ['axe', 'spear'], 'def', 2), u('Oszczepy myśliwskie', ['axe', 'levy'], 'fire', 2), u('Topory norweskie', ['axe'], 'melee', 3)],
};
export const UP_COST = [240, 420, 650], UP_YEARS = 3;
/** Dodatek do cechy oddziału o podstawie b. */
export const bonus = (f: string, own: number[] | undefined, b: BT, s: SK) => { let t = 0; if (own) for (const i of own) { const q = i >= TECH0 ? TECHS[i - TECH0]?.u : UPS[f]?.[i]; if (q && q.s === s && q.b.includes(b)) t += q.v; } return t; };
