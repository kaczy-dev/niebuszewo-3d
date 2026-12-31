# Testy lokalne

## Pierwsze wejście w nowe sektory

Po zmianach koron drzew skrypt `tools/mobileRender.mjs` mierzy także trzy przeskoki do kolejnych sektorów. Wymaga wzrostu licznika budowy geometrii oraz 20 klatek po ustabilizowaniu każdego sektora. W Chrome WebGL 2 przy emulacji 390 × 844 maksima wyniosły 22, 19 i 20 ms. Dane pobierano z lokalnego serwera. Test nie symuluje opóźnień sieci komórkowej.

W tym samym przebiegu spacer osiągnął 21 ms w 95. percentylu i 24 ms maksymalnie. Powroty między sektorami osiągnęły odpowiednio 20 i 25 ms. Szczyt pierwszych 20 klatek przy drzewach wyniósł 38 ms. Przy uruchomieniu, przed właściwą trasą, wystąpił odstęp 133 ms. Obrót 360° wymagał średnio 202 wywołań rysowania i 312 351 trójkątów na klatkę.

## P0. Osiedle po przywróceniu boiska pod blokiem

Pojedynczy przebieg `node tools/mobileRender.mjs` w Chrome z WebGL 2 i emulacją widoku 390 × 844. Skrypt mierzył odstępy między wywołaniami `requestAnimationFrame`. Pomiar na fizycznych telefonach pozostaje do wykonania.

| Próba | Klatki | 95. percentyl | Maksimum | Klatki powyżej 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Spacer 7,93 m | 120 | 19 ms | 20 ms | 0 |
| Cztery przeskoki po 180 m między dwoma punktami | 360 | 19 ms | 24 ms | 0 |

Po każdym przeskoku skrypt rejestrował 90 klatek. Od pierwszego do ostatniego odczytu licznik budowania geometrii pozostał na poziomie 2, a licznik ponownego użycia wzrósł z 0 do 3. Próba obejmowała powroty do już odwiedzonych miejsc. Koszt wczytywania kolejnych nowych sektorów wymaga osobnego pomiaru.

Przy obrocie kamery o 360° średnio na klatkę przypadały 202 wywołania rysowania i 305 528 trójkątów. Szczyt wyniósł 518 481 trójkątów.

## Wcześniejszy pomiar WebGPU na komputerze

Środowisko testowe to Windows, Edge w trybie headless, NVIDIA Turing i akceleracja sprzętowa. Pomiary WebGPU wykonano przed ostatnimi zmianami roślinności, wykończenia klatki, widoku zza pleców i piłki. Wyniki opisują tę próbę i nie stanowią gwarancji dla wersji produkcyjnej.

| Scena początkowa | Czas | Średnia FPS | 95. percentyl czasu klatki | Najdłuższa klatka |
| --- | --- | --- | --- | --- |
| Przed blokiem | 90 s | 60,00 | 16,8 ms | 16,9 ms |
| Klatka | 90 s | 59,99 | 16,8 ms | 33,4 ms |
| Mecz | 90 s | 59,99 | 16,8 ms | 33,3 ms |

Rozdzielczość wynosiła 1920 × 1080. Każda próba zaczynała się po trzech sekundach rozgrzewki. Skrypt mierzył odstępy między wywołaniami requestAnimationFrame przy nieruchomym graczu. W ostatniej próbie boty mogły zakończyć mecz przed upływem 90 sekund. Nie badano czasu pobierania przez sieć.

## Aktualizacja osiedla

Skrypt `node tools/life.mjs` po zbudowaniu gry uruchamia lokalny podgląd w Edge. Sprawdza sterowanie dotykowe w emulacji, cele, interakcje, radar i zachowanie meczu po opuszczeniu boiska. Jako argument przyjmuje też adres wdrożenia. Nie zastępuje testu na fizycznym telefonie.

