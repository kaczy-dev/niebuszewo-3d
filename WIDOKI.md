# Karty widoków Niebuszewa

Stan początkowy dla [planu grafiki](PLAN-GRAFIKI.md). Każdy wiersz to osobna karta. Kierunki dotyczą kamery w grze. Współrzędne lokalne (x, z) podano w metrach. Według `toOSM` dodatnie x prowadzi na południe, dodatnie z na zachód.

## Rejestr źródeł

| Kod | Materiał i autor | Data wykonania | Publikacja i licencja |
| --- | --- | --- | --- |
| A | [Łucznicza 37–43](https://commons.wikimedia.org/wiki/File:37-43_%C5%81ucznicza_Street_in_Szczecin,_2022.jpg), Szczecinolog | 3 kwietnia 2022, godz. 13.34 | Publikacja 13 kwietnia 2022, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| B | [Okolica w zbiorach ZBC](https://zbc.ksiaznica.szczecin.pl/publication/55229), Marek Czasnojć | Zdjęcie lotnicze, rok 2011 według tytułu katalogowego | Data publikacji i licencja do ustalenia |
| C | © OpenStreetMap contributors, [blok](https://www.openstreetmap.org/way/56447482), [Tarczowa](https://www.openstreetmap.org/way/56447335), [Sosnowa](https://www.openstreetmap.org/way/23459361) | Dane wektorowe, data wyciągu do zapisania | [ODbL](https://www.openstreetmap.org/copyright), wersję każdego obiektu zapisać przed pomiarem |

Metadane [fotografii A](https://commons.wikimedia.org/wiki/File:37-43_%C5%81ucznicza_Street_in_Szczecin,_2022.jpg) wskazują realme 8 Pro i ogniskową 5,59 mm. Brakuje wiarygodnego ekwiwalentu dla 35 mm. Nie przyjmować pola widzenia z gry za zmierzone pole aparatu.

W każdej karcie brakuje potwierdzonego zdjęcia z lat 1993–1999. Dla A i B pozostają do ustalenia miejsce i kierunek fotografowania, wysokość aparatu i kąt widzenia. Materiały służą do porównań. Przy zapisaniu pary kadrów dopisać do karty parametry obu kamer, daty, źródło drugiego zdjęcia oraz błąd położenia wybranego punktu kontrolnego.

## Kadry do porównania

| Karta | Kierunek i punkt w grze | Źródła | Punkty kontrolne i braki |
| --- | --- | --- | --- |
| 01. Front 43 | Z podwórka na wschód, `front43` (0, 29) i `facade` (2, 9) pod kątem | A, C | Oś wejścia 43, krawędź dachu, pion balkonów. Sprawdzić położenie drzwi. Pominąć baner Fiszu. |
| 02. Tył bloku | Od wschodu na zachód, `rear43` (0, −43) | C | Narożniki bryły i połączenia skrzydeł. Potrzebne zdjęcie układu okien. |
| 03. Północny szczyt | Z północy na południe, `north43` (−49, −6,5) | C | Styk skrzydeł i uskok dachu. Ustalić widoczność ściany zza sąsiedniej zabudowy. |
| 04. Południowy szczyt | Z południa na północ, `south43` (49, −6,5) | C | Oba narożniki i cokół. Sprawdzić liczbę osi okien i kolor przed ociepleniem. |
| 05. Plac | Od wejścia ku podwórku, `courts` (−17, 7) | B do sprawdzenia, C | Dojścia, trzepak, ławki. Odtworzyć ścieżki dopiero po potwierdzeniu przebiegu. |
| 06. Boisko 3×3 | W stronę bloku, `players` (3, 43) | C tylko dla otoczenia | Środek (0, 30), 24 × 36 m. Autorskie położenie przed klatką 43. Sprawdzić dojście do bramek i zgodność z minimapą. |
| 07. Tarczowa | Wzdłuż ulicy, `tarczowa` (−111, 63) | C | Krawężniki, narożnik przy wlocie, oś ulicy. Sprawdzić adres [Tarczowa 1](https://sprawdzadres.pl/zachodniopomorskie/szczecin/tarczowa/1) względem kadru. |
| 08. Sosnowa | Wzdłuż ulicy, `sosnowa` (−119, 68) | C | Odgałęzienia, zabudowa, szerokość jezdni. Zweryfikować węzeł OSM i przesunięcie względem starszej mapy gry. |

Kadry 01, 05 i 06 odtwarza [mobileRender.mjs](tools/mobileRender.mjs), a 07 i 08 [courtyard.mjs](tools/courtyard.mjs). Dla 02–04 wybrać dostępne punkty po obejściu modelu. Dla 07–08 sprawdzić, czy oba kadry pokazują ten sam węzeł. Jeśli tak, wyznaczyć dodatkowy punkt na drugim skrzyżowaniu.
