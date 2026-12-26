# Chorągwie: plan gry

Turowa strategia średniowieczna na Androida, offline, po polsku. Bitwy rozstrzyga symulacja, gracz decyduje przed nią.
Wersja planu: 1.0, 26.12.2026. Liczby oznaczone „start” to wartości do strojenia, nie ustalenia ostateczne.

## 1. Zakres

| Element | Wartość |
|---|---|
| Frakcje | 20: 15 grywalnych i 5 sterowanych tylko przez AI |
| Mapa | 120 prowincji (84 zajęte na starcie, 36 niezależnych) i ok. 18 stref morskich |
| Zasięg | od Irlandii i Norwegii po Egipt, Syrię i Gruzję |
| Czas | 1 tura = 1 rok, start w 1080 r. |
| Kampanie | krótka do 1180 (100 tur), długa do 1300 (220), pełna do 1530 (450) |
| Bitwy | automatyczna symulacja z wyborem składu, sektorów, dowódcy i taktyki |

Pełna skala obowiązuje od pierwszego etapu. Frakcje i prowincje są danymi, a nie kodem, więc wszystkie wchodzą od razu, a kolejne etapy pogłębiają zasady.

**Świadomie poza zakresem:** bitwy sterowane ręcznie, multiplayer, grafika 3D, odkrycie Ameryki.

**Zmiana względem rozmowy:** było 90-110 prowincji. Po rozpisaniu 20 frakcji wyszło 120, bo Bałtyk, Ruś i Lewant potrzebują miejsca na ekspansję. Czytelność na telefonie sprawdza etap 1.

## 2. Pętla rozgrywki

1. **Raport roku:** dochód, wydarzenia, wojny, wieści od sąsiadów.
2. **Decyzje:** budowa, rekrutacja, dyplomacja, małżeństwa, rozkazy dla armii.
3. **Koniec tury:** ruchy wszystkich naraz, bitwy, oblężenia, potem gospodarka i ród.

Cel: przeciętna tura trwa 1-2 minuty, a przerwaną grę można wznowić w dowolnym miejscu.

**Limit uwagi.** Gracz ma na turę 3 punkty kancelarii (start), po jednym na działanie dyplomatyczne, dworskie lub religijne. Wymusza to wybór i skraca turę.

### Warunki zwycięstwa
- **Hegemon:** 35 prowincji i stolice 2 rywali (kampania długa).
- **Cel dziejowy:** osobny dla każdego państwa, tabela w części 3.
- **Prestiż:** najwyższy wynik w ostatnim roku, liczony z ziem, bogactwa, rodu i wiary.

Przegrywasz, gdy stracisz ostatnią prowincję. Wygaśnięcie rodu osłabia państwo, ale nie kończy gry.

## 3. Frakcje w 1080 roku

| Państwo | Władca | Trudność | Cecha | Cel dziejowy |
|---|---|---|---|---|
| Polska | Władysław I Herman | średnia | Drużyna: tańsza jazda | korona i Pomorze |
| Cesarstwo | Henryk IV | trudna | Książęta: silny pobór, częste bunty | koronacja w Rzymie i złamanie opozycji |
| Francja | Filip I | trudna | Lenna: wasali wciela taniej | wszystkie ziemie francuskie |
| Anglia | Wilhelm I | łatwa | Księga ziem: wyższy podatek | Walia, Szkocja, Irlandia |
| Szkocja | Malcolm III | trudna | Góry: premia obronna u siebie | Nortumbria i wyspy |
| Dania | Kanut IV | średnia | Flota: tani transport morski | władza nad Bałtykiem |
| Norwegia | Olaf III Spokojny | średnia | Żeglarze: desant bez kary | morza północne z Irlandią |
| Szwecja | Inge Starszy | trudna | Pogańskie wiece: wiara wolno, piechota tanio | Finlandia, Estonia, Gotlandia |
| Węgry | Władysław I Święty | łatwa | Pogranicze: lekka jazda i łucznicy konni | Chorwacja i dostęp do morza |
| Ruś | Wsiewołod I | średnia | Seniorat: książęta dzielą się władzą | jedność Rusi i stepy |
| Bizancjum | Nicefor III Botaniates | trudna | Biurokracja: bogactwo i spiski | odzyskana Anatolia |
| Wenecja | Domenico Selvo | trudna | Republika: doża z wyboru, dochód z faktorii | 12 faktorii i Dalmacja |
| Kastylia | Alfons VI | łatwa | Rekonkwista: osadnicy na zdobytych ziemiach | cały półwysep |
| Egipt | al-Mustansir | średnia | Szlak korzenny: handel z południem | Jerozolima i Syria |
| Seldżucy (Rum) | Sulejman ibn Kutalmysz | średnia | Turkmeni: tani łucznicy konni | Konstantynopol |

