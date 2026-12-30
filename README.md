# Niebuszewo 3D

[Zagraj w przeglądarce](https://niebuszewo-3d.vercel.app/)

Grywalny prototyp osiedla przy ul. Łuczniczej 43 w Szczecinie. Cztery pory roku w 1996 roku. Wejdź do bloku, przejdź na ostatnie piętro albo odwróć się i podejdź do boiska za plecami. Gra jednoosobowa na komputer i telefon.

## Nowe miejsca i zadania

Wybierz **Cele** lub naciśnij **Q**. Minimapa prowadzi do postaci i miejsc po siatce tras na poziomie ulicy. Żółte koło w chowanym oznacza obszar poszukiwań. Na schodach najpierw zejdź na parter.

- **Pub Pod Sumem** jest na zachód od boiska. Pan Fisz proponuje pojedynek na refleks przy piwie 0,0%. DJ Kaseta zaprasza na parkiet. Klub ma oryginalny instrumentalny podkład wygenerowany w Sound.
- **Podwórko**. Darek organizuje chowanego, Krysia zaprasza do gry w klasy, Mirek gra w papier, kamień i nożyce, Ola mierzy refleks, a Romek zadaje zagadkę.
- **Umiejętności**. Sprint przyspiesza bieg, celność i rytm zwiększają pole trafienia w wyzwaniach w pubie. Poziomy i ukończone zadania zapisują się w tej przeglądarce.
- **Interakcje**. Użyj E albo żółtego przycisku przy rowerze, ławce, drzwiach lub sąsiedzie. Aby zsiąść lub wstać, użyj go ponownie.
- **Telefon**. Lewym drążkiem chodzisz i biegasz, przesunięcie palcem po scenie obraca kamerę. Wygodniej gra się poziomo.

## Sezony i życie na ulicy

W menu wybierz porę roku, pogodę i wydarzenie. Zimą A i D lub drążek sterują sankami. Wystarczą trzy bramki z pięciu. Latem biegnij za znacznikami, jesienią zbieraj kasztany, a wiosną pisanki. Zwycięstwo daje 5 zł i punkt sprintu do limitu pięciu punktów. Przez Esc lub przycisk pauzy można przerwać zawody.

- **Klatki**. Numer 43 ma otwierane drzwi. Pozostałe 63 wejścia w grze prowadzą do wspólnego modelu klatki przez E. Na parterze użyj E przy drzwiach, by wrócić pod wybrany adres. Dotyczy to również niższych bloków, które korzystają z takiej samej liczby pięter wewnątrz. Numeracja i rozmieszczenie są umowne.
- **Pojazdy**. Wybierz na minimapie samochód, rower lub KuKirin. Naciśnij E obok pojazdu. Samochód i hulajnoga mają gaz, hamowanie i cofanie pod W/S. Skręcaj A/D, zwolnij i wysiądź przez E. Na telefonie użyj drążka. Hulajnoga jest współczesnym dodatkiem do realiów lat 90. Model jazdy jest zręcznościowy.
- **Graffiti**. Na ścianie na lewo od klatki 43 naciśnij E. Rysuj, wpisz tekst lub zmień kolor, potem zapisz obraz. Wpisy pozostają w tej przeglądarce.
- **Spożywczy**. U Basi można kupić lub ukraść batonik. Po kradzieży spada reputacja, a kolejne zakupy wymagają oddania towaru lub uregulowania długu.
- **Sąsiedzi**. Wiesiek na balkonie i pan Henio przed szkołą mają nowe zagadki. Postacie i ich historie są fikcyjne.

[Tarczowa 1](https://sprawdzadres.pl/zachodniopomorskie/szczecin/tarczowa/1) posłużyła za odniesienie dla zabudowy. [SP 35 przy Świętoborzyców 40](https://nabor.pcss.pl/szczecin/szkolapodstawowa/Info/89189) została przesunięta bliżej podwórka, ponieważ [odległość od Łuczniczej 43](https://sprawdzadres.pl/zachodniopomorskie/szczecin/lucznicza/43) przekracza zasięg mapy. Gra obejmuje fragment ulicy. Budynki i górka są autorskimi modelami.

## Multiplayer w planie

Pokój dla maksymalnie pięciu osób łącznie z gospodarzem. Proponowane wejście przez kod, wspólne osiedle, synchronizacja piłki i wyników na serwerze. W meczu 3 na 3 boty uzupełniają wolne miejsca. Szósta osoba otrzyma komunikat o zajętym pokoju. Tryb sieciowy nie jest jeszcze dostępny.

## Uruchomienie

Użyj Node.js 24. W katalogu projektu wykonaj kolejno `npm ci`, `npm test` oraz `npm run dev`. Otwórz adres podany przez Vite w Chrome lub Edge z włączoną akceleracją sprzętową. WebGPU wymaga HTTPS lub localhost. Parametr `?gl=1` wymusza WebGL 2.

Wersję produkcyjną buduje `npm run build`. Vercel publikuje zawartość katalogu dist. Do lokalnego sprawdzenia służy `npm run preview`. Zasoby są lokalne. Gra nie wysyła zapisu ani nie potrzebuje kluczy API.

## Sterowanie

| Klawisz | Działanie |
| --- | --- |
| WASD, mysz | Poruszanie i rozglądanie |
| Shift, Ctrl, spacja | Bieg, kucanie, skok |
| E | Otwórz lub zamknij drzwi z odległości około dwóch metrów. Przy boisku zacznij mecz. W meczu odbierz piłkę |
| Q, H | Cele i umiejętności, ukrycie podpowiedzi i minimapy |
| V | Widok z oczu lub zza pleców |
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

Mapa 300 × 300 m jest autorską interpretacją miejsca. [Zdjęcie bloku z 2022 r.](https://commons.wikimedia.org/wiki/File:37-43_%C5%81ucznicza_Street_in_Szczecin,_2022.jpg), [widok okolicy z 2011 r.](https://zbc.ksiaznica.szczecin.pl/publication/55229) oraz [dane o wysokości](https://cleanwhale.pl/budynki/szczecin/ulica/lucznicza/43) są współczesnymi punktami odniesienia. Położenie boiska, elewacje, szczegóły klatki i okoliczne drogi są przybliżone. Modele i materiały powstały dla tej gry. Nie dołączono cudzych zdjęć ani tekstur z map.

Grafika jest uproszczona. Oświetlenie wykorzystuje cienie dynamiczne i imitację cieni kontaktowych. Tekstury są generowane w przeglądarce. Nie wykonano skanowania budynków, wypalania pełnego oświetlenia pośredniego ani kompresji KTX2. Winda i mieszkania pozostają zamknięte. Jeden czerwony samochód przy zachodniej ulicy jest grywalny. Pozostałe auta stanowią element scenerii.
