# CLAUDE.md — instrukcja dla kolejnych czatów

**Na koniec każdej sesji zaktualizuj „Status” i „Do zrobienia”.** Odpowiadaj po polsku, zwięźle.

## O grze
Gra o chomiku w 3D, w przeglądarce. Telefon poziomo = klatka, chomik chodzi sam, kliknięcie przybliża, chomik rośnie w 3 etapach.
Siostrzana gra o jamniku: repo `Latka-gra`.

## Styl (ustalony z autorem)
- Interfejs jak na makiecie i arkuszu ikon autora: matowe pastelowe przyciski z kolorowym rantem i kremowym pierścieniem, różowy licznik serduszek, miętowy panel potrzeb z łukami. Błyszczący, „zbyt plastikowy” styl autor odrzucił.
- Gładkie, kolorowe, zabawkowe 3D w stylu casualowych gier mobilnych (miękkie bryły, jasne kolory).
- **Bez** pixel artu i kostek (voxeli).
- Czcionka: Fredoka. Nie używać Ranchers (z gry o jamniku).

- Chomik ma być **zwierzątkiem**, nie kulką: podłużny tułów na 4 łapkach, osobna głowa z pyszczkiem i wąsami, siada słupka.
- Sceneria wesoła, dla dzieci: pastele, łąka, drzewa, krzaki, drewniany domek z bali (bez grzybka-muchomora). **Bez tęczy**, tło ma być naturalne. Bez szarych krat.
- Klatka ma przypominać prawdziwą, domową klatkę autora: duża, pełna trocin, z kuwetą z drobnym piaskiem i wanienką z piaskiem do kąpieli (słoika autor już nie chce). Krata ze wszystkich stron, ale bliższa kamerze **połowa zawsze** wygaszona, żeby wnętrze było odsłonięte; przy obracaniu zmienia się na bieżąco.