Skrypt `node tools/expansion.mjs` sprawdza na komputerze i w emulacji dotyku cztery przykładowe wejścia, obie zagadki, zakupy i zwrot po kradzieży, zapis muralu, jazdę, zmianę pogody oraz wydarzenia. Przenosi postać do punktów interakcji. Sprawdza dojazd do mety sanek, bez wymogu wygranej. Przyspieszanie pojazdów w obu widokach korzysta z klawisza W.

## Testy funkcjonalne

- Vitest i Rapier przeszły osiem testów obejmujących m.in. linię bramkową, aut, strzał, podanie, zdobycie gola przez boty i powrót do treningu.
- W WebGPU i WebGL 2 sprawdzono wejście przez otwarte drzwi, wspinaczkę po 22 biegach schodów, zejście w odwrotnej kolejności, przełączenie kamery, rozpoczęcie meczu i ruch piłki po strzale. Skrypt ustawia gracza przed każdym biegiem. Nie sprawdza ręcznego zawracania.
- Weryfikacja MCP objęła menu w Playwright i Chrome DevTools, statystyki GLB i ponowny eksport roweru przez Blender, odczyt dokumentacji Three.js przez Context7 oraz przeliczenie punktu adresowego przez QGIS.

Do ręcznej oceny pozostają historyczna zgodność widoków, komfort prowadzenia piłki i zachowanie kamery w ciasnych przejściach.

## Kamera i sieć

Po kompilacji uruchom `node tools/camera.mjs` i `node tools/online.mjs`. Oba skrypty przyjmują opcjonalny adres wdrożenia. Pierwszy testuje zoom myszą i gestem, pięć trybów, skrót G, kolizję przy drzwiach i niezależną kamerę w aucie. Drugi uruchamia dwie pełne instancje gry i cztery dodatkowe połączenia PeerJS, w tym próbę zajęcia szóstego miejsca. Sprawdza trasę, mecz, strzał, ponowne dołączenie i odejście gospodarza. Testy na jednej maszynie nie mierzą stabilności pomiędzy różnymi sieciami.

Skrypt `node tools/touch.mjs` testuje drążek, kierunek obrotu, sprint, hamowanie, skok, kucanie, drzwi i pierwszy bieg schodów. Sprawdza też dostępność środków przycisków na boisku w rozmiarach 320 × 660, 390 × 844, 568 × 320 i 844 × 390. To emulacja w Edge.

## Elewacje, drzewa i sylwetki NPC

Dwa przebiegi `tools/mobileRender.mjs` w Chrome z WebGL 2, lokalny podgląd 390 × 844. Czasy w ms. Podwórko przed przygotowaniem materiału odległych NPC osiągnęło raz 132 ms. Przyczyna tego pojedynczego skoku pozostaje niepewna.

| Pomiar | Próba 1 | Próba 2 |
| --- | ---: | ---: |
| Gotowość gry | 7380 | 7377 |
| Pierwszy widok podwórka, maksimum | 24 | 23 |
| Pierwszy widok drzew, maksimum | 38 | 44 |
| Spacer, p95 / maksimum | 19 / 20 | 19 / 22 |
| Zmiana sektorów, p95 / maksimum | 19 / 23 | 19 / 23 |

Przy pierwszym widoku drzew nadal wypadają klatki. Powtórzyć na fizycznym telefonie z pomiarem czasu GPU. Test dotyku sprawdza ponadto zachowanie bufora przy powtórzeniu zdarzenia zmiany rozmiaru okna i jazdę z parkingu przy (-51, 11.4).

## Pierwszy widok drzew, portrety i cisza na ulicy

W Chrome WebGL 2 przy 390 × 844 po przygotowaniu widoku z boiska pierwszy widok drzew osiągnął w kolejnych próbach 32, 33 i 38 ms, a ponowne spojrzenie w ostatniej próbie 23 ms. To obserwacja z lokalnych przebiegów. Pozostaje sprawdzić pierwszą aktualizację cieni na telefonie. Wariant przygotowujący wszystkie korony jednocześnie osiągnął 55 ms i został odrzucony.

