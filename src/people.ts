// Dwór: władcy, rodziny, wiek, śmierć, charakter i brzemię. Bez DOM.
import { FACTIONS } from './factions.ts';
import { atWar, enemies, fac, lands, roll, type Army, type State } from './game.ts';
import { remember, strength, say } from './diplo.ts';
import { lawOf, partition } from './nobles.ts';
import { CROWNS } from './faith.ts';
export type Skill = 'war' | 'gov' | 'dip' | 'int';
export const SKILLS: Record<Skill, [string, string]> = { war: ['Wojna', 'Dowodzenie, gdy sam prowadzi armię.'], gov: ['Zarząd', 'Każdy punkt powyżej 5 to +1,5% dochodu.'], dip: ['Dyplomacja', 'Punkty powyżej 5 poprawiają stosunki.'], int: ['Intryga', 'Każdy punkt powyżej 5 zmniejsza niepokój.'] };
export type Trait = 'amb' | 'skr' | 'sro' | 'mil' | 'hoj' | 'ska' | 'wal' | 'ost' | 'pob' | 'cyn';
export const TRAITS: Record<Trait, { m: string; f: string; anti: Trait; bad: string; good: string }> = {
  amb: { m: 'Ambitny', f: 'Ambitna', anti: 'skr', bad: 'długi pokój', good: 'zdobyta prowincja' }, skr: { m: 'Skromny', f: 'Skromna', anti: 'amb', bad: 'wojna bez powodu', good: 'spokojny rok' },
  sro: { m: 'Srogi', f: 'Sroga', anti: 'mil', bad: 'pokój bez warunków', good: 'udany szturm' }, mil: { m: 'Miłosierny', f: 'Miłosierna', anti: 'sro', bad: 'szturm i wysoki podatek', good: 'zawarty pokój' },
  hoj: { m: 'Hojny', f: 'Hojna', anti: 'ska', bad: 'pełny skarbiec (ponad 1500)', good: 'podarunek' }, ska: { m: 'Skąpy', f: 'Skąpa', anti: 'hoj', bad: 'podarunek i długi', good: 'skarbiec ponad 1000' },
  wal: { m: 'Waleczny', f: 'Waleczna', anti: 'ost', bad: 'płacenie za pokój', good: 'wygrana bitwa' }, ost: { m: 'Ostrożny', f: 'Ostrożna', anti: 'wal', bad: 'wojna z silniejszym', good: 'spokojny rok' },
  pob: { m: 'Pobożny', f: 'Pobożna', anti: 'cyn', bad: 'wojna ze współwyznawcami', good: 'ukończona świątynia' }, cyn: { m: 'Cyniczny', f: 'Cyniczna', anti: 'pob', bad: 'nic', good: 'każdy rok' },
};
const TR = Object.keys(TRAITS) as Trait[];
export interface Person { id: number; f: string; name: string; no?: number; sex: 0 | 1; born: number; sk: Record<Skill, number>; tr: Trait[]; blood: boolean; pa?: number; ma?: number; gp?: number; sp?: number; from?: string }
export interface Court { ppl: Person[]; king: Record<string, number>; since: Record<string, number>; shaky: Record<string, number>; load: Record<string, number>; seen: Record<string, number>; nid: number; news: string[]; calm: Record<string, number> }