## Pliki
- `js/skala.js` — wielkość interfejsu (`--s`, od 1 do 2,4). Nowy przycisk czy napis dopisz do listy z `zoom` w `style.css`; pozycje liczone w pikselach ekranu dziel przez `skala()`.
- `AGENTS.md` — instrukcja dla innych modeli (np. Google Antigravity): jak zmieniać wygląd chomika. `podglad.html` — obecny chomik i `proba` z `gatunki.js` obok siebie. Zmiany w budowie modelu dopisuj też tam.
- `index.html`, `style.css` — strona i przyciski.
- `js/gra.js` — scena, kamera, dotyk, serduszka. `window.CH` służy do testów.
- `js/gatunki.js` — opisy zwierzątek (kształt, kolory, uszy, ogonek, krok, prędkość). **Nowe zwierzątko = nowy wpis tutaj.** Myszka i szczurek to na razie szkice, podgląd: `?zwierze=myszka`, `?zwierze=szczurek`.
- Etapy wzrostu w `gatunki.js`: tablice trzech wartości oraz `etapy` (wpisy nadpisujące kształt maluszka i podrostka). Wzór: trzy arkusze autora.
- `js/zwierzatko.js` — wspólny model: giętka skóra na kościach (biodra, pierś, szyja), łapki stawiane na ziemi, sprężynki. Ruchy w `poza({siad, krok, mycie, wech, pije, macha, lot, przechyl, drapie, zwin, spi, siega, je, kes, policzki, …}, dt)`.
- `js/bryla.js` — chomik jako jedna gładka skóra bez futerka (wpis `bryla` w `gatunki.js`). Siatka powstaje z miękko zlanych brył, wagi stawów rozlewają się po powierzchni, łapki mają łokcie (`ulozLapki()` w `zwierzatko.js`), oczy prawdziwe powieki. Przy myciu i jedzeniu `lapkaPrzyGlowie()` prowadzi dłonie po skórze główki (`DROGA`: pyszczek → policzek → pod uszko), łokcie idą na boki, jak na nagraniu autora; łapki nie mogą wchodzić w główkę. Ruchy te same co dotąd (`poza()`). Grzbiet ma cztery stawy (biodra, lędźwie, pierś, szyja; `poza()` dzieli zgięcie piersi po połowie z lędźwiami), więc zwija się w łuk: pozy `kulka` i `fikol`. Pyszczek jest w środku pusty: bródka to kość `zuchwa`, ząbki i języczek w `buzia` (`zwierzatko.js`). Chód czterotaktowy (`stawiaj()`, `dlugoscKroku()`), a przez brzeg wanienki, kuwety i kołowrotka wchodzi na łapkach: `znajdzBrzeg()` → `zaplanuj()` → `wspinaj()` w `mieszkaniec.js`. Plan to klatki kluczowe ciałka i lista oparć każdej z czterech łapek (ziemia, ścianka, brzeg, dno); łapka stoi nieruchomo w oparciu, a `poza({wspin})` tylko dosięga. Tylne łapki mają udo, kolano i goleń (`nogiB`), odbijają się z palców i przestępują przy obracaniu (`przestap()`). Tułów wydłużony jak u chomika syryjskiego: `biodraZ`, `szyjaZ`, `piersZ`, `przesun` w `gatunki.js`. Kształt daje `cialko(plik, { t, d }, barwy, inne)` w `gatunki.js` (`t` skraca tułów), a maluszek i podrostek to wpisy w `etapy`; główka rośnie przez `glowaSkala`. Gdy brzeg jest za wysoki (maluszek), plan zaczyna się od wyskoku (`wyskok`). Długość pyszczka to `d` w `pysk(d)` i `pyszczekDl` (dorosły 0,8; 1,2 autor odrzucił jako za długi). Tylko gatunki z `bryla` (`zw.wspina`), reszta skacze jak dawniej.
- `siatki/*.gz`, `js/zapas.js` — gotowe siatki trzech etapów, żeby telefon ich nie liczył (20 ms zamiast ponad sekundy). **Po każdej zmianie kształtu, kolorów albo `bryla.js` uruchom `node siatki/zapisz.cjs`** (przy włączonym serwerze); gdy się o tym zapomni, gra działa, ale siatkę liczy na miejscu i ostrzega w konsoli.
- Umaszczenia: `UMASZCZENIA` w `gatunki.js` (barwy `futro`, `grzbiet`, `powieki`, opcjonalny `wzor` jak łaty czy pas; nowe = nowy wpis). Kształt i siatka są wspólne: siatka pamięta cechy każdego punktu (`geo.userData.cechy`), a `maluj()` w `bryla.js` przemalowuje ją w locie (`zw.pomaluj()`, `pupil.umaszcz()`). Domyślne barwy rysuje `malarz()`. Podgląd: `?umaszczenia=latek`.
- `js/zycie.js` — drobne życie: niuchanie, oddech i zadyszka, mruganie, wzrok (zerka na gracza, oczy wyprzedzają głowę), każde ucho osobno. Działa samo w `poza()`, u każdego gatunku.
- `js/futerko.js` — puszyste futerko, już tylko u szkiców myszki i szczurka: warstwy włosków nad skórą (`warstwy()`), rysowane tylko z bliska (`zw.puszek()`), na wolnym telefonie połowa. Geometria musi mieć atrybuty `color` i `dlugosc`.
- `js/mieszkaniec.js` — wspólne zachowania: chodzenie, skoki, zabawy (`MIEJSCA`: kuweta, wanienka, miska, domek, kołowrotek, kopiec).
- `js/klatka.js` — sceneria, poidełko, `PRZESZKODY` (omijane przez chomika; dodaj tu każdy nowy duży przedmiot), `zaslony` (przedmioty robiące się przezroczyste, gdy zasłaniają chomika), `kratka` (16 kawałków, te między kamerą a wnętrzem są zawsze wygaszone), `przyroda()` (drzewa, krzaki, pagórki dookoła; wysokie rzeczy dalej niż 340 od środka, bo bliżej krąży kamera).
- `wys(x, z)` w `klatka.js` to wysokość trocin; chomik i nowe przedmioty muszą z niej korzystać. `KOPIEC`, `KUWETA`, `WANIENKA` to położenie miejsc zabawy. Kopiec wędruje: przesuwa go `przesunKopiec(x, z, h, r)`.
- `js/domki.js` — domki do wyboru (`DOMKI`: drewniany, jabłko, kokos, pieniek). `skorupa()` robi wydrążoną bryłę z wejściem wyciętym w niej samej; w owocach nie doklejać osobnych ram. W `klatka.js` domek podmienia `postawDomek(nazwa)`. Podgląd w grze: `?domki=jablko`.
- `js/dodatki.js` — wyposażenie do podmieniania: `KATALOG` (domki, trociny, miski, kolowrotki, kuwety, wanienki, tla; pierwszy wariant = wygląd na start) i `klatka.dodatki.ustawDodatek(kategoria, klucz)`. Zmienia też `PRZESZKODY`, `KUWETA`, `WANIENKA`, światło i mgłę. Niczego nie zapisuje. `ustawKarme(0..1)` to ilość karmy w misce. Podgląd: `?wanienki=muszla&tla=plaza`.
- `js/dodatki/` — modele: `naczynia.js` (miski, kuwety, wanienki), `kolowrotki.js` (`userData.kolo` to część, która się kręci), `tla.js`, `trociny.js`, `pomoc.js`. Nowa rzecz = nowy wpis w liście. Wnętrza i wejścia wycięte w bryle, nie doklejone. W tłach wysokie ozdoby bliżej niż 280 tworzyć przez `w.grupa()`, wtedy chowają się od strony kamery.
- `js/zabawki.js` — zabawki na chwilę: szukanie losowego miejsca z dala od rzeczy (`LUZ`), fazy (`nie ma`, `pojawia`, `czeka`, `zabawa`, `znika`), przeszkody na czas pobytu i ruch części (`FIZYKA`: wahadło huśtawki, przechył deski, uginanie mostku). Modele i spis `ZABAWKI` (wymiary w jednostkach zwierzątka, więc rosną razem z nim) w `js/dodatki/zabawki.js`. Nowa zabawka = wpis w `ZABAWKI` (z `wersje`), trasa w `TRASY` (`mieszkaniec.js`, krok `jazda` sam rusza chomikiem) i obrazek z `ikony/zabawki.cjs` (uruchomić też po zmianie modelu).
- `js/drogi.js` — szukanie drogi po klatce (`znajdzDroge()`, siatka co 4 jednostki). Chomik planuje nią dojście do zabawki (`zaplanujTrase()`, `trasaKu()` w `mieszkaniec.js`) i obejście, gdy gdzieś utknie; zabawki stają tylko tam, gdzie da się do nich dojść.
- `js/kopce.js` — „kopce” zwierzątek (`KOPCE`): `trociny` chomika, `gniazdko` myszki, `liscie` jeża; wybiera je wpis `kopiec` w `gatunki.js`, podgląd `?kopiec=liscie`. To przebranie górki z `klatka.js` (`ustawKopiec()`), więc nurkowanie i szukanie są wspólne (`mieszkaniec.js`). Płatki z `drobinki.sypnij()` koło kopca zamieniają się w strzępki albo listki.
- `js/magia.js` — bajkowe czary: gwiazdka z ogonkiem, krąg na trocinach, obłoczki „puf!”, pył (jedno polecenie rysowania). `zacznij("pojaw" | "znikaj", miejsce, zmiana, chwila, koniec)`.
- `js/opieka.js` — potrzeby (karma, woda, kupki, górki trocin, kupka piasku), serduszka, zakupy, wzrost (`PROGI`) i zapis w `localStorage` („chomik-opieka”). Bez grafiki; zasady zarabiania zmienia się tutaj.
- `js/sklep.js` — tryb urządzania: dymki nad rzeczami (`DYMKI`), pasek wariantów, przymierzanie, ceny (`CENY`).
- `js/dzwiek.js` — dźwięki z Web Audio (bez plików, nowy = wpis w `DZWIEKI`), wibracja i wyciszenie.
- `js/podpowiedzi.js` — dymki potrzeb i rączka 👆 (lista `cele` w `gra.js`; co dziecko już umie: `localStorage` „chomik-poznane”).
- Nowy domek ma w `DOMKI` wpisy `prog` i `podloga`, nowy kołowrotek `userData.bieznia` (promień) albo `bieg` (miejsce).
- `js/otoczenie.js` — miękkie otoczenie do odbić na gładkich rzeczach.
- `js/ekran.js` — pełny ekran po dotknięciu; na iPhonie podpowiedź „Do ekranu początkowego” (`manifest.webmanifest`, `ikony/`).
- `js/ikony.js`, `ikony/ui/` — ikony interfejsu od autora (WEBP 192 px). `js/efekty.js` puszcza w scenie unoszące się obrazki. `ikony/wytnij.py` tnie arkusz 3×3 z magentowym tłem.
- `js/smakolyki.js` — 9 smakołyków jako bryły 3D według obrazków autora (`WZORY`; jabłko celowo największe). `nadgryziony(nazwa, n)` odcina `n` kęsów od góry i pokazuje miąższ. Te same bryły są w łapkach, w misce (`karma()` w `pomoc.js`, jedna siatka) i w locie (`efekty.js`).
- `js/okruszki.js` — okruszki i łupinki po jedzeniu (barwy: `OKRUCHY` w `smakolyki.js`); leżące pamięta `opieka.stan.okruszki`.
- `js/mysli.js` — chmurka z obrazkiem nad chomikiem: na co ma ochotę, gdy odmawia. W chmurce jest sam rysunek, bez okrągłego przycisku (życzenie autora): `ikony/ui/mysl-*.webp`, wycina je `ikony/mysli.py`. Ma być **mała** (większą autor odrzucił), z bliska stoi obok uszka (`ruchMysli()` w `gra.js`).
- `js/drobinki.js` — lecące trociny i pył z piasku.
- `vendor/three.min.js` (Three.js 0.188, bez budowania), `fonts/`.