Skrypt `tools/estate.mjs` zapisuje cztery strony bloku i portret Pana Romka. Tył i część północnej ściany zasłaniają drzewa. Kadr z boiska pokazuje wejście przez siatkę bramki.

Skrypt `tools/touch.mjs` sprawdza obrót telefonu z przytrzymanym drążkiem. Test mobilny grafiki sprawdza ciszę przy oknie przed włączeniem tła, a potem zmianę głośności i klawisz M. Test windy wymaga zatrzymania muzyki po opuszczeniu dachu przy ustawieniach domyślnych.
## Podparcie stóp, kamera i osobne ustawienie głosów

Gra domyślnie odtwarza dźwięki otoczenia i muzykę. Poprzedni opis wyciszenia wieży dotyczył starszej wersji. Opcja głosów mieszkańców i prezentera jest domyślnie wyłączona. Test sąsiadów symuluje obecność polskiego syntezatora i wymaga zachowania napisów bez wywołania syntezy. Test dachu po powrocie na parter oczekuje wyciszenia imprezy oraz przywrócenia źródła dźwięku przy oknie.

W końcowej kompilacji Chrome z WebGL 2 w widoku 390 × 844 pierwszy widok drzew osiągnął 32 ms, powrót 21 ms, a pierwszy widok fasady 37 ms. Podczas spaceru p95 wyniosło 21 ms, maksimum 22 ms. Przy zmianie sektorów p95 wyniosło 20 ms, maksimum 27 ms. W obu próbach ruchu nie zarejestrowano odstępów powyżej 50 ms. Na starcie pozostała pojedyncza klatka około 50 ms. Wynik zależy od sprzętu i stanu przeglądarki.

W teście drogi najniższy punkt podeszwy w 35 próbkach marszu był 3,69 mm ponad powierzchnią na mobilnym WebGL i 3,62 mm w widoku komputerowym. Test dotyku po lądowaniu zarejestrował 24 mm odstępu, w kucki 13 mm. To pojedyncze próbki w trakcie animacji. Nie potwierdzają pełnej zgodności na schodach ani całej trasie po zboczu. Osobno sprawdzono wysokość początkową kapsuły na trzech punktach górki, na boisku i drodze OSM.

### Marsz do celu i wspólne wnętrza

Po zbudowaniu gry ustaw EDGE_PATH na plik wykonywalny Chromium. Uruchom node tools/tapWalk.mjs dla dotyku i myszy. Test obejmuje dojście do znacznika, ominięcie ławki, anulowanie ruchem ręcznym i zoom. Test node tools/online.mjs wymaga połączenia z PeerJS. Sprawdza m.in. porę dnia, rozdzielenie klatek i spotkanie na ulicy.

### Schody i korony drzew

W Chrome z emulacją dotyku 390 × 844 test tapWalk.mjs sprawdził cztery oddzielne odcinki schodów, dwa w górę i dwa w dół. Pozycja końcowa różniła się o około 10 cm od wskazanej w osi Z. Test nie mierzy zagłębienia czubka buta w stopniu. Testy jednostkowe obejmują profil 22 biegów i zmianę strony na półpiętrze.

W pojedynczym przebiegu mobileRender.mjs w emulacji widok drzew osiągnął maksimum 23 ms przy pierwszym pokazaniu i 19 ms po powrocie. Na odcinku 7,99 m p95 wyniósł 19 ms, maksimum 21 ms, bez klatek powyżej 50 ms. Gotowość po 7147 ms. Wyniki dotyczą tej sesji Chrome i wymagają osobnego sprawdzenia na urządzeniach.

### Trening Łysego i start

Po kompilacji uruchom node tools/coach.mjs. Test emuluje dotknięcie ruchomej postaci, dojście, otwarcie gestów, machanie, krótkie kucnięcie i odbiór dyplomu. Testy sąsiadów sprawdzają kolejność ćwiczeń, pojedynczą wypłatę i lekcję Bruna.