// ---------- imiona ----------
const M: Record<string, string> = { pol: 'Bolesław,Mieszko,Kazimierz,Władysław,Henryk,Leszek,Zbigniew,Przemysł', hre: 'Henryk,Konrad,Otto,Fryderyk,Filip,Ludwik,Rudolf', fra: 'Ludwik,Filip,Karol,Robert,Hugon,Jan', eng: 'Wilhelm,Henryk,Ryszard,Edward,Stefan,Jan,Robert', sco: 'Malcolm,Dawid,Aleksander,Wilhelm,Donald,Duncan,Edgar', den: 'Kanut,Waldemar,Eryk,Olaf,Harald,Krzysztof,Swen,Mikołaj', nor: 'Olaf,Magnus,Haakon,Sigurd,Sverre,Inge,Eystein,Harald', swe: 'Inge,Eryk,Kanut,Magnus,Karol,Sverker,Birger,Filip', hun: 'Bela,Stefan,Gejza,Andrzej,Władysław,Emeryk,Koloman,Salomon', rus: 'Włodzimierz,Jarosław,Izjasław,Światosław,Wsiewołod,Mścisław,Jurij,Roman', byz: 'Aleksy,Jan,Manuel,Andronik,Izaak,Michał,Konstantyn,Teodor', ven: 'Domenico,Vitale,Pietro,Enrico,Marino,Jacopo,Lorenzo,Ordelafo', cas: 'Alfons,Sancho,Ferdynand,Henryk,Piotr,Jan,Garcia', egy: 'al-Hasan,Ali,Ismail,Jusuf,Ahmad,Salih,Umar', rum: 'Kaykaus,Masud,Sulejman,Melikszach,Kajchusrau,Kajkubad,Mahmud', pap: 'Urban,Paschalis,Grzegorz,Aleksander,Innocenty,Klemens,Honoriusz,Celestyn', sic: 'Roger,Robert,Wilhelm,Boemund,Tankred,Drogo,Szymon', alm: 'Ali,Taszfin,Ibrahim,Ishak,Jusuf,Umar,Sir', wal: 'Gruffudd,Owain,Llywelyn,Dafydd,Rhys,Madog,Cadwallon', ire: 'Muircheartach,Diarmait,Toirdelbach,Brian,Conchobar,Donnchad,Domnall', zak: 'Herman,Konrad,Winrich,Ulryk,Ludolf,Dietrich,Kuno,Burchard', mon: 'Batu,Berke,Tokta,Uzbek,Dżanibek,Mamaj,Tochtamysz,Edygej' };
const W: Record<string, string> = { slav: 'Agnieszka,Judyta,Wiesława,Salomea,Elżbieta,Dobrawa,Anna,Eufrozyna', lat: 'Matylda,Blanka,Adela,Konstancja,Eleonora,Izabela,Joanna,Berta', nord: 'Ingeborga,Astrid,Małgorzata,Ragnhilda,Krystyna,Zygryda,Helga', ort: 'Anna,Teodora,Irena,Zoe,Maria,Eudoksja,Helena', isl: 'Fatima,Zajnab,Aisza,Maryam,Chadidża,Safija,Laila' };
const WC = (f: string) => ['pol', 'rus', 'hun'].includes(f) ? 'slav' : ['nor', 'swe', 'den'].includes(f) ? 'nord' : f === 'byz' ? 'ort' : ['egy', 'rum', 'alm', 'mon'].includes(f) ? 'isl' : 'lat';
/** Ilu władców o tym imieniu było do 1080 r., razem z panującym. */
const SEEN: Record<string, string> = { pol: 'Bolesław2,Mieszko2,Kazimierz1,Władysław1', hre: 'Henryk4,Konrad2,Otto3', fra: 'Filip1,Robert2,Ludwik5,Henryk1,Hugon1,Karol3', eng: 'Wilhelm1,Edward1', sco: 'Malcolm3,Duncan1,Donald2', den: 'Kanut4,Harald3,Swen2', nor: 'Olaf3,Magnus2,Harald3', hun: 'Władysław1,Stefan1,Bela1,Gejza1,Andrzej1', byz: 'Aleksy0,Jan1,Michał7,Konstantyn10,Izaak1', cas: 'Alfons6,Sancho2,Ferdynand1', pap: 'Grzegorz7,Aleksander2,Urban1,Paschalis1,Innocenty1,Klemens2,Honoriusz2,Celestyn1', rus: 'Włodzimierz1,Jarosław1,Izjasław1,Światosław2,Wsiewołod1', sic: '' };
const ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
/** Znani krewni w 1080 r.: imię, rok urodzenia, pokrewieństwo (s syn, d córka, b brat, n bratanek, k krewny, z żona). Daty często przybliżone. */
const KIN: Record<string, string> = { pol: 'Judyta 1058 z,Zbigniew 1073 s', hre: 'Berta 1051 z,Konrad 1074 s,Agnieszka 1072 d', fra: 'Berta 1055 z,Konstancja 1078 d,Hugon 1057 b', eng: 'Matylda 1031 z,Robert 1052 s,Wilhelm 1056 s,Henryk 1068 s,Adela 1067 d', sco: 'Małgorzata 1045 z,Duncan 1060 s,Edgar 1074 s,Aleksander 1078 s,Edyta 1080 d', den: 'Adela 1064 z,Olaf 1050 b,Eryk 1060 b', nor: 'Ingeryda 1052 z,Magnus 1073 s', swe: 'Helena 1055 z,Halsten 1049 b,Krystyna 1076 d', hun: 'Adelajda 1056 z,Koloman 1070 n,Almos 1075 n', rus: 'Anna 1050 z,Włodzimierz 1053 s,Rościsław 1070 s', byz: 'Maria 1053 z,Aleksy 1057 k,Izaak 1050 k', cas: 'Konstancja 1046 z,Urraca 1080 d,Garcia 1042 b', egy: 'Nizar 1045 s,Ahmad 1074 s', rum: 'Kylydż Arslan 1079 s', sic: 'Sykelgaita 1040 z,Boemund 1054 s,Roger 1060 s,Emma 1063 d', alm: 'Zajnab 1040 z,Tamim 1062 s', wal: 'Gruffudd 1055 k', ire: 'Muircheartach 1050 s,Diarmait 1055 s' };
const BORN: Record<string, number> = { pol: 1043, hre: 1050, fra: 1052, eng: 1028, sco: 1031, den: 1042, nor: 1050, swe: 1048, hun: 1046, rus: 1030, byz: 1002, ven: 1030, cas: 1040, egy: 1029, rum: 1045, pap: 1020, sic: 1015, alm: 1020, wal: 1044, ire: 1009 };
const TR0: Record<string, Trait[]> = { pol: ['ost', 'pob'], hre: ['amb', 'cyn'], fra: ['ost', 'cyn'], eng: ['sro', 'amb'], sco: ['wal', 'amb'], den: ['pob', 'amb'], nor: ['skr', 'mil'], swe: ['pob', 'wal'], hun: ['pob', 'wal'], rus: ['skr', 'ost'], byz: ['hoj', 'ost'], ven: ['hoj', 'amb'], cas: ['amb', 'wal'], egy: ['skr', 'hoj'], rum: ['amb', 'wal'], pap: ['pob', 'sro'], sic: ['amb', 'cyn'], alm: ['pob', 'skr'], wal: ['wal'], ire: ['amb'] };
/** Umiejętności władców z 1080 r.: wojna, zarząd, dyplomacja, intryga. Ocena autorska, nie źródłowa. */
const SK0: Record<string, string> = { pol: '4663', hre: '7648', fra: '4666', eng: '9846', sco: '7554', den: '6643', nor: '4784', swe: '6554', hun: '8775', rus: '5775', byz: '5355', ven: '5876', cas: '8767', egy: '3353', rum: '8656', pap: '3658', sic: '9658', alm: '9766', wal: '6645', ire: '7657' };
/** Tron z wyboru: następca nie pochodzi z rodziny. */
export const ELECT = new Set(['pap', 'ven', 'zak']);

