# CLAUDE.md — instrukcja dla kolejnych czatów

**Na koniec każdej sesji zaktualizuj „Status” i „Do zrobienia”.** Odpowiadaj po polsku, zwięźle.

## O grze
Gra o chomiku w 3D, w przeglądarce. Telefon poziomo = klatka, chomik chodzi sam, kliknięcie przybliża, chomik rośnie w 3 etapach.
Siostrzana gra o jamniku: repo `Latka-gra`.

## Styl (ustalony z autorem)
- Gładkie, kolorowe, zabawkowe 3D w stylu casualowych gier mobilnych (miękkie bryły, jasne kolory).
- **Bez** pixel artu i kostek (voxeli).
- Czcionka: Fredoka. Nie używać Ranchers (z gry o jamniku).

## Pliki
`index.html`, `style.css`, `js/gra.js` (klatka, zachowanie, kamera, dotyk), `js/chomik.js` (model),
`vendor/three.min.js` (Three.js 0.188, bez budowania), `fonts/`.
Po zmianie kodu podbij `?v=N` (index.html i import w gra.js) oraz wersję w `<title>`.
Test: Playwright z `--use-gl=swiftshader --enable-unsafe-swiftshader`, ekran 844×390.

## Status (v0.1)
Prototyp: pozioma klatka (domek, kołowrotek, miska), chomik chodzi, węszy i patrzy; kliknięcie przybliża,
drugie kliknięcie daje serduszka, ✕ wraca. Trzy etapy wzrostu przełączane przyciskiem testowym.
W pionie prośba o obrócenie telefonu.

## Do zrobienia
- Poczekać na uwagi autora po teście na telefonie.
- Ustalić, od czego chomik rośnie (czas, karmienie, zabawa) i usunąć przycisk testowy.
- Pomysły: karmienie, picie, spanie w domku, bieg w kołowrotku.