Polecenie node tools/boot.mjs 3 otwiera trzy nowe konteksty w tym samym procesie Chrome i wypisuje znaczniki czasu od nawigacji w ms. Podczas prac nad współdzieleniem geometrii uzyskano 7140, 4310 i 4744 ms do game-ready. W końcowym mobileRender.mjs zmierzono 7398 ms, pierwsze drzewa 26 ms, powrót 19 ms, marsz p95 19 ms. Nie wykazano skrócenia zimnego startu. Kolejne konteksty korzystają z rozgrzanego procesu przeglądarki.

### Zimny start i pokój v6

Uruchom trzykrotnie node tools/boot.mjs jako oddzielne procesy po kompilacji. Dla emulowanego ekranu 390 × 844 na lokalnym serwerze przed optymalizacją uzyskano 8240, 7892 i 7820 ms do game-ready. Po zmianie odczytu tekstur i współdzieleniu wzoru tkaniny uzyskano 5585, 5158 i 5430 ms. Wydanie z wydarzeniami sieciowymi osiągnęło 5129 ms w osobnym teście mobileRender. Podczas zmiany sektorów p95 wyniosło 19 ms, maksimum 23 ms. Pomiary nie obejmują pobrania gry przez sieć komórkową. PROFILE_BOOT=1 włącza dodatkowe próbkowanie CPU.

Test node tools/online.mjs łączy dwa pełne klienty i dodatkowe połączenia testowe. Sprawdza limit, odrzucenie szóstej osoby, przydział samochodu, ruch kierowcy, odzyskanie auta, hulajnogę, wspólne zbieranie sześciu znaczników, anulowanie, zimowy slalom, mecz i rozłączenia. FULL_ROOM=1 uruchamia wariant z pięcioma pełnymi klientami.

### Wersja v7

Trzy zimne starty w oddzielnych procesach Chrome na lokalnym serwerze wyniosły 4924, 5032 i 4875 ms. Test mobilny w emulacji wykazał maksimum 25 ms dla drzew, 20 ms w marszu i 24 ms przy zmianie sektorów. W teście dwóch klientów sprawdzono blokadę zajętego roweru, ruch, odstawienie i przejęcie przez drugiego gracza. Test coach.mjs obejmuje również żart Darka bez opłaty i jednorazową złotówkę z reputacją.

### Klatka 43 i znaczniki graczy

Test tools/entrance43.mjs sprawdza wejście z 3 zł, bezpłatne wyjście i ponowne wejście z 1 zł oraz działanie gry bez OffscreenCanvas. Test tools/touch.mjs sprawdza też rozmowę z Fiszem. W tools/online.mjs widok gospodarza i minimapy zapisuje się w work/peer-label.png.

Mediana trzech uruchomień w oddzielnych procesach Chrome podczas prac wyniosła 4872 ms. Osobny przebieg końcowego wydania z generowaniem boiska w tle dał 4401 ms. W emulacji mobilnej pierwszy widok drzew osiągnął 22 ms, a podczas doczytywania sektorów maksimum wyniosło 23 ms. Pomiary na lokalnym serwerze nie obejmują opóźnień sieci mobilnej.

### Sygnały i przygotowanie tekstur miasta

W tools/online.mjs gość wysyła „Chodź tu” z menu gestów, a gospodarz „Podaj” z panelu pokoju. Test sprawdza oznaczenia nadawcy i wygaśnięcie obu wiadomości. W tools/entrance43.mjs uruchomienie bez OffscreenCanvas sprawdza ścieżki zastępcze dla boiska i tekstur miasta.

W trzech osobnych procesach Chrome na lokalnym serwerze przed zmianami zmierzono 4601, 4559 i 4676 ms do game-ready. Po przeniesieniu generowania tekstur miejskich do osobnego wątku uzyskano 4508, 4412 i 4632 ms. Różnica median wyniosła 93 ms. Próby częściowo się pokrywają, więc wymagają powtórzenia na telefonach.