Po zmianie kodu podbij `?v=N` (index.html i importy we wszystkich plikach w `js/`) oraz wersję w `<title>`.
Test: serwer `python3 -m http.server 8794`, Playwright z `--use-gl=swiftshader --enable-unsafe-swiftshader`, ekran 844×390.

## Praca w kilku czatach naraz
- Każdy czat pracuje na własnej gałęzi i dotyka tylko plików ze swojego zadania.
- Przed połączeniem z `main`: pobierz najnowszy `main`, przetestuj, dopiero wtedy połącz i podbij wersję.

## Status (v1.70)
- Autor 2026-12-29: **nic nie wgrywać do gry (`main`) bez jego decyzji**; pokazywać zrzuty do oceny. Wzory zabawek zaakceptował i są w grze.
- Wzory zabawek w sklepiku: przycisk „Zabawki” (piłeczka) → lista sześciu zabawek → trzy wzory każdej (darmowy, ❤ 30, ❤ 40; `CENY_ZABAWEK`). Wzory to `wersje` w `ZABAWKI` i zmieniają tylko wygląd, wymiary i zabawa są te same. Przymierzana zabawka stoi z przodu klatki, a kamera do niej podjeżdża (`pokaz()` w `js/zabawki.js`); wybrany wzór pokazuje się w grze i na obrazku pod gwiazdką (`ikony/ui/zabawka-<nazwa>-<wzór>.webp`, robi `ikony/zabawki.cjs`). Zakup zapisany w `opieka` jako `z-<zabawka>`.
- Biała myszka (próba, tylko na gałęzi `myszka-uszy-ogonek`, nie w grze): wpis `bialaMyszka` w `gatunki.js`, podgląd `?zwierze=bialaMyszka`. Jedna bryła i ruchy chomika. Długi ogonek to łańcuszek stawów (`czlonyOgona`, `ulozOgonek()`); w kołowrotku idzie łukiem w górę jak na zdjęciu autora i nie wychodzi poza bieżnię (`poza({kolo, wKole, promienKola})`). Uszy myszki i chomika składają się przy wejściu do domku, we śnie i na pleckach w kole: na boki i do tyłu, różowym w dół, futerkiem na zewnątrz (życzenie autora, uszy złożone różowym do góry odrzucił). Kierunki w `uszy.sklad`: `ku` = czubek, `roz` = różowy środek.
- Kopce myszki i jeża oraz fazy myszki (próba, gałąź `kopce-myszki-i-jeza`, nie w grze, czeka na decyzję autora): gniazdko z włóczki stoi w miejscu i się buja, ogonek chwilę sterczy; kupka liści jeździ po klatce jak kopiec chomika, a jeż wychodzi z listkami na kolcach (gubi je po kilkunastu sekundach). Myszka ma trzy fazy różniące się kształtem (`etapy` w `bialaMyszka`): różowe myszątko z krótkim noskiem, podrostek z za dużymi uszami i grzywką, dorosła.
- Umaszczenia: autor kazał je **na razie wycofać**; w sklepiku ich nie ma (`UMASZCZENIA_W_SKLEPIKU = false` w `gra.js`), kod i barwy zostały (kopia też na gałęzi `umaszczenia`). Nie przywracać bez jego prośby.
- Potrzeby chomika to **nie** zawartość miski i poidełka (uwaga autora). Kółka 🥕💧 pokazują głód i pragnienie (`stan.jedzenie`, `stan.picie`; od pełna do zera 30 i 20 min, `GLOD_PO`, `PRAGNIENIE_PO`). Na ostatniej kreseczce (`MALO`) dziecko woła go miską, poidełkiem, dymkiem albo kółkiem i dopiero wtedy jedzenie czy picie odnawia kreseczki (`doPotrzeby()`, `pilnujPotrzeb()` w `gra.js`). Sam z siebie też podchodzi, ale wtedy tylko ubywa z miski i buteleczki. Serduszka jak dotąd są za dosypanie i dolanie.
- Wskaźniki (wybór autora, układ „C” z trzech propozycji; nie zmieniać bez pytania): łuk o środku w środku ikonki, trochę od niej odsunięty, trzy równe kreseczki od godziny 12 do ok. 5, grubość i kolory jak w makiecie, bez obrysów. Na ostatniej są czerwone, puste miejsca szarzeją i ikonka mruga, na zerze zostaje czerwona kropka. ✨ to kuweta, 🌙 siły chomika.
- Interfejs ma być **zawsze duży** (życzenie autora), na komputerze też.
- Miska i chomikowanie (życzenie autora): dotknięcie miski dosypuje **tylko**, gdy karmy jest poniżej 40% (`uMiski()` w `gra.js`, próg `NISKO`). Przy pełniejszej misce woła chomika po zapasy (prośba `zapas`): bierze od 2 do 5 ziarenek (nigdy jednego, życzenie autora) i całe wpycha do policzków (stan `chomikuje`, `poza({worek, wpycha})`), biegiem zanosi je do domku (`spizarnia`): wbiega prosto, bez kółeczka, chwilę stoi tyłem do nas i wysypuje (stan `chowa`), a potem wycofuje się tyłem (życzenie autora). Głodny najpierw zjada jeden smakołyk. Z pełnymi policzkami nic go nie zawróci, prośby czekają. Ziarenko zabiera 2% karmy, serduszek za to nie ma.
- Zapasy w domku: kupka do 15 ziarenek widoczna przez wejście (`js/spizarnia.js`), zapamiętana w `opieka.stan.spizarnia` jako lista rodzajów: leżą dokładnie te ziarenka, które wpychał do buzi. Do pełnej kupki nowe wchodzą w miejsce najstarszych.
- Zmęczenie i sen (życzenie autora, żeby dziecko nie grało bez końca): czwarte kółko 🌙 w panelu pokazuje siły. Po 15 min zabawy (`CZAS_ZABAWY`; liczy się tylko, gdy ktoś dotykał ekranu w ostatnie 90 s) chomik zasypia w domku na 12 min (`SEN` w `opieka.js`). Gra jest zablokowana ekranem nocy z pyszczkiem z bliska, paskiem od księżyca do słońca i minutami; odświeżenie strony snu nie przerywa. Po śnie „Dzień dobry!” i przycisk „Bawimy się!”, a wszystkie potrzeby są na zero (łatwe serduszka). Przerwa w grze też przywraca siły. Kod: `js/spanie.js`, `#spanie`, `zasnij()`/`wstan()` w `mieszkaniec.js`, `uSpiacego()` w `gra.js`.
- Furtka dla autora: 5 szybkich stuknięć w słońce na ekranie snu budzi chomika i wyłącza sen na tym urządzeniu (`stan.bezSnu`, znaczek ∞ na kółku 🌙). 5 stuknięć w to kółko włącza sen z powrotem (tędy nie da się go wyłączyć). Przytrzymanie autorowi nie działało na komputerze. Nie pokazywać tego w grze.
- Kamera w widoku klatki stoi w miejscu (autorowi chodzenie za chomikiem przeszkadzało w sprzątaniu). Kółko i dwa palce przybliżają ku miejscu pod palcami, dwa palce przesuwają kadr. Za chomikiem idzie tylko zbliżenie po dotknięciu chomika.
- Zbliżenie, łaskotki i głaskanie **nie przerywają** zaczętej czynności ani drogi do niej (`bezczynny()` w `mieszkaniec.js`): są wtedy tylko serduszka i uśmiech.
- Smakołyk z ręki w zbliżeniu usunięty (życzenie autora).
- Sklepik: dotknięcie wariantu tylko przymierza, kupuje duży zielony przycisk z prawej (`.kup`; szary „Jeszcze ❤ N”). Widok zależy od kategorii: tło z daleka i płasko, trociny, kuwety i wanienki z lotu ptaka (`PIONY_SKLEPU` w `gra.js`). Dymek wybieranej rzeczy się chowa.
- Zabawki na chwilę (życzenie autora): tunel z pnia, huśtawka, równoważnia, zjeżdżalnia, piłeczka i giętki mostek. Gwiazdka w prawym dolnym rogu rozwija sześć obrazków, dziecko dotyka jednego (za darmo, zwija się po 9 s albo po dotknięciu obok). Co 2–3 minuty losowa pojawia się sama. Miejsce jest losowe, możliwie daleko od rzeczy, kopca i chomika; przy dorosłym chomiku bywa ciaśniej. Droga do wejścia (przy zjeżdżalni: do schodków) jest sprawdzana, zanim zabawka stanie. Chomik **nie przeskakuje** przeszkód, żeby do niej dojść (uwaga autora): szuka obejścia, a gdy go nie ma, zabawka znika (`innaDroga()`). Nieużyta znika po 45 s. Serduszek za zabawki nie ma.
- Tunel: trasa losowa (`trasaTunelu()`), za pierwszym razem pełna, z wyjściem górą (to samo wspinanie co przy wanience, brzeg w `rant`). Huśtawka: siada buzią do dziecka, rozbujuje się i na górze puszcza łapki. Równoważnia: za środkiem deska przeważa, chomik zastyga, potem łapie równowagę. Mostek: podskakuje na szczycie, a mostek sprężynuje (`spacer()`).
- Mini zjeżdżalnia (życzenie autora: bez daszka, zjazd na czterech łapkach, pyszczkiem w kopiec): staje rynną nad brzegiem kopca (`miejsceZjezdzalni()` w `js/zabawki.js`), a gdy tam ciasno, kopiec sam pod nią podjeżdża (`ruszKopiec()`, także z chomikiem w środku). Chomik wchodzi po schodkach, macha, zjeżdża (`TRASY.zjezdzalnia`) i wbija się główką w trociny, kopiec się rozsypuje (`stan.rozsyp`). Gdy zjeżdżalnia znika, kopiec usypuje się z powrotem do zwykłej wielkości.
- Piłeczka z dzwonkiem jest zabawką na chwilę, pod gwiazdką (na stałe w klatce autorowi się nie podobała: dziwne harce). Od ścianek odbija się w bok i raz lekko w górę (autor to lubi), ale nigdy dwa razy pod rząd: po wylądowaniu 0,35 s tylko się toczy (`naZiemi`, `FIZYKA.pilka`, `kopnij()` w `js/zabawki.js`). Chomik ją goni, popycha noskiem, a w ok. 3/4 zabaw próbuje na nią wejść (życzenie autora zamiast fikołka; `planWejscia()`, `wdrapuj()`, `TRASY.pilka` w `mieszkaniec.js`): opiera przednie łapki, tylne dwa razy się ześlizgują, kładzie się brzuszkiem na wierzchu, chwieje się, spada na plecki, macha łapkami, buja się na boki i za trzecim razem wstaje. `naprowadz` pilnuje, żeby ciałko nie przeskakiwało między pozami. Dźwięki `dzwonek`, `dzyn`.
- Dymki (sklepiku i potrzeb) ustawia się przez `style.translate`, nie `transform`: inaczej `scale` przy wciśnięciu uciekało spod palca i kliknięcie ginęło. Testować kliknięciem z przytrzymaniem (mouse down/up), nie `force`.
- Wanienka, miska i kuweta nie stoją na baczność: są przekręcone i lekko przechylone (`SKOS`, `PRZECHYL` w `dodatki.js`); kierunek wejścia obraca się razem z nimi. Autor chce, żeby rzeczy w klatce wyglądały na ułożone swobodnie, nie sztucznie równo.
- Pasek wyboru w sklepiku: ✕ stoi w miejscu, przewija się tylko lista; gdy rzeczy się nie mieszczą, po bokach są strzałki (na końcu listy blednieją), przesuwanie palcem zostało.
- Sklepik: wybór rzeczy zawsze na dole (niższy pasek), a po otwarciu widok wraca na całą klatkę od przodu; obraz podjeżdża nad pasek (`setViewOffset` w `ustawKamere`). W sklepiku nie da się obracać ani przybliżać.
- Własna wola chomika (życzenie autora): na każdą zabawę ma `ochota` 0..1 (rośnie z czasem, po zabawie spada), sam wybiera to, na co ma największą (`zachcianka()`), i sam nie powtarza tej samej rzeczy przez 70–100 s (`DOSC`).
- Chomik **słucha** (uwaga autora po v1.43: „w ogóle nas nie słucha”): każda prośba (`popros()`) daje od razu podskok, pisk i chmurkę z rzeczą, do której pójdzie. Wolny albo idący rusza natychmiast. Zajęty zapamiętuje ostatnią prośbę (`prosba`), bawi się jeszcze 1,5–3 s (`CHWILE`) i biegnie, zwykle po 5–12 s jest na miejscu.
- Przy ciągłym klikaniu dziecka nie kręci się w miejscu: w drodze zmienia cel najwyżej dwa razy, potem najpierw dochodzi. Czekająca zabawka na chwilę ma pierwszeństwo, a prośba po niej.
- Odmowa to rzadki wyjątek: gdy robił to samo mniej niż 25 s temu albo ma kaprys (5%), nie częściej niż co 40 s i nie przy pierwszych czterech prośbach.
- Sprzeciw jest wyraźny: stan `niechce` 2,3 s, tupie, mocno kręci główką, `poza({smutek})` daje podkówkę zamiast uśmiechu, opadnięte powieki i uszka.
- Czasem podbiega do zabawy pędem (`biegnie`: na prośbę w ok. 70–85%, sam z siebie w 20%): susami, bez postojów, trociny lecą spod łapek.
- Sprzątanie i dosypywanie **nigdy nie wołają** chomika, także głodnego i spragnionego (życzenie autora, zgłoszone dwa razy): dotknięcie poidełka i pustawej miski tylko uzupełnia (3 s po dosypaniu miska już woła po ziarenka), wanienki zawsze uzupełnia, gdy brakuje choć trochę piasku. `porzadki(co)` w `gra.js` po każdej takiej czynności na 1,5 s wyłącza wołanie wszędzie, na 8 s przy tej rzeczy, zeruje ochotę na nią (`zachcianka()` pomija ochotę poniżej 0,15) i odsuwa pojawienie się zabawki. Każda nowa czynność przy klatce ma wołać `porzadki()`. Zaprasza dopiero dotknięcie czystej kuwety i pełnej wanienki, nieruszanych od 8 s, oraz kopca, kołowrotka i domku.
- Kuweta ma trzy fazy (`MAX_KUPEK` = 3, jedna kupka = trzy bobki). Do pełnej chomik nie wchodzi: czeka smutny (stan `smutny`), a po sprzątnięciu cieszy się i idzie dalej po swojemu. Dymek 🧹 od 2 kupek.
- Piasek w wanience ubywa po kąpieli (`sypki` w `opieka.js`, −0,34). Po trzech chomik zagląda (`zaglada`) i czeka; dymek wanienki albo dotknięcie (poniżej połowy) dosypuje z woreczka (`sypPiasek()` w `gra.js`), 1 serduszko.
- Skok do kopca to nurkowanie (`zaplanujNurka()`, `nurkuj()` w `mieszkaniec.js`): staje kawałek przed kopcem, przysiada i kręci kuperkiem, skacze łukiem główką w dół, trociny pryskają, a kopiec się ugina. W ok. 70% skoków kuperek jeszcze chwilę wystaje i się wierci, zanim wsunie się cały. Głębokie trociny z przezroczystym przodem autor odrzucił (gałąź `proba-norka`).
- Kopiec: pierwsze kliknięcie wystawia główkę, kolejne losowo: wyskok z płatkami na głowie albo „a kuku” w innym miejscu (`zaczepWKopcu()`). Wynurzania z ziarenkiem autor już nie chce.
- Szukanie ziarenka, druga zabawa przy kopcu (życzenie autora; losowana mniej więcej co drugi raz w `przed()` kopca, stan `szuka`, `szukaj()`, czasy `SZUKANIE`): staje od strony gracza, wkręca główkę w kopiec od dołu, aż wystaje sam kuperek, wierci się i odgarnia trociny, po czym wycofuje się, otrzepuje i skubie znalezione ziarenko (stan `smakolyk`).
- W zbliżeniu: stuknięcie w chomika to łaskotki (fika na plecach), przeciąganie palcem po nim to głaskanie. Stany i ich czasy: `STANY` i `DODATKOWE` w `mieszkaniec.js`.
- Serduszka mają różne wielkości, przechyły i tory lotu (`lecSerce()`); serduszko ze skrzydełkami usunięte.
- Wyjście ze zbliżenia (✕) i ze sklepiku (✓) to duży, pulsujący przycisk 108 px; w sklepiku przycisk dźwięku jest schowany.
- Wygląd wybrany przez autora (v1.28): umaszczenie jego pierwszego chomika (biała strzałka na czole, biały pyszczek i brzuszek, pomarańczowy grzbiet, różowe kropki na policzkach) na bajkowym kształcie z v1.23 (okrągła główka i pupa, duże oczy, dwa loczki, ogonek-pomponik), z dłuższym tułowiem i trochę dłuższym pyszczkiem. Pyszczek przechodzi gładko w pierś, bez „brody” (`gardlo`, `faldaGardla` w `cialko()`; v1.30). Zmianę wyglądu najpierw pokazać autorowi na porównaniu.
- Nowy chomik z jednej gładkiej bryły, bez futerka: ciałko się nie rozłącza, łapki otulają główkę przy myciu i jedzeniu, pyszczek się otwiera, przez brzegi wchodzi na łapkach. Maluszek (63% wielkości dorosłego, wielka główka, małe uszka), podrostek (82%, duże uszy, rozczochrana grzywka) i dorosły różnią się kształtem, kolorem i wielkością.
- 9 rodzajów smakołyków 3D wpada z góry do miski przy dosypywaniu. Przy jedzeniu nic z niej nie wyskakuje (autorowi się nie podobało).
- Przy skubaniu z pyszczka lecą okruszki i łupinki w kolorach smakołyka i zostają koło miski (najwyżej 40). Palec zmiata te, po których przejedzie (`zmiecOkruszki()` w `gra.js`), a od 8 sztuk pojawia się miotełka. Za posprzątane do czysta 1 serduszko, nie częściej niż co 5 minut.
- Kłąb piasku odbija się lustrzanie w stronę lotu; w wannie leci tam, gdzie chomik chlapnął.
- Efekty z obrazków autora: serduszka, iskierki i gwiazdki przy nagrodach, „Zzz” przy spaniu, kłęby piasku przy kąpieli i sprzątaniu, pianka po kąpieli, korona przy wzroście.
- Ikony sklepiku, miotła i rączka także od autora; rączka stuka w cel i zostawia kółko.
- Ikony od autora (serce, dźwięk, koszyk, potrzeby, ✕, ✓).
- Nowy wygląd interfejsu według makiety; imię chomika widać tylko w zbliżeniu.
- Poidełko ma niebieskawe szkło, korek i podziałkę, więc widać je także puste.
- Jedzenie jak na nagraniach autora: sięga do miski, odwraca się bokiem ze smakołykiem w łapkach i skubie go seriami; między seriami żuje, zerka na boki i obraca go w łapkach, a ostatni kęs ląduje w policzku (3 różne smakołyki po 5,2 s: `KESY`, `NA_KES`, `SERIE`, `skubanie()` w `mieszkaniec.js`). Zbliżenie nie przerywa jedzenia ani picia, a kamera zagląda wtedy z boku miski (`zBoku` w `gra.js`). Mycie: liże łapki i przeciąga nimi od uszu po policzkach. Główka wystaje z kopca wyżej.
- Płynność: gdy telefon nie nadąża, `pilnujPlynnosci()` w `gra.js` zmniejsza najpierw cienie i futerko, potem ostrość obrazu.
- Kołowrotek (powiększony, `KOLO.skala`): chomik wskakuje, rozpędza się i biegnie, koło kręci się zgodnie z biegiem (`wKolowrotku()`, `klatka.kolowrotek`). Domek (`zaplanujKolko()`, `wDomku()`): wchodzi cały główką naprzód, schylając się w wejściu, robi w środku kółeczko, wystawia pyszczek, rozgląda się i zasypia z główką na progu, nad nim literki „z” (`js/sen.js`); podglądany i głaskany śpi dalej. Oba miejsca woła też kliknięcie.
- Światło: ciepłe słońce z boku, słabsze niebo, odbicia z `js/otoczenie.js` i `NeutralToneMapping` (`gra.js`; tła przeliczają swoje światło w `postawTlo`). Miękki cień klatki na trawie i ciemniejsze trociny wokół rzeczy (`klatka.cienPrzyRzeczach()`, wołać po podmianie wyposażenia).
- Kwiatki i kule drzew rysowane zbiorczo: ok. 260 wywołań i 1,2 mln trójkątów na klatkę obrazu (w zbliżeniu z futerkiem ok. 1,6 mln).
- Przybliżanie i oddalanie: dwa palce lub kółko myszy; w zbliżeniu chomika też.
- Pełny ekran włącza się po dotknięciu, a w widoku klatki jest też przycisk (lewy z trzech u góry; z bliska i w sklepiku schowany). Po wyłączeniu przyciskiem sam już nie wraca. iPhone: przycisk pokazuje podpowiedź o ekranie początkowym; z ikony przycisku nie ma.
- Znika cała połowa kratki bliższa kamerze.
- Najwyżej jeden dymek naraz, najpilniejszy; po czynności 2,5 s przerwy.
- Dźwięki i wibracja przy akcjach, chrupanie i łykanie chomika, przycisk wyciszenia obok sklepiku.
- Dymek nad miską, poidełkiem, kuwetą (od 3 kupek) lub górką; dotknięcie dymka wykonuje czynność. Rączka prowadzi przy pierwszym razie, a kółka 🥕💧✨ pokazują nią, gdzie się to robi.
- Sklepik: obrazki teł i trocin, pasek uzbieranych serduszek, „Jeszcze ❤ N”. Przyciski 56–64 px.
- Górki trocin za klatką to kopce płatków (`kopczyk()` w `js/dodatki/pomoc.js`).
- Kołowrotek: najpierw biegnie 8–11 s, a prawie za każdym razem, także gdy przyszedł sam z siebie (życzenie autora; dwa zwykłe biegi pod rząd się nie zdarzają, `bylaPrzygoda`), rozpędza koło do ok. obrotu na sekundę, traci równowagę i koło wozi go do góry nogami (`wozi()` w `mieszkaniec.js`; życzenie autora: fizyka ma się zgadzać, więc przez górę przechodzi tylko szybko, `G`, `W_ROZPED`, 2–3 pełne koła, a po zahamowaniu buja się środkiem ciałka najwyżej do 40% wysokości, dorosły niżej, `wPoHamowaniu()`): trzyma się łapkami albo leży na pleckach, huśta się coraz niżej jak wahadło: w przód ok. 50°, lekko w drugą stronę i dopiero staje (życzenie autora; `b.buja`), a na dole kręci mu się w główce i krążą gwiazdki. Na talerzu jeździ dookoła jak na karuzeli. Dopóki koło go wozi, polecenia czekają (`bieg.potem`).
- Klatka 192×112, trociny i wędrujący kopiec: chomik wskakuje, kopiec jeździ z nim po klatce, co jakiś czas wystaje główka, na końcu chomik wyskakuje i się otrzepuje. Kopiec rośnie razem z chomikiem (`rKopca`, `wysKopca` w `mieszkaniec.js`).
- Ruchy z nagrań autora (żywy chomik): pędząc biega susami (`galop`: dłuższy krok, ciałko wyciąga się i zbiera), przeciąga się i ziewa (stan `ziewa`), po buzi myje futerko na boku (`boczek`), w słupku staje wysoko.
- Zachowanie jak u żywego chomika: biega zrywami (raz drepcze, raz pędzi), nagle zastyga z uniesioną łapką i nasłuchuje (`czujny`), w słupku się wyciąga, przy hamowaniu się pochyla (`ped`).
- Ruch: giętki kręgosłup, kroki zgrane z drogą, przysiad przed skokiem, rozglądanie się, bieganie zrywami.
- Kuweta z piaskiem: chomik robi siusiu i kupki, kliknięcie w brudną sprząta, w czystą woła chomika.
- Kąpiel w wanience za każdym razem inna (`planKapieli()`, `RUCHY` i czasy `KAPIEL` w `mieszkaniec.js`, ok. 15–18 s, bez bujania od ścianki do ścianki): mycie łebka i drapanie, potem trzy losowe wygłupy z `WYGLUPY` (kręci się w kółko, tarza na pleckach, turla jak wałek, robi fikołka, przewraca się z siadu na plecki) i otrzepywanie; piasek lata na lewo i prawo. Nowy wygłup = wpis w `KAPIEL`, `WYGLUPY` i `RUCHY`. Kliknięcie w wanienkę lub kopiec woła chomika. W zbliżeniu kamera patrzy wtedy bardziej z góry.
- Po kąpieli przed wanienką zostaje kupka piasku (najwyżej jedna, nowa nie wcześniej niż 5 minut po sprzątnięciu). Dotknięcie albo przeciągnięcie palcem zmiata ją za 1 serduszko; chomik ją omija. Ma dymek 🧹 (w kolejce po innych).
- Zbliżenie nie przerywa zabawy w trocinach i piasku, głaskanie tak.
- Przeciągnięcie palcem lub myszką obraca widok wokół klatki, w zbliżeniu wokół chomika (poza samym chomikiem, tam głaszcze). Krótkie dotknięcie to nadal kliknięcie.
- W domku chomik **nie siada słupka** (uwaga autora, główka przebijała ścianę): stoi schylony tylko w stanach `spi` i `chowa`. Każdy inny stan w środku od razu wyprowadza go na zewnątrz (`ruch()` w `mieszkaniec.js`), także w zbliżeniu.
- Śpiąc w domku leży plackiem: główka przy ziemi, uszka złożone na karku (życzenie autora, wcześniej wchodziły w ramę wejścia). Przy wchodzeniu i wychodzeniu składa je tak samo i idzie nisko: `poza({nisko})`. Nowy domek sprawdzić z dorosłym chomikiem.
- Kołowrotek (i rzeczy z `zaslony`) robi się przezroczysty, gdy zasłania chomika. Domek **nigdy** (życzenie autora).
- Dookoła klatki drzewa, krzaki i pagórki, bez tęczy.
- Chomik sam chodzi, omija przedmioty, węszy, siada słupka, myje pyszczek, pije z poidełka.
- Kliknięcie w chomika przybliża, ✕ wraca.
- Kliknięcie w poidełko dolewa wody. Rurka dopasowuje wysokość do etapu wzrostu.
- W pionie animowana scenka „Obróć telefon!” ze znaczkiem obracanego telefonu przy napisie, o który prosił autor (`#obroc` w `index.html` i `style.css`, sam CSS, pętla 8 s): chomik podbiega, przepycha telefon na bok i cieszy się na nim; telefon stoi nisko, na trawniku (życzenie autora). Gra pod spodem wtedy odpoczywa (`wPionie` w `gra.js`). Obrazki z gry robi `ikony/obroc/zrob.cjs`; uruchomić po zmianie wyglądu chomika.
- Serduszka (tylko gdy coś jest do zrobienia): karma i woda po 2 (gdy poniżej 40%), kupka 1, dosypanie piasku do wanienki 1, górka trocin za klatką 1 (zgarnia się palcem), kupka piasku przed wanienką 1, głaskanie 1 (max 5 dziennie, co minutę), wymiana trocin 10 (co 3 dni). Karma i woda kończą się po 4 h, także przy zamkniętej grze. Chomikowi nic złego się nie dzieje, serduszka nie przepadają.
- Miska: karmy ubywa, chomik z niej je; kliknięcie dosypuje, gdy jej brakuje.
- Trzy etapy wzrostu zależą od zarobionych serduszek (30 i 120).
- Sklepik: przycisk 🛍️ włącza urządzanie, nad rzeczami dymki, tło i trociny na dole. Pierwsze dotknięcie wariantu przymierza, drugie kupuje. Wybór zapamiętany.
- Chomik nie przenika przez rzeczy: `odsunCialo()` odsuwa biodra i głowę od `PRZESZKODY` i kratki, `srodek()` sadza go w naczyniu. Nowe naczynie wymaga wpisów `r`, `sciana`, `h`, `podloga`, ewentualnie `srodek` (przesunięcie środka) i `wejscie`; sprawdź je z dorosłym chomikiem (najdłuższy, ok. 32).