// ---------- odczyt ----------
export const NO_COURT = (): Court => ({ ppl: [], king: {}, since: {}, shaky: {}, load: {}, seen: {}, nid: 1, news: [], calm: {} });
export const person = (s: State, id?: number) => id === undefined ? undefined : s.court.ppl.find(p => p.id === id);
export const king = (s: State, f: string) => person(s, s.court.king[f]);
export const ageOf = (s: State, p: Person) => s.year - p.born;
export const fullName = (p: Person) => p.name + (p.no ? ' ' + (ROM[p.no] ?? p.no) : '');
export const rulerName = (s: State, f: string) => { const k = king(s, f); return k ? fullName(k) : fac(f)!.ruler; };
export const rulerTitle = (s: State, f: string) => { const t = fac(f)!.title, k = king(s, f); if (s.rel?.crown[f] && CROWNS[f]) return CROWNS[f][k?.sex ?? 0]; return k?.sex ? ({ 'książę': 'księżna', 'król': 'królowa', 'król Niemiec': 'królowa Niemiec', 'wielki książę': 'wielka księżna', cesarz: 'cesarzowa', 'książę Apulii': 'księżna Apulii' } as Record<string, string>)[t] ?? t : t; };
export const has = (s: State, f: string, t: Trait) => !!king(s, f)?.tr.includes(t);
export const load = (s: State, f: string) => s.court.load[f] ?? 0;
/** Umiejętność panującego. Za dziecko rządzi regent, a ciężkie brzemię odbiera siły. */
export function rule(s: State, f: string, k: Skill) { const p = king(s, f); if (!p) return 5; return Math.max(0, (ageOf(s, p) < 16 ? 3 : p.sk[k]) - (load(s, f) >= 75 ? 2 : load(s, f) >= 50 ? 1 : 0)); }
export const family = (s: State, f: string) => s.court.ppl.filter(p => p.f === f);
export function relation(s: State, p: Person): string {
  const k = king(s, p.f); if (!k) return 'dworzanin'; const w = p.sex; if (p.id === k.id) return 'panujący'; if (k.sp === p.id) return w ? 'żona' : 'mąż'; if (p.pa === k.id || p.ma === k.id) return w ? 'córka' : 'syn'; if (k.pa === p.id) return 'ojciec'; if (k.ma === p.id) return 'matka';
  if (k.pa !== undefined && k.pa === p.pa) return w ? 'siostra' : 'brat'; if (p.gp === k.id) return w ? 'wnuczka' : 'wnuk'; if (p.gp !== undefined && p.gp === k.pa) return w ? 'bratanica' : 'bratanek'; const m = person(s, p.sp); if (!p.blood && m && m.id !== k.id) return w ? `żona: ${m.name}` : `mąż: ${m.name}`; return w ? 'krewna' : 'krewny';
}
/** Kolejka do tronu według prawa: pierworodztwo, seniorat albo elekcja w rodzie. Wskazany następca ma pierwszeństwo (w elekcji: przewagę). */
export function heirs(s: State, f: string): Person[] {
  if (ELECT.has(f)) return []; const k = s.court.king[f], K = person(s, k); const rank = (p: Person) => (p.pa === k || p.ma === k ? 0 : p.gp === k ? 1 : K && K.pa !== undefined && p.pa === K.pa ? 2 : K && K.pa !== undefined && p.gp === K.pa ? 3 : 4) + (p.sex ? 5 : 0);
  const l = family(s, f).filter(p => p.blood && p.id !== k), law = lawOf(s, f), w = s.nob.will[f], kid = (p: Person) => ageOf(s, p) < 16 ? 1 : 0, vote = (p: Person) => p.sk.war + p.sk.gov + p.sk.dip + p.sk.int + (p.id === w ? 8 : 0) - rank(p) * 1.5 - kid(p) * 12 - p.sex * 8;
  if (law === 'elek') return l.sort((a, b) => vote(b) - vote(a) || a.born - b.born || a.id - b.id); const old = law === 'sen';
  return l.sort((a, b) => +(b.id === w) - +(a.id === w) || (old ? a.sex - b.sex || kid(a) - kid(b) || a.born - b.born : rank(a) - rank(b) || a.born - b.born) || a.id - b.id);
}
export const kin = (s: State, a: string, b: string) => s.court.ppl.some(p => p.from && ((p.f === a && p.from === b) || (p.f === b && p.from === a)));