### Klatka 43 i punkt spotkania

- tools/lift.mjs w Chrome sprawdza wybór przejazdu, wysokość podczas jazdy, wejście na dach budynku i powrót na parter na dotyku i desktopie. Na dotyku sprawdza też zadanie Ireny.
- tools/online.mjs potwierdza stałą pozycję znacznika po odejściu nadawcy, limit pięciu graczy, wspólne pojazdy i ponowne dołączenie.
- tools/mobileRender.mjs przed ostatnią zmianą pętli tekstury murawy, emulacja mobilna w Chrome, marsz p95 20 ms, streaming p95 19 ms, pierwszy widok drzew maks. 24 ms.
- tools/boot.mjs w trzech osobnych procesach Chrome, lokalny build WebGL, 390 × 844. Przed zmianą pętli murawy 5237, 6174, 4967 ms. Po zmianie 5017, 4737, 4670 ms. Mała próba nie rozstrzyga o wydajności na fizycznym telefonie.

### Kaseta, zbiórki i mobilna murawa

97 testów jednostkowych. W lokalnym Chrome WebGL 390 × 844 po zmniejszeniu tekstury boiska na dotyku do 768 × 1152 trzy starty zajęły 5122, 4335 i 4511 ms. W tools/mobileRender.mjs marsz i doczytywanie mapy osiągnęły p95 19 ms, pierwszy widok drzew maksymalnie 24 ms. Pomiary w emulacji.

### Pukanie i stałe zbiórki

99 testów jednostkowych. Lokalna emulacja Chrome WebGL 390 × 844 po współdzieleniu tekstur podłoża, start 5090, 4858, 4968 ms. Mediana 4968 ms wobec 5532 ms przed współdzieleniem i 4511 ms w poprzedniej sesji. Pomiary z różnych sesji nie izolują wpływu obciążenia komputera. Marsz i streaming p95 20 ms, pierwszy widok drzew maksymalnie 25 ms, pierwsze 12 klatek po starcie maksymalnie 50 ms.

### Korekta nóg na stopniach i współrzędne klatek

104 testy jednostkowe. W tools/touch.mjs zapis pomiarów do work/stair-contacts.json obejmuje pięty, czubki, położenie kapsuły, stan podparcia i fazę kroku. Przed zmianą zagłębienie przy wejściu sięgało 17 cm. Po korekcie w próbkach z obu biegów w górę i w dół poniżej 1 mm. Maksymalny prześwit niższej podeszwy 8,3 cm. Przeniesienie między biegami jest programowe. Ciągłe przejście z nawrotem i nagranie boczne pozostają do sprawdzenia.

tools/city.mjs weryfikuje pozycję na parterze i po wyjściu dla numerów 31, 33, 35, 37, 39 i 41. Chrome WebGL 390 × 844 na komputerze, mediana trzech startów przed zmianami 4664 ms, po 4738 ms. Brak potwierdzonego przyspieszenia. Marsz i streaming p95 19 ms, pierwszy widok drzew maksymalnie 23 ms. Atlas tabliczek dla ekranów dotykowych ma 1536 × 768 pikseli.

### Ciągłe przejście przez półpiętro

107 testów jednostkowych. tools/touch.mjs w emulacji dotyku przeszedł bez przenoszenia między biegami. Po korekcie prześwitu na schodach maksymalny odstęp niższego buta w próbkach z podparciem wyniósł 3,01 cm w górę i 0,8 cm w dół. Nie zarejestrowano penetracji większej niż 1 mm. tools/online.mjs potwierdził odwołanie zbiórki na obu klientach.

