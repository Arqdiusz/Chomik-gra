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
- Sceneria wesoła, dla dzieci: pastele, łąka, drzewa, krzaki, domek-grzybek. **Bez tęczy**, tło ma być naturalne. Bez szarych krat.
- Klatka ma przypominać prawdziwą, domową klatkę autora: duża, pełna trocin, z kuwetą z drobnym piaskiem i otwartym od góry słoikiem z piaskiem.

## Pliki
- `index.html`, `style.css` — strona i przyciski.
- `js/gra.js` — zachowanie, kamera, dotyk, serduszka. `window.CH` służy do testów.
- `js/chomik.js` — model chomika i funkcja `poza({siad, krok, mycie, wech, pije, radosc, …})`.
- `js/klatka.js` — sceneria, poidełko, `PRZESZKODY` (omijane przez chomika; dodaj tu każdy nowy duży przedmiot), `zaslony` (przedmioty robiące się przezroczyste, gdy zasłaniają chomika), `przyroda()` (drzewa, krzaki, pagórki dookoła; wysokie rzeczy dalej niż 290 od środka, bo bliżej krąży kamera).
- `wys(x, z)` w `klatka.js` to wysokość trocin; chomik i nowe przedmioty muszą z niej korzystać. `KOPIEC`, `KUWETA`, `SLOIK` to położenie miejsc zabawy.
- `js/drobinki.js` — lecące trociny i pył z piasku.
- `szkice/dodatki/`: szkice rzeczy do sklepiku, jeszcze nie w grze. Podgląd: `szkice/dodatki/?co=trociny|miski|kolowrotki|kuwety|wanienki|tla&nr=0..5&obrot=radiany`. Kształty w `naczynia.js` (miski, kuwety, wanienki), `kolowrotki.js` (`userData.kolo` to część, która się kręci), `tla.js`, `trociny.js`.
- `vendor/three.min.js` (Three.js 0.188, bez budowania), `fonts/`.

Po zmianie kodu podbij `?v=N` (index.html i importy w gra.js oraz drobinki.js) oraz wersję w `<title>`.
Test: serwer `python3 -m http.server 8794`, Playwright z `--use-gl=swiftshader --enable-unsafe-swiftshader`, ekran 844×390.

## Praca w kilku czatach naraz
- Każdy czat pracuje na własnej gałęzi i dotyka tylko plików ze swojego zadania.
- Przed połączeniem z `main`: pobierz najnowszy `main`, przetestuj, dopiero wtedy połącz i podbij wersję.

## Status (v0.4)
- Klatka jest większa (160×90), z warstwą trocin i kopcem. Chomik kopie, chowa się pod trocinami, ryje i wystawia głowę.
- Kuweta z piaskiem: chomik robi siusiu i kupki, kliknięcie w brudną sprząta, w czystą woła chomika.
- Słoik z piaskiem: chomik wskakuje, tarza się na plecach i wyskakuje. Kliknięcie w słoik lub kopiec woła chomika.
- Zbliżenie nie przerywa zabawy w trocinach i piasku, głaskanie tak.
- Przeciągnięcie palcem lub myszką obraca widok wokół klatki, w zbliżeniu wokół chomika. Krótkie dotknięcie to nadal kliknięcie.
- Domek i kołowrotek robią się przezroczyste, gdy zasłaniają chomika.
- Dookoła klatki drzewa, krzaki i pagórki, bez tęczy.
- Chomik sam chodzi, omija przedmioty, węszy, siada słupka, myje pyszczek, pije z poidełka.
- Kliknięcie w chomika przybliża, kolejne to głaskanie (serduszka, wesołe oczy), ✕ wraca.
- Kliknięcie w poidełko dolewa wody i woła chomika. Rurka dopasowuje wysokość do etapu wzrostu.
- Trzy etapy wzrostu, przełączane przyciskiem testowym. W pionie prośba o obrócenie telefonu.
- Szkice dodatków do sklepiku (po 6 trocin, misek, kołowrotków, kuwet, wanienek i teł) czekają na wybór autora. Gra jest bez zmian.

## Do zrobienia
- Poczekać na uwagi autora po teście na telefonie (wygląd, płynność, wygoda obracania).
- Ustalić, od czego chomik rośnie (czas, karmienie, zabawa) i usunąć przycisk testowy.
- Pomysły: jedzenie z miski, spanie w domku, bieg w kołowrotku, dźwięki.
- Sklepik za serduszka zdobywane za opiekę: dopiero po nowej klatce i animacjach. Najpierw autor wybiera dodatki ze szkiców.
- Przy wstawianiu dodatków: wejścia i wnętrza wycięte w bryle, nie doklejone. Sprawdzić `PRZESZKODY`, `zaslony` i wysokość dna, na którą wskakuje chomik.
- Pliki Fredoki nie mają liter ą, ę, ż (przeglądarka bierze je z innej czcionki). Poprawić przed napisami w sklepiku.
- Przy innych kolorach trocin dno klatki (y = 0) prześwituje w dołkach, bo `wys` schodzi poniżej zera. Obniżyć dno o ok. 0,6.