// ---------- tworzenie ----------
const pick = <T>(r: () => number, l: T[]) => l[Math.floor(r() * l.length)];
function traits(r: () => number, pa?: Person, ma?: Person): Trait[] { const o: Trait[] = []; for (const q of [...(pa?.tr ?? []), ...(ma?.tr ?? [])]) if (r() < .22 && !o.includes(q) && !o.includes(TRAITS[q].anti) && o.length < 2) o.push(q); while (o.length < 2) { const q = pick(r, TR); if (!o.includes(q) && !o.includes(TRAITS[q].anti)) o.push(q); } return o; }
const skills = (r: () => number, pa?: Person, ma?: Person) => Object.fromEntries((Object.keys(SKILLS) as Skill[]).map(k => { const b = pa && ma ? (pa.sk[k] + ma.sk[k]) / 2 * .4 + 3 : 5; return [k, Math.max(1, Math.min(10, Math.round(b + (r() + r() - 1) * 5)))]; })) as Record<Skill, number>;
function add(s: State, r: () => number, f: string, sex: 0 | 1, born: number, o: Partial<Person> = {}, pa?: Person, ma?: Person): Person {
  const l = (sex ? W[WC(f)] : M[f]).split(','), used = family(s, f).map(p => p.name.split(' ')[0]), free = l.filter(n => !used.includes(n)); const p: Person = { id: s.court.nid++, f, name: pick(r, free.length ? free : l), sex, born, sk: skills(r, pa, ma), tr: traits(r, pa, ma), blood: true, ...o }; if (pa) { p.pa = pa.id; if (pa.pa !== undefined) p.gp = pa.pa; } if (ma) p.ma = ma.id; if (ma?.blood && !pa?.blood && ma.pa !== undefined) p.gp = ma.pa; s.court.ppl.push(p); return p;
}
export function initCourt(s: State) {
  s.court = NO_COURT(); const r = roll(s); for (const F of FACTIONS) {
    if (F.late) continue; const f = F.id, k = add(s, r, f, 0, BORN[f], { name: F.ruler, tr: [...TR0[f]], sk: Object.fromEntries((Object.keys(SKILLS) as Skill[]).map((q, i) => [q, +SK0[f][i]])) as Record<Skill, number> }); const pa = s.court.nid++; k.pa = pa; s.court.king[f] = k.id; s.court.since[f] = 1070; s.court.load[f] = 10;
    for (const e of (SEEN[f] ?? '').split(',').filter(Boolean)) { const [, n, c] = e.match(/^(\D+)(\d+)$/)!; s.court.seen[f + n] = +c; }
    for (const e of (KIN[f] ?? '').split(',').filter(Boolean)) { const [, name, y, t] = e.match(/^(.*) (\d+) (\w)$/)!, p = add(s, r, f, t === 'z' || t === 'd' ? 1 : 0, +y, { name }); if (t === 'z') { p.blood = false; p.sp = k.id; k.sp = p.id; } if (t === 's' || t === 'd') p.pa = k.id, p.gp = pa; if (t === 'b') p.pa = pa; if (t === 'n') p.gp = pa; }
    if (s.year > 1080) k.born += s.year - 1080 - Math.min(20, s.year - 1080);
  }
}
/** Nowy panujący spoza rodu: z wyboru albo po wygaśnięciu dynastii. */
const outsider = (s: State, r: () => number, f: string) => add(s, r, f, 0, s.year - (ELECT.has(f) ? 46 : 26) - Math.floor(r() * 16));
function crown(s: State, f: string, p: Person) { const c = s.court; c.king[f] = p.id; c.since[f] = s.year; c.load[f] = 10; c.calm[f] = 0; const n = c.seen[f + p.name] = (c.seen[f + p.name] ?? 0) + 1; if (!p.no && (n > 1 || ['pol', 'hre', 'fra', 'eng', 'sco', 'hun', 'byz', 'cas', 'pap', 'sic'].includes(f))) p.no = n; }
function succeed(s: State, r: () => number, f: string, dead: Person, h: Person[]) {
  const old = fullName(dead); let p = h[0], end = false; if (!p) { if (!ELECT.has(f)) { end = true; s.court.ppl = s.court.ppl.filter(q => q.f !== f); } p = outsider(s, r, f); } crown(s, f, p); const child = ageOf(s, p) < 16; s.court.shaky[f] = s.year + (end || child ? 6 : 3);
  const t = `Umiera ${old}. ${end ? 'Ród wygasa. Możni wybierają nową dynastię' : ELECT.has(f) ? 'Wybór pada na nową osobę' : child ? `Tron obejmuje dziecko (${ageOf(s, p)} l.)` : 'Nowe rządy'}: ${fullName(p)}.`; if (f === s.player) { s.log.push(t); } else say(s, `${fac(f)!.name}: ${t[0].toLowerCase() + t.slice(1)}`);
  const q = partition(s, f); if (q && f === s.player) s.log.push(q);
}
/** Tron zdobyty siłą. Obalony władca znika, a bez pretendenta z rodu rządy bierze nowa dynastia. */
export function usurp(s: State, r: () => number, f: string, who: number | undefined, name: string) {
  const k = king(s, f); let p = person(s, who); if (p && (p.f !== f || p === k)) p = undefined; if (k) { delete s.court.king[f]; die(s, r, k); } if (!p) { s.court.ppl = s.court.ppl.filter(q => q.f !== f); for (const a of s.armies) if (a.f === f && a.who !== undefined) { delete a.who; a.skill = Math.floor(r() * 3); } p = add(s, r, f, 0, s.year - 38, { name }); } crown(s, f, p); s.court.shaky[f] = s.year + 3; partition(s, f);
}
/** Śmierć osoby. Zdejmuje ją z drzewa, z armii i, jeśli trzeba, z tronu. */
export function die(s: State, r: () => number, p: Person, how = '') {
  const c = s.court, f = p.f; if (!c.ppl.includes(p)) return; const h = c.king[f] === p.id ? heirs(s, f) : null; c.ppl = c.ppl.filter(q => q !== p); for (const q of c.ppl) if (q.sp === p.id) delete q.sp; for (const a of s.armies) if (a.who === p.id) { delete a.who; a.name = pick(r, M[f].split(',')); a.skill = Math.floor(r() * 3); }
  if (f === s.player && !h) c.news.push(`Umiera ${fullName(p)}${how}.`); if (h) { if (lands(s, f).length) succeed(s, r, f, p, h); else delete c.king[f]; } else if (p.pa === c.king[f] && p.pa !== undefined) burden(s, f, 10);
}

