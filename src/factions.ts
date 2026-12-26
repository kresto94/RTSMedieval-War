export type Faith = 'cat' | 'ort' | 'sun' | 'shi' | 'pag';
export interface Faction { id: string; name: string; adj: string; color: string; faith: Faith; ruler: string; title: string; hard?: 1 | 2 | 3; trait?: string; goal?: string; capital: string; gold: number; /** Rok, od którego państwo może wejść na mapę. */ late?: number }
/** Stan na 1080 r. Pola trait i goal mają tylko państwa grywalne. */
export const FACTIONS: Faction[] = [
  { id: 'pol', name: 'Polska', adj: 'polskie', color: '#cf2b49', faith: 'cat', ruler: 'Władysław I Herman', title: 'książę', hard: 2, trait: 'Drużyna: tańsza jazda', goal: 'Odzyskaj koronę, Pomorze i Prusy', capital: 'Kraków', gold: 900 },
  { id: 'hre', name: 'Cesarstwo', adj: 'cesarskie', color: '#54504c', faith: 'cat', ruler: 'Henryk IV', title: 'król Niemiec', hard: 3, trait: 'Książęta: silny pobór, częste bunty', goal: 'Koronuj się w Rzymie i złam opozycję', capital: 'Frankfurt', gold: 1200 },
  { id: 'fra', name: 'Francja', adj: 'francuskie', color: '#3563c4', faith: 'cat', ruler: 'Filip I', title: 'król', hard: 3, trait: 'Lenna: tańsze wcielanie wasali', goal: 'Zjednocz ziemie francuskie', capital: 'Paryż', gold: 900 },
  { id: 'eng', name: 'Anglia', adj: 'angielskie', color: '#e0602c', faith: 'cat', ruler: 'Wilhelm I', title: 'król', hard: 1, trait: 'Księga ziem: wyższy podatek', goal: 'Podbij Walię, Edynburg i Dublin', capital: 'Londyn', gold: 1500 },
  { id: 'sco', name: 'Szkocja', adj: 'szkockie', color: '#f2a93b', faith: 'cat', ruler: 'Malcolm III', title: 'król', hard: 3, trait: 'Góry: premia obronna u siebie', goal: 'Zdobądź Orkady i Nortumbrię albo Ulster', capital: 'Edynburg', gold: 500 },
  { id: 'den', name: 'Dania', adj: 'duńskie', color: '#ec8d9b', faith: 'cat', ruler: 'Kanut IV', title: 'król', hard: 2, trait: 'Flota: tani transport morski', goal: 'Panuj nad Bałtykiem', capital: 'Roskilde', gold: 800 },
  { id: 'nor', name: 'Norwegia', adj: 'norweskie', color: '#2b7486', faith: 'cat', ruler: 'Olaf III Spokojny', title: 'król', hard: 2, trait: 'Żeglarze: desant bez kary', goal: 'Opanuj morza: Szkocja i Irlandia', capital: 'Nidaros', gold: 700 },
  { id: 'swe', name: 'Szwecja', adj: 'szwedzkie', color: '#6cb4e6', faith: 'cat', ruler: 'Inge Starszy', title: 'król', hard: 3, trait: 'Wiece: tania piechota', goal: 'Zdobądź Finlandię, Estonię i Gotlandię', capital: 'Uppsala', gold: 600 },
  { id: 'hun', name: 'Węgry', adj: 'węgierskie', color: '#a9ad3c', faith: 'cat', ruler: 'Władysław I Święty', title: 'król', hard: 1, trait: 'Pogranicze: lekka jazda i łucznicy konni', goal: 'Weź Chorwację, Serbię i Halicz', capital: 'Ostrzyhom', gold: 1000 },
  { id: 'rus', name: 'Ruś', adj: 'ruskie', color: '#2f9a7f', faith: 'ort', ruler: 'Wsiewołod I', title: 'wielki książę', hard: 2, trait: 'Seniorat: książęta dzielą się władzą', goal: 'Utrzymaj jedność Rusi i zdobądź stepy', capital: 'Kijów', gold: 1000 },
  { id: 'byz', name: 'Bizancjum', adj: 'bizantyjskie', color: '#8a4bb0', faith: 'ort', ruler: 'Nicefor III Botaniates', title: 'cesarz', hard: 3, trait: 'Biurokracja: bogactwo i spiski', goal: 'Odzyskaj Anatolię', capital: 'Konstantynopol', gold: 2200 },
  { id: 'ven', name: 'Wenecja', adj: 'weneckie', color: '#96214f', faith: 'cat', ruler: 'Domenico Selvo', title: 'doża', hard: 3, trait: 'Republika: doża z wyboru, dochód z faktorii', goal: 'Rozwiń handel i weź Dalmację', capital: 'Wenecja', gold: 2000 },
  { id: 'cas', name: 'Kastylia', adj: 'kastylijskie', color: '#f1d24a', faith: 'cat', ruler: 'Alfons VI', title: 'król', hard: 1, trait: 'Rekonkwista: osadnicy na zdobyczach', goal: 'Zdobądź muzułmański południowy półwysep', capital: 'León', gold: 1100 },
  { id: 'egy', name: 'Egipt', adj: 'egipskie', color: '#3d8a34', faith: 'shi', ruler: 'al-Mustansir', title: 'kalif', hard: 2, trait: 'Szlak korzenny: handel z południem', goal: 'Odzyskaj Jerozolimę i Syrię', capital: 'Kair', gold: 1900 },
  { id: 'rum', name: 'Seldżucy', adj: 'seldżuckie', color: '#3cc0bb', faith: 'sun', ruler: 'Sulejman ibn Kutalmysz', title: 'sułtan Rumu', hard: 2, trait: 'Turkmeni: tani łucznicy konni', goal: 'Złam Bizancjum i wejdź na Kaukaz lub do Syrii', capital: 'Nicea', gold: 800 },
  { id: 'pap', name: 'Papiestwo', adj: 'papieskie', color: '#f7f1dd', faith: 'cat', ruler: 'Grzegorz VII', title: 'papież', capital: 'Rzym', gold: 1500 },
  { id: 'sic', name: 'Normanowie', adj: 'normańskie', color: '#98a4dc', faith: 'cat', ruler: 'Robert Guiscard', title: 'książę Apulii', capital: 'Salerno', gold: 1000 },
  { id: 'alm', name: 'Almorawidzi', adj: 'almorawidzkie', color: '#7d5533', faith: 'sun', ruler: 'Jusuf ibn Taszfin', title: 'emir', capital: 'Marrakesz', gold: 1200 },
  { id: 'wal', name: 'Walia', adj: 'walijskie', color: '#bcd878', faith: 'cat', ruler: 'Trahaearn ap Caradog', title: 'król Gwynedd', capital: 'Gwynedd', gold: 250 },
  { id: 'ire', name: 'Irlandia', adj: 'irlandzkie', color: '#35ad62', faith: 'cat', ruler: 'Toirdelbach Ua Briain', title: 'król Munsteru', capital: 'Limerick', gold: 350 },
  { id: 'zak', name: 'Zakon', adj: 'zakonne', color: '#a9b4bd', faith: 'cat', ruler: 'Herman z Salzy', title: 'wielki mistrz', capital: 'Truso', gold: 0, late: 1230 },
  { id: 'mon', name: 'Złota Orda', adj: 'ordyńskie', color: '#23407e', faith: 'pag', ruler: 'Batu', title: 'chan', capital: 'Step Połowiecki', gold: 0, late: 1237 },
];
