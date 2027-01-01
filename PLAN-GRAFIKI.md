# Plan grafiki Niebuszewa 1996

Pierwszy odcinek do dopracowania prowadzi od numeru 43 przez boisko i trzepak w stronę Tarczowej i Sosnowej. Najpierw oceniamy go na ekranie telefonu z wysokości oczu pieszego. Drugie przejście obejmuje kamerę zza pleców, widok z góry i jazdę. Wnętrza pozostają poza tym etapem.

## Bieżące poprawki i następne próby

| Obszar | Co już zmieniono | Co sprawdzić w następnej kolejności |
| --- | --- | --- |
| P0. Podparcie stóp | Model uwzględnia wysokość nawierzchni osiedla, dróg OSM i stopni. Górka ma wspólny profil dla terenu i ruchu gracza. Przy przejściu dla pieszych odtworzono brakujący pas asfaltu. | W widoku zza pleców nagrać przejście z trawy na asfalt i zejście z obu biegów schodów. Sprawdzić lądowanie, kucanie i obrót na zboczu. `tools/ground.mjs` porównuje wysokość modelu z nawierzchnią. Osobno obejrzeć pięty i czubki butów w kontakcie z ziemią. |
| P0. Pierwszy widok drzew | W profilu płynnym WebGL 2 gra przygotowuje widok z wysokości pieszego przed otwarciem menu. | Porównać pierwszą wizytę i powrót według procedury poniżej. Jeśli skok wraca, zebrać ślad CPU i GPU dla tej samej klatki przed zmianą jakości liści lub cieni. |
| P1. Blok 37–43 | Zróżnicowano ramy i wyposażenie widoczne przez okna. Na szczytach połączono płyty, dodano spoiny i cokół. | Porównać `north43` i `south43` w ruchu. Przy powolnym zadzieraniu kamery spoiny mają pozostać ciągłe. Uzupełnić brakujące pomiary z fotografii. |
| P1. Postacie i sterowanie | Zmieniono brwi, linię włosów, podparcie podeszwy, ruch barków i przejście z tańca do chodu. Kamera mierzy rozstaw palców raz na klatkę. | W `portrait43` sprawdzić linię włosów i brwi, następnie obejrzeć twarz z profilu. W czasie marszu przybliżyć obraz, zbliżyć palce do siebie, unieść jeden i obrócić kamerę pozostałym. Sprawdzić brak skoku obrazu i utraty kierunku marszu. |

## P0. Zebrać materiał porównawczy

