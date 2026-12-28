# CLAUDE.md — instrukcja dla kolejnych czatów

**Na koniec każdej sesji zaktualizuj „Status” i „Do zrobienia”.** Odpowiadaj po polsku, zwięźle.

## O grze
Gra o chomiku w 3D, w przeglądarce. Telefon poziomo = klatka, chomik chodzi sam, kliknięcie przybliża, chomik rośnie w 3 etapach.
Siostrzana gra o jamniku: repo `Latka-gra`.

## Styl (ustalony z autorem)
- Gładkie, kolorowe, zabawkowe 3D w stylu casualowych gier mobilnych (miękkie bryły, jasne kolory).
- **Bez** pixel artu i kostek (voxeli).
- Czcionka: Fredoka. Nie używać Ranchers (z gry o jamniku).

- Chomik ma być **zwierzątkiem**, nie kulką: podłużny tułów na 4 łapkach, osobna głowa z pyszczkiem i wąsami, siada słupka.
- Sceneria wesoła, dla dzieci: pastele, łąka, drzewa, krzaki, drewniany domek z bali (bez grzybka-muchomora). **Bez tęczy**, tło ma być naturalne. Bez szarych krat.
- Klatka ma przypominać prawdziwą, domową klatkę autora: duża, pełna trocin, z kuwetą z drobnym piaskiem i wanienką z piaskiem do kąpieli (słoika autor już nie chce). Krata ze wszystkich stron, ale od strony kamery **zawsze** wygaszona, żeby wnętrze było odsłonięte; przy obracaniu zmienia się na bieżąco.

## Pliki
- `index.html`, `style.css` — strona i przyciski.
- `js/gra.js` — scena, kamera, dotyk, serduszka. `window.CH` służy do testów.
- `js/gatunki.js` — opisy zwierzątek (kształt, kolory, uszy, ogonek, krok, prędkość). **Nowe zwierzątko = nowy wpis tutaj.** Myszka i szczurek to na razie szkice, podgląd: `?zwierze=myszka`, `?zwierze=szczurek`.
- `js/zwierzatko.js` — wspólny model: giętka skóra na kościach (biodra, pierś, szyja), łapki stawiane na ziemi, sprężynki. Ruchy w `poza({siad, krok, mycie, wech, pije, macha, lot, przechyl, …}, dt)`.
- `js/mieszkaniec.js` — wspólne zachowania: chodzenie, skoki, zabawy (`MIEJSCA`: kuweta, wanienka, kopiec).
- `js/klatka.js` — sceneria, poidełko, `PRZESZKODY` (omijane przez chomika; dodaj tu każdy nowy duży przedmiot), `zaslony` (przedmioty robiące się przezroczyste, gdy zasłaniają chomika), `kratka` (16 kawałków, te między kamerą a wnętrzem są zawsze wygaszone), `przyroda()` (drzewa, krzaki, pagórki dookoła; wysokie rzeczy dalej niż 340 od środka, bo bliżej krąży kamera).
- `wys(x, z)` w `klatka.js` to wysokość trocin; chomik i nowe przedmioty muszą z niej korzystać. `KOPIEC`, `KUWETA`, `WANIENKA` to położenie miejsc zabawy. Kopiec wędruje: przesuwa go `przesunKopiec(x, z, h, r)`.
- `js/domki.js` — domki do wyboru (`DOMKI`: drewniany, jabłko, kokos, pieniek). `skorupa()` robi wydrążoną bryłę z wejściem wyciętym w niej samej; w owocach nie doklejać osobnych ram. W `klatka.js` domek podmienia `postawDomek(nazwa)`. Podgląd w grze: `?domki=jablko`.
- `js/dodatki.js` — wyposażenie do podmieniania: `KATALOG` (domki, trociny, miski, kolowrotki, kuwety, wanienki, tla; pierwszy wariant = wygląd na start) i `klatka.dodatki.ustawDodatek(kategoria, klucz)`. Zmienia też `PRZESZKODY`, `KUWETA`, `WANIENKA`, światło i mgłę. Niczego nie zapisuje. `ustawKarme(0..1)` to ilość karmy w misce. Podgląd: `?wanienki=muszla&tla=plaza`.
- `js/dodatki/` — modele: `naczynia.js` (miski, kuwety, wanienki), `kolowrotki.js` (`userData.kolo` to część, która się kręci), `tla.js`, `trociny.js`, `pomoc.js`. Nowa rzecz = nowy wpis w liście. Wnętrza i wejścia wycięte w bryle, nie doklejone. W tłach wysokie ozdoby bliżej niż 280 tworzyć przez `w.grupa()`, wtedy chowają się od strony kamery.
- `js/menu.js` — tymczasowe menu „Dodatki (test)”, do usunięcia, gdy wejdzie sklepik.
- `js/drobinki.js` — lecące trociny i pył z piasku.
- `vendor/three.min.js` (Three.js 0.188, bez budowania), `fonts/`.

