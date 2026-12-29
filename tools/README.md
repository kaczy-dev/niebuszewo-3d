# Lokalny serwer MCP dla modelu roweru

Uruchom `node tools/blender-mcp.mjs` w katalogu projektu. Serwer przyjmuje komunikaty JSON-RPC 2.0 przez standardowe wejście, po jednym wierszu na komunikat. Klient MCP może go uruchomić przez wpis w `.mcp.json`. Serwer używa wbudowanych modułów Node.js i nie otwiera portu sieciowego.

## Dostępne narzędzia

- `inspect_glb` odczytuje nagłówki i część JSON plików `public/*.glb` w formacie GLB 2.0. Zwraca rozmiar, liczbę siatek, prymitywów, trójkątów, materiałów, węzłów i animacji. Każdą siatkę liczy raz, niezależnie od liczby wystąpień. Pomija podkatalogi i dowiązania symboliczne. Limit części JSON wynosi 16 MiB.
- `rebuild_bike` uruchamia `python assets/bike.py`, nadpisuje `public/bike.glb` i zwraca statystyki. Korzysta z modułu Blendera `bpy` w trybie bezokienkowym. Limit czasu wynosi 180 sekund. Uruchamiaj tę funkcję tylko z zaufaną kopią skryptu.

Obie funkcje przyjmują pusty obiekt argumentów. Klient nie może podawać ścieżek, komend ani kodu. Żądania są obsługiwane kolejno.

## Wymagania

Do sprawdzania modeli wystarczy Node.js. Do ponownego eksportu sprawdzono Python 3.11 z modułem `bpy==4.3.0`. Polecenie `python` musi znajdować się w PATH. Serwer szuka modułu najpierw w `../../work/bpy` względem katalogu projektu, a następnie w środowisku Pythona. Po przeniesieniu projektu można zainstalować moduł w aktywnym środowisku poleceniem `python -m pip install bpy==4.3.0`. Gra korzysta z gotowego pliku GLB i nie wymaga uruchamiania serwera.

## Test odczytu w PowerShell

```powershell
'{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"inspect_glb","arguments":{}}}' | node tools/blender-mcp.mjs
```