**Tylko AI:** Papiestwo (Grzegorz VII), Normanowie (Robert Guiscard), Almorawidzi (Jusuf ibn Taszfin), Walia, Irlandia.

### Uproszczenia historyczne
- **Walia i Irlandia** były podzielone na kilka królestw. W grze są po jednym państwie, a Ulster jest niezależny.
- **Seldżucy** to sułtanat w Anatolii. Imperium Malikszacha leży głównie poza mapą i działa przez wydarzenia. Damaszek Tutusza i Aleppo są niezależne.
- **Rum:** źródła spierają się o datę zajęcia Nicei (1075-1081). Przyjmuję, że w 1080 r. jest już turecka.
- **Dania:** Harald III zmarł 17 kwietnia 1080 r., więc grę otwiera Kanut IV.
- **Sycylia:** królestwo powstało dopiero w 1130 r., stąd nazwa „Normanowie”.
- **Inge Starszy:** daty panowania są niepewne, a źródła skąpe.

## 4. Mapa

| Właściciel | Prowincje na starcie | Liczba |
|---|---|---|
| Polska | Kraków, Płock, Poznań, Wrocław, Sandomierz | 5 |
| Cesarstwo | Frankfurt, Kolonia, Metz, Goslar, Hamburg, Augsburg, Ratyzbona, Wiedeń, Praga, Mediolan | 10 |
| Francja | Paryż, Reims, Dijon | 3 |
| Anglia | Londyn, Winchester, York, Nottingham, Exeter, Caen | 6 |
| Szkocja | Edynburg, Perth, Inverness | 3 |
| Dania | Roskilde, Viborg, Lund | 3 |
| Norwegia | Nidaros, Bergen, Oslo, Orkady | 4 |
| Szwecja | Uppsala, Skara, Linköping | 3 |
| Węgry | Ostrzyhom, Białogród Królewski, Pecz, Nitra, Alba Iulia | 5 |
| Ruś | Kijów, Czernihów, Smoleńsk, Nowogród, Rostów, Włodzimierz | 6 |
| Bizancjum | Konstantynopol, Adrianopol, Serdika, Tesalonika, Korynt, Dyrrachium, Trapezunt, Kreta, Cypr | 9 |
| Wenecja | Wenecja | 1 |
| Kastylia | León, Burgos, Santiago, Porto, Nájera | 5 |
| Egipt | Kair, Aleksandria, Damietta, Askalon | 4 |
| Seldżucy | Nicea, Ikonium, Ankara | 3 |
| Papiestwo | Rzym, Benewent | 2 |
| Normanowie | Bari, Salerno, Reggio, Palermo | 4 |
| Almorawidzi | Marrakesz, Fez, Sidżilmasa, Tlemcen | 4 |
| Walia | Gwynedd, Deheubarth | 2 |
| Irlandia | Limerick, Dublin | 2 |
| Niezależne | Brugia, Angers, Bordeaux, Tuluza, Prowansja, Ulster, Barcelona, Saragossa, Toledo, Walencja, Sewilla, Szczecin, Gdańsk, Truso, Kiernów, Inflanty, Estonia, Finlandia, Gotlandia, Obodrzyci, Połock, Halicz, Wołoszczyzna, Step Połowiecki, Chorwacja, Serbia, Florencja, Genua, Antiochia, Aleppo, Damaszek, Jerozolima, Tyr, Bidżaja, Tunis, Gruzja | 36 |

- **Wyrównanie startu:** małe państwa nie dostają sztucznych prowincji. Wenecja żyje z faktorii, Francja zaczyna z Flandrią, Andegawenią, Akwitanią i Tuluzą jako luźnymi wasalami.
- **Prowincja:** teren, żyzność, ludność, wiara, kultura, port, forteca (0-5), 4 miejsca na budynki, niepokój.
- **Dane:** wybrzeża i rzeki z Natural Earth (domena publiczna), odwzorowanie stożkowe. Granice prowincji generowane wokół miast, a potem poprawiane ręcznie. To granice umowne, nie rekonstrukcja historyczna.
- **Czytelność:** trzy poziomy przybliżenia: państwa, prowincje, szczegóły. Tryby mapy: polityczny, wiara, gospodarka, teren, dyplomacja.

