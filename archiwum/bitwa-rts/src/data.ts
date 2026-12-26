// Dane gry: typy oddziałów, armie, mapy. Jednostki: metry, sekundy.
export type Cls = 'inf' | 'cav' | 'mis';
export interface Kind {
  name: string; short: string; cls: Cls; mounted: boolean;
  men: number; hp: number; atk: number; def: number; armor: number; charge: number;
  walk: number; run: number; morale: number; spear: boolean; sp: number; reach: number; files: number;
  range: number; ammo: number; reload: number; matk: number;
  hint: string;
}
const base = { mounted: false, hp: 2, spear: false, sp: 1.9, reach: 2.2, files: 15, range: 0, ammo: 0, reload: 0, matk: 0 };
const cav = { ...base, cls: 'cav' as Cls, mounted: true, hp: 3, sp: 3.3, reach: 3, files: 12 };

export const KINDS = {
  spear: { ...base, name: 'Włócznicy', short: 'Włócznie', cls: 'inf', men: 60, atk: 7, def: 11, armor: 6, charge: 1, walk: 4.6, run: 7.4, morale: 58, spear: true, reach: 2.9, hint: 'Zatrzymują szarżę jazdy, jeśli stoją przodem.' },
  axe: { ...base, name: 'Topornicy', short: 'Topory', cls: 'inf', men: 60, atk: 11, def: 8, armor: 6, charge: 4, walk: 4.8, run: 7.8, morale: 62, hint: 'Przełamują piechotę. Bez osłony giną od szarży.' },
  bow: { ...base, name: 'Łucznicy', short: 'Łuki', cls: 'mis', men: 48, atk: 4, def: 4, armor: 2, charge: 0, walk: 5, run: 8.2, morale: 48, files: 16, range: 135, ammo: 26, reload: 4.6, matk: 7, hint: 'Daleki zasięg, słabi przeciw pancerzom.' },
  xbow: { ...base, name: 'Kusznicy', short: 'Kusze', cls: 'mis', men: 48, atk: 5, def: 6, armor: 4, charge: 0, walk: 4.7, run: 7.6, morale: 52, files: 16, range: 115, ammo: 20, reload: 7.5, matk: 13, hint: 'Przebijają pancerze, ale strzelają powoli.' },
  knight: { ...cav, name: 'Rycerstwo', short: 'Rycerze', men: 32, atk: 12, def: 11, armor: 11, charge: 13, walk: 7, run: 14.5, morale: 70, hint: 'Szarżuj z rozpędu w bok lub tył, potem wycofaj i powtórz.' },
  light: { ...cav, name: 'Lekka jazda', short: 'Lekka', men: 34, atk: 9, def: 8, armor: 5, charge: 8, walk: 8, run: 17.5, morale: 56, hint: 'Poluje na strzelców i dobija uciekających.' },
  harchers: { ...cav, name: 'Łucznicy konni', short: 'Konni', cls: 'mis', men: 30, atk: 5, def: 6, armor: 3, charge: 2, walk: 8, run: 17.5, morale: 50, range: 80, ammo: 28, reload: 4.4, matk: 7, hint: 'Strzelają w ruchu i same odskakują od wroga.' },
  general: { ...cav, name: 'Dowódca', short: 'Dowódca', men: 20, hp: 4, atk: 13, def: 13, armor: 12, charge: 13, walk: 7, run: 14.5, morale: 85, files: 10, hint: 'Podnosi morale w promieniu 90 m. Jego śmierć uderza w całą armię.' },
} satisfies Record<string, Kind>;
export type KindId = keyof typeof KINDS;

export interface UnitDef { kind: KindId; name?: string; col: number; row: number }
export interface Faction { id: string; name: string; gen: string; color: string; dark: string; ink: string; units: UnitDef[] }

// col: pozycja w szeregu (0 = środek), row: 0 strzelcy, 1 piechota, 2 odwód
export const FACTIONS: Record<'pol' | 'teu', Faction> = {
  pol: {
    id: 'pol', name: 'Królestwo Polskie', gen: 'Polacy', color: '#b3202c', dark: '#5e1119', ink: '#fff4e6',
    units: [
      { kind: 'spear', col: -1.5, row: 1 }, { kind: 'axe', name: 'Piechota z toporami', col: -.5, row: 1 }, { kind: 'spear', col: .5, row: 1 }, { kind: 'spear', col: 1.5, row: 1 },
      { kind: 'bow', col: -.7, row: 0 }, { kind: 'xbow', col: .7, row: 0 },
      { kind: 'knight', name: 'Rycerstwo koronne', col: 3.1, row: 1 }, { kind: 'knight', name: 'Rycerstwo ziemskie', col: -3.1, row: 1 }, { kind: 'light', name: 'Jazda litewska', col: 3.2, row: 2 }, { kind: 'harchers', name: 'Tatarzy', col: -3.2, row: 0 },
      { kind: 'general', name: 'Chorągiew królewska', col: 0, row: 2 },
    ],
  },
  teu: {
    id: 'teu', name: 'Zakon Krzyżacki', gen: 'Krzyżacy', color: '#ece7da', dark: '#23211f', ink: '#1b1a19',
    units: [
      { kind: 'spear', name: 'Knechci z włóczniami', col: -1.5, row: 1 }, { kind: 'axe', name: 'Knechci z toporami', col: -.5, row: 1 }, { kind: 'axe', name: 'Knechci z toporami', col: .5, row: 1 }, { kind: 'spear', name: 'Knechci z włóczniami', col: 1.5, row: 1 },
      { kind: 'xbow', col: -.7, row: 0 }, { kind: 'xbow', col: .7, row: 0 },
      { kind: 'knight', name: 'Bracia rycerze', col: -3.1, row: 1 }, { kind: 'knight', name: 'Goście Zakonu', col: 3.1, row: 1 }, { kind: 'light', name: 'Turkopole', col: 3.2, row: 2 },
      { kind: 'general', name: 'Wielki mistrz', col: 0, row: 2 },
    ],
  },
};
export type FactionId = keyof typeof FACTIONS;

export type Blob = [x: number, y: number, rx: number, ry: number, h?: number];
export interface MapDef { name: string; hint: string; hills: Blob[]; woods: Blob[]; mud: Blob[]; tone: [number, number, number] }
export const W = 640, H = 460;
export const MAPS = {
  fields: { name: 'Pola', hint: 'Otwarty teren. Raj dla jazdy.', hills: [[180, 230, 130, 80, 7], [470, 240, 110, 70, 6]], woods: [[40, 120, 60, 60], [610, 350, 60, 70]], mud: [], tone: [.50, .52, .28] },
  hills: { name: 'Wzgórza', hint: 'Kto zajmie grzbiet, ten strzela dalej i bije mocniej.', hills: [[320, 235, 170, 55, 17], [90, 330, 100, 80, 10], [560, 130, 100, 80, 10]], woods: [[120, 215, 70, 40], [520, 245, 65, 42]], mud: [], tone: [.56, .50, .29] },
  marsh: { name: 'Mokradła', hint: 'Błoto w środku zabija impet szarży.', hills: [[110, 90, 120, 80, 8], [530, 370, 120, 80, 8]], woods: [[50, 235, 45, 55], [590, 225, 45, 55], [320, 50, 70, 26], [320, 410, 70, 26]], mud: [[225, 232, 85, 31], [415, 228, 85, 31]], tone: [.42, .48, .29] },
} satisfies Record<string, MapDef>;
export type MapId = keyof typeof MAPS;
