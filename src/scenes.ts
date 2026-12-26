// Widoki stolic i obozów: rendery 3D. Kultura państwa decyduje o budulcu, strojach i ornamencie.
import { art } from './art.ts';
export type Cult = 'west' | 'slav' | 'nord' | 'celt' | 'rus' | 'byz' | 'ital' | 'isl';
export const CULT: Record<string, Cult> = { pol: 'slav', hre: 'west', fra: 'west', eng: 'west', sco: 'celt', den: 'nord', nor: 'nord', swe: 'nord', hun: 'slav', rus: 'rus', byz: 'byz', ven: 'ital', cas: 'west', egy: 'isl', rum: 'isl', pap: 'ital', sic: 'ital', alm: 'isl', wal: 'celt', ire: 'celt', zak: 'west', mon: 'isl' };
export const sceneImg = (id: string) => art('v_' + id);
export const holyImg = (k: 'c' | 'j') => art('e_holy' + k);
export const eventImg = (a: string) => art('e_' + a);
export const siegeImg = (k: string) => art('e_' + k);
export const loreImg = () => art('e_lore');