Chrome WebGL 2 w emulacji 390 × 844 na komputerze. Pierwsze otwarcia w trzech procesach 4734, 4614 i 4650 ms. Odświeżenia w jednym procesie w trzech kontekstach 2917, 3098 i 3353 ms. Marsz i doczytywanie p95 19 ms, pierwszy widok drzew maksymalnie 24 ms, powrót 19 ms. W pierwszych dwunastu klatkach po starcie maksimum 50 ms.

### Skok, spinacze i zbiórka zespołu

110 testów jednostkowych. W Chrome tools/touch.mjs potwierdził skok na półpiętrze, dalszy marsz po schodach oraz zebranie spinaczy i nagrodę. tools/online.mjs potwierdził komunikat o przybyciu całej drużyny i odwołanie spotkania u obu graczy.

WebGL 2 w emulacji 390 × 844 na komputerze. Trzy osobne starty 5429, 4982 i 4767 ms. Marsz i doczytywanie p95 19 ms, pierwszy widok drzew maksymalnie 24 ms, powrót 20 ms. Próba generowania betonu w dodatkowym wątku przyniosła w ostatniej serii medianę 5258 ms i klatkę 133 ms przy wejściu. Odrzucono ją i potwierdzono ponowny build wersji rD-ZvmJ3.

### Klub VHS, zawracanie i lista uczestników

113 testów jednostkowych. tools/touch.mjs potwierdził przyjęcie rytmu na ekranie dotykowym i wypłatę 5 zł. tools/online.mjs sprawdził listę nieobecnych u gościa i komplet graczy u gospodarza po dotarciu obu klientów na boisko.

Chrome WebGL 2 w emulacji 390 × 844 na komputerze. Trzy osobne starty 5928, 5680 i 5789 ms. Pierwsze 12 klatek po wejściu maksymalnie 167 ms, pierwszy widok fasady 69 ms, pierwszy widok drzew 23 ms. Marsz i doczytywanie p95 20 ms i maksimum 23 ms. Pominięcie 47 powtarzających się obiektów podczas kompilacji nie pomogło i zostało wycofane. Nadal trzeba ustalić źródło opóźnienia pierwszych klatek.

### Wspólny widok startowy, lądowanie i powrót do pokoju

115 testów jednostkowych. tools/online.mjs potwierdził przywrócenie znacznika dachu u wracającego gracza. tools/touch.mjs przeszedł skok na półpiętrze, obie trasy po schodach oraz zadania. Maksymalny prześwit niższego buta w próbkach z podparciem wyniósł 5,2 cm przy wejściu i 0,8 cm przy zejściu.

Chrome WebGL 2 w emulacji 390 × 844 na komputerze, ostatnia seria trzech procesów 4912, 4780, 4631 ms. Marsz p95 20 ms, doczytywanie p95 19 ms, pierwszy widok drzew 26 ms. Maksimum z pierwszych 12 klatek 50 ms w ostatniej próbie, do 150 ms we wcześniejszych próbach tego wariantu. Nie potwierdzono trwałego usunięcia przycięcia. Ograniczenie kompilacji do widocznych obiektów powodowało 295 ms przy graczach na boisku, więc przywrócono pełną kompilację.

W tools/mobileRender.mjs BOOT_ONLY=1 kończy pomiar po starcie, MENU_DELAY ustawia opóźnienie kliknięcia w ms, AUTO_START=1 pomija dotyk, TRACE_GL=1 dodaje profilowanie i raport długich klatek. Profilowanie może zmieniać czasy.

### Rysowanie interfejsu i potańcówka

116 testów jednostkowych. W Chrome WebGL 2 w emulacji 390 × 844 na komputerze TRACE_START=1 w tools/mobileRender.mjs zbiera ślad z wątków przeglądarki. Przed zmianą cieni interfejsu RendererRasterWorker zajmował do 102 ms, w próbie po zmianie 9 ms. Osobny skok BrowserRasterWorker zniknął przy diagnostycznym odłączeniu audio. W wersji publicznej dźwięk jest aktywny.

