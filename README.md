# Chorągwie

Turowa strategia średniowieczna na Androida: 20 państw, 120 prowincji, start w 1080 r. Bitwy rozstrzyga symulacja.

**Stan:** etap 6 z 6 w toku: balans i dwie partie poprawek zrobione (mapa i grafika, potem oblężenia, blokady, pogoda i armie buntowników), zostały dalsze poprawki i APK. Zobacz [plan](docs/PLAN.md) i [listę do poprawy](docs/DO_POPRAWY.md).

![Mapa](grafika/mapa-calosc.png)
![Bitwa](grafika/bitwa.png)

## Uruchomienie
```
npm install
npm run build     # dist/index.html, jeden plik, działa bez sieci
npm test
npm run check
```
`npm run map -- <katalog>` buduje mapę od nowa z plików geojson 1:50m Natural Earth (`ne_50m_land.json`, `ne_50m_lakes.json`, `ne_50m_rivers_lake_centerlines.json`, `ne_50m_geography_regions_polys.json`).

## Źródła i licencje
- Mapa: [Natural Earth](https://www.naturalearthdata.com/), domena publiczna.
- Figury herbów i ikony: [Game-icons.net](https://game-icons.net/), CC BY 3.0. Pola i układ herbów, miasta oraz ozdoby mapy są własne.
- Kroje pisma: Grenze Gotisch, Alegreya Sans (SIL OFL).
- `archiwum/bitwa-rts`: porzucony prototyp bitwy w czasie rzeczywistym.

## Grafika
Wszystkie widoki, portrety, wojska, miasta i ornamenty rysuje kod gry (`src/paint.ts`, `src/scenes.ts`, `src/rulers.ts`, `src/soldiers.ts`, `src/theme.ts`). Arkusze poglądowe tworzy `node tools/art.ts` i leżą w `grafika/`.
