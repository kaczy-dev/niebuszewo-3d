# Testy lokalne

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
