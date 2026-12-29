# AGENTS.md: instrukcja dla modeli spoza Claude (np. Google Antigravity)

Pracujesz przy grze dla dzieci o chomiku 3D. Autor gry, Arek, nie programuje: pisz do niego po polsku, krótko i prostymi słowami, komentarze w kodzie też po polsku. Zasady całej gry są w `CLAUDE.md`; przeczytaj tam co najmniej „Styl” i „Pliki”. Ten plik mówi, jak zmieniać **wygląd chomika**.

## Zasady pracy
1. Pracuj na własnej gałęzi od najnowszego `main`, np. `antigravity/pyszczek`. **Nigdy nie wypychaj na `main`**: `main` to od razu gra na żywo. Nie łącz gałęzi, nie używaj `push --force`.
2. Zmieniaj tylko wpis `proba` na końcu `js/gatunki.js`. Obecny `chomik` ma zostać bez zmian, żeby było z czym porównać.
3. Nie zmieniaj: `siatki/`, `ikony/`, `vendor/`, numerów `?v=N`, `<title>`, sklepiku, opieki i zachowań. Gotowe siatki zapisuje Claude przy wgrywaniu.
4. Gdy samymi liczbami się nie da i trzeba ruszyć `js/bryla.js` albo `js/zwierzatko.js`, zrób to w osobnym commicie i napisz dlaczego. Nowa możliwość ma być opcjonalna (`g.cos ?? dotychczasowaWartosc`), wtedy obecny chomik wygląda tak samo.
5. Bez nowych bibliotek, narzędzi do budowania i gotowych modeli 3D z internetu. Gra to czyste moduły JS i Three.js 0.188 z `vendor/`.
6. Na koniec: commit i push swojej gałęzi oraz krótki opis po polsku, co i o ile zmieniłeś. Claude sprawdza, a o wejściu do gry decyduje Arek.

## Uruchomienie i podgląd
W głównym folderze gry: `python3 -m http.server 8794` (w Windows: `python -m http.server 8794`), potem w przeglądarce:
- `http://localhost:8794/podglad.html`: obecny chomik i `proba` w tych samych pozach, całe ciałko i buzia z bliska, z suwakiem obrotu. Błędy widać czerwonym tekstem na górze. Kształt liczy się kilka sekund.
- `http://localhost:8794/?zwierze=proba`: próba w prawdziwej grze (okno szersze niż wyższe). Kliknięcie w chomika przybliża.

Po zmianie odśwież z pominięciem pamięci podręcznej (Ctrl+Shift+R), bo numer `?v=` się nie zmienia.

## Jak zbudowany jest chomik
Nie ma pliku z modelem. Kształt to opis liczbami w `js/gatunki.js`. `js/bryla.js` zlewa z niego miękkie bryły (pola odległości) w **jedną gładką siatkę** i sam przypina ją do kości. `js/zwierzatko.js` tworzy kości, oczy, nosek, uśmiech, wąsy i ząbki oraz wszystkie ruchy w funkcji `poza()`.

Osie: przód to **+z**, góra to **+y**, ziemia to `y = 0`, bok to `x` (podajesz jedną stronę, druga jest odbiciem). Liczby są w jednostkach modelu, chomik ma około 20 wysokości. Zapis owalu: `[[środek x, y, z], [promienie x, y, z]]`.

Kości: biodra → lędźwie → pierś → szyja → główka; do główki uszy, policzki i żuchwa, a do tułowia łapki. Położenia stawów w opisie (`biodraZ`, `piersZ`, `szyjaZ`, `glowaPoz`, `stawyZ`, `bark`, `lokiec`, `biodro`, `kolano`, …) muszą pasować do kształtu, dlatego **przy zmianie samej buzi ich nie ruszaj**.

Etapy: 0 maluszek, 1 podrostek, 2 dorosły. Mają osobne wpisy, więc zmiana musi dobrze wyglądać na wszystkich trzech.

