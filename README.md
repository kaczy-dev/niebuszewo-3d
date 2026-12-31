# Niebuszewo 3D

[Zagraj w Szczecin](https://niebuszewo-3d.vercel.app/)

[Plan grafiki i testów mobilnych](PLAN-GRAFIKI.md)

## Jeden świat

Niebuszewo i reszta miasta korzystają ze wspólnej sceny, fizyki i postaci. **WASD** steruje ruchem, **Shift** pozwala biec, **E** obsługuje interakcje i pobliskie pojazdy. **N** otwiera mapę, **J** wyszukuje adres. Dotknij minimapy i wybierz miejsce podróży. Złoty romb oznacza kierunek celu.

Przy Łuczniczej zachowano autorskie modele klatki 43 i otoczenia z zadaniami. Część przecinających je obrysów OSM i odcinków ulic jest pomijana. Położenie drzwi jest szacowane na podstawie adresów, ścian i chodników. Pozostałe wejścia korzystają ze wspólnego modelu wnętrza.

Klawisz **T** otwiera fikcyjne radio Szczecin 96. Serwis podaje miejsce i czas. Odczyt komunikatów wymaga aktywnych głosów i polskiego syntezatora na urządzeniu. Przycisk **Moje pliki** pozwala odtwarzać własne nagrania z urządzenia.

### Zasięg i dokładność

Gra korzysta ze współczesnych danych © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) na licencji [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Klimat lat 90. jest interpretacją artystyczną. Skrypt wybiera obiekty z prostokąta około 26,5 × 26 km wokół Szczecina. Zasięg zależy od wyciągu BBBike i dostępności danych. Prostokąt wykracza miejscami poza granice administracyjne i może pomijać części miasta.

Teren jest płaski. Przy brakujących wymiarach skrypt szacuje wysokości budynków na podstawie liczby kondygnacji lub typu zabudowy, a szerokości ulic według klasy drogi. Obrysy pomijają wewnętrzne dziedzińce. Część tuneli i dużych zbiorników wodnych może być niewidoczna.

### Ponowne tworzenie danych

Pobierz [wyciąg Szczecina z BBBike](https://download.bbbike.org/osm/bbbike/Szczecin/Szczecin.osm.geojson.xz) i umieść skompresowany plik w katalogu projektu. W tym katalogu uruchom skrypt w Pythonie 3. Wystarczy biblioteka standardowa z modułem `lzma`.

```sh
python tools/city.py Szczecin.osm.geojson.xz
```

Wynikiem są indeks `public/szczecin/index.json` i kafle o boku 640 m. Kolejne wydania wyciągu mogą zawierać inne dane. Przy udostępnianiu bazy zachowaj [informację o źródle i licencji](public/szczecin/LICENCE.txt).

## Klasyczne Niebuszewo



Grywalny prototyp osiedla przy ul. Łuczniczej 43 w Szczecinie. Cztery pory roku w 1996 roku. Wejdź do bloku, przejdź na ostatnie piętro albo wybierz „Szukaj” i „Boisko 3×3”. Gra solo lub online dla maksymalnie pięciu osób na komputerze i telefonie.

## Nowe miejsca i zadania

Na boisku przytrzymaj „Strzał”, przesuwaj ten sam palec w lewo lub prawo, żeby celować, i puść, żeby kopnąć piłkę.

Na telefonie wychylaj lewy drążek od lekkiego chodu po sprint. Przesuwaj palcem po scenie, aby się rozglądać. W menu „Sterowanie i kamera” możesz przenieść drążek na prawą stronę lub wyłączyć automatyczny sprint. Po wyłączeniu przytrzymaj „Biegnij” podczas ruchu. Przy mocnym wychyleniu drążka gra koryguje drobne odchylenia od ruchu na wprost. Przy małym wychyleniu zachowujesz precyzję. Rytm kroków i kołysanie kamery zależą od pokonanego dystansu. Po twardym lądowaniu postać przez ułamek sekundy wolniej nabiera prędkości. Na śniegu łatwiej o poślizg.

Wybierz **Cele** lub naciśnij **Q**. Minimapa prowadzi do postaci i miejsc po siatce tras na poziomie ulicy. Żółte koło w chowanym oznacza obszar poszukiwań. Na schodach najpierw zejdź na parter.

- **Pub uFISZA** znajdziesz w pobliżu klatki 43. Pan Fisz proponuje pojedynek na refleks przy piwie 0,0%. DJ Kaseta zaprasza na parkiet. Klub ma oryginalny instrumentalny podkład wygenerowany w Sound.
- **Pierzyna · 7 piętro** w wyszukiwarce ustawia widok z boiska na okno obok baneru Fiszu. Domyślnie słychać odgłosy osiedla i wieżę. Głosy mieszkańców i prezentera są domyślnie włączone, jeśli przeglądarka udostępnia lokalny polski głos. W menu „Sterowanie i kamera” można ustawić głosy i tło osobno. Przeglądarka zapamiętuje wybór. Napisy i animacje są dostępne również bez dźwięku. W pubie i na dachu muzyka działa niezależnie od ustawienia tła. Wieża i klub korzystają z tego samego nagrania. Dźwięk z okna słabnie wraz z odległością, za ścianą traci wysokie tony. Przycisk ♫ lub M wycisza dźwięk gry.
- **Dach 43 · impreza** kieruje pod blok z widokiem na gospodarza. Woła do graczy ze środka boiska najwyżej raz na 55 sekund. Do odczytania kwestii potrzebny jest lokalny polski głos systemowy. Tekst pojawia się też na ekranie.
- **Podwórko**. Darek organizuje chowanego, Krysia zaprasza do gry w klasy, Mirek gra w papier, kamień i nożyce, Ola mierzy refleks, a Romek zadaje zagadkę.
- **Umiejętności**. Sprint przyspiesza bieg, celność i rytm zwiększają pole trafienia w wyzwaniach w pubie. Poziomy i ukończone zadania zapisują się w tej przeglądarce.
- **Interakcje**. Użyj E albo żółtego przycisku przy rowerze, ławce, drzwiach lub sąsiedzie. Aby zsiąść lub wstać, użyj go ponownie.
- **Telefon**. Lewym drążkiem chodzisz i biegasz, przesunięcie palcem po scenie obraca kamerę. Wygodniej gra się poziomo.

## Sezony i życie na ulicy

W menu wybierz porę roku, pogodę i wydarzenie. Zimą A i D lub drążek sterują sankami. Wystarczą trzy bramki z pięciu. Latem biegnij za znacznikami, jesienią zbieraj kasztany, a wiosną pisanki. Zwycięstwo daje 5 zł i punkt sprintu do limitu pięciu punktów. Przez Esc lub przycisk pauzy można przerwać zawody.

- **Klatki**. Numer 43 ma otwierane drzwi. Pozostałe wejścia prowadzą do wspólnego modelu klatki przez E. Na parterze użyj E przy drzwiach, by wrócić pod wybrany adres. Położenie klatek 31–43 opiera się na [obrysie 56447482](https://www.openstreetmap.org/way/56447482), [obrysie 56446846](https://www.openstreetmap.org/way/56446846), dojściach i punktach adresowych. Pozycje są oszacowane. Po stronie 43 pozostaje ręcznie wykonany fragment budynku i mieszkanie 37.
- **Boisko**. Boisko 3 na 3 wróciło na podwórko przed klatką 43, zgodnie z pierwszą wersją gry. Wyszukiwarka kieruje też do Sylwka i bramy SP 35. Pan Henio czeka przy bramie. Sklep spożywczy ANKA z Basią leży przy [punkcie 1744079284](https://www.openstreetmap.org/node/1744079284). Nazwy i postacie zadań są fikcyjne. Dane © OpenStreetMap contributors (ODbL).
- **Pojazdy**. Wybierz na minimapie samochód, rower lub KuKirin. Naciśnij E obok pojazdu. Samochód i hulajnoga mają gaz, hamowanie i cofanie pod W/S. Skręcaj A/D, zwolnij i wysiądź przez E. Na telefonie użyj drążka i przycisku „Hamuj” (na klawiaturze spacja). Deszcz i śnieg wydłużają hamowanie poza boiskiem. Przy szybkiej jeździe zmniejsza się maksymalny skręt. Hulajnoga jest współczesnym dodatkiem do realiów lat 90. Model jazdy jest zręcznościowy.
- **Graffiti**. Przy ścianie na lewo od klatki 43 dotknij „Graffiti” lub naciśnij E. Rysuj po obecnym malunku albo wybierz „Wyczyść”. Możesz dodać podpis z obrysem i cofnąć do sześciu zmian przed zapisaniem. Gotowy mural pozostaje w tej przeglądarce.
- **Spożywczy**. U Basi można kupić lub ukraść batonik. Po kradzieży spada reputacja, a kolejne zakupy wymagają oddania towaru lub uregulowania długu.
- **Sąsiedzi**. Wiesiek na balkonie i pan Henio przed szkołą mają nowe zagadki. Postacie i ich historie są fikcyjne.

[Tarczowa 1](https://sprawdzadres.pl/zachodniopomorskie/szczecin/tarczowa/1) posłużyła za odniesienie dla zabudowy. [SP 35 przy Świętoborzyców 40](https://nabor.pcss.pl/szczecin/szkolapodstawowa/Info/89189) została przesunięta bliżej podwórka, ponieważ [odległość od Łuczniczej 43](https://sprawdzadres.pl/zachodniopomorskie/szczecin/lucznicza/43) przekracza zasięg mapy. Gra obejmuje fragment ulicy. Budynki i górka są autorskimi modelami.

## Pod oknem

Po wejściu na osiedle spójrz na pierwsze piętro po prawej stronie klatki 43. Podejdź do okna i odmachaj pani Eli. Kiedy pan Józek zawoła o pomoc, dogoń Kubę, wybierz „Zawołaj” i wróć do właściciela portfela po 5 zł i punkt sprintu. Scenki i nagrody działają lokalnie dla każdego gracza. Gra wyświetla napisy i po włączeniu głosów korzysta z lokalnego polskiego syntezatora, jeśli przeglądarka go udostępnia.

## Postać i stroje

W menu wybierz **Postać**, a następnie użyj strzałek. Przeciągnij palcem po podglądzie, żeby obrócić model. **Wybierz strój** zapisuje wygląd w przeglądarce. Znajomi widzą go na osiedlu. Na czas meczu gracz zakłada koszulkę drużyny.

## Kamera

**G** lub **Z góry** przełącza między widokiem z lotu ptaka a poprzednim ustawieniem. V przechodzi do następnego widoku, Shift+V do poprzedniego. Klawisze 1–5 wybierają kolejno widok z oczu, zza pleców, znad ramienia, szeroki i z góry. W samochodzie pierwszy widok jest z dachu.

- Kółko myszy, +/− oraz rozsuwanie lub zsuwanie dwóch palców zmieniają zoom osobno dla każdego widoku. 0 lub ⟲ przywraca domyślne przybliżenie i kąt patrzenia.
- B przełącza ramię, przytrzymanie C lub przycisku Tył pozwala spojrzeć za siebie. Strzałki obracają kamerę.
- W samochodzie i na hulajnodze Spacja hamuje. Po rozglądaniu kamera sama wraca za pojazd. Menu „Sterowanie i kamera” zapisuje czułość, odwrócenie osi pionowej i kołysanie w tej przeglądarce.

## Multiplayer do 5 osób

1. W menu wybierz **Multiplayer → Utwórz pokój**. Przekaż sześć znaków kodu znajomym lub użyj przycisku **Kopiuj link**. Każdy wybiera **Multiplayer → Dołącz**, a następnie **Graj online**.
2. Kolorowe punkty na minimapie wskazują graczy. Odwiedźcie wspólnie pub, balkon i szkołę. Każdy z was może zaliczyć dowolny punkt trasy „Razem”.
3. Na boisku gospodarz naciska E, aby zacząć wspólny mecz. Goście dołączają automatycznie. Boty uzupełniają składy. Po rozłączeniu można ponownie użyć kodu, o ile jest wolne miejsce.

**Ograniczenia wersji testowej.** Gra korzysta z WebRTC i publicznej sygnalizacji PeerJS. Graj z zaufanymi znajomymi, którzy mogą poznać twój adres IP. Niektóre sieci mogą blokować połączenie. Symulacja meczu działa w przeglądarce gospodarza. Pauza u gospodarza wstrzymuje mecz, zamknięcie jego gry kończy pokój. Pozycje, piłka, wynik, pogoda, główne drzwi i wspólna trasa są synchronizowane. Samochód, KuKirin i rower mają po jednym kierowcy. Gospodarz przydziela pojazd, a jego położenie zgłasza kierowca. Wyjście i rozłączenie zwalniają miejsce. Zakupy, mural i osobiste zadania pozostają lokalne.

Gospodarz wybiera porę roku i rozpoczyna wydarzenie w menu. Wiosną, latem i jesienią dowolny uczestnik może zebrać kolejny znacznik. Zimą wszyscy startują na górce i każdy sam pokonuje bramki. Wynik slalomu jest indywidualny. Wszyscy gracze powinni odświeżyć grę przed dołączeniem do pokoju w wersji v7.

## Uruchomienie

Użyj Node.js 24. W katalogu projektu wykonaj kolejno `npm ci`, `npm test` oraz `npm run dev`. Otwórz adres podany przez Vite w Chrome lub Edge z włączoną akceleracją sprzętową. WebGPU wymaga HTTPS lub localhost. Parametr `?gl=1` wymusza WebGL 2.

Wersję produkcyjną buduje `npm run build`. Vercel publikuje zawartość katalogu dist. Do lokalnego sprawdzenia służy `npm run preview`. Zasoby gry są lokalne. Połączenia przez PeerJS uruchamia się wyłącznie w trybie online.

## Sterowanie

| Klawisz | Działanie |
| --- | --- |
| Kliknięcie lub stuknięcie podłoża | Marsz do złotego znacznika w promieniu 55 m. Dotknij ponownie celu, żeby stanąć. Na schodach wskazuj widoczny stopień lub spocznik. Na boisku kliknięcie myszą służy do strzału. |
| WASD lub drążek | Ruch i przerwanie automatycznego marszu |
| Przeciąganie, L | Obrót kamery, L przechwytuje mysz i pozwala wskazywać cel środkiem ekranu |
| Shift, Ctrl, spacja | Bieg, kucanie, skok |
| E | Otwórz lub zamknij drzwi z odległości około dwóch metrów. Przy boisku zacznij mecz. W meczu odbierz piłkę |
| Q, H | Cele i umiejętności, ukrycie podpowiedzi i minimapy |
| V, G | Kolejna kamera, widok z góry |
| LPM, PPM | Przytrzymaj i puść, żeby strzelić. Prawy przycisk podaje |
| R | W treningu przywołaj piłkę na boisku |
| F, M, P | Latarka, dźwięk, licznik FPS |
| Esc | Pauza, sterowanie, zmiana jakości, przerwanie meczu |

Niebiescy grają przeciw czerwonym do trzech goli. Dwie osoby z twojej drużyny i trzech przeciwników prowadzi AI. Po meczu wracasz do treningu. W widoku z oczu spójrz w dół, żeby zobaczyć piłkę przy nodze.

## Jak zbudowana jest gra

- `src/main.ts` łączy wejście, kontroler kapsułowy, pętlę fizyki 60 Hz i kamerę. Three.js WebGPURenderer oraz TSL obsługują niebo i oświetlenie w `src/world.ts`.
- `src/block.ts` i `src/estate.ts` generują budynki, kolizje, drzewa i tekstury. Model roweru w `public/bike.glb` pochodzi z własnego skryptu Blendera w `assets/bike.py`.
- `src/football.ts` zarządza Rapierem dla piłki, botami i punktacją. `src/people.ts` animuje postaci. `src/sound.ts` syntetyzuje efekty Web Audio.
- Narzędzia MCP działają podczas pracy nad projektem. Nie są częścią opublikowanej gry. Konfigurację lokalną pominięto w repozytorium. Zobacz [Blender](tools/README.md) i [QGIS](tools/QGIS.md).

## Testowanie

Po zbudowaniu uruchom `npm run preview`, a w osobnym terminalu `node tools/qa.mjs http://127.0.0.1:4173`. Domyślnie test korzysta z Edge pod Windows. Ustaw EDGE_PATH dla innej instalacji. Opcja `--gl` wymusza WebGL 2, a `--bench` włącza trzy pomiary po 90 sekund. Test sprawdza poszczególne biegi schodów, ustawiając postać na każdym spoczniku. Pomiary w trybie headless nie gwarantują tej samej wydajności na innych urządzeniach.

## Materiały i ograniczenia

Mapa 300 × 300 m jest autorską interpretacją miejsca. [Zdjęcie bloku z 2022 r.](https://commons.wikimedia.org/wiki/File:37-43_%C5%81ucznicza_Street_in_Szczecin,_2022.jpg), [widok okolicy z 2011 r.](https://zbc.ksiaznica.szczecin.pl/publication/55229) oraz [dane o wysokości](https://cleanwhale.pl/budynki/szczecin/ulica/lucznicza/43) są współczesnymi punktami odniesienia. Położenie boiska, elewacje, szczegóły klatki i okoliczne drogi są przybliżone. Autorską scenę uzupełniają [materiały i animacje CC0](MATERIALS.md). Nie dołączono cudzych zdjęć ani tekstur z map.

Grafika jest uproszczona. Oświetlenie wykorzystuje cienie dynamiczne i imitację cieni kontaktowych. Część tekstur jest generowana w przeglądarce. Nie wykonano skanowania budynków, wypalania pełnego oświetlenia pośredniego ani kompresji KTX2. W klatce 43 po prawej działa winda (E lub przycisk dotykowy, P oraz 1–11). Na piętrach 1, 7 i 9 można porozmawiać z sąsiadami. Na dziewiątym piętrze naprzeciw windy można wejść do mieszkania 37, usiąść na kanapie i przełączyć telewizor. Układ i wystrój są autorskie. Pan Janek przy oknie na dziewiątym piętrze zleca dostrojenie telewizora. Po zapisaniu kanału w salonie leci osiedlowy mecz. Przy drzwiach 45–46 na ostatnim piętrze leży list do Leona z czwartego piętra. Jeden czerwony samochód przy zachodniej ulicy jest grywalny. Pozostałe auta stanowią element scenerii.

## Pora dnia

W menu głównym lub po pauzie przycisk „Pora dnia” przełącza dzień, zachód i noc. Wybór działa lokalnie przez czas sesji, również w multiplayerze. Pogoda i pora roku działają niezależnie. Okna korzystają z map emisji, a latarnie z uproszczonej poświaty i plam światła na nawierzchni.

## Zachodnia część mapy

Przebieg [Sosnowej](https://www.openstreetmap.org/way/23459361) z bocznymi odcinkami i [Tarczowej](https://www.openstreetmap.org/way/56447335) opracowano według © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Skrzyżowanie z ok. 205 m na zachód i 61 m na południe od punktu odniesienia przeniesiono na (-119, 64) w obrębie mapy. Odległości, budynki, detale ulic i szyldy są interpretacją. W Celach można wybrać obie ulice.

## U Fisza i mieszkańcy

W **Celach** wybierz „U Fisza · Irena”. Sklep przy Tarczowej jest otwarty przez całą dobę. Godziny na szyldzie są dekoracją. Przed ladą porozmawiaj z Ireną i zanieś kasetę DJ-owi w pubie. Otrzymasz 5 zł i punkt reputacji tylko za pierwszą dostawę.

W lewym pokoju „Neon 96” pokazuje kombinacje błysków. Powtórz trzy sekwencje, żeby zdobyć punkt rytmu. Po prawej „Siódemki” korzystają wyłącznie z darmowych żetonów, bez zakupu, wymiany ani wypłaty. Przyciski działają dotykowo i myszą.

Wybierz w **Celach** imię, by śledzić ruch postaci na minimapie. Podejdź do niej i użyj żółtego przycisku lub E. Mazanowa goni hałasujące dzieci za boiskiem. Leon chodzi przed blokiem i pojawia się na czwartym piętrze klatki 43. Matan spaceruje od pubu z puszką w dłoni. Bruno okrąża boisko i chowa puszkę do kieszeni, gdy ktoś podchodzi. Scenki to lokalne, fikcyjne historie. Dialogi mają napisy, w tym wulgarną kwestię Leona. Głos wymaga polskiego głosu lokalnego na urządzeniu.

## Sterowanie postacią i obraz

- **Gesty** lub **Z** poza meczem otwierają wybór machania, tańca i trybu filmowego. Na telefonie przycisk pojawia się w miejscu akcji, gdy w pobliżu nie ma innej interakcji. Ruch kończy taniec. W pokoju online wszyscy gracze potrzebują nowej wersji do synchronizacji gestów.
- **Wślizg** wykonasz na ziemi, przytrzymując kucanie w sprincie. Puść przycisk, aby go zakończyć wcześniej. Działa na piechotę.
- **Tryb filmowy** ociepla obraz, zmienia kontrast, dodaje winietę i rozszerza kąt widzenia przy dużej prędkości. Powtórz wybór, aby powrócić do naturalnych kolorów. Ustawienie jest lokalne.

Testy po zbudowaniu gry uruchom poleceniami `node tools/shop.mjs`, `node tools/neighbours.mjs` i `node tools/online.mjs`. Test online wymaga połączenia z PeerJS.

## Sylwester przy boisku

W Celach wybierz „NOWY ROK · Sylwek”. Podejdź do Sylwka od strony placu zabaw, użyj E lub dotknij jego imienia i wybierz „NOWY ROK”. Po pięciu sekundach odliczania możesz odpalać własne rakiety klawiszem E lub przyciskiem „Odpal”. Pokaz trwa 36 sekund razem z odliczaniem. Przycisk „Wyjdź z pokazu” na telefonie lub klawisz X na komputerze przerywa odliczanie i kończy tryb strzelania w dowolnym momencie. Pokaz kończy się też po odejściu od boiska lub wybraniu „Zakończ pokaz” w menu pauzy. Pokaz i jego nocne oświetlenie działają lokalnie.

## Grafika podwórka

Odległe sylwetki korzystają ze wspólnej geometrii instancjonowanej i animowanych stawów. Próg zmiany szczegółowości uwzględnia pole widzenia i ma histerezę. Duże partie geometrii statycznej są dzielone przestrzennie na potrzeby kamery gracza i cieni. Profil płynności używa mapy cieni 1024 × 1024 odświeżanej co drugą klatkę oraz po skoku kamery lub zmianie pory dnia. Wysoki profil używa 2048 × 2048 co klatkę. Na urządzeniach dotykowych obydwa profile działają bez MSAA.

W trybie płynności po dwóch kolejnych sekundach poniżej 32 FPS skala obrazu spada o jeden stopień (100%, 88%, 76%, 66%). W tym trybie cztery lub więcej klatek powyżej 42 ms w każdej z dwóch kolejnych sekund również obniżają skalę. Po sześciu sekundach powyżej 51 FPS z najwyżej jedną taką klatką na sekundę skala rośnie o jeden stopień. Interfejs dotykowy zachowuje swoją rozdzielczość. Test `node tools/mobileRender.mjs` po `npm run build` mierzy średnią liczbę wywołań rysowania i trójkątów na 18 klatkach w pięciu ujęciach w Edge, w tym przy Panu Romku i zawodnikach na boisku. Następnie próbkuje 36 kierunków kamery przy boisku, po dwie klatki na kierunek, i raportuje także największą liczbę trójkątów na klatkę. Wynik w emulacji nie mierzy szybkości fizycznego telefonu.

Po kompilacji polecenie `node tools/estate.mjs` zapisuje kadry i raportuje liczbę wywołań rysowania oraz trójkątów. Polecenie `node tools/newYear.mjs` sprawdza zaproszenie, odliczanie, odpalenie rakiety i powrót z pokazu. Testy używają Edge w widoku telefonu i komputera.

### Elewacje i zieleń

Na Łuczniczej 43 odbicia w szybach zmieniają się wraz z położeniem kamery. Korzystają z uproszczonej panoramy. Pozostałe bloki mają osobne układy okien, zacienione cokoły i spoiny płyt. Mapa przyciemnienia podłoża powstaje raz podczas wczytywania na podstawie brył kolizji. Trawa i liście reagują na wspólne pole wiatru w shaderze wierzchołków. W deszczu ruch jest silniejszy, zimą kępki trawy znikają pod śniegiem. Na obrzeżu boiska shader łączy teksturę murawy z teksturą trawnika według współrzędnych świata.

### Łysy · Szef Niebuszewa

Szukaj go na chodniku przy boisku, między wejściem na plac a połową boiska. Wybierz Łysego w celach lub dotknij jego sylwetki z odległości do 24 m. Poczeka, aż podejdziesz. Porozmawiaj z nim, wybierz „Gesty” i „Pomachaj”, kucnij i ponownie zagadaj. Nagroda to 5 zł raz w trakcie sesji. Na spacerze Łysy udziela też rad Brunowi.

### Darek Gałązka

Fikcyjny sąsiad z puszką stoi przy tablicy ogłoszeń po lewej stronie klatki 43. Możesz dać złotówkę, postawić piwo za 3 zł, odmówić albo odwrócić pytanie. Prezent podnosi reputację raz na zapis gry. Drugi Darek, od chowanego, nadal ma swoje zadanie.

### Fiszu na parterze Łuczniczej 43

Po przejściu przez próg od ulicy Fiszu pobiera 2 zł z lokalnego portfela. Otwarcie drzwi i wyjście są darmowe. Przy saldzie poniżej 2 zł Fiszu przepuszcza gracza bez długu. Podejdź do niego po lewej stronie parteru i wybierz „Fiszu”, żeby pogadać.

W pokoju numer i kolor gracza odpowiadają oznaczeniu na mapie. Gospodarz ma numer 1. Etykiety nad postaciami widać do 30 m. Klawisz H ukrywa podpowiedzi i znaczniki.

### Sygnały w pokoju

Dotknij plakietki pokoju ze stanem drużyny i wybierz „Chodź tu”, „Pomocy” albo „Podaj”. Każdy w pokoju widzi przez trzy sekundy wiadomość z numerem nadawcy. Każdy gracz może wysłać jeden sygnał co trzy sekundy. Na klawiaturze Z otwiera gesty, a podczas meczu lub wydarzenia od razu panel sygnałów. W tym panelu działają także cyfry 1–3 i Esc.

### Sąsiedzi przy Łuczniczej 43

Przy windzie wybierz „W kabinie” albo „Na dachu windy”, potem piętro. Drugi tryb pokazuje przejazd w szybie z pierwszej osoby. Przycisk „Dach” prowadzi na imprezę na budynku. Na pierwszym piętrze porozmawiaj z Ireną, odwiedź Romana na szóstym i wróć po 5 zł. Sąsiedzi reagują na bliskość gracza, przystają na rozmowę i ustępują miejsca.

W multiplayerze sygnał „Chodź tu” zostawia na mapie numerowany punkt na 30 sekund. Możesz ruszyć dalej, a drużyna nadal widzi miejsce spotkania.

### Kaseta Darka i zbiórki

Zacznij u Darka na siódmym piętrze klatki 43. Pożycz ołówek od Oli na piątym, wróć do Darka i daj mu trzy sekundy na przewinięcie taśmy. Oddaj ołówek Oli za 5 zł.

Po sygnale „Chodź tu” obok kodu pokoju pojawia się odległość od celu lub kierunek i różnica wysokości. Znak ✓ potwierdza dotarcie. Licznik obejmuje graczy do 3 m od punktu, w tej samej klatce i z różnicą wysokości poniżej 1,6 m.

### Kto tam?

Przy lewych drzwiach na piętrach klatki 43 i po obu stronach półpiętra pojawia się „Zapukaj”. Użyj przycisku akcji lub E. Pod numerami 25 i 29 sąsiedzi reagują na zadania z garnkiem i kasetą. Ponów pukanie po kilku sekundach, żeby usłyszeć inną odpowiedź w napisach. Mieszkanie 37 zachowuje wejście.

W menu sygnałów wybierz „Winda 43”, „Dach 43” lub „Boisko”. Cel pozostaje na mapie przez 90 sekund. „Chodź tu” nadal wyznacza miejsce gracza na 30 sekund.

### Telefon z Polic

W klatce 43 zapukaj do mieszkania nr 9 na drugim piętrze. Porozmawiaj z Tomkiem na ósmym i wróć pod dziewiątkę po 5 zł.

W pozostałych klatkach mapa uwzględnia położenie gracza i drużyny względem osi wejścia. Rozmieszczenie wnętrz nadal wykorzystuje wspólny model.

### Powitania i zbiórki

W klatce 43 pomachaj sąsiadowi z menu gestów. Obserwuj osoby obok niego i spróbuj ponownie po kilku sekundach. Kucnięcie w pobliżu sąsiada też wywołuje reakcję. Na siódmym piętrze podniesienie ręki może zostać uznane za głos za ciszą nocną.

Gospodarz pokoju może otworzyć menu sygnałów przy kodzie pokoju i wybrać „Odwołaj zbiórkę”. Licznik przy przycisku pokazuje pozostały czas. Odwołanie usuwa cel u wszystkich uczestników.

### Pranie na trzecim piętrze

W klatce 43 zagadaj do Pawła na trzecim piętrze. Kucnij nad trzema kolorowymi spinaczami i oddaj je pani Zofii na tym samym piętrze. Nagroda wynosi 5 zł.

Po zebraniu wszystkich graczy w promieniu 3 m od celu na tym samym poziomie przez 0,6 s drużyna otrzyma jedno wspólne potwierdzenie. Zbiórka wymaga przynajmniej dwóch osób.

### Klub VHS i zbiórki

Zapukaj pod numerem 13 na trzecim piętrze w klatce 43. Po usłyszeniu instrukcji w napisach zapukaj dwa razy w odstępie krótszym niż sekunda, odczekaj od jednej do czterech sekund i zapukaj jeszcze raz. Pierwsze poprawne hasło daje 5 zł.

Otwórz menu sygnałów podczas zbiórki. Zarówno gospodarz, jak i goście widzą pozostały czas oraz numery graczy, których jeszcze brakuje. Osoba w innej klatce albo na innym piętrze nie liczy się jako obecna.

### Zbiórka po powrocie do pokoju

Przy dołączeniu do pokoju lub ponownym połączeniu otrzymujesz punkt aktywnej zbiórki z czasem pozostałym u gospodarza. Jeśli autor znacznika opuścił pokój, znacznik znika.

W klatce 43 sąsiedzi reagują na głośne lądowania. Spróbuj podskoczyć niedaleko sąsiada na siódmym piętrze i po kilku sekundach powtórzyć skok.

### Potancówka na siódmym

W klatce 43 wyjdź z windy na siódmym piętrze i otwórz gesty (Z). Wybierz „Tańcz” obok sąsiadów. Dołączają kolejno, a pani Halina komentuje taniec po zakończeniu bieżącej rozmowy.

Menu sygnałów drużyny ma dodatkowe miejsca zbiórki — siódme piętro klatki 43, sklep ANKA i pub uFISZA. Przy otwartym menu sygnałów działają także klawisze 1–9.

## Powrót do gry solo

Po wybraniu „Kontynuuj grę” postać wraca do zapisanego miejsca. Zapis należy do bieżącego profilu przeglądarki. Wyczyszczenie danych witryny może go usunąć. W czasie aktywnej rozgrywki system zleca zapis co około 750 ms, podczas zwykłego spaceru co 3,5 s oraz przy pauzie i przejściu karty w tło. Nagłe zamknięcie procesu może przerwać ostatni zapis.

- Aby wrócić do tej samej partii z NPC, zamknij kartę przy stole. „Wstań” świadomie kończy partię.
- Poza aktywną rozgrywką pora dnia i pogoda mogą się zmienić. Przyjęta dostawa zachowuje limit czasu. Niewykorzystana krótka oferta może wygasnąć.
- Zapis obejmuje również mecz, nocną obronę, sezonową trasę i pokaz noworoczny. Rozgrywki sieciowe nie podlegają temu mechanizmowi.

## 10. piętro · Pokrywka satelitarna

W klatce 43 porozmawiaj z Ulą na 10. piętrze. Podejdź do pana Władka, wybierz „Pomachaj” i wróć do Uli po 5 zł. Zadanie zapamiętuje etap w lokalnym zapisie.

## ANKA i pub uFISZA

Podejdź do Basi. W kolejce omiń koszyk z wolnej strony lub poczekaj. Zakupy za gotówkę i na zeszyt są zapisywane. Limit zeszytu wynosi 15 zł. U Fisza w pubie można pożyczyć 10 zł i oddać 12 zł w ciągu 15 minut czasu rzeczywistego. Po terminie Gienek blokuje gry w pubie do spłaty. Zadanie z kopertą prowadzi do Mirka przy boisku. Kości i Siódemki używają wyłącznie żetonów bez wartości pieniężnej. Rita i Iza pomagają w grze rytmicznej za 2 zł za rundę.

## Gienek na patrolu

Po terminie pożyczki u Fisza Gienek rusza za graczem na osiedlu. Gdy podejdzie, porozmawiaj z nim i oddaj pieniądze, w razie potrzeby w ratach. Po pełnej spłacie wraca do pubu. Za zakupy na zeszyt w ANCE odpowiada wyłącznie Basia.

W ANCE przy kasie wybierz „Podejrzany paragon”. W pubie porozmawiaj z Fiszem i wybierz „Zlecenie · Rita i Iza”. Oba zadania pamiętają postęp.

## Sąsiedzkie sprawy

Podczas spaceru pojawia się jedna z ośmiu losowych spraw. Możesz też otworzyć Cele (Q) i wybrać imię sąsiada z przyciskiem „Prowadź”. Nierozstrzygnięta sprawa czeka po wyjściu z gry. Po pierwszym wyborze w Celach znajdziesz „Sąsiedzkie sprawy” z drogą do każdej poznanej osoby.

Za pomoc dostajesz 2 punkty reputacji oraz 2 zł (3 zł od reputacji +3). Oszustwo przynosi 3 zł i kosztuje 3 punkty reputacji. Przy reputacji −3 lub niższej sąsiedzi pilnują pieniędzy. Oddanie 3 zł i przeprosiny przywracają 2 punkty. Każdą z ośmiu historii można rozstrzygnąć raz na zapis świata.

## Dzień na osiedlu

Jola, Witek, Renia i Zbyszek zmieniają zajęcia w zależności od pory dnia. Na trasie między blokiem a pubem Jola zatrzymuje się przy Zbyszku lub Reni. Z kilku metrów usłyszysz ich rozmowę o ostatnim rozstrzygnięciu z Sąsiedzkich spraw. Druga osoba odpowiada w zależności od reputacji. Dialogi mają napisy, a głos zależy od obsługi polskiej syntezy mowy w przeglądarce.

Nowe zdarzenia dotyczą DJ-a Kasety w pubie, Wieśka na Tarczowej i pana Henia przy SP 35.

## Przysługi po sąsiedzku

Po pomocy albo oddaniu 3 zł i przeprosinach wybierz „Przysługa” w rozmowie z sąsiadem. W menu Cele → Sąsiedzkie sprawy znajdziesz także osoby z wcześniejszego zapisu. Można nieść jedną przesyłkę naraz. Nie ma limitu czasu. Po wczytaniu gry wybierz w Celach „Zanieś … · Prowadź”. Każdy z ośmiu nadawców zleca dostawę raz. Nagroda wynosi 4 zł i punkt reputacji.

## Boisko

Podejdź do piłki i przytrzymaj „Strzał” (mysz · lewy przycisk). Na telefonie przesuń palec w bok, żeby obrócić celownik. Puść, żeby uderzyć. Zielona obwódka pokazuje gotowość. „Podaj” (prawy przycisk) kieruje piłkę do partnera. W meczu solo gra pamięta przedwczesny strzał lub podanie przez 0,2 s. W treningu celujesz samodzielnie, w meczu niewielkie odchylenia przy słupku koryguje asysta. Po wyjściu piłki za linię zespół wznawia z autu, rożnego lub od bramki.
