// Spis 30 odkryć. Same dane. Lata są przybliżone i służą tempu gry.
import type { BT } from './battle.ts'; import type { SK } from './elite.ts';
export type Branch = 'woj' | 'gos' | 'pan';
export type Fx = 'tax' | 'trade' | 'mine' | 'cap' | 'calm' | 'loy' | 'fame' | 'pop' | 'build' | 'pay' | 'fleet' | 'siege' | 'gar' | 'pts';
export interface Tech { b: Branch; t: number; y: number; name: string; hint: string; fx?: Partial<Record<Fx, number>>; u?: { b: BT[]; s: SK; v: number } }
export const BRANCH: Record<Branch, string> = { woj: 'Wojna', gos: 'Gospodarka', pan: 'Państwo' };
const T = (b: Branch, t: number, y: number, name: string, hint: string, fx?: Tech['fx'], u?: Tech['u']): Tech => ({ b, t, y, name, hint, ...(fx ? { fx } : {}), ...(u ? { u } : {}) });
/** Kolejność jest zapisywana w grze: nowe odkrycia dopisuj wyłącznie na końcu. */
export const TECHS: Tech[] = [
  T('woj', 1, 1080, 'Kopia pod pachą', 'Lekka jazda i rycerstwo: szarża +3.', undefined, { b: ['light', 'knight'], s: 'charge', v: 3 }),
  T('woj', 1, 1080, 'Okute tarcze', 'Włócznicy i ruszenie: obrona +1.', undefined, { b: ['spear', 'levy'], s: 'def', v: 1 }),
  T('woj', 2, 1120, 'Kusza ze strzemieniem', 'Kusznicy: ostrzał +2.', undefined, { b: ['xbow'], s: 'fire', v: 2 }),
  T('woj', 2, 1130, 'Kamienne zamki', 'Załogi większe o 15%.', { gar: 15 }),
  T('woj', 3, 1180, 'Machiny z przeciwwagą', 'Oblężenia szybsze o 20%.', { siege: 20 }),
  T('woj', 3, 1190, 'Szkoła podjazdów', 'Lekka jazda i łucznicy konni: morale +8.', undefined, { b: ['light', 'harch'], s: 'mor', v: 8 }),
  T('woj', 4, 1250, 'Płaty na kolczudze', 'Rycerstwo i topornicy: obrona +1.', undefined, { b: ['knight', 'axe'], s: 'def', v: 1 }),
  T('woj', 4, 1260, 'Służba za żołd', 'Żołd niższy o 8%.', { pay: 8 }),
  T('woj', 5, 1340, 'Kuźnie płatnerzy', 'Rycerstwo i włócznicy: obrona +2.', undefined, { b: ['knight', 'spear'], s: 'def', v: 2 }),
  T('woj', 5, 1370, 'Prochownie', 'Oblężenia szybsze o 30%.', { siege: 30 }),
  T('gos', 1, 1080, 'Trójpolówka', 'Podatek z ziemi +5%.', { tax: 5 }),
  T('gos', 1, 1080, 'Młyny wodne', 'Ludność rośnie szybciej.', { pop: 3 }),
  T('gos', 2, 1110, 'Pług z odkładnicą', 'Podatek z ziemi +6%.', { tax: 6 }),
  T('gos', 2, 1130, 'Wielkie jarmarki', 'Handel w prowincjach +15%.', { trade: 15 }),
  T('gos', 3, 1180, 'Głębokie szyby', 'Kopalnie: +6 grzywien za poziom.', { mine: 6 }),
  T('gos', 3, 1190, 'Listy kupieckie', 'Handel w prowincjach +15%.', { trade: 15 }),
  T('gos', 4, 1230, 'Lokacje miast', 'Budowa tańsza o 15%.', { build: 15 }),
  T('gos', 4, 1250, 'Igła magnetyczna', 'Utrzymanie floty niższe o 40%.', { fleet: 40 }),
  T('gos', 5, 1320, 'Podwójna księga', 'Podatek z ziemi +8%.', { tax: 8 }),
  T('gos', 5, 1330, 'Wielkie żaglowce', 'Handel w prowincjach +20%.', { trade: 20 }),
  T('pan', 1, 1080, 'Kancelaria pisarzy', 'Dwór ogarnia prowincję więcej.', { cap: 1 }),
  T('pan', 1, 1080, 'Kroniki dworskie', 'Stosunki z innymi państwami +3.', { fame: 3 }),
  T('pan', 2, 1110, 'Spis ziem i ludzi', 'Podatek z ziemi +4%.', { tax: 4 }),
  T('pan', 2, 1130, 'Szkoły przy świątyniach', 'Punkty nauki: +1,5 rocznie.', { pts: 1.5 }),
  T('pan', 3, 1180, 'Wiece i zjazdy', 'Wierność rodów +4.', { loy: 4 }),
  T('pan', 3, 1200, 'Spisane prawa', 'Niepokój −3.', { calm: 3 }),
  T('pan', 4, 1240, 'Namiestnicy', 'Dwór ogarnia 2 prowincje więcej.', { cap: 2 }),
  T('pan', 4, 1270, 'Stałe poselstwa', 'Stosunki z innymi państwami +5.', { fame: 5 }),
  T('pan', 5, 1320, 'Uczeni prawnicy', 'Niepokój −3, punkty nauki +2.', { calm: 3, pts: 2 }),
  T('pan', 5, 1350, 'Szpitale miejskie', 'Ludność rośnie szybciej.', { pop: 5 }),
];
/** Dodatek z odkryć do cechy oddziału. Numery odkryć w liście ulepszeń zaczynają się od 100. */
export const TECH0 = 100;