## 5. Gospodarka

Jedna waluta (grzywny) i trzy wielkości: ludność, żywność, niepokój.

- **Podatek** = ludność × żyzność × stawka × (1 − niepokój). Stawki: niska, zwykła, wysoka.
- **Handel** = wartość towaru × liczba połączonych rynków. Szlak zrywa wojna, blokada lub piraci.
- **Towary (10):** zboże, sól, futra, bursztyn, wełna, wino, żelazo, srebro, jedwab, korzenie.
- **Wydatki:** żołd, dwór, budowa, trybuty. Dług powyżej rocznego dochodu powoduje dezercje i bunty.
- **Budynki (12, po 3 poziomy):** folwark, targ, port, kopalnia, koszary, stajnie, łucznicy, mury, świątynia, kancelaria, warsztat oblężniczy, uniwersytet.
- **Rozwój:** 30 odkryć w trzech gałęziach: wojna, gospodarka, państwo. Tempo zależy od uniwersytetów i sąsiadów, którzy już coś odkryli. Gotowe: `src/techs.ts` i `src/tech.ts`.

**Hamulec śnieżnej kuli:** każda prowincja ponad pojemność administracji podnosi niepokój i koszt dworu, a sąsiedzi tworzą koalicje.

## 6. Wojna i symulacja bitwy

### Przed bitwą
Gracz dzieli armię na lewe skrzydło, środek, prawe skrzydło i odwód, wybiera dowódcę i jedną taktykę. Rozpoznanie decyduje, ile widzi ze składu wroga. Można też unikać bitwy lub zamknąć się w twierdzy.

### Jednostki (start)

| Typ | Ostrzał | Szarża | Zwarcie | Obrona | Morale | Rola |
|---|---|---|---|---|---|---|
| Pospolite ruszenie | 1 | 1 | 4 | 5 | 35 | tanie, wraca na żniwa |
| Włócznicy | 0 | 2 | 7 | 11 | 55 | zatrzymują szarżę |
| Topornicy | 0 | 5 | 10 | 8 | 60 | przełamują piechotę |
| Łucznicy | 8 | 0 | 4 | 4 | 45 | ostrzał, słabi na pancerze |
| Kusznicy | 11 | 0 | 5 | 6 | 50 | drożsi, przebijają pancerze |
| Lekka jazda | 2 | 9 | 8 | 7 | 55 | rozpoznanie i pościg |
| Łucznicy konni | 8 | 3 | 5 | 6 | 50 | pozorowana ucieczka |
| Rycerstwo | 0 | 18 | 12 | 11 | 70 | przełamanie, bardzo drogie |

Do tego jednostki specjalne frakcji (po jednej) i machiny oblężnicze.

### Fazy
1. **Manewr:** rozpoznanie, inicjatywa, pogoda. Wygrywający wybiera teren.
2. **Ostrzał:** 2 rundy.
3. **Szarża:** 1 runda.
4. **Zwarcie:** do 6 rund. Po złamaniu sektora zwycięzca uderza sąsiedni z boku (obrona ×0,6).
5. **Pościg:** lekka jazda zadaje największe straty uciekającym.

### Wzór
`straty = L × 0,02 × (atak / obrona) × teren × taktyka × dowódca × los`

- **L:** walczący w sektorze, ograniczeni szerokością frontu. W górach przewaga liczebna znaczy mniej.
- **los:** 0,8-1,2. Szczęście zmienia skalę, rzadko wynik.
- **spadek morale** = 4 × procent straconych w rundzie, +10 za przyjętą szarżę, +15 za atak z boku. Sektor ucieka przy morale 0.

**Przykład, wszystkie mnożniki równe 1.**
- 400 rycerzy szarżuje na 600 toporników: 400 × 0,02 × 18/8 = **18 zabitych**. To 3% stanu, więc morale spada o 12 + 10 = 22 z 60. Topornicy trzymają się maksymalnie trzy takie uderzenia.
- Ta sama szarża na włóczników ma atak ×0,4, a oni oddają ×1,5. Ginie 400 × 0,02 × 7,2/11 = **5 włóczników** i 600 × 0,02 × 10,5/11 = **11 rycerzy**.

### Taktyki

