# Materiały nawierzchni

Trzy materiały pochodzą z biblioteki [Poly Haven](https://polyhaven.com/license) i są udostępniane na zasadach [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Zastosowanie | Materiał źródłowy | Autor |
| --- | --- | --- |
| Trawniki | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni |
| Chodniki | [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02) | Charlotte Baglioni |
| Ulice i parkingi | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel |

Źródłem plików były warianty JPG 1K pobrane bezpośrednio z Poly Haven. Po sprawdzeniu sum kontrolnych pliki przekonwertowano do WebP. Mapy kolorów mają rozmiar 1024 × 1024, a mapy normalnych OpenGL 512 × 512. Wszystkie są przechowywane lokalnie w `public/materials`.

## Ruch postaci

[Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) w wydaniu Standard na licencji CC0 1.0 zawiera 43 klipy. Użyto pliku bez przemieszczania szkieletu [UAL1_Standard.glb z archiwum Atelier](https://github.com/WaviestSun/atelier-packs/releases/download/characters-1/UAL1_Standard.glb). Pozycję gracza w świecie wylicza fizyka.

Zapisz plik poza folderem public i wykonaj `node tools/bake-moves.mjs ścieżka/do/UAL1_Standard.glb`. Skrypt sprawdza sumę SHA-256 i tworzy `src/moves.json` z 32 próbkami każdego z ośmiu klipów. Plik obejmuje spoczynek, chód, trucht, sprint, kucanie, chód w kucki, skok i taniec. Zastosowano lokalne obroty stawów i wysokość bioder, dopasowane do uproszczonej postaci gry. Pełny model źródłowy pozostaje poza paczką pobieraną przez telefon.
