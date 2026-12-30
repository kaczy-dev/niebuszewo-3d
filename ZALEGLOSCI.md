# Niebuszewo 96 — kolejność dalszych prac

Stan po przeglądzie kodu. Kryteria poniżej to proponowane warunki odbioru. Wyniki pomiarów należy odnotować w [TESTY.md](TESTY.md). Szczegóły wyglądu osiedla opisują [plan grafiki](PLAN-GRAFIKI.md) i [karty widoków](WIDOKI.md).

## 1. Stopy, schody i lądowanie

`src/main.ts` koryguje wysokość modelu na podstawie ulic i stopni z `src/support.ts`. Wysokość modelu i położenie podeszwy podczas animacji to dwie różne wielkości. `tools/ground.mjs` sprawdza głównie stałe punkty po przeniesieniu postaci. `tools/touch.mjs` obejmuje pierwsze dwa biegi schodów.

- Tryb testowy udostępnia próbki pięty i czubka buta względem drogi przez `qa.soles()`. Rozszerzyć je na nierówności i stopnie, zapisywać fazę kroku razem z wysokością kapsuły oraz stanem podparcia.
- Przejść bez teleportacji z chodnika przez krawędź asfaltu, a następnie wejść i zejść po schodach. Powtórzyć po skoku, podczas kucania, po wślizgu i przy wyjściu z auta. Sprawdzić również przejście z tańca do biegu.
- Odbiór obejmuje nagranie z boku w zwolnionym tempie i ślad pomiarów. Proponowany próg na płaskiej nawierzchni to maksymalnie 1 cm zagłębienia podeszwy podczas podparcia. Na stopniach sprawdzić, czy kamera nie podskakuje przy każdej zmianie wysokości buta.

## 2. Pierwsze pokazanie zieleni na telefonie

`src/main.ts` przygotowuje widok z boiska dla trybu płynnego WebGL 2. `tools/mobileRender.mjs` porównuje ujęcia `trees` i `returnTrees` w emulacji. Obecne asercje sprawdzają zakończenie budowy sektorów i ponowne użycie geometrii. Sam udany test nie rozstrzyga o płynności.

- Wykonać pięć prób na telefonie z Androidem i pięć na iPhonie. Zapisać model, przeglądarkę, aktywny backend, skalę obrazu, czas gotowości oraz najdłuższą klatkę przy pierwszym widoku i powrocie. Rozdzielić wyniki po wyczyszczeniu pamięci podręcznej i po odświeżeniu.
- Przy skoku mierzyć osobno symulację, przygotowanie sceny i renderowanie. Porównać przebieg z aktualizacją cieni i bez niej w kompilacji diagnostycznej. Sprawdzić analogiczną trasę w WebGPU, jeśli urządzenie je obsługuje.
- Proponowany cel dla profilu 30 FPS to mediana maksimów do 33,3 ms i brak klatek ponad 50 ms podczas przejścia. Równolegle sprawdzić wejście do gry, żeby przygotowanie zieleni nie przeniosło problemu na start.

## 3. Klatki Łuczniczej i zgodność mapy

W `src/main.ts` wejścia obsługiwane przez `doorGoal` prowadzą do wspólnego punktu `warp(0,0,-1.7)`. Zmienna `entry` zapamiętuje adres powrotu. Funkcja `buildingAction` pomija wtedy interakcje właściwe dla numeru 43. W [WIDOKI.md](WIDOKI.md) położenie boiska nadal jest opisane jako autorskie.

- Zestawić każde wejście z danych adresowych z osią drzwi, orientacją i rzeczywistą liczbą kondygnacji. Dla brakujących danych zachować oznaczenie rekonstrukcji. Pierwszy odcinek obejmuje numery 37, 39, 41 i 43.
- Oddzielić pozycję lokalną gracza w klatce od pozycji na mapie. Zastosować transformację konkretnego wejścia w minimapie, kamerze, interakcjach i transmisji położenia. Sprawdzić boisko względem materiału z epoki przed przesuwaniem bramek i punktów zadań.
- Rozszerzyć `tools/city.mjs` i `tools/lift.mjs`. Dla każdego adresu przejść od ulicy na piętro i z powrotem. Znacznik powinien zachować właściwy adres, a gracz wyjść przed te same drzwi. Mieszkanie 37 i impreza pozostają przypisane do klatki 43.

## 4. Wspólny świat dla pięciu osób

Limit pięciu osób już działa w `src/room.ts`. Typ `Snapshot` zawiera m.in. mecz, pogodę, drzwi i odwiedzone punkty. Brakuje w nim pory dnia, tożsamości klatki i zajętości pojazdów. W `src/main.ts` rozpoczęcie wydarzeń sezonowych jest zablokowane podczas sesji sieciowej.

- Najpierw rozdzielić widoczność graczy w różnych klatkach. Następnie dodać wspólną porę dnia i przypisać gospodarzowi rozstrzyganie jednoczesnych prób zajęcia auta. Dopiero po sprawdzeniu synchronizacji objąć nią wydarzenia sezonowe.
- Rozszerzyć `tools/online.mjs` o wejście dwóch osób do różnych klatek, ponowne dołączenie po zachodzie słońca i jednoczesne wejście do jednego samochodu. Gracze powinni widzieć tę samą pogodę i porę dnia. Auto powinno mieć jednego kierowcę, a po jego rozłączeniu ponownie być dostępne.
- Na końcu powtórzyć połączenie pięciu klientów na dwóch sieciach i sprawdzić odmowę szóstego połączenia. Wyniki testu lokalnego i między sieciami zapisać osobno.
