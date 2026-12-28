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
- Klatka ma przypominać prawdziwą, domową klatkę autora: duża, pełna trocin, z kuwetą z drobnym piaskiem i otwartym od góry słoikiem z piaskiem.

## Pliki
- `index.html`, `style.css` — strona i przyciski.
- `js/gra.js` — zachowanie, kamera, dotyk, serduszka. `window.CH` służy do testów.
- `js/chomik.js` — model chomika i funkcja `poza({siad, krok, mycie, wech, pije, radosc, …})`.
- `js/klatka.js` — sceneria, poidełko, `PRZESZKODY` (omijane przez chomika; dodaj tu każdy nowy duży przedmiot), `zaslony` (przedmioty robiące się przezroczyste, gdy zasłaniają chomika), `przyroda()` (drzewa, krzaki, pagórki dookoła; wysokie rzeczy dalej niż 290 od środka, bo bliżej krąży kamera).
- `wys(x, z)` w `klatka.js` to wysokość trocin; chomik i nowe przedmioty muszą z niej korzystać. `KOPIEC`, `KUWETA`, `SLOIK` to położenie miejsc zabawy.
- `js/domki.js` — domki do wyboru (`DOMKI`: drewniany, jabłko, kokos, pieniek). `skorupa()` robi wydrążoną bryłę z wejściem wyciętym w niej samej; w owocach nie doklejać osobnych ram. W `klatka.js` domek podmienia `postawDomek(nazwa)`. Podgląd w grze: `?domek=jablko`.
- `js/drobinki.js` — lecące trociny i pył z piasku.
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
- Drewniany domek stoi w miejscu grzybka. Gotowe do podmiany są też jabłko, kokos i pieniek, wydrążone w środku. W grze nie ma jeszcze przycisku wyboru.

## Do zrobienia
- Serduszka za opiekę nad chomikiem: zdobywanie, licznik, sklepik. Wydaje się je m.in. na domki (`DOMKI`); wybrany domek zapamiętać.
- Drewniany domek wydrążyć w środku (teraz ma tylko ciemną płaszczyznę), jeśli chomik ma wchodzić do domków.
- Poczekać na uwagi autora po teście na telefonie (wygląd, płynność, wygoda obracania).
- Ustalić, od czego chomik rośnie (czas, karmienie, zabawa) i usunąć przycisk testowy.
- Pomysły: jedzenie z miski, spanie w domku, bieg w kołowrotku, dźwięki.
