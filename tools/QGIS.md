# Łucznicza 43 w QGIS MCP

[SprawdzAdres.pl](https://sprawdzadres.pl/zachodniopomorskie/szczecin/lucznicza/43) podaje dla tego adresu w Szczecinie 53,4520°N i 14,5495°E. Cztery miejsca dziesiętne oznaczają dokładność rzędu kilku metrów. To współczesny punkt odniesienia. Położenie podwórka i boiska w latach 90. pozostaje interpretacją.

## Uruchomienie lokalne

W PowerShell z katalogu roboczego zawierającego work i outputs uruchom

```powershell
.\work\qgis\.venv\Scripts\python.exe .\outputs\niebuszewo\tools\qgis-check.py
```

Skrypt uruchamia PyQGIS bez okna, z osobnym profilem work/qgis-profile. Skrypt wywołuje wyłącznie ping i transform_coordinates w trybie restricted. Połączenie wykorzystuje 127.0.0.1, losowy port i tymczasowy token. Po pomiarze proces kończy pracę. Gra nie wymaga uruchomionego QGIS.

Punkt adresowy w WGS 84 (EPSG:4326, kolejność długość, szerokość) jest przeliczany do PUWG 1992 (EPSG:2180, metry). Sprawdzenie odwrotne wymaga błędu mniejszego od 0,000001° na każdej osi. Skrypt wylicza też hipotetyczne narożniki boiska 22 × 34 m, przyjmując oś X skierowaną na wschód siatki, Z na południe i punkt adresowy w początku układu. Ta próba sprawdza skalę i orientację osi. Nie potwierdza historycznej lokalizacji bramek.

## Odtworzenie środowiska

Użyte wersje to [QGIS MCP 0.17.0](https://github.com/nkarasiak/qgis-mcp/tree/454c2d35a124d5f42af7d61a3953c047abef373b) i QGIS 3.44.14 z conda-forge. Przy nowej instalacji użyj krótkiego katalogu roboczego ze względu na limit ścieżek Windows. Poniższe polecenia zakładają dostępność Git, uv i micromamba oraz skopiowanie tego folderu tools do outputs/niebuszewo.

```powershell
git clone https://github.com/nkarasiak/qgis-mcp work/qgis
git -C work/qgis checkout 454c2d35a124d5f42af7d61a3953c047abef373b
uv sync --project work/qgis --locked --no-dev --python 3.12
micromamba create -p "$PWD/work/qgis-desktop" -c conda-forge qgis=3.44.14 python=3.12 libabseil=20260526.0 libprotobuf=7.35.1 --yes
New-Item work/qgis-profile/python/plugins -ItemType Directory -Force
Copy-Item work/qgis/qgis_mcp_plugin work/qgis-profile/python/plugins -Recurse
```

## Wynik pomiaru

QGIS 3.44.14 Solothurn odpowiedział na ping. Przeliczył punkt na E = 204 628,95 m i N = 630 000,00 m. Po powrocie do WGS 84 uzyskano 14,5495°E i 53,4520°N. Cyfry po przecinku w metrach opisują wynik obliczenia, nie dokładność adresu.

Lokalne środowisko korzysta z bibliotek wykonawczych wyodrębnionych z pakietów conda-forge, bo pełna instalacja napotkała limit długości ścieżek Windows. Sprawdzenie dotyczy PyQGIS, bez interfejsu graficznego. Dla klienta MCP dodaj do argumentów programu parametr --stdio. Po godzinie wtyczka zakończy pracę i można ponownie uruchomić klienta.