// ---------- brzemię ----------
export function burden(s: State, f: string, v: number) { if (f && s.court.king[f] !== undefined) s.court.load[f] = Math.max(0, Math.min(100, load(s, f) + v)); }
/** Czyn zgodny lub sprzeczny z charakterem. */
export function deed(s: State, f: string, k: 'gift' | 'white' | 'payoff' | 'assault' | 'win' | 'gain' | 'loss' | 'baseless' | 'church') {
  if (!f) return; const t = (q: Trait, v: number) => { if (has(s, f, q)) burden(s, f, v); };
  if (k === 'gift') { t('hoj', -10); t('ska', 10); } if (k === 'white') { t('sro', 10); t('mil', -12); } if (k === 'payoff') { t('wal', 18); burden(s, f, 4); } if (k === 'assault') { t('mil', 9); t('sro', -8); } if (k === 'win') t('wal', -7); if (k === 'gain') t('amb', -12); if (k === 'loss') burden(s, f, 7); if (k === 'baseless') { t('skr', 20); t('mil', 8); } if (k === 'church') t('pob', -12);
}
export const FEAST = 80;
export function feast(s: State, f: string) { if (s.gold[f] < FEAST || load(s, f) < 1) return false; s.gold[f] -= FEAST; burden(s, f, -25); return true; }

