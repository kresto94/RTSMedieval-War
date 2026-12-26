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
Miasta, wojska, okręty, portrety, stolice, wydarzenia i pola bitew to własne rendery 3D. Skrypty Blendera leżą w `tools/art3d/`, a gotowe obrazy w `assets/`. `npm run build` wkłada je do jednego pliku `dist/index.html`. Barwę państwa nakłada gra, na podstawie masek. Arkusze poglądowe są w `grafika/3d/`, poprzednia grafika rysowana kodem w `archiwum/grafika-2d/`.

- Ukształtowanie terenu: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen/Tilezen). Dane m.in.: ArcticDEM; offene Daten Österreichs, DGM; Copernicus EU-DEM, Unia Europejska; ETOPO1, NOAA; © Kartverket; © Environment Agency 2015; 3DEP, GMTED2010 i SRTM, USGS.
- Sylwetki i twarze: modele bazowe [MakeHuman](http://www.makehumancommunity.org/), CC0.

## Historia
Co sprawdzono, a co jest uproszczeniem: `docs/HISTORIA.md`.

## Budowanie APK
Potrzebne: JDK 17+, Gradle 8.14, Android SDK 36 (`ANDROID_HOME`).

```
node tools/build.mjs
cd android && gradle assembleRelease
```

Bez zmiennej `CHORAGWIE_KLUCZ` powstaje plik niepodpisany. Zmienna wskazuje plik z polami `plik`, `alias` i `haslo`, a klucz leży obok niego. Klucza nie wolno wrzucać do repozytorium.