1. Uzupełnić [karty widoków](WIDOKI.md) dla czterech stron bloku 37–43, placu, boiska i skrzyżowań. Zapisać autora, adres źródła, datę wykonania, licencję, kierunek, wysokość aparatu, przybliżony kąt widzenia i elementy rozpoznawcze. Odróżniać datę fotografii od daty jej publikacji.
2. W pierwszej kolejności szukać ujęć z lat 1993–1999 w archiwach Szczecina, bibliotekach cyfrowych i zbiorach mieszkańców udostępnionych za zgodą. Dla charakterystycznych szczegółów szukać drugiego niezależnego ujęcia. Do czasu potwierdzenia oznaczać wariant jako interpretację.
3. [Zdjęcie Łuczniczej 37–43 z 2022 r.](https://commons.wikimedia.org/wiki/File:37-43_%C5%81ucznicza_Street_in_Szczecin,_2022.jpg) wykorzystać do porównania proporcji, rytmu balkonów, podziału bryły i położenia klatek. [Widok okolicy z 2011 r.](https://zbc.ksiaznica.szczecin.pl/publication/55229) i współczesne dane [OpenStreetMap](https://www.openstreetmap.org/copyright) służą do kontroli przestrzennej. Kolory po termomodernizacji, wymienione okna, nawierzchnie, parkowanie i wysokość drzew wymagają osobnego potwierdzenia dla roku 1996.
4. W QGIS sprawdzić obrysy i osie ulic. W grze dopasować kamerę do co najmniej trzech stałych punktów zdjęcia. Osobno zaznaczyć różnice wynikające z kompresji mapy, autorskie boisko 3×3 na podwórku przed klatką 43 (24 × 36 m, środek lokalny w punkcie 0, 30) i fikcyjne lokale. Przed włączeniem zasobu do gry udokumentować prawa w [MATERIALS.md](MATERIALS.md). Zdjęcia porównawcze mogą pozostać wyłącznie odnośnikami.

Odbiór wymaga zapisania pochodzenia każdej zmiany historycznej oraz par ujęć z tym samym kadrem. Gdy perspektywa zdjęcia jest wiarygodna, docelowy błąd położenia osi klatek i krawędzi dachu wynosi do 5% szerokości kadru. Przy nieznanej ogniskowej zapisać niepewność.

### Łucznicza 43 — porównanie ze zdjęciem z 2022 r.

- [ ] Dopasować kadr do narożników dachu i osi przeszklonej klatki. Nałożyć obrysy. Na innym, niewykorzystanym przy dopasowaniu pionie balkonów zmierzyć odchylenie u dołu i u góry kadru.
- [ ] Policzyć kondygnacje od parteru. Porównać szerokość wnęki balkonu po prawej stronie klatki z szerokością sąsiedniego okna. Sprawdzić tę proporcję na dwóch piętrach widocznych w obu ujęciach.
- [ ] W skośnym ujęciu porównać wysunięcie płyt i bocznych ścianek. Gdy zdjęcie nie pokazuje ich krawędzi, odłożyć korektę głębokości do uzyskania drugiego ujęcia.
- [x] Sprawdzono baner Fiszu w Chrome na komputerze i w emulacji 390 × 844. W `tools/lucznicza.mjs` ujęcie `bannerStreet` sprawdza kadr z chodnika, `bannerPitch` pokazuje widok z boiska, a `bannerDetail` mocowanie z pozycji (4,8 m, 19,65 m, 7,3 m). Na małym ekranie z chodnika dobrze widać podpis FISZU, górne wiersze łatwiej odczytać z boiska. Fikcyjnego baneru nie uwzględniamy w pomiarach elewacji.

## P0. Ustalić koszt bieżącej wersji

W [TESTY.md](TESTY.md) wcześniejsza scena na komputerze z kartą NVIDIA Turing osiągała około 60 FPS i 16,8 ms w 95. percentylu. W starszej emulacji widoku boiska przy 390 × 844 liczba trójkątów spadła z około 1,10 mln do 747 tys. Od tego czasu zmieniły się mapa, cienie i modele. Oba wyniki są historyczne. Przed każdą serią zmian powtórzyć pomiar na tej samej wersji przeglądarki, sprzęcie, trasie i profilu.

| Próba | Proponowany próg odbioru |
| --- | --- |
| Średniej klasy Android z WebGL 2 i iPhone z Safari, profil płynny | Mediana co najmniej 30 FPS, 95. percentyl czasu klatki do 40 ms, poniżej 2% klatek dłuższych niż 50 ms podczas spaceru |
| Komputer 1920 × 1080, wysoka jakość, WebGPU i WebGL 2 osobno | Mediana co najmniej 55 FPS, 95. percentyl do 22 ms |
| Obrót kamery i pięć kadrów powtarzalnych | Średnie liczby trójkątów i wywołań rysowania do 105% nowej wartości bazowej, szczyt trójkątów do 110%. Wyjątek opisać porównaniem obrazu i czasu GPU |
| Przejazd przez granicę sektorów i powrót | Po rozgrzaniu brak znikających budynków, utraty kontekstu i przerw powyżej 150 ms. Po trzech powrotach liczba geometrii i tekstur stabilizuje się |

### Pierwsza wizyta i powrót

1. Uruchomić `node tools/mobileRender.mjs` trzy razy, każdorazowo w nowym procesie przeglądarki. Utrzymać ten sam profil, rozmiar i warunki. Zapisać czas gotowości gry oraz pierwszy odstęp po dotknięciu przycisku startu, żeby wykryć przeniesienie przycięcia do menu.
2. Dla par `courts` i `returnCourts` oraz `trees` i `returnTrees` zapisać `firstPeak` i `peakFrame`. Pierwsza liczba to najdłuższy odstęp między klatkami w oknie 20 klatek, druga wskazuje pozycję maksimum liczoną od zera. Średnia z kolejnych 18 klatek opisuje już ustabilizowany widok.
3. Jako sygnał do diagnostyki przyjąć maksimum powyżej 50 ms lub różnicę między pierwszym widokiem a powrotem przekraczającą jedną klatkę ekranu 60 Hz w dwóch z trzech prób. Osobno porównać czas spaceru i przejazdu przez sektory. Przy nagłym przeniesieniu kamery zmienia się także widoczność postaci, budynków i cieni.
4. Na fizycznym telefonie przejść tę samą trasę bez teleportacji. Wykonać trzy próby po 90 sekund po 10 sekundach rozgrzewki oraz 10 minut ciągłej gry. Osobno zmierzyć uruchomienie z pustą pamięcią podręczną i szybką podróż. Zapisać wersję kodu, urządzenie, przeglądarkę, rozdzielczość bufora, skalę dynamiczną, pogodę, backend i liczbę NPC. Wyniki emulacji i urządzeń podać oddzielnie.

### Pomiar po przeniesieniu tekstur drzew do yard.worker

Chrome, WebGL 2, emulacja 390 × 844. W naprzemiennych próbach lokalnych (6 na wersję, nowe konteksty w jednej przeglądarce, wspólne pliki publiczne) mediana od boot-engines do boot-estate wyniosła 733,5 ms dla cbebb27 i 681 ms dla nowej wersji. Mediana game-ready wyniosła odpowiednio 3837,5 i 3790,5 ms. Czas całego startu jest zmienny.

Osobne serie TREE_BENCH=1 node tools/mobileRender.mjs (5 kontekstów na wersję) dały medianę pierwszego maksimum 24,6 → 26,4 ms i powrotu 20,1 → 21,3 ms. Najgorszy pierwszy widok po zmianie trwał 31,9 ms. Nie potwierdzono poprawy pierwszej klatki drzew. Wycofano próbę przerzedzenia dalszych liści. Pozostaje test ciągłego ruchu na fizycznym telefonie.

### P1. Korony przy boisku

Po zmianie rozgałęzień brzóz i kąta liści mediana maksimum z 20 klatek w pięciu próbach TREE_BENCH wyniosła 25,6 ms przy pierwszym widoku i 19,5 ms po powrocie. Najgorsza pierwsza próba osiągnęła 27 ms. Chrome, WebGL 2, emulacja 390 × 844. Wariant z sześcioma trójkątami na pęd miał ostrzejsze krawędzie pod światło, dlatego zachowano cztery.

TREE_ORBIT=1 node tools/lucznicza.mjs zapisuje 8 kierunków dla każdego z trzech drzew. Test sprawdza obecność geometrii. Pod ostrym kątem od dołu nadal można dostrzec płaszczyzny części liści. Pozostaje ocena w ruchu na urządzeniu.

### P1. Trawniki przy trzepakach

Po obu stronach boiska skrót z chodnika biegnie obok końca ławki. Kolor ziemi i zagęszczenie trawy korzystają ze wspólnej funkcji w src/yardWear.ts. Test LAWN_ONLY=1 node tools/lucznicza.mjs obejmuje suche podłoże i śnieg. W ujęciach przy boisku w emulacji 390 × 844 po zachodniej stronie pozostały 132 wywołania rysowania (277046 → 278012 trójkątów), po wschodniej 251 (325503 → 325693). Test tools/ground.mjs przeszedł w obu rozmiarach ekranu. Pozostaje sprawdzenie przejścia po deszczu na fizycznym telefonie.

### P2. Mieszkańcy przy wejściu

PEOPLE_ONLY=1 node tools/lucznicza.mjs zapisuje twarz, kurtkę, dłonie, profil przed zwrotem NPC i grupę z boiska. W emulacji 390 × 844 po korekcie kołnierza, żuchwy i palców ujęcie kurtki miało 125 wywołań rysowania, tak jak wcześniej (244035 → 244195 trójkątów). W src/people.test.ts sprawdzamy obrót przedramion podczas marszu i powrót do neutralnego ustawienia. W dalszej kolejności sprawdzić przejście między uproszczonym i dokładnym modelem podczas biegu i przybliżania.

### P2. Bieg, gesty i kamera

Skręt bioder i ramion wynika z fazy biegu. Powitanie ma opóźniony ruch przedramienia i łagodne opuszczanie ręki. Na profilu mobilnym mieszkańcy stojący w jednym rzędzie zmieniają szczegółowość przy różnych odległościach. Kamera sprawdza kolizje na całej aktualnej drodze przybliżenia.

Testy src/camera.test.ts porównują 30, 60 i 120 kroków na sekundę. Testy src/people.test.ts obejmują przerwanie powitania i zmianę szczegółowości biegnącej grupy. W Chrome sprawdzić tools/camera.mjs, tools/neighbours.mjs i MOTION_ONLY=1 node tools/touch.mjs. Pozostaje pomiar czasu klatek przy szybkim przybliżaniu na fizycznym telefonie.

### P0. Widok drzew i przybliżenie z boiska

Uruchom node tools/zoomTrees.mjs w Chrome. Trzy konteksty WebGL 2 w rozmiarze 390 × 844. Pierwsze 20 klatek po przeniesieniu pod drzewa, 8 klatek przerwy po zmianie miejsca, następnie 84 klatki z przybliżeniem i oddaleniem w pierwszej osobie, powrót pod drzewa. Test wywołuje zdarzenia kółka myszy. Gest dwoma palcami sprawdza tools/camera.mjs.

W lokalnym porównaniu z b99bd7e mediana najdłuższej klatki widoku drzew spadła z 28,4 do 25,3 ms. Maksymalna liczba trójkątów spadła z 455339 do 421995. Podczas zoomu liczba trójkątów spadła z 511122 do 500244, a mediana 95. percentyla czasu klatki pozostała na poziomie 18,6 ms. W profilu płynnym pełny cień NPC ma krótszy zasięg, a dalekie postacie zachowują cień kontaktowy. Wyniki nie zastępują próby na telefonie.

## Kolejność prac

| Priorytet i obszar | Zmiana | Jak ocenić |
| --- | --- | --- |
| P1. Drzewa i krzewy | W ujęciu `profile-treesm` widać ostre końce płaszczyzn liści. Rozbić jednolite bryły na nieregularne piętra gałęzi, dopasować kąt i szerokość skupisk liści, rozjaśnić krawędzie pod światło. Zachować wspólny wiatr z `breeze.ts` i ograniczyć liczbę nakładających się przezroczystych warstw. | Obejść trzy drzewa w pełnym kole, sprawdzić pod światło, z dołu i z 30 m. Brak prostych cięć, odklejonych liści i drgań przy zmianie szczegółowości. |
| P1. Elewacje | W `block.ts` ograniczyć widoczne powtórzenia smug i zasłon. Przypisać zabrudzenia do spoin, parapetów i odpływów. Dopasować odbicia panoramy do pory dnia. W `panels.ts` i `cityBuildings.ts` sprawdzić skalę okien oraz ciągłość między ręcznie zbudowaną sceną a budynkami z mapy. | Porównać wejście, widok pod kątem i przeciwległy chodnik. Odbicie przesuwa się względem firanki. Nocą oświetlenie kończy się na ramie okna. Brak nakładających się fasad. |
| P1. Podłoże | Połączyć wydeptane przejścia, piach pod trzepakiem i przy ławkach z murawą. Ograniczyć powtarzalność jednakowych kępek. Wykorzystać istniejącą mapę przyciemnienia i współrzędne świata. Zachować test głębi pochyłości. | Wideo z niskiej kamery podczas biegu wzdłuż krawężnika i przy boisku. Brak migoczących styków, pasów i przecinania sylwetek przez górkę. Powtórzyć po deszczu i zimą. |
| P2. Mieszkańcy | Porównać ujęcie Pana Romka sprzed korekty barków z nowym krojem rękawa. Poprawić przejście szyja–kołnierz–bark, profil dłoni i zróżnicowanie materiałów. Zachować detale twarzy tylko blisko kamery. | Ocenić rozmowę z 1,5 m, bieg z 6 m, grupę z 20 m i zoom. Sprawdzić krok, obrót, kopnięcie i gest. Stopy dotykają ziemi, ręce nie przebijają ubrania, zmiana modelu zachowuje fazę ruchu. |
| P2. Oświetlenie | Porównać światło południa, zachodu i latarni na tej samej fasadzie. Zmniejszyć wypłowienie dalekich bloków bez utraty perspektywy powietrznej. Utrzymać stabilizację cieni i ograniczenie aktualizacji w profilu mobilnym. | Zmiana pogody, szybki obrót i powrót z mapy nie pozostawiają starego cienia. Przy pokazie sylwestrowym zachować czytelne sylwetki i obsługę dotykową. |

## Kontrola przed wydaniem

1. Po `npm test` i `npm run build` uruchomić kolejno `node tools/mobileRender.mjs`, `node tools/estate.mjs`, `node tools/ground.mjs` i `node tools/lighting.mjs`. Zachować wyniki oraz zrzuty przed kolejną próbą. Osobno potwierdzić rzeczywiście użyty backend.
2. Zachować pięć podstawowych ujęć oraz oba powroty z `mobileRender.mjs`. Porównać cztery strony budynku z `estate.mjs` według [kart widoków](WIDOKI.md). Przesłonięte fragmenty, zwłaszcza za koronami drzew i siatką bramki, sprawdzić w dodatkowym kadrze z chodnika.
3. Dla zmian postaci i efektów uruchomić `node tools/neighbours.mjs`, `node tools/wardrobe.mjs` oraz `node tools/newYear.mjs`. Dla sterowania i schodów uruchomić `node tools/touch.mjs`, `node tools/camera.mjs` i `node tools/lift.mjs`. Sprawdzić pion i poziom, tryb płynny oraz wysoki. Porównać wersje z interfejsem i bez niego.
4. Do porównań statycznych zablokować czas, pogodę, ziarno i ustawienia kamery w środowisku testowym. Osobno obejrzeć nagranie z normalnym ruchem. Automatyczna różnica pikseli ma wskazywać miejsca do oceny. Nie odrzucać kadru tylko dlatego, że przeszedł przechodzień.
5. Zapisać pary obrazów, tabelę pomiarów i nierozwiązane odstępstwa. Warunki odbioru obejmują zero błędów shaderów, brak zasłoniętych interakcji i potwierdzony koszt na obu profilach. Przy przekroczeniu budżetu w pierwszej kolejności ograniczyć niewidoczną geometrię, odległe detale i nakładanie warstw liści.

### P2. Zoom dotykowy i detale z bliska

Gest jest próbkowany bezpośrednio przed aktualizacją kamery. Przy skoku z 1× na 2× zza pleców w 60 Hz pierwsza klatka pokonuje 6,2% drogi zamiast 18,1%. Testy obejmują zmianę kierunku, ścianę i zgodność 30/60/120 Hz. W trzech lokalnych próbach zoomTrees mediana p95 zoomu wyniosła 19,0 ms wobec poprzednich 18,6 ms. Nadal potrzebna próba dwóch palców na fizycznym telefonie.

Sprawdzono zbliżenia ust, profil i sylwetki oraz okna z dopasowanymi zaciekami i parapetami na Łuczniczej. Ruch ramion uwzględnia skręty i hamowanie. Do porównania z archiwalnymi zdjęciami pozostają kolorystyka i stan elewacji z 1996 roku.

### P2. Postacie, balkony i drzewa OSM

Poprawione powieki, cienie pod oczami i stabilizacja spojrzenia przy 30 i 60 FPS. Światło na tynku i betonie uwzględnia pionową orientację tekstury. Profil blachy balkonów pozostaje przybliżony.

Próba mobileRender w Chrome 390 × 844 na trasie 7,99 m względem c9def69. Drzewa OSM podzielone na pola 70 m zachowują geometrię. Kamera i słońce osobno wybierają widoczne grupy. Średnia liczba trójkątów na spacerze spadła z 313484 do 265512, liczba wywołań wzrosła z 224 do 230. W obu próbach p95 wyniósł 19 ms, najdłuższa klatka 20 ms. Dla zoomTrees mediana p95 zoomu zmieniła się z 18,8 na 19,0 ms, mediana najdłuższej klatki pierwszego ujęcia drzew z 28,7 na 31,9 ms. Kolejny krok to pomiar na fizycznym telefonie z uwzględnieniem kosztu dodatkowych wywołań oraz pierwszego widoku korony.

Po indeksowaniu koron i przygotowaniu wszystkich pobliskich buforów OSM podczas małego renderu startowego kolejna seria lokalna dała 34,2 / 23,8 / 26,8 ms dla najdłuższej klatki pod drzewami i medianę p95 zoomu 18,7 ms. Rozrzut jest duży. Wynik nie potwierdza wzrostu FPS na urządzeniu.

### P2. Fryzury, kurtki, loggie i koszt cieni

Włosy i skóra korzystają ze wspólnej mapy 512 × 128 z filtrowaniem mipmap. Sprawdzono przód twarzy, profil, ubrania i grupę przy boisku. Łączenia blach, zużycie emalii i zacienienie wnęk balkonowych są interpretacją modelu. Do weryfikacji historycznej pozostają bliskie zdjęcia tych powierzchni.

W profilu płynnym pobliskie postacie rzucają cień z uproszczonej sylwetki sterowanej tymi samymi stawami. Jedna grupa jest przesyłana tylko podczas aktualizacji mapy słońca. Wysoka jakość zachowuje szczegółowe cienie. Sprawdzono osobny przebieg WebGL 2 w rozdzielczości 1024 × 1024.

Chrome 390 × 844, mobileRender, spacer około 8 m, porównanie z cbd9781. Średnie wywołania na klatkę 230 → 219, trójkąty 265507 → 258098, maksimum 445201 → 420873. P95 19 ms w obu próbach. Bez klatek ponad 50 ms podczas spaceru. Następny pomiar powinien objąć fizyczny telefon i porównanie konturów cienia podczas kopnięcia i jazdy rowerem.

### P2. Rozmowy, odbicia okien i wyposażenie lokali

W rozmowach na podwórku obie postacie zostają do końca odpowiedzi. Słuchacz przytakuje, a rozmówca porusza ustami z pauzą w środku wypowiedzi. Ruch jest proceduralny, bez synchronizacji z fonemami. Profil uszu i chwyt puszki sprawdzono w testach postaci. Odbicia szyb wykorzystują rysowaną panoramę z podziałami okien, loggiami i parapetami. Nie ma pomiaru historycznego położenia każdego okna.

W ANCE, pubie i przy ulicach wyposażenie dzieli się według pól 40 m, kolor jest atrybutem instancji. Przy porównaniu mobileRender w Chrome 390 × 844 z 8a8c98c spacer około 8 m wymagał średnio 204 zamiast 219 wywołań na klatkę, obrót 199 zamiast 223. Trójkąty na spacerze 258098 → 258811, p95 19 ms w obu próbach. Do sprawdzenia na fizycznym telefonie pozostaje wpływ grupowania na FPS w zatłoczonej scenie i koszt pierwszej klatki po obrocie.