// ---------- małżeństwa ----------
const faithBloc = (f: string) => { const q = fac(f)!.faith; return q === 'sun' || q === 'shi' ? 'm' : 'c'; };
export const single = (s: State, f: string) => family(s, f).filter(p => p.blood && p.sp === undefined && ageOf(s, p) >= 15 && ageOf(s, p) <= (p.sex ? 42 : 60) && !(ELECT.has(f) && f !== 'ven'));
/** Najlepsza para między dworami: najpierw panujący i następca. */
export function match(s: State, a: string, b: string): [Person, Person] | null { const A = single(s, a), B = single(s, b), w = (p: Person) => (s.court.king[p.f] === p.id ? 100 : heirs(s, p.f)[0]?.id === p.id ? 60 : 0) - Math.abs(ageOf(s, p) - 20); let best: [Person, Person] | null = null, top = -1e9; for (const p of A) for (const q of B) if (p.sex !== q.sex && Math.abs(p.born - q.born) < 22) { const v = w(p) + w(q) - Math.abs(p.born - q.born); if (v > top) { top = v; best = [p, q]; } } return best; }
export function wedAns(s: State, to: string, from: string, op: number): string { if (atWar(s, to, from)) return 'trwa wojna'; if (to === 'pap' || from === 'pap') return 'papież nie zawiera małżeństw'; if (to === 'zak' || from === 'zak') return 'bracia ślubowali czystość'; if (faithBloc(to) !== faithBloc(from)) return 'przeszkodą jest wiara'; if (kin(s, to, from)) return 'rody są już spokrewnione'; if (!match(s, from, to)) return 'brak wolnej pary w odpowiednim wieku'; return op >= 0 ? '' : `stosunki ${op}, a chce co najmniej 0`; }
/** Kobieta przechodzi na dwór męża, chyba że sama panuje. */
export function wed(s: State, a: Person, b: Person) { const [m, w] = a.sex ? [b, a] : [a, b], rules = s.court.king[w.f] === w.id, mover = rules ? m : w, host = rules ? w : m; if (s.court.king[mover.f] === mover.id && rules) return false; a.sp = b.id; b.sp = a.id; if (mover.f !== host.f) { for (const q of s.armies) if (q.who === mover.id) delete q.who; mover.from = mover.f; mover.f = host.f; mover.blood = false; } return true; }
export function unite(s: State, a: string, b: string): string { const m = match(s, a, b); if (!m) return ''; const n = `${m[0].name} i ${m[1].name}`; if (!wed(s, ...m)) return ''; remember(s, a, b, 'wesele', 10); remember(s, b, a, 'wesele', 10); return n; }
/** Ślub z rodem możnych, bez korzyści za granicą. */
export function wedNoble(s: State, r: () => number, p: Person) { const w = add(s, r, p.f, p.sex ? 0 : 1, s.year - Math.max(16, Math.min(30, ageOf(s, p) - Math.floor(r() * 6))), { blood: false }); w.sp = p.id; p.sp = w.id; return w; }
export function seekSpouse(s: State, f: string): string { const p = [king(s, f), ...heirs(s, f)].find(q => q && q.sp === undefined && ageOf(s, q) >= 16 && ageOf(s, q) < 60); if (!p || f === 'pap') return ''; const w = wedNoble(s, roll(s), p); return `${p.name} i ${w.name}`; }