| Taktyka | Działa na | Zawodzi przeciw |
|---|---|---|
| Mur tarcz | Szarża klinem | Nękanie |
| Szarża klinem | Nękanie | Mur tarcz |
| Nękanie | Mur tarcz | Szarża klinem |
| Oskrzydlenie | Głęboki środek | Silny odwód |
| Głęboki środek | Silny odwód | Oskrzydlenie |
| Silny odwód | Oskrzydlenie | Głęboki środek |

Trafiona taktyka daje ×1,2, chybiona ×0,85. Wymaga odpowiednich wojsk: nękanie bez strzelców nie działa.

### Raport
Bitwa trwa na ekranie 15-30 s, z przyspieszeniem i pominięciem. Potem gra podaje **trzy główne przyczyny wyniku** z liczbami, np. „lewe skrzydło złamane w 3. rundzie: szarża bez osłony włóczników”. Bez tego symulacja wyglądałaby na losową.

### Oblężenia, morze, zaopatrzenie
- **Oblężenie:** głód, szturm, podkop, przekupstwo. Forteca wyznacza liczbę lat oporu, machiny ją skracają.
- **Flota:** transport, blokada, handel. Bitwy morskie w jednej fazie.
- **Zaopatrzenie:** prowincja utrzymuje ograniczoną armię, nadwyżka topnieje. Zimą w górach i na północy dwa razy szybciej.

## 7. Dyplomacja, ród i wiara

- **Stosunki** od −100 do 100, zawsze z listą powodów. Umowy: pokój, rozejm, sojusz, handel, prawo przemarszu, trybut, wasalstwo.
- **Powód wojny:** roszczenie, wiara, odzyskanie ziem, wezwanie sojusznika. Bez niego spada prestiż i zaufanie.
- **Agresja:** podboje straszą sąsiadów i tworzą koalicje.
- **Ród:** władca, małżonek, dzieci, krewni. Cztery cechy: wojna, zarządzanie, dyplomacja, intryga. Małżeństwa dają sojusze i roszczenia.
- **Dziedziczenie:** elekcja, seniorat, primogenitura lub wybór doży. Zła sukcesja kończy się wojną domową.
- **Wiara:** katolicyzm, prawosławie, islam sunnicki, islam szyicki, pogaństwo.
- **Papież:** łaska, ekskomunika, krucjaty. Cesarz może wystawić antypapieża. Od 1080 r. trwa spór o inwestyturę.
- **Muzułmanie:** dżihad i spór Fatymidów z sunnitami.

### Dwór, możni i unikalne wojska (rozszerzenie etapu 4)
- **4a, dwór i wojska:** 6-12 osób na państwo, wiek, śmierć, małżeństwa. Władca ma cztery umiejętności, dwie cechy i brzemię (0-100): czyny wbrew charakterowi je zwiększają, od 50 słabną umiejętności, przy 100 władca się załamuje. Każde państwo ma jedną unikalną formację i trzy własne ulepszenia.
- **4b, sukcesja i możni (zrobione):** seniorat, elekcja, primogenitura i wybór doży. Podział ziem zapowiadany z wyprzedzeniem. 3-5 rodów możnych z żądaniami: ziemia, inny władca, niższe podatki. Dług: przysługa lub sekret, które wymuszają jedną zgodę.
- **4c, wiara (zrobione):** łaska papieża, ekskomunika, dżihad i krucjaty ze wspólnym skarbcem. Łup dzieli się według wkładu wojska i pieniędzy.
- **Wygaśnięcie rodu:** możni wybierają nową dynastię, a tron chwieje się przez 6 lat. Gra trwa dalej, przegrywa się tylko przez utratę ziem.

## 8. Wydarzenia

Ok. 120 na start: 40 historycznych, 80 losowych, wybieranych według sytuacji.

| Okres | Wydarzenia |
|---|---|
| 1080-1100 | spór o inwestyturę, upadek Toledo, Aleksy Komnen, I krucjata |
| 1130-1200 | Królestwo Sycylii, rozbicie dzielnicowe w Polsce, Saladyn |
| 1200-1300 | IV krucjata, Zakon Krzyżacki w Prusach, najazd Mongołów |
| 1300-1530 | wojna stuletnia, czarna śmierć, unia Polski z Litwą, proch, Osmanowie, reformacja |

Historyczne wydarzenia mają warunki, nie sztywne daty. Zakon i Złota Orda są osobnymi państwami, które wchodzą na mapę w XIII w. Zakon osiada na ziemiach niczyich albo dostaje nadanie od dużego sąsiada, ale nigdy nie zabiera ziemi graczowi.

