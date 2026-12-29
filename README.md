# Niebuszewo 3D

Grywalny prototyp osiedla przy ul. Łuczniczej 43 w Szczecinie. Letnie popołudnie w 1996 roku. Wejdź do bloku, przejdź na ostatnie piętro albo odwróć się i podejdź do boiska za plecami. Gra jednoosobowa na komputer z myszą i klawiaturą.

## Uruchomienie

Użyj Node.js 24. W katalogu projektu wykonaj kolejno `npm ci`, `npm test` oraz `npm run dev`. Otwórz adres podany przez Vite w Chrome lub Edge z włączoną akceleracją sprzętową. WebGPU wymaga HTTPS lub localhost. Parametr `?gl=1` wymusza WebGL 2.

Wersję produkcyjną buduje `npm run build`. Vercel publikuje zawartość katalogu dist. Do lokalnego sprawdzenia służy `npm run preview`. Zasoby są lokalne. Gra nie wysyła zapisu ani nie potrzebuje kluczy API.

## Sterowanie

| Klawisz | Działanie |
| --- | --- |
| WASD, mysz | Poruszanie i rozglądanie |
| Shift, Ctrl, spacja | Bieg, kucanie, skok |
| E | Otwórz lub zamknij drzwi z odległości około dwóch metrów. Przy boisku zacznij mecz. W meczu odbierz piłkę |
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

Grafika jest uproszczona. Oświetlenie wykorzystuje cienie dynamiczne i imitację cieni kontaktowych. Tekstury są generowane w przeglądarce. Nie wykonano skanowania budynków, wypalania pełnego oświetlenia pośredniego ani kompresji KTX2. Winda i mieszkania pozostają zamknięte. Samochody są elementem scenerii.