Trzy osobne starty z BOOT_ONLY=1 zajęły 5102, 4936 i 4962 ms, najdłuższe klatki po kliknięciu odpowiednio 67, 83 i 67 ms. Pełny przebieg dał 4894 ms i 67 ms. Marsz p95 20 ms, doczytywanie p95 19 ms, pierwszy widok drzew 23 ms. Test online potwierdził powrót do zbiórki. Po zmianie kolejki wypowiedzi tools/touch.mjs potwierdził reakcję Haliny i sterowanie.

## Singleplayer po e2ba26b

Wyniki z lokalnej kompilacji produkcyjnej. Chrome, WebGL 2, ekran 390 × 844 i emulacja dotyku. Próby nie zastępują fizycznego Androida ani iPhone’a.

| Próba | Pomiar |
|---|---|
| Start przed zmianami, jedna para | 5762 ms z pustą pamięcią HTTP, 3933 ms ponownie |
| Start po zmianach, jedna para | 5323 ms z pustą pamięcią HTTP, 4143 ms ponownie |
| Spacer i doczytywanie w mobileRender.mjs | p95 odpowiednio 21 i 20 ms, 0 klatek powyżej 50 ms w tych próbach |
| Pierwszy widok drzew i elewacji | maksymalnie 28 ms i 52 ms |

Zbyt mała próba do ustalenia trwałej poprawy startu. Testy z katalogu tools wymagają ustawienia EDGE_PATH na przeglądarkę Chromium i wcześniejszego npm run build.

- npm test — 163 testy w 32 plikach. Obejmują odtwarzanie ruchu bil, historii szachowej, talii kart, ataku, lotu piłki i zadań na piętrach.
- node tools/resume.mjs — po przeładowaniu porównuje planszę z NPC, piwnicę, zdrowie gracza i położenie piłki.
- node tools/overnight.mjs — symuluje 12 godzin nieobecności i sprawdza czas dostawy oraz wypłatę. Opcjonalny argument to ścieżka do testowego zrzutu IndexedDB z wcześniejszej wersji. Próbę wykonano ze zrzutem e2ba26b.
- node tools/ground.mjs i node tools/basement.mjs — sprawdzono podłoże, przejście po schodach w obie strony i interakcje.
- node tools/tablesOnline.mjs — dwa konteksty przeglądarki połączyły się przez PeerJS, wymieniły ruchy przy trzech stołach i rozegrały początek rewanżów.

Do weryfikacji pozostają fizyczne telefony, nagłe zakończenie procesu aplikacji, pełne przejście pieszo bez skrótów i porównanie architektury z materiałami historycznymi. Testy używają też przenoszenia postaci do wybranych punktów.

## Pokrywka satelitarna i odświeżanie cieni

165 testów jednostkowych. Test node tools/dish43.mjs sprawdza rozmowę, gest, przeładowanie strony i pojedynczą wypłatę. Używa dotyku w Chrome oraz przeniesienia do postaci na 10. piętrze.

Trzy lokalne próby przed i po zmianie, widok 390 × 844, WebGL 2, TRACE_GL=1. Najdłuższe klatki z pierwszych 20 po zmianie widoku, w ms.

| Widok | Przed | Po |
|---|---|---|
| Elewacja | 47, 26, 39 | 46, 28, 25 |
| Drzewa | 30, 41, 49 | 34, 34, 33 |

Zmiana ogranicza częstotliwość przeliczania cieni przy nieruchomej kamerze. W ruchu pozostaje dotychczasowy rytm. To krótka próba w emulacji, bez potwierdzenia na urządzeniach fizycznych.

## Podparcie na schodach i zboczu

167 testów jednostkowych. Chrome w tools/ground.mjs rejestruje na odcinku 2 m zejścia z górki około 20,5 cm spadku i 0 klatek bez podparcia w obu profilach. tools/touch.mjs sprawdza skok drugim palcem podczas podejścia, lądowanie na pierwszym biegu i dojście do półpiętra. Po wyjściu z meczu test czeka na potwierdzenie zapisu przed odświeżeniem. Natychmiastowe zamknięcie karty przed końcem zapisu może przywrócić poprzedni stan. Próby wykonano w emulacji.