## 9. Sztuczna inteligencja

Każde państwo co turę ocenia możliwe działania punktami i wybiera najlepsze w ramach budżetu.

1. **Strategia (co 5 tur):** ekspansja, obrona, rozwój, wiara. Zależy od sytuacji i charakteru władcy.
2. **Cele:** słaby sąsiad, roszczenie, cel dziejowy, zagrożenie.
3. **Wojsko:** siła lokalna, osłona stolicy, łączenie armii, odwrót przy przewadze wroga powyżej 1,5 do 1.
4. **Dyplomacja:** AI podaje powód odmowy.

Poziom trudności zmienia jakość decyzji. Dopiero „Legenda” daje AI premie do dochodu i gra mówi o tym wprost.

## 10. Technologia

- **TypeScript + WebGL2**, mały własny projekt Android (WebView) pakuje całość do APK, bez dostępu do sieci. Minimum: Android 8.
- **Trzy warstwy:** dane (JSON), zasady (bez grafiki), ekran. Zasady działają bez telefonu, więc da się nimi rozegrać setki kampanii.
- **Determinizm:** to samo ziarno i te same decyzje dają ten sam wynik.
- **Zapis:** automatyczny co turę, 5 miejsc ręcznych, numer wersji i konwersja starych zapisów.
- **Grafika:** własne modele 3D renderowane wcześniej do obrazów (`tools/art3d`), na mapie i w bitwie barwione kolorem państwa.
- **Wydajność:** tura AI poniżej 2 s, 60 klatek na mapie, APK poniżej 60 MB. Cel mierzony na Motoroli g56.
- **Z prototypu bitwy** przechodzą: ikony, styl, czcionki, dźwięki, budowanie jednego pliku. Reszta trafia do archiwum.

## 11. Etapy

Każdy etap kończy się grywalną wersją z linkiem do otwarcia na telefonie.

| Etap | Zawartość | Warunek przejścia |
|---|---|---|
| 1. Świat | 120 prowincji, 20 frakcji, przesuwanie mapy, tryby, tury, zapis | nazwy czytelne na telefonie, 60 klatek |
| 2. Państwo i wojna | gospodarka, budynki, rekrutacja, armie, pełna symulacja bitwy, oblężenia, flota | raport wyjaśnia wynik, lepsza armia wygrywa 70-90% bitew |
| 3. Przeciwnicy | AI, stosunki, umowy, koalicje, wasale | 100 lat bez gracza bez błędu i bez jednego hegemona |
| 4. Ludzie i wiara | rody, dziedziczenie, małżeństwa, papież, krucjaty | sukcesja działa u każdej frakcji |
| 5. Treść (zrobione) | 120 wydarzeń, cele dziejowe, jednostki specjalne, samouczek, muzyka | każde z 15 państw da się wygrać |
| 6. Balans (zrobiony) i wydanie | zbiorcze poprawki, strojenie, APK | lista z `DO_POPRAWY.md` pusta lub świadomie odłożona |

### Miary balansu (200 kampanii AI, 100 tur każda)
- Żadna frakcja nie przekracza 25% mapy w ponad 10% kampanii.
- Każde z 15 państw przeżywa w co najmniej 40% kampanii.
- Co najmniej 5 różnych frakcji kończy na pierwszym miejscu.

## 12. Ryzyka

| Ryzyko | Skutek | Zabezpieczenie |
|---|---|---|
| Nuda bez ręcznych bitew | klikanie „następna tura” | decyzje przed bitwą, limit kancelarii, wydarzenia zależne od sytuacji |
| 20 podobnych frakcji | różny kolor, ta sama gra | cecha, cel, sytuacja startowa i jednostka dla każdego państwa |
| Słabe AI | brak wyzwania | AI jest osobnym etapem i ma mierzalne warunki |
| Tłok na małym ekranie | nieczytelna mapa | test w etapie 1, w razie potrzeby łączenie prowincji |
| Prawa autorskie | usunięcie ze sklepu | własna nazwa, teksty, grafika i muzyka |

## 13. Decyzje odłożone
- Muzyka: nagrania gitarowe autora czy dźwięk generowany.
- Nazwa: „Chorągwie” jest robocza, przed wydaniem trzeba sprawdzić znaki towarowe.
- Publikacja: sam plik APK czy Google Play.