// ---------- dowódcy ----------
export const leaders = (s: State, f: string) => family(s, f).filter(p => !p.sex && ageOf(s, p) >= 16 && ageOf(s, p) < 68 && f !== 'pap' && (p.blood || s.court.king[f] === p.id));
export function lead(s: State, a: Army, id: number | null) { const r = roll(s); for (const q of s.armies) if (q !== a && id !== null && q.who === id) { delete q.who; q.name = pick(r, M[q.f].split(',')); q.skill = Math.floor(r() * 3); } if (id === null) { delete a.who; a.name = pick(r, M[a.f].split(',')); a.skill = Math.floor(r() * 3); return; } const p = person(s, id)!; a.who = id; a.name = fullName(p); a.skill = Math.round(p.sk.war / 2); }
/** Los dowódcy po bitwie. */
export function fate(s: State, a: Army, won: boolean, lossShare: number) { const r = roll(s), risk = (won ? .02 : .07) + lossShare * .12; if (r() > risk) return ''; const p = person(s, a.who); if (p) { const n = fullName(p); die(s, r, p, ' w bitwie'); return n; } const n = a.name; a.name = pick(r, M[a.f].split(',')); a.skill = Math.floor(r() * 3); return n; }

// ---------- rok na dworze ----------
const hazard = (y: number) => y < 5 ? .045 : y < 40 ? .008 : .008 + .009 * Math.exp((y - 45) / 11);
export function courtYear(s: State) {
  const c = s.court, r = roll(s); c.news = [];
  for (const F of FACTIONS) if (lands(s, F.id).length && !king(s, F.id)) { crown(s, F.id, heirs(s, F.id)[0] ?? outsider(s, r, F.id)); }
  c.ppl = c.ppl.filter(p => lands(s, p.f).length);
  for (const p of [...c.ppl]) { const y = ageOf(s, p), k = c.king[p.f] === p.id, h = hazard(y) * (k && load(s, p.f) >= 75 ? 2 : 1); if (r() < h) { die(s, r, p); continue; } if (!c.ppl.includes(p)) continue;
    if (p.sex && p.sp !== undefined && y >= 16 && y <= 42) { const m = person(s, p.sp), n = c.ppl.filter(q => q.ma === p.id).length, big = family(s, p.f).length; if (m && ageOf(s, m) < 70 && r() < (.24 - n * .035) * (big > 11 ? .25 : 1)) { const sex = r() < .5 ? 0 : 1, b = add(s, r, p.f, sex, s.year, { blood: p.blood || m.blood }, m, p); if (p.f === s.player) c.news.push(`Rodzi się ${sex ? 'córka' : 'syn'}: ${b.name}. Rodzice: ${m.name} i ${p.name}.`); } }
    else if (p.blood && p.sp === undefined && p.f !== 'pap' && p.f !== 'zak' && (k || !p.sex) && y >= (p.f === s.player ? 26 : 19) && y < 55 && r() < .22) { const w = wedNoble(s, r, p); if (p.f === s.player) c.news.push(`Ślub: ${p.name} i ${w.name} z rodu możnych.`); }
  }
  for (const F of FACTIONS) { const f = F.id; if (!king(s, f) || !lands(s, f).length) continue; const foes = enemies(s, f), t = (q: Trait, v: number) => { if (has(s, f, q)) burden(s, f, v); }; c.calm[f] = foes.length ? 0 : (c.calm[f] ?? 0) + 1;
    burden(s, f, -2); t('cyn', -3); if (!foes.length) { t('skr', -4); t('ost', -4); } if (c.calm[f] > 6) t('amb', 9); if (s.gold[f] > 1500) t('hoj', 8); if (s.gold[f] > 1000) t('ska', -4); if (s.gold[f] < 0) { t('ska', 12); burden(s, f, 5); } if (s.tax[f] === 2) t('mil', 9);
    if (foes.some(e => strength(s, e) > strength(s, f) * 1.2)) t('ost', 11); if (foes.some(e => fac(e)!.faith === F.faith)) t('pob', 9);
    if (f !== s.player && load(s, f) > 70 && s.gold[f] > 500 && r() < .45) feast(s, f);
    if (load(s, f) >= 100) { const k = king(s, f)!, i = Math.floor(r() * k.tr.length), q = k.tr[i]; c.load[f] = 55; if (r() < .5 && q) { k.tr[i] = TRAITS[q].anti; if (k.tr.filter(z => z === k.tr[i]).length > 1) k.tr.splice(i, 1); if (f === s.player) s.log.push(`${fullName(k)} załamuje się pod brzemieniem i zmienia charakter.`); } else { for (const z of Object.keys(k.sk) as Skill[]) k.sk[z] = Math.max(1, k.sk[z] - 1); if (f === s.player) s.log.push(`${fullName(k)} ciężko choruje. Umiejętności słabną.`); } } }
}
/** Śmiałość wynikająca z charakteru, używana przez komputer przy wyborze wojny. */
export const nerve = (s: State, f: string, why: string, sameFaith: boolean) => (has(s, f, 'amb') ? 1.15 : 1) * (has(s, f, 'wal') ? 1.1 : 1) * (has(s, f, 'skr') ? .85 : 1) * (has(s, f, 'ost') ? .88 : 1) * (has(s, f, 'pob') && sameFaith ? .85 : has(s, f, 'pob') ? 1.1 : 1) * (!why && has(s, f, 'cyn') ? 1.15 : 1) * (!why && has(s, f, 'mil') ? .85 : 1);
/** Czy zapis dworu jest zdatny do gry. */
export const soundCourt = (c: Court | undefined): c is Court => !!c && Array.isArray(c.ppl) && c.ppl.every(p => p && Number.isInteger(p.id) && !!fac(p.f) && Array.isArray(p.tr) && p.tr.every(t => t in TRAITS) && !!p.sk) && !!c.king && !!c.load && !!c.shaky && !!c.since && !!c.seen && !!c.calm;