### Części główki w `bryla` (funkcje `cialko()` i `pysk(d)`)
| Wpis | Co to jest |
|---|---|
| `czaszka` | duży owal główki, środek `[0, 14.1, 6.7]` |
| `policzek` | puszysty policzek (jedna strona) |
| `pyszczek` | dwa owale: klin od czoła i koniec pod noskiem |
| `poduszeczka` | „poduszeczki” po bokach noska, na nich leży uśmiech |
| `zuchwa` | bródka: `zawias`, `kat` otwarcia, `bryly`, `jama` (wnętrze buzi), `srodek` (granica góra/dół), `kacik` |
| `czub`, `ucho` | loczki i uszy |
| `gardlo` | jak miękko bródka i policzki przechodzą w pierś: teraz 3,5; mniej = ostrzejsze odcięcie |
| `faldaGardla` | ciemniejszy cień w fałdce pod bródką: teraz 0,1; 0 = brak |
| `malarz()` i `UMASZCZENIA` | kolor każdego punktu skóry: strzałka, biel, kropki na policzkach; umaszczenia do wyboru w sklepiku |

### Wpisy w `opis` (czyli w `chomik`)
| Wpis | Co to jest |
|---|---|
| `oczy` | `kier` = kierunek od środka główki, `r` = wielkość, `teczowka` = kolor |
| `nosek` | `kier` i promienie `r` |
| `pyszczekDl` | o ile dalej z przodu są uśmiech, ząbki, języczek i trzymany smakołyk |
| `wasy`, `kolorWasow` | długość i kolor wąsów |
| `powieki` | kolor powiek, ma pasować do futerka nad okiem |

Oczy, nosek i uśmiech same kładą się na powierzchni skóry, więc po zmianie kształtu zostają na miejscu. Linię uśmiechu rysuje `js/zwierzatko.js` (szukaj `if (g.usmiech)` oraz `naPyszczku`).

### Długość pyszczka
`pysk(d)` zwraca naraz `pyszczek`, `zuchwa` i `poduszeczka`. To samo `d` musi trafić do `pyszczekDl`, inaczej ząbki i uśmiech rozjadą się z buzią. Teraz jest 0,4 / 0,6 / 0,8 (etapy 0 / 1 / 2). Długość Arek właśnie zatwierdził, a 1,2 wcześniej odrzucił.

### Przykład próby
```js
const proba = wariant({
  bryla: (etap, b) => ({ policzek: [[3.7, 11.4, 7.5], [3.4, 3, 3.5]] }),
  opis: (etap, e) => ({ nosek: { ...e.nosek, r: [0.85, 0.6, 0.55] } }),
});
```
`b` i `e` to obecne wpisy danego etapu, zwracasz tylko to, co zmieniasz. Zmieniaj po 0,1–0,4 i po każdym kroku oglądaj podgląd.

## Co Arek lubi, a co już odrzucił
- Lubi: bajkowy, zabawkowy, gładki wygląd miły dla dziecka, okrągłą główkę, duże błyszczące oczy, umaszczenie swojego pierwszego chomika (biała strzałka, pomarańczowy grzbiet, różowe kropki), dłuższy tułów.
- Odrzucił: „brodę” pod pyszczkiem i wypiętą pierś (pyszczek ma gładko przechodzić w pierś, jak na zdjęciach prawdziwych chomików), futerko i realistyczną teksturę, piksele i klocki, za długi pyszczek, części ciała wyglądające na osobne kulki, błyszczący plastik.

## Czego nie wolno zepsuć (tak sprawdzimy próbę)
- Ciałko to jedna gładka bryła, bez dziur, szwów i odstających kawałków.
- Buzia zamyka się bez szpary i otwiera przy ziewaniu; ząbki i języczek widać tylko w otwartej buzi i nie przebijają skóry.
- Uśmiech leży na skórze, nie wisi przed nią ani w niej nie znika.
- Przy myciu i jedzeniu łapki dotykają buzi, ale w nią nie wchodzą.
- Wszystkie trzy etapy wyglądają dobrze z przodu, z boku i pod kątem.
- `podglad.html` i `?zwierze=proba` działają bez błędów w konsoli.

## Pierwsze zadanie: bardziej przyjazny pyszczek
Arek chce, żeby pyszczek był bardziej przyjazny, a długość i kolory zostały. Pomysły na początek, wybór należy do Ciebie: pełniejsze i wyżej uniesione policzki, bardziej miękkie poduszeczki, mniejszy i okrąglejszy nosek, wyraźniejszy uśmiech z kącikami do góry, oczy odrobinę niżej i szerzej. Nie zmieniaj tułowia, łapek ani ruchów. Zostaw w `proba` jedną, najlepszą wersję i zrób zrzut całej strony `podglad.html` dla Arka.
