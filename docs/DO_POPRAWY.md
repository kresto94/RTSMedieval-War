# Do poprawy
Lista narastająca. Pozycja znika dopiero po naprawie albo po świadomej decyzji opisanej niżej.

## Zostało
1. Test na telefonie: czy APK się instaluje i uruchamia, czy zapis gry zostaje po zamknięciu i czy działa przycisk „wstecz”.
2. Test na telefonie: płynność mapy i bitew (cel: 60 klatek na Motoroli g56) oraz czas wczytania cięższej grafiki.
3. Test na telefonie: brzmienie muzyki i jej wpływ na płynność w bitwie.
4. Test na telefonie: tempo odkryć, szanse w oblężeniach, wpływ pogody i trudność poziomów w odczuciu gracza.

## Załatwione w tej partii
- Piechota: stopy stoją pod biodrami, krok i cios mają właściwe pochylenie tułowia. To samo u przechodniów w scenach wydarzeń.
- Tłumy w bitwie: w każdym oddziale trzy różne postacie (hełm, twarz, zarost, odzież, tarcza, maść konia) i drobne różnice wzrostu.
- Machina oblężnicza: nowa, z przeciwwagą, kołowrotem i dwuosobową obsługą; przy szturmie szyk mieści się na ekranie.
- Wojska: 47 oddziałów od nowa (surkoty, kropierze, pancerze lamelkowe, miecze, karwasze, mocniejsze konie w różnych maściach).
- Dziewczynki: 16 portretów z różnymi rysami, wiekiem, fryzurą i strojem.
- Kopalnia: skalny klif, sztolnie z torami, kołowrót nad szybem, piec i hałdy rudy.
- Kobiety: 56 portretów od nowa, osiem kobiecych typów rysów, siedem fryzur i nakryć głowy.
- Przechodnie: luźne stroje, nakrycia głowy, rekwizyty i zajęcia. W porcie nikt już nie stoi na wodzie.
- Statki: kadłuby z klepek, kasztele, olinowanie i wiosła w scenach, w 15 widokach stolic i na mapie.
- Twarze: osiem typów rysów, mimika, brwi, rzęsy, zmarszczki, zarost i fryzury z pasm (190 portretów od nowa).
- Domy w dziewięciu scenach wydarzeń: zrąb, szachulec, strzecha, osobne dachówki, okiennice i drzwi. Na ulicach stały tyłem do widza.
- Podpisany plik APK (projekt w `android/`, klucz poza repozytorium).
- Grafika: miasta, wojska, stolice, portrety, wydarzenia i pola bitew to rendery 3D.
- Balans w 200 kampaniach po 100 lat: pierwsze miejsce zajmują Kastylia (23%), Cesarstwo (20%), Bizancjum (19%), Francja (13%), Anglia (10%), Egipt (8%), Polska i Węgry (po 3%).
- Unikalne formacje wygrywają ze zwykłym odpowiednikiem w ok. 60-80% bitew (było 57-89%).
- Brzemię dokucza rywalom: w ok. 12% przypadków przekracza 50.
- Komputer wydaje złoto na wojsko i wielkie dzieła, a bogactwo kosztuje więcej.
- Zakon i Złota Orda są państwami na mapie.
- Pogoda ma trzy pory roku i widać ją na karcie prowincji.
- Flota jest na mapie i może blokować kilku wrogów naraz.
- Buntownicy przyjmują pomoc obcych państw i pływają po morzu.
- Lenna mają też Ruś, Bizancjum, Kastylia i Irlandia. Wystawiają własne oddziały.
- Tura liczy się w ok. 20 ms (mediana na komputerze testowym, było 34 ms).
- Przyciski na ekranie tytułowym czekają na wczytanie grafiki. Wcześniej szybkie kliknięcie wywracało grę.

## Świadome decyzje
- Granice, liczby, cechy władców, prawa dziedziczenia, herby, stroje, budowle i daty odkryć są uproszczone. Opis i źródła: `HISTORIA.md`.
- Legenda planuje tak samo jak Trudny. Różni ją dochód rywali wyższy o 25% i większa śmiałość wobec gracza. Próba bardziej agresywnego planowania nie dała lepszych wyników.
- Święte wojny kończą się zwycięstwem w ok. 58% przypadków. To zostaje: wyprawa ma się opłacać, ale nie być pewna.
- Cele dziejowe mają różną trudność (od 3% Francji i Wenecji do 68% Polski), a wybór państwa pokazuje poziom trudności.