## Drzewa przy boisku · pięć prób WebGL 2

TREE_BENCH=1 node tools/mobileRender.mjs wykonuje pięć przejazdów w nowych kontekstach Chrome 390 × 844. W każdym widoku mierzymy maksimum z pierwszych 20 odstępów między klatkami, w ms. Podsumowanie porównuje medianę z 33,3 ms i maksimum z 50 ms.

| Etap | Przed | Po |
|---|---|---|
| Pierwszy widok drzew | 32, 28, 26, 28, 27 | 23, 22, 32, 25, 24 |
| Powrót | 19, 20, 21, 20, 20 | 22, 20, 21, 21, 20 |
| Gotowość lokalna | 5624, 3608, 3597, 3583, 3668 | 4636, 3251, 3379, 3278, 3372 |

Pomiar przed zmianą i po niej zaokrąglono do ms. Kolejne uruchomienia podają setne ms. Limit dotyczy przejścia do widoku drzew. Profil płynny zachowuje cienie koron, pomija odbiór dynamicznych cieni na drobnych liściach. Sprawdzenie na fizycznym Androidzie oraz iOS pozostaje otwarte.

## ANKA i uFISZA

174 testy. node tools/anka.mjs sprawdza kolejkę, dwa zakupy na zeszyt, spłatę przed i po odświeżeniu, pożyczkę, kopertę Mirka, upływ terminu, ochronę, kości, automat i rozpoczęcie tańca. Opcjonalnym argumentem jest URL wdrożenia. Czas na potrzeby terminu przesuwany jest wyłącznie w kontekście testowym.

## Patrol i zadania klientów

179 testów. tools/anka.mjs obejmuje również rozwiązanie zagadki paragonu, ratowanie kasety, drugą pożyczkę, pościg od pubu do punktu (-12, 8), spłatę na ulicy oraz kontrolę zapisu po przeładowaniu. Testy guardPatrol.test.ts sprawdzają także patrol bez długu, przeszkodę, zmianę celu oraz przerwanie pościgu.

## Pamięć sąsiadów

tools/stories.mjs przechodzi pięć zdarzeń w losowej kolejności w emulacji 390 × 844. Sprawdza brak opcji oszustwa przy niskiej reputacji, wspomnienie po odświeżeniu, nawigację przez Sąsiedzkie sprawy i przeprosiny. tools/events.mjs sprawdza istniejące dostawy. Testy jednostkowe obejmują starsze zapisy relacji i jednorazowe nagrody.

## Codzienne zajęcia i rozmowy

191 testów jednostkowych. tools/stories.mjs sprawdza osiem zdarzeń, podsłuchuje dwie kwestie w okolicy (-14, 9) po pierwszym oszustwie, wczytuje zapis, sprawdza utratę zaufania i przeprosiny. tools/events.mjs sprawdza odbiór i doręczenie przesyłki. Test rozmowy sprawdza napisy.

## Przysługi po sąsiedzku

195 testów jednostkowych. tools/stories.mjs sprawdza osiem historii i osiem dostaw, odświeżenie po odebraniu przesyłki, wskazanie odbiorcy w Celach oraz nagrody. Próba w Chrome 390 × 844 przenosi gracza pod wskazany adres przez qa.warp, nie sprawdza przejścia całej trasy pieszo.

## Boisko i gra zespołowa

202 testy, w tym ustawienie zawodników, podania, asysta strzału, bufor wejścia i wznowienia po obu stronach. tools/touch.mjs sprawdza przerwanie dotyku, widoczność linii i mocy przy celowaniu, lot piłki po puszczeniu, mecz w czterech rozmiarach ekranu i opuszczenie meczu. Oględziny w Chrome 390 × 844 potwierdziły zakrycie asfaltu w polu bramkowym.