Po zmianie kodu podbij `?v=N` (index.html i importy we wszystkich plikach w `js/`) oraz wersję w `<title>`.
Test: serwer `python3 -m http.server 8794`, Playwright z `--use-gl=swiftshader --enable-unsafe-swiftshader`, ekran 844×390.

## Praca w kilku czatach naraz
- Każdy czat pracuje na własnej gałęzi i dotyka tylko plików ze swojego zadania.
- Przed połączeniem z `main`: pobierz najnowszy `main`, przetestuj, dopiero wtedy połącz i podbij wersję.

## Status (v0.9)
- Kliknięcie w kopiec, gdy chomik jest w środku: wystawia główkę, a drugie kliknięcie (główka wystaje) kończy zabawę i chomik wyskakuje.
- Klatka 192×112, trociny i wędrujący kopiec: chomik wskakuje, kopiec jeździ z nim po klatce, co jakiś czas wystaje główka, na końcu chomik wyskakuje i się otrzepuje. Kopiec rośnie razem z chomikiem (`rKopca`, `wysKopca` w `mieszkaniec.js`).
- Ruch: giętki kręgosłup, kroki zgrane z drogą, przysiad przed skokiem, rozglądanie się, bieganie zrywami.
- Kuweta z piaskiem: chomik robi siusiu i kupki, kliknięcie w brudną sprząta, w czystą woła chomika.
- Wanienka z piaskiem (zamiast słoika, mniejsza): chomik wskakuje i ociera się od ścianki do ścianki. Kliknięcie w wanienkę lub kopiec woła chomika.
- Zbliżenie nie przerywa zabawy w trocinach i piasku, głaskanie tak.
- Przeciągnięcie palcem lub myszką obraca widok wokół klatki, w zbliżeniu wokół chomika. Krótkie dotknięcie to nadal kliknięcie.
- Domek i kołowrotek robią się przezroczyste, gdy zasłaniają chomika.
- Dookoła klatki drzewa, krzaki i pagórki, bez tęczy.
- Chomik sam chodzi, omija przedmioty, węszy, siada słupka, myje pyszczek, pije z poidełka.
- Kliknięcie w chomika przybliża, kolejne to głaskanie (serduszka, wesołe oczy), ✕ wraca.
- Kliknięcie w poidełko dolewa wody i woła chomika. Rurka dopasowuje wysokość do etapu wzrostu.
- Trzy etapy wzrostu, przełączane przyciskiem testowym. W pionie prośba o obrócenie telefonu.
- Do podmieniania przyciskiem „Dodatki (test)”: 4 domki, po 7 trocin, misek, kołowrotków, kuwet i teł, 6 wanienek. Wybór znika po odświeżeniu strony, zapis należy do sklepiku.

## Do zrobienia
- Myszka i szczurek: dopracować wygląd i dodać wybór zwierzątka.
- Serduszka za opiekę nad chomikiem: zdobywanie, licznik, sklepik. Wydaje się je m.in. na domki (`DOMKI`); wybrany domek zapamiętać.
- Drewniany domek wydrążyć w środku (teraz ma tylko ciemną płaszczyznę), jeśli chomik ma wchodzić do domków.
- Poczekać na uwagi autora po teście na telefonie (wygląd, płynność, wygoda obracania).
- Ustalić, od czego chomik rośnie (czas, karmienie, zabawa) i usunąć przycisk testowy.
- Pomysły: jedzenie z miski, spanie w domku, bieg w kołowrotku, dźwięki.