## Do zrobienia
- Wzory zabawek: po uwagach autora dostroić ceny i wygląd; sprawdzić na telefonie.
- Potrzeby: po uwagach autora dostroić tempo głodu i pragnienia (`GLOD_PO`, `PRAGNIENIE_PO`).
- Chomikowanie: po uwagach autora dostroić próg dosypywania (`NISKO`), tempo (`NA_ZIARNO`) i wielkość policzków (`worek` w `zwierzatko.js`). Pomysł: chomik podjada z zapasów, gdy miska jest pusta.
- Sen: po uwagach autora dostroić czas zabawy i snu (`CZAS_ZABAWY`, `SEN`).
- Zabawki na chwilę: poczekać na uwagi autora do huśtawki, równoważni, mostku, piłeczki i zjeżdżalni; dostroić, jak często pojawiają się same (`doZabawki` w `gra.js`).
- Próba dla Google Antigravity: bardziej przyjazny pyszczek (życzenie autora), według `AGENTS.md`, na gałęzi `antigravity/pyszczek`. Po wypchnięciu sprawdzić (zasady odbioru w `AGENTS.md`), pokazać autorowi porównanie i dopiero po jego zgodzie przenieść `proba` do `chomik`.
- Duże przysmaki za serduszka (pomysł autora): liść sałaty, cała marchewka, większy kawałek jabłka; plan podany w wątku o grafice.
- Powoli dalej ulepszać chomika (życzenie autora), przy okazji sprawdzać, czy szkielet i budowa modelu nie wymagają zmian.
- Sekcja gier: autor chce ją dodać, nie wie jeszcze, co w niej ma być.
- Myszka i szczurek: dopracować wygląd i dodać wybór zwierzątka.
- Kopce: po zgodzie autora scalić z `jez-probka` (konflikt w `zwierzatko.js`: zostawić `dlugiOgon` i `naKolce`) i dopisać jeżowi `kopiec: "liscie"`; sprawdzić zjeżdżalnię, która przesuwa kopiec, z gniazdkiem.
- Biała myszka: poczekać na ocenę autora (zrzuty z domku i koła). Potem ustalić, jak się ją wybiera i co ma własne, sprawdzić resztę klatki (zabawki, wanienka, kopiec, chomikowanie) z długim ogonkiem i dopiero po jego zgodzie połączyć z `main` (wtedy podbić `?v=` i wersję).
- Po uwagach autora dostroić ceny, liczbę serduszek i progi wzrostu.
- Poczekać na uwagi autora po teście na telefonie (wygląd, płynność, wygoda obracania).
- Sprawdzić dźwięki i wibrację na prawdziwym telefonie (dźwięków nikt jeszcze nie odsłuchał).
- Sprawdzić nowego chomika na telefonie: płynność i czas wczytywania.
- Ruchy chomika: nagrania autora są w zwolnionym tempie, więc prędkość biegu i mycia dostroić po jego uwagach.
- Własna wola: po uwagach autora dostroić częstość odmów (w `popros()`) i tempo ochoty (`NABIERA`).
- Po uwagach autora dostroić przerwy między tymi samymi zabawami (`DOSC`) i częstość biegu (`zrob(co, szansa)`).
- Kąpiel: po uwagach autora dostroić długość i częstość wygłupów (`KAPIEL`, a w kołowrotku `planBiegu()`).

### Przegląd v1.1 (od najważniejszych)
Etap w nawiasie: I = interfejs, G = grafika i animacje, T = test.
14. (T) Sprawdzić płynność na średnim telefonie (ok. 260 wywołań rysowania i 1,1 mln trójkątów); dalej można odchudzić drewniany domek.

