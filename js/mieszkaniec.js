// Mieszkaniec klatki: co zwierzątko robi i dokąd idzie. Działa z każdym gatunkiem z gatunki.js.
import * as T from "../vendor/three.min.js";
import { GATUNKI, malowanie } from "./gatunki.js?v=90";
import { zbudujZwierzatko } from "./zwierzatko.js?v=90";
import { nowySen } from "./sen.js?v=90";
import { SMAKOLYKI } from "./smakolyki.js?v=90";
import { ZIARNA } from "./spizarnia.js?v=90";
import { NA_ZIARENKO } from "./opieka.js?v=90";
import { TUNEL, HUSTAWKA, ZJAZD, PILKA, WLOT } from "./dodatki/zabawki.js?v=90";
import { KOPCE, listkiNaKolcach } from "./kopce.js?v=90";
import { wys, POL, GLEB, POIDLO, PRZESZKODY, KOPIEC, KUWETA, WANIENKA, KOLO, DOMEK } from "./klatka.js?v=90";
import { SZTUCZKI } from "./sztuczki.js?v=90";
import { znajdzDroge, prosto } from "./drogi.js?v=90";

const los = (a, b) => a + Math.random() * (b - a);
const roznica = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const KESY = 3, NA_KES = 5.2; // tyle smakołyków zjada na raz i tyle sekund zajmuje każdy
// Jedzenie jak na nagraniach autora: obwąchuje smakołyk, szybko go skubie, przerywa, żeby żuć i obrócić go w łapkach, i tak trzy razy;
// ostatni kęs ląduje w policzku. `u` to sekundy od złapania.
const SERIE = [[0.75, 1.55], [2.15, 2.95], [3.55, 4.35]];
function skubanie(u) {
  const { smoothstep } = T.MathUtils;
  let kes = 1, gryzie = 0, obrot = 0;
  SERIE.forEach(([a, b], i) => {
    kes -= Math.min(1, Math.max(0, (u - a) / (b - a))) / 3;
    if (u > a && u < b) gryzie = 1;
    if (i) obrot += smoothstep(u, SERIE[i - 1][1] + 0.08, a - 0.05); // po każdej serii ćwierć obrotu
  });
  return { je: +(u > 0 && u < 4.5), kes: u < 0.05 || kes < 0.02 ? 0 : kes, gryzie, przebiera: +(u > 0.05 && u < 4.35 && !gryzie), obrot, zuje: +(u > SERIE[0][1] && !gryzie) };
}
const NA_WYSYP = 0.28; // tyle trwa wysypanie jednego ziarenka w domku
const NA_ZIARNO = 1.25, PO_ZIARNIE = 0.6; // chomikowanie: tyle sekund na jedno ziarenko i chwila z pełnymi policzkami na koniec
const ZABAWY = ["kopiec", "szuka", "kapie", "siusia", "biega", "spi", "smutny", "zaglada", "cieszy", "laskotki", "smakolyk", "czapka", "klebek", "ogonek", "sztuczka"]; // tego zbliżenie kamery nie przerywa
const CZEKA = { kuweta: "smutny", wanienka: "zaglada" }; // tak czeka, gdy nie da się wejść
// Kąpiel za każdym razem wygląda inaczej: mycie, drapanie, trzy losowe wygłupy i otrzepywanie. Liczby to czasy w sekundach.
const KAPIEL = { myje: 3, drapie: 1.9, kreci: 2, plecki: 4.2, turla: 3.6, fikolek: 2.9, wywrotka: 4.4, otrzepuje: 1.2 };
const WYGLUPY = ["kreci", "plecki", "turla", "fikolek", "wywrotka"];

export function nowyMieszkaniec({ scena, klatka, drobinki, okruszki, gatunek = "chomik", etap = 0, opieka, zabawki = null }) {
  const { poidelko, miska, toaleta, przesunKopiec, ustawKopiec, kolowrotek } = klatka, sen = nowySen(scena);
  let ostatniChlap = null;
  let zw, stan = "siedzi", czas = 2, poCelu = null, radosc = 0, blisko = false;
  let miejsce = null, skok = null; // gdzie teraz jest (kuweta, wanienka, kopiec) i ewentualny skok
  let v = 0, faza = 0, doPrzerwy = 2, przerwa = 0, najblizej = 0, bezPostepu = 0; // chód: prędkość, faza łapek, krótkie przystanki
  let kop = null, gl = 0, vGl = 0; // zabawa w kopcu i głębokość zakopania
  let katPrzed = 0, zakret = 0;
  let szukaZiarenka = false, szuk = null, samNurek = false; // druga zabawa przy kopcu: szukanie ziarenka główką
  const kamera = new T.Vector3(0, 100, 200);
  const cel = new T.Vector2(), D = new T.Vector2(), p = new T.Vector3(0, 0, 8), bokS = new T.Vector3();
  const poza = { siad: 0, krok: 0, mycie: 0, wech: 0, pije: 0, radosc: 0, kuli: 0, macha: 0, otrzep: 0, lot: 0, przechyl: 0, wygiecie: 0, goni: 0, skret: 0, drapie: 0, zwin: 0, spi: 0, siega: 0, je: 0, kes: 0, policzki: 0, czujny: 0, ped: 0, smutek: 0, czapka: 0, galop: 0, ciag: 0, ziewa: 0, boczek: 0, kulka: 0, fikol: 0, trzyma: 0, zawrot: 0, gryzie: 0, przebiera: 0, worek: 0, wpycha: 0, nisko: 0, kolo: 0, wKole: 0, klebek: 0, krzywi: 0, papa: 0, zaslania: 0 };
  let krzywiZa = 2; // za ile sekund znów zmarszczy nosek nad starymi trocinami
  let smak = "slonecznik", ktorySmak = -1, obrotSmaku = 0;
  // przy skubaniu z pyszczka lecą okruszki i łupinki
  function okruszek(dt, ku, zostaje) {
    if (!ku.gryzie || Math.random() > dt * 4) return;
    const k = zw.skala, kat = zw.grupa.rotation.y;
    okruszki?.sypnij(p.x + Math.sin(kat) * 8.5 * k, p.y + 11 * k, p.z + Math.cos(kat) * 8.5 * k, kat, smak, k, zostaje);
  }
  // przenosi plan jedzenia na pozę; kęsy i obrót bez wygładzania
  function skub(u, ku) {
    const s = skubanie(u);
    ku.je = s.je;
    poza.kes = ku.kes = s.kes;
    ku.gryzie = s.gryzie;
    ku.przebiera = s.przebiera;
    obrotSmaku = s.obrot * 1.5;
    if (s.przebiera && u > 0.6) ku.wech = 0;
    ku.skret = s.zuje * 0.22 * (s.obrot < 1 ? 1 : -1); // żując, zerka na boki
  }
  let wspin = null; // przy wspinaniu: pochylenie ciałka i miejsca wszystkich czterech łapek
  let stanBoku = null; // które futerko myje i od jak dawna
  let ciasno = 0; // 0..1: przeciska się przez pień
  const u1 = (q) => { const m = zabawki?.miejsce; return !!m && Math.abs((q.x - m.x) * m.ox + (q.z - m.z) * m.oz) < (TUNEL.pol + 9) * m.k; }; // jest w pniu albo tuż przed wlotem
  let zastyga = false, zryw = 1, postawa = null; // przystanek: nieruchomieje albo węszy; tempo bieżącego zrywu; postawa w słupku

  // Miejsca, do których się wskakuje: droga (kolejne punkty skoku) i zabawa na miejscu.
  const MIEJSCA = {
    kuweta: {
      stan: "siusia", ile: 4, przed: () => przed(KUWETA), get podloga() { return KUWETA.podloga; },
      droga: () => [KUWETA.kryje ? { ...srodek(KUWETA, 18.5 / zw.skala - 7), kat: KUWETA.obrot, tylem: true, postoj: 0.7 } : { ...srodek(KUWETA, 3), brzeg: 5 }],
      powrot: () => (KUWETA.kryje ? { gora: 0 } : { brzeg: 5 }),
    },
    wanienka: {
      stan: "kapie", get ile() { return planKapieli().ile; }, przed: () => przed(WANIENKA), get podloga() { return WANIENKA.podloga; },
      droga: () => [{ ...srodek(WANIENKA, 3), brzeg: WANIENKA.h }],
      powrot: () => ({ brzeg: WANIENKA.h }),
    },
    // do miski podchodzi na siedząco, żeby główka była nad karmą, a nie w ściance
    miska: {
      stan: "je", ile: KESY * NA_KES, przed: () => [miska.x, miska.z - przeszkoda(miska)[2] - 20 * zw.skala],
      droga: () => { const z = miska.z - Math.max(11 + 8 * zw.skala, 8 + zw.pyszczek.z); return [{ x: miska.x, y: wys(miska.x, z), z, kat: 0, siad: 1, ile: 0.9 }]; },
      powrot: () => ({ gora: 0, kat: 0, tylem: true, ile: 0.9, wstaje: 0.8 }), // wstaje dopiero za miską,
    },
    // do domku wchodzi cały, robi w środku kółeczko, wystawia pyszczek i zasypia z główką na progu
    domek: {
      stan: "spi", ile: 15, przed: () => przed(DOMEK), get podloga() { return DOMEK.podloga; },
      droga: () => {
        const d = DOMEK.prog - 8.5 * zw.skala;
        return [{ x: DOMEK.x + DOMEK.wejscie[0] * d, y: DOMEK.podloga, z: DOMEK.z + DOMEK.wejscie[1] * d, kat: DOMEK.obrot + Math.PI, kolko: true, postoj: 0.35 }];
      },
      powrot: () => ({ gora: 0, ile: 1.6, schyla: true }),
    },
    kolowrotek: {
      stan: "biega", get ile() { return planBiegu(); }, przed: () => przed(KOLO), get podloga() { return KOLO.bieg.y; },
      droga: () => [{ x: KOLO.bieg.x, y: KOLO.bieg.y, z: KOLO.bieg.z, gora: 6, przezRant: true }],
      powrot: () => ({ gora: 9, przezRant: true }),
    },
    kopiec: {
      stan: "kopiec", ile: 999, przed: () => {
        // staje kawałek od kopca, żeby miał z czego skoczyć: jak najbliżej miejsca, z którego idzie
        const a0 = Math.atan2(p.x - KOPIEC.x, p.z - KOPIEC.z), R = KOPIEC.r + 13 * zw.skala;
        // raz nurkuje, a raz szuka ziarenka: wtedy staje od strony gracza, żeby kopiec go nie zasłaniał
        szukaZiarenka = !samNurek && !!zw.wspina && KOPIEC.rodzaj !== "gniazdko" && Math.random() < (szukaZiarenka ? 0.35 : 0.6);
        samNurek = false; // po wymianie trocin zawsze nurkuje
        if (szukaZiarenka) {
          const ak = Math.atan2(kamera.x - KOPIEC.x, kamera.z - KOPIEC.z), od = ak + Math.max(-1.15, Math.min(1.15, roznica(a0, ak)));
          for (let i = 0; i < 14; i++) {
            const a = od + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.3, x = KOPIEC.x + Math.sin(a) * R, z = KOPIEC.z + Math.cos(a) * R;
            if (Math.abs(roznica(a, ak)) < 1.7 && wolne(x, z, 13 * zw.skala)) return [x, z];
          }
          szukaZiarenka = false;
        }
        for (let i = 0; i < 18; i++) {
          const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.35, x = KOPIEC.x + Math.sin(a) * R, z = KOPIEC.z + Math.cos(a) * R;
          if (wolne(x, z, 11 * zw.skala)) return [x, z];
        }
        return [KOPIEC.x + Math.sin(a0) * KOPIEC.r * 0.95, KOPIEC.z + Math.cos(a0) * KOPIEC.r * 0.95];
      },
      droga: () => [{ x: KOPIEC.x, y: wys(KOPIEC.x, KOPIEC.z) - 6 * zw.skala, z: KOPIEC.z, nurek: true, postoj: 0.55 }],
    },
  };
  // Chomikowanie: z miski bierze ziarenka do policzków i biegiem zanosi je do domku. Te same miejsca, inne zajęcia.
  const wPoliczkach = []; // rodzaje ziarenek, w kolejności brania
  let worek = 0, ileZiaren = 0, probyZapasu = 0; // ziarenka w policzkach, ile ma ich wziąć, ile razy ruszał z nimi do domku
  MIEJSCA.zapas = { ...MIEJSCA.miska, stan: "chomikuje", get ile() {
    ileZiaren = Math.min(2 + Math.floor(Math.random() * 4), opieka.ziarenek()); // od 2 do 5
    if (ileZiaren < 2) ileZiaren = 0; // z jednym nie biega (życzenie autora)
    worek = probyZapasu = wPoliczkach.length = 0;
    ktorySmak = -1;
    return ileZiaren ? ileZiaren * NA_ZIARNO + PO_ZIARNIE : 0;
  } };
  MIEJSCA.spizarnia = { stan: "chowa", get ile() { return worek * NA_WYSYP + 0.7; }, przed: MIEJSCA.domek.przed, 
    // wbiega prosto, bez kółeczka, chwilę stoi tyłem do nas i wysypuje ziarenka, a potem wycofuje się tyłem (życzenie autora)
    droga: () => [{ ...MIEJSCA.domek.droga()[0], prosto: true, postoj: 0.1 }],
    powrot: () => ({ gora: 0, kat: DOMEK.obrot + Math.PI, tylem: true, ile: 1.1, schyla: true }),
    get podloga() { return DOMEK.podloga; } };
  const TUTAJ = { zapas: "miska", miska: "zapas" }; // to samo miejsce, więc nie musi z niego wychodzić
  function przestaw(co) {
    if (skok || !miejsce || miejsce !== MIEJSCA[TUTAJ[co]]) return false;
    miejsce = MIEJSCA[co];
    zacznij(miejsce);
    return true;
  }
  function zanies() {
    probyZapasu++;
    if (miejsce) wyskocz(() => zrob("spizarnia", 1), true);
    else zrob("spizarnia", 1);
  }
  function odloz(ile) {
    ile = Math.min(ile, worek);
    worek -= ile;
    while (ile-- > 0) opieka.schowal(wPoliczkach.shift() ?? null);
  }
  const przeszkoda = (m) => PRZESZKODY.find(([x, z]) => x === m.x && z === m.z);
  function przed(m) { // punkt przed miejscem, od strony wejścia albo środka klatki
    const d = Math.hypot(m.x, m.z), r = m.r + 20 * zw.skala, [kx, kz] = m.wejscie ?? [-m.x / d, -m.z / d];
    // przy przedniej kratce musi zostać miejsce na całe ciało, więc punkt odsuwa się wtedy w bok
    const z = Math.min(GLEB + 1 - 19 * zw.skala, m.z + kz * r), dz = z - m.z;
    return [m.x + Math.sign(kx) * Math.sqrt(r * r - dz * dz), z];
  }

  // środek naczynia; `przod` przesuwa zwierzątko do przodu (w jego jednostkach), bo siedząc ma środek ciężaru z tyłu
  function srodek(m, przod, kat = m.obrot) {
    const [sx, sz] = m.srodek ?? [0, 0], c = Math.cos(m.obrot), s = Math.sin(m.obrot), d = przod * zw.skala;
    return { x: m.x + sx * c + sz * s + Math.sin(kat) * d, y: m.podloga, z: m.z - sx * s + sz * c + Math.cos(kat) * d };
  }

  let numer = etap, umaszczenie = null;
  function ustawEtap(e, g = gatunek) {
    numer = e;
    gatunek = g;
    const stary = zw?.grupa;
    zw?.usun();
    zw = zbudujZwierzatko(GATUNKI[g], e, malowanie(umaszczenie, e));
    zw.grupa.rotation.order = "YXZ";
    if (stary) zw.grupa.rotation.copy(stary.rotation);
    // kopiec rośnie razem ze zwierzątkiem; większy odsuwa się od ścian i przedmiotów
    ustawKopiec(new URLSearchParams(location.search).get("kopiec") ?? GATUNKI[g].kopiec);
    listki = null;
    const q = { x: KOPIEC.x, z: KOPIEC.z };
    trzymajKopiec(q);
    if (miejsce === MIEJSCA.kopiec && !skok) Object.assign(p, q);
    przesunKopiec(q.x, q.z, wysKopca(), rKopca());
    scena.add(zw.grupa);
    poidelko.ustawWysokosc(zw.pyszczek.y + wys(POL - 16, POIDLO.z)); // rurka zawsze na wysokości pyszczka
    if (stan === "pije" || poCelu === "pije") idzPic();
    if (poCelu === "miska") idzJesc();
  }

  // ── Kopiec ──
  const rKopca = () => KOPCE[KOPIEC.rodzaj].r * zw.skala, wysKopca = () => KOPCE[KOPIEC.rodzaj].h * zw.skala;
  let listki = null, zListkami = 0; // jeż wychodzi z kupki z listkami na kolcach i po chwili je gubi
  function ruchListkow(dt) {
    if (stan === "kopiec") zListkami = 14;
    if (!listki) {
      let kosci;
      zw.grupa.traverse((o) => { kosci ??= o.skeleton?.bones; });
      if (!kosci) return;
      listki = listkiNaKolcach();
      kosci[1].add(listki); // staw piersi
    }
    zListkami = Math.max(0, zListkami - dt);
    listki.children.forEach((l, i) => {
      l.userData.s ??= l.scale.x;
      const ile = T.MathUtils.smoothstep(zListkami, i * 2.5, i * 2.5 + 0.4);
      l.visible = ile > 0;
      l.scale.setScalar(l.userData.s * ile || 0.001);
    });
  }
  function trzymajKopiec(q) {
    const r = rKopca() * 0.75;
    for (let i = 0; i < 4; i++) {
      wypchnij(q, r);
      q.x = Math.max(-POL + r, Math.min(POL - r, q.x));
      q.z = Math.max(-GLEB + r, Math.min(GLEB - r, q.z));
    }
  }

  // ── Zmiany zajęć ──
  function nowyStan(s, ile) {
    if (skok && s !== "skacze") return void (skok.potem = () => nowyStan(s, ile)); // skok zawsze kończy się lądowaniem
    stan = s;
    czas = ile;
  }
  function idz(x, z, potem = null) {
    if (skok) return void (skok.potem = () => idz(x, z, potem));
    if (miejsce) return wyskocz(() => idz(x, z, potem));
    cel.set(x, z);
    poCelu = potem;
    trasa = null;
    biegnie = false;
    przerwa = 0;
    doPrzerwy = los(1.2, 3.5);
    najblizej = 1e9;
    nowyStan("idzie", 28);
    if (potem === "zabawka") zaplanujTrase();
  }
  // Planuje drogę do `cel` między rzeczami (js/drogi.js); false, gdy dojść się nie da. Najpierw z zapasem, potem ciaśniej.
  let trasa = null; // kolejne punkty drogi; bez niej idzie prosto i omija rzeczy po kolei
  function zaplanujTrase() {
    for (const r of [12, 10, 8, 6]) if ((trasa = znajdzDroge(p.x, p.z, cel.x, cel.y, r * zw.skala)?.punkty ?? null)) return true;
    return false;
  }
  // Kieruje się na najdalszy punkt trasy, do którego da się dojść prosto. Oddaje odległość do celu, tak jak `omijaj()`.
  function trasaKu() {
    let n = 0;
    for (let i = Math.min(trasa.length - 1, 14); i > 0; i--) if (prosto(p.x, p.z, ...trasa[i], 8 * zw.skala)) { n = i; break; }
    if (n > 1) trasa.splice(0, n - 1);
    else if (trasa.length > 1 && Math.hypot(trasa[0][0] - p.x, trasa[0][1] - p.z) < 5) trasa.shift();
    const [x, z] = trasa[Math.min(1, n)] ?? trasa[0], dl = Math.hypot(x - p.x, z - p.z) || 1;
    D.set((x - p.x) / dl, (z - p.z) / dl);
    return Math.hypot(cel.x - p.x, cel.y - p.z);
  }
  function skocz(droga, nowe, potem) {
    if (bieg?.wozi) return void (bieg.potem = () => skocz(droga, nowe, potem)); // koło najpierw musi go odstawić na dół
    skok = { droga, i: 0, t: -(droga[0].postoj ?? 0.2), z0: p.clone(), nowe, potem }; // t < 0: przysiad przed wybiciem
    nowyStan("skacze", 99);
  }
  const wolne = (x, z, r) => Math.abs(x) < POL - r && Math.abs(z) < GLEB - r && PRZESZKODY.every(([a, b, R]) => Math.hypot(x - a, z - b) > R + r);
  function wyskocz(potem, bezOtrzepywania = false) {
    let [x, z] = miejsce === MIEJSCA.kopiec ? [0, 0] : miejsce.przed();
    if (miejsce === MIEJSCA.kopiec) {
      // na wolne miejsce obok kopca
      const a0 = los(0, 6.28), r = KOPIEC.r + 5;
      for (let i = 0; i < 16; i++) {
        const a = a0 + i * 2.4;
        [x, z] = [KOPIEC.x + Math.sin(a) * r, KOPIEC.z + Math.cos(a) * r];
        if (wolne(x, z, 9 * zw.skala)) break;
      }
      p.y = Math.max(p.y, wys(p.x, p.z) - 14 * zw.skala);
      syp(16, 15);
    }
    const zKopca = miejsce === MIEJSCA.kopiec, zMiski = miejsce === MIEJSCA.miska || miejsce === MIEJSCA.zapas;
    kop = null;
    skocz([{ x, y: wys(x, z), z, gora: 9, ...miejsce.powrot?.() }], null, () => {
      const dalej = potem;
      if (bezOtrzepywania || blisko || zMiski || !zKopca && Math.random() < 0.3) return dalej();
      nowyStan("otrzep", 0.9); // otrzepuje się z trocin i piasku
      poOtrzepaniu = dalej;
    });
  }
  let poOtrzepaniu = null;
  function idzDo(nazwa) {
    const m = MIEJSCA[nazwa];
    if (przestaw(nazwa)) return;
    if (skok?.nowe === m || stan === CZEKA[nazwa]) return;
    if (miejsce === m && !skok) return stan === m.stan ? undefined : zacznij(m); // gdy właśnie wyskakuje, wróci normalną drogą
    idz(...m.przed(), nazwa);
  }
  function zacznij(m) {
    ochota[Object.keys(MIEJSCA).find((k) => MIEJSCA[k] === m)] = 0;
    if (m === MIEJSCA.kopiec) {
      kop = { faza: "jedzie", t: 0, razy: 2 + Math.floor(Math.random() * 3), cel: null, v: 0 };
      gl = wys(p.x, p.z) - p.y;
      vGl = 0;
    }
    if (m === MIEJSCA.zapas && ochota.miska > 0.9 && !syty("miska") && opieka.stan.karma > 0.2) { // głodny najpierw coś przekąsi
      ochota.miska = 0;
      return nowyStan("je", NA_KES);
    }
    nowyStan(m.stan, m.ile);
  }
  const idzPic = () => idz(POIDLO.x + poidelko.wylot - zw.pyszczek.z - 0.3, POIDLO.z, "pije");
  // siada przed miską, pyszczkiem nad brzegiem
  const idzJesc = () => idzDo("miska");
  function losujCel() {
    for (let i = 0; i < 40; i++) {
      const x = los(-1, 1) * (POL - 14), z = los(-1, 1) * (GLEB - 11);
      if (Math.hypot(x - p.x, z - p.z) > 25 && wolne(x, z, 9 + 8 * zw.skala)) return idz(x, z);
    }
    idz(0, 8);
  }
  // ── Własna wola ──
  // Na każdą zabawę ma ochotę 0..1: rośnie z czasem, a po zabawie spada do zera. Sam wybiera to, na co ma największą.
  // Gdy jest zadbany (`zadbany()`), może grzecznie odmówić prośbie i zrobić coś po swojemu (`popros()`).
  const NABIERA = { kopiec: 100, wanienka: 150, kolowrotek: 110, domek: 200, kuweta: 170, miska: 160, poidelko: 160, zapas: 160, spizarnia: 160 }; // po ilu sekundach znów bardzo chce
  const CZESTO = { kopiec: 10, wanienka: 10, kolowrotek: 10, domek: 7, kuweta: 8, miska: 6, poidelko: 5 };
  const ochota = Object.fromEntries(Object.keys(NABIERA).map((k) => [k, los(0.3, 1)]));
  // Po zabawie ma jej na razie dość: sam jej nie powtarza (życzenie autora). W sekundach. Na prośbę powtórzy, patrz `popros()`.
  const DOSC = { kopiec: 70, wanienka: 100, kolowrotek: 70, domek: 100, kuweta: 70, miska: 90, poidelko: 90, zapas: 0, spizarnia: 0 };
  const minelo = Object.fromEntries(Object.keys(DOSC).map((k) => [k, 1e9]));
  const syty = (k) => minelo[k] < DOSC[k];
  const zadbany = () => opieka.stan.karma >= 0.4 && opieka.stan.woda >= 0.4 && !opieka.kuwetaPelna();
  // Czasem podbiega do zabawy pędem (`biegnie`), a czasem idzie zrywami jak zwykle.
  let biegnie = false;
  function zrob(co, szansa = 0.2) {
    if (!co) return losujCel();
    if (co === "poidelko") idzPic(); else idzDo(co);
    if (stan === "idzie" && Math.random() < szansa) { biegnie = true; zw.ugnij(0.8); }
  }
  // To, co było przed chwilą (zabawa albo sprzątanie), pomija.
  function zachcianka(bez) {
    const l = Object.keys(CZESTO).filter((k) => k !== bez && ochota[k] > 0.15 && !syty(k) && !(k === "miska" && opieka.stan.karma <= 0) && !(k === "poidelko" && opieka.stan.woda <= 0) && !(k === "kuweta" && opieka.kuwetaPelna()) && !(k === "wanienka" && opieka.maloPiasku()));
    const wagi = l.map((k) => CZESTO[k] * (0.1 + 1.4 * ochota[k] ** 2));
    let w = Math.random() * wagi.reduce((a, b) => a + b, 0);
    return l[wagi.findIndex((v) => (w -= v) < 0)] ?? l[0] ?? null;
  }
  let prosby = 0, odmowil = null, odmowilOd = 1e9, poNiechce = null, najedzony = 0;
  const ZAJECIA = { kopiec: "kopiec", szuka: "kopiec", kapie: "wanienka", biega: "kolowrotek", spi: "domek", siusia: "kuweta", je: "miska", pije: "poidelko", chomikuje: "zapas", chowa: "spizarnia" };
  // Czym jest zajęty (także w drodze i w skoku), a gdy nic nie robi, null.
  function zajecie() {
    const dokad = skok ? skok.nowe : miejsce;
    if (worek && dokad !== MIEJSCA.zapas) return "spizarnia"; // z pełnymi policzkami nic go nie zawróci
    if (dokad) return Object.keys(MIEJSCA).find((k) => MIEJSCA[k] === dokad);
    if (skok?.droga.at(-1).konczy || (stan === "idzie" && poCelu === "zabawka")) return "zabawka";
    if (stan === "idzie" && poCelu) return poCelu === "pije" ? "poidelko" : poCelu;
    return ZAJECIA[stan] ?? (stan === "niechce" ? "odmawia" : stan === "sztuczka" ? "sztuczka" : null);
  }
  // Prośba gracza: prawie zawsze słucha od razu. Zajęty zapamiętuje ostatnią prośbę (`prosba`), bawi się jeszcze chwilę
  // (`CHWILE`, w sekundach) i idzie, dokąd go proszono. W drodze zmieni cel najwyżej dwa razy, potem najpierw dochodzi,
  // żeby przy ciągłym klikaniu nie kręcił się w miejscu.
  // Oddaje { idzie }, { zaraz }, { woli }, gdy odmówił, albo null, gdy właśnie to robi.
  const CHWILE = { kopiec: 2.5, wanienka: 3, kolowrotek: 3, domek: 1.5, kuweta: 2, miska: 2.5, poidelko: 1.5, zapas: 99, spizarnia: 99 };
  let prosba = null, prosbaOd = 0, zmiany = 0, odKiedy = 0, trwaStan = null;
  function popros(co) {
    const robi = zajecie(), wDrodze = stan === "idzie" && !skok && robi && robi !== "zabawka" && robi !== "spizarnia"; // z pełnymi policzkami najpierw biegnie do domku
    if (robi === co) { prosba = null; return null; }
    zw.ugnij(1); // od razu widać, że usłyszał
    if (robi === "odmawia") {
      if (odmowil === co) return null;
      poNiechce = () => zrob(co, 0.7);
      return { zaraz: co };
    }
    if ((robi && !(wDrodze && zmiany < 2)) || zabawki?.zaprasza) {
      if (!robi && stan !== "podziwia") naZabawke(); // zabawka czeka: najpierw ona
      prosba = co;
      prosbaOd = 0;
      return { zaraz: co };
    }
    prosba = null;
    zmiany = wDrodze ? zmiany + 1 : 0;
    // odmawia rzadko: gdy dopiero co to robił albo ma kaprys, i nigdy dwa razy pod rząd
    if (++prosby > 4 && !wDrodze && zadbany() && !opieka.glodny() && !opieka.spragniony() && odmowilOd > 40 && ((minelo[co] < 25 && co !== "zapas") || Math.random() < 0.05)) {
      odmowil = co;
      odmowilOd = 0;
      const wola = zachcianka(co);
      poNiechce = () => zrob(wola);
      zacznijStan("niechce");
      return { woli: wola };
    }
    poNiechce = null;
    zrob(co, 0.7);
    return { idzie: co };
  }
  // Pilnuje zapamiętanej prośby i czekającej zabawki: zaczęta czynność odKiedy jeszcze chwilę, potem chomik idzie dalej.
  function pilnujProsby(dt, blisko) {
    if (stan !== trwaStan) { trwaStan = stan; odKiedy = 0; }
    odKiedy += dt;
    if (prosba && (prosbaOd += dt) > 45) prosba = null;
    if (blisko || skok || !(prosba || (zabawki?.gotowa && zabawki.wybrana))) return; // zabawka, która pojawiła się sama, może poczekać
    const robi = ZAJECIA[stan];
    if (robi) { if (odKiedy > CHWILE[robi]) czas = 0; }
    else if (prosba && !zabawki?.zaprasza && !zajecie() && !["cieszy", "czapka", "otrzep"].includes(stan)) spelnij();
  }
  function spelnij() {
    const co = prosba;
    prosba = null;
    zmiany = 0;
    if (przestaw(co)) return;
    if (miejsce) wyskocz(() => zrob(co, 0.85), true); // spieszy się, więc już się nie otrzepuje
    else zrob(co, 0.85);
  }
  // ── Zabawki na chwilę ──
  // Wszystko w jednostkach zwierzątka wzdłuż zabawki; `s` to strona, w którą idzie.
  let tunelBylo = 0, okrazal = false; // okrazal: próbował już dojść z drugiej strony
  function naZabawke(zDrugiej) {
    if (!zabawki?.zaprasza) return false;
    const { wloty } = zabawki.miejsce, wlot = (s) => zabawki.punkt(s * (zabawki.Z.pol + WLOT)), daleko = (s) => (wloty[+(s > 0)] ? 0 : 1e6) + Math.hypot(wlot(s)[0] - p.x, wlot(s)[1] - p.z);
    let od = daleko(-1) < daleko(1) ? -1 : 1;
    if (zDrugiej && wloty.every(Boolean)) od = -zabawki.stan.strona;
    okrazal = !!zDrugiej;
    szukal = 0;
    zabawki.stan.strona = od; // równoważnia opuszcza deskę po tej stronie
    idz(...wlot(od), "zabawka");
    if (stan === "idzie") { doPrzerwy = 9; zryw = 1.25; } // pędzi prosto do zabawki
    return true;
  }
  // Coś zagrodziło drogę: szuka jej od nowa, potem próbuje z drugiej strony. Gdy dojść się nie da, zabawka znika.
  // Nigdy nie przeskakuje przeszkód (uwaga autora: wyglądało to nienaturalnie).
  let szukal = 0;
  function innaDroga() {
    if (!zabawki.zaprasza) { poCelu = null; czas = 0; return; }
    najblizej = 1e9;
    if (++szukal < 3 && zaplanujTrase()) return;
    if (!okrazal) { szukal = 0; return naZabawke(true); }
    zabawki.znikaj();
    losujCel();
  }
  // strona, w którą pójdzie, i droga po ziemi do punktu u
  function naStart() {
    const m = zabawki.miejsce, { pol } = zabawki.Z, blizej = (u) => Math.hypot(...minus(zabawki.punkt(u), p));
    const s = blizej(-pol) < blizej(pol) ? 1 : -1, v = zw.predkosc * 0.5;
    const dojdz = (u) => { const [x, z] = zabawki.punkt(u * s), ile = Math.hypot(x - p.x, z - p.z) / v; return { x, y: wys(x, z), z, ile: Math.max(0.15, ile), postoj: 0, plynnie: true }; };
    return { m, s, k: zw.skala, pol, dojdz, daleki: m.wloty[+(s > 0)] };
  }
  // Pochyla ciałko tak, jak zabawka: kat > 0 to wyższy koniec +u.
  function pochyl(kat) {
    const m = zabawki.miejsce, r = zw.grupa.rotation, sn = Math.sin(r.y), cs = Math.cos(r.y);
    r.x = -kat * (sn * m.ox + cs * m.oz);
    r.z = kat * (cs * m.ox - sn * m.oz);
  }
  // Spacer po mostku albo desce według listy kroków:
  // { do: u } idzie (`tylem`: cofa się), { stoi: s, poza } zatrzymuje się, { zawroc } odwraca się na ziemi.
  function spacer(kroki, s0) {
    const m = zabawki.miejsce, k = zw.skala, S = zabawki.stan;
    let i = 0, t0 = 0, s = s0, u = null, v = 0, y = null, nach = 0;
    const h = (x) => { const [a, b] = zabawki.punkt(x); return Math.max(wys(a, b), zabawki.wierzch(x) ?? -99); };
    return (dt, ku, doKamery) => {
      u ??= ((p.x - m.x) * m.ox + (p.z - m.z) * m.oz) / k;
      const K = kroki[i], r = zw.grupa.rotation, nowy = t0 === 0, wzdluz = Math.atan2(m.ox * s, m.oz * s);
      t0 += dt;
      S.balans = !!K.balans;
      let dalej = false, ku_v = 0, podskok = 0;
      if (K.do !== undefined) {
        const cel = K.do * s0, d = cel - u, kier = Math.sign(d) || 1;
        if (!K.tylem) s = kier;
        const krzywo = obroc(Math.atan2(m.ox * s, m.oz * s), dt, 8);
        ku_v = krzywo > 0.7 ? 0 : (zw.predkosc / k) * (K.v ?? 0.42) * Math.min(1, 0.3 + Math.abs(d) / 5);
        v += (ku_v - v) * Math.min(1, dt * 8);
        const krok = Math.min(Math.abs(d), v * dt);
        u += krok * kier;
        faza += zw.krokZaDroge(krok * k) * (K.tylem ? -1 : 1);
        ku.krok = Math.min(1, v / 14);
        dalej = Math.abs(cel - u) < 0.05;
      } else if (K.zawroc) {
        v = 0;
        if (nowy) s = -s;
        ku.krok = 0.55;
        faza += dt * 9;
        dalej = obroc(Math.atan2(m.ox * s, m.oz * s), dt, 5) < 0.15;
      } else {
        v = 0;
        obroc(K.kamera ? doKamery : wzdluz, dt, 4.5);
        Object.assign(ku, K.poza);
        if (K.macha) ku.macha = +(Math.sin(t0 * 11) > -0.2);
        if (K.rozglada) ku.skret = Math.sin(t0 * 2.6) * 0.6;
        if (K.chwieje) { ku.wygiecie = Math.sin(t0 * 5.2) * 0.22; ku.skret = Math.sin(t0 * 3.1) * 0.3; }
        if (K.podskakuje) { // odbija się od mostka jak od trampoliny
          const T0 = 0.62, q = (t0 % T0) / T0;
          podskok = 4 * q * (1 - q) * 4.6 * k;
          if (Math.floor(t0 / T0) !== Math.floor((t0 - dt) / T0)) { S.vug += 2.1; zw.ugnij(0.7); }
          ku.lot = (1 - 2 * q) * 0.35;
        }
        dalej = t0 > K.stoi;
      }
      const { pol } = zabawki.Z;
      S.ciezar = Math.abs(u) < pol + 1 ? u : null;
      if (Math.abs(u) > pol) S.strona = Math.sign(u);
      zabawki.licz(dt);
      const a = h(u + 7), b = h(u - 7), ySrodek = h(u) * 0.62 + (a + b) * 0.19;
      y = y === null ? ySrodek : y + (ySrodek - y) * Math.min(1, dt * 26);
      nach += (Math.atan2(a - b, 14 * k) - nach) * Math.min(1, dt * 20);
      const [x, z] = zabawki.punkt(u);
      p.set(x, y + podskok, z);
      pochyl(nach);
      if (dalej) { i++; t0 = 0; }
      return i >= kroki.length;
    };
  }
  // Każda zabawka ma swoją trasę: listę kroków skoku (`skocz`), a w nich `jazda(dt, ku, doKamery)`, która oddaje true, gdy skończy.
  const TRASY = {
    tunel: () => trasaTunelu(),
    // Na szczycie rozgląda się i podskakuje, a mostek sprężynuje pod nim.
    mostek() {
      const { s, pol, dojdz, daleki, m } = naStart(), K = pol + 15, u = -K;
      const szczyt = [{ stoi: 1.3, rozglada: true, poza: { czujny: 1 } }, { stoi: 1.86, podskakuje: true, poza: { radosc: 1 } }, { stoi: 1.7, kamera: true, macha: true, poza: { siad: 1, radosc: 1 } }];
      const kroki = [{ do: 0 }, ...szczyt];
      if (daleki) {
        kroki.push({ do: K });
        if (m.zakrety[+(s > 0)] && m.wloty[+(s < 0)] && Math.random() < 0.5) kroki.push({ zawroc: true }, { do: 0, v: 0.55 }, { stoi: 1.24, podskakuje: true, poza: { radosc: 1 } }, { do: -K, v: 0.6 });
      } else kroki.push({ do: -K });
      return [dojdz(u), { jazda: spacer(kroki, s) }];
    },
    // Wchodzi pod górkę, za środkiem deska przeważa i chomik zastyga zaskoczony. Potem łapie równowagę na środku i schodzi.
    rownowaznia() {
      const { s, pol, dojdz, daleki } = naStart(), K = pol + 15;
      return [dojdz(-K), { jazda: spacer([
        { do: 5.5, v: 0.36 }, { stoi: 1.25, poza: { czujny: 1, kuli: 0.5 } }, { do: 0, v: 0.2, tylem: true },
        { stoi: 3.4, balans: true, chwieje: true, poza: { kuli: 0.4 } }, { stoi: 2, balans: true, kamera: true, macha: true, poza: { siad: 1, radosc: 1 } },
        { do: daleki ? K : -K, v: 0.4 },
      ], s) }];
    },
    // Wskakuje na poduszkę, buja się coraz wyżej, a gdy huśtawka zwolni, zeskakuje.
    hustawka() {
      const { m, s, k, dojdz, daleki } = naStart(), S = zabawki.stan, siada = { x: m.x, y: m.y + (HUSTAWKA.os - HUSTAWKA.sznur) * k, z: m.z };
      const przod = m.oz < 0 ? -1 : 1, kat = Math.atan2(m.ox * przod, m.oz * przod); // siada buzią do dziecka
      let t0 = 0;
      const BUJA = los(9, 11.5);
      const [x, z] = zabawki.punkt((daleki ? 1 : -1) * s * 33);
      return [dojdz(-27), { ...siada, kat, gora: 5 * k, postoj: 0.4, plynnie: true }, {
        jazda: (dt, ku, doKamery) => {
          if (!t0) { S.vkat += s * 0.55; zw.ugnij(0.6); }
          t0 += dt;
          S.rozbuja = t0 < BUJA;
          S.hamuje = !S.rozbuja;
          zabawki.licz(dt);
          obroc(kat, dt, 6);
          const l = HUSTAWKA.sznur * k, u = Math.sin(S.kat) * l;
          p.set(m.x + m.ox * u, m.y + HUSTAWKA.os * k - Math.cos(S.kat) * l, m.z + m.oz * u);
          pochyl(S.kat);
          const pedzi = S.vkat * przod;
          ku.siad = 1;
          ku.radosc = +(t0 > 2 && t0 < BUJA);
          ku.macha = +(t0 > 5 && t0 < BUJA - 1 && S.kat * przod > 0.2); // na samej górze puszcza łapki
          ku.wygiecie = Math.sin(t0 * 1.3) * 0.06;
          ku.ped = Math.max(-0.6, Math.min(0.6, pedzi * 0.5));
          ku.skret = S.hamuje || t0 < 1.5 ? 0.3 * Math.sin(t0 * 2) : 0;
          return S.hamuje && Math.hypot(S.kat, S.vkat / 2.35) < 0.06;
        },
      }, { x, y: wys(x, z), z, gora: 5 * k, postoj: 0.35 }];
    },
  };
  // Plan wdrapywania się na piłkę, w jednostkach zwierzątka: odległość od jej środka (minus = przed nią) i wysokość.
  // `cialko`: [chwila, biodra d, biodra h, pochylenie, wygięcie], a łapki mają oparcia [od, do, d, h, kąt stopy] jak w `zaplanuj()`.
  function planWejscia(m, kat) {
    const { biodra: [H, hz], przod, tyl, doBarku: B } = zw.wspina, k = zw.skala, RP = PILKA.r, od = -Math.hypot(m.x - p.x, m.z - p.z) / k;
    const naPilce = (stopnie) => { const a = (stopnie * Math.PI) / 180; return [-Math.cos(a) * (RP + 0.5), RP + Math.sin(a) * (RP + 0.5), a - Math.PI / 2]; };
    const cialko = (t, stopnie, kt, ro = RP + 6.4) => { const a = (stopnie * Math.PI) / 180; return [t, -Math.cos(a) * ro - B * Math.cos(kt), Math.max(H, RP + Math.sin(a) * ro - B * Math.sin(kt)), kt, 0.12]; };
    const start = [0, od + hz, H, 0, 0], T1 = cialko(0.5, 18, 0.72), ziemiaT = cialko(1.35, 34, 1.08)[1] + 3.5; // stopy przed biodrami, od strony brzuszka: za nimi nóżka wywijałaby się na lewą stronę
    const lapaP = (o, x) => [[0, 0.12 + o, od + przod[2], przod[1], 0], [0.42 + o, 0.72 + o, ...naPilce(44 + x)], [0.95 + o, 1.95 + o, ...naPilce(66 + x)], [2.15 + o, 2.6 + o, ...naPilce(84 + x)], [2.82 + o, 9, ...naPilce(102 + x)]];
    return { kat, k, hz, H, kx: Math.sin(kat), kz: Math.cos(kat), ile: 4.15, katKonca: 1.3, rozstaw: [przod[0], tyl[0]],
      cialo: [start, T1, cialko(1, 28, 1.05), cialko(1.35, 34, 1.08), cialko(1.6, 27, 1.05), cialko(1.9, 36, 1.08), cialko(2.1, 29, 1.05), cialko(2.45, 50, 0.95), cialko(2.85, 68, 0.72), cialko(3.15, 77, 0.55), cialko(3.4, 72, 0.68), cialko(3.65, 78, 0.55), cialko(3.85, 70, 0.8, RP + 7), cialko(4.15, 52, 1.3, RP + 9)],
      przod: [lapaP(0, 0), lapaP(0.16, 5)],
      tyl: [
        [[0, 0.15, od + tyl[2], tyl[1], 0], [0.4, 1.15, ziemiaT, tyl[1], 0], [1.32, 1.4, ...naPilce(-4)], [1.58, 1.98, ziemiaT + 0.6, tyl[1], 0], [2.2, 2.75, ...naPilce(12)], [2.95, 9, ...naPilce(34)]],
        [[0, 0.3, od + tyl[2], tyl[1], 0], [0.55, 1.65, ziemiaT + 0.3, tyl[1], 0], [1.82, 1.9, ...naPilce(0)], [2.08, 2.4, ziemiaT + 1, tyl[1], 0], [2.62, 2.95, ...naPilce(16)], [3.12, 3.8, ...naPilce(30)], [4, 9, -10.5, 4.5, -0.6]],
      ] };
  }
  const pusta = { x: 0, y: 0, z: 0, kat: 0, ile: 0 }, puste = { przod: [pusta, pusta], tyl: [pusta, pusta] };
  let naprowadz = null; // poprawka położenia ciałka, liczona z gotowej pozy: dostaje jego środek, oddaje przesunięcie
  function wdrapuj(W, t, m) {
    const { k } = W, r = zw.grupa.rotation, y0 = zabawki.miejsce.y, [, x, y, kat, zgiecie] = krzywa(W.cialo, t);
    p.set(m.x + W.kx * x * k - Math.sin(r.y) * W.hz * k, y0 + (y - W.H) * k, m.z + W.kz * x * k - Math.cos(r.y) * W.hz * k);
    const cr = Math.cos(r.y), sr = Math.sin(r.y), jest = T.MathUtils.smoothstep(t, 0, 0.12);
    const lapa = (L, st, rozstaw, tylna) => {
      const [d, h, katS] = gdzieLapa(L, t, tylna), sz = st * rozstaw * (h > 3 ? 0.8 : 1) * k, X = m.x + W.kx * d * k + W.kz * sz - p.x, Z = m.z + W.kz * d * k - W.kx * sz - p.z;
      return { x: (X * cr - Z * sr) / k, y: h + (y0 - p.y) / k, z: (X * sr + Z * cr) / k, kat: katS, ile: jest };
    };
    wspin = { kat, zgiecie, przod: W.przod.map((L, i) => lapa(L, i ? 1 : -1, W.rozstaw[0])), tyl: W.tyl.map((L, i) => lapa(L, i ? 1 : -1, W.rozstaw[1], true)) };
  }
  // Piłeczka: goni ją po całej klatce i popycha noskiem, czasem celuje i rzuca się na nią, a czasem próbuje na nią wejść:
  // w połowie traci równowagę, ląduje na pleckach i nieporadnie wstaje. Przy pierwszej zabawie próbuje zawsze.
  let wejsc = 0;
  TRASY.pilka = () => {
    const k = zw.skala, m = zabawki.miejsce, S = zabawki.stan, r = zw.grupa.rotation, R = PILKA.r * k, { smoothstep } = T.MathUtils;
    const PCHNIEC = 4 + Math.floor(Math.random() * 3), zWejsciem = !wejsc || Math.random() < 0.75;
    let co = "goni", t0 = 0, calosc = 0, pchniec = 0, v = 0, bezPilki = 0, wejscie = null, przewraca = null, wstal = 0, nast = 0;
    const przejdz = (n) => { co = n; t0 = 0; };
    const ziemia = () => { p.y = wys(p.x, p.z); };
    return [{ jazda: (dt, ku, doKamery) => {
      t0 += dt;
      calosc += dt;
      bezPilki += dt;
      zabawki.licz(dt);
      const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz), styk = R + 15.5 * k, vPilki = Math.hypot(S.vx, S.vz);
      if (co === "goni") {
        const doWejscia = zWejsciem && pchniec >= PCHNIEC - 1;
        omijaj(p.x, p.z, m.x, m.z, 10 * k);
        const skret = obroc(Math.atan2(D.x, D.y), dt, 9), chce = zw.predkosc * (doWejscia ? 1.9 : 1.75) * Math.max(0.15, Math.cos(Math.min(1.5, skret)));
        v += (chce - v) * Math.min(1, dt * 7);
        const krok = Math.max(0, Math.min(v * dt, d - styk * 0.9));
        p.x += Math.sin(r.y) * krok;
        p.z += Math.cos(r.y) * krok;
        odsunCialo();
        ziemia();
        ku.galop = zw.wspina ? 1 : 0;
        faza += zw.krokZaDroge(krok, poza.galop, poza.krok);
        ku.krok = Math.min(1, krok / Math.max(dt, 0.001) / (zw.predkosc * 0.6));
        const patrzy = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - r.y), Math.cos(Math.atan2(dx, dz) - r.y)));
        if (calosc > 26) przejdz("cieszy");
        else if (d < styk * 1.12 && patrzy < 0.6 && bezPilki > 0.35) {
          bezPilki = 0;
          // za nim musi być miejsce, żeby miał gdzie upaść
          const wolneZa = (ile) => zabawki.wolneDlaPilki(m.x - (dx / d) * ile * k, m.z - (dz / d) * ile * k, 9 * k);
          if (doWejscia && zw.wspina && vPilki < 30 && S.hop === 0 && wolneZa(26) && wolneZa(36) && (wolneZa(-20) || pchniec > PCHNIEC + 1)) {
            S.vx = S.vz = 0;
            wejscie = planWejscia(m, Math.atan2(dx, dz));
            przejdz("wchodzi");
          } else if (pchniec >= PCHNIEC + 7 || (!zWejsciem && pchniec >= PCHNIEC)) przejdz("cieszy");
          else {
            pchniec++;
            zabawki.kopnij(Math.atan2(dx, dz), los(62, 86) * (0.55 + 0.45 * k), los(8, 26));
            zw.ugnij(0.35);
            nast = Math.random();
            przejdz(nast < 0.4 ? "celuje" : "odprowadza");
          }
        } else if (bezPilki > 5) { bezPilki = 0; zabawki.kopnij(Math.atan2(-m.x, -m.z), 45, 26); } // utknęła w kącie: sama wyskakuje na środek
      } else if (co === "odprowadza" || co === "celuje") { // patrzy, jak się toczy; celując przysiada i kręci kuperkiem
        v = 0;
        obroc(Math.atan2(dx, dz), dt, 7);
        ziemia();
        if (co === "celuje") {
          ku.kuli = +(t0 > 0.25);
          r.z = Math.sin(t0 * 26) * 0.07 * smoothstep(t0, 0.3, 0.5);
        } else ku.czujny = 1;
        if (t0 > (co === "celuje" ? 1.15 : 0.3)) { if (co === "celuje") { v = zw.predkosc * 1.6; zw.ugnij(0.5); } r.z = 0; bezPilki = 0.3; przejdz("goni"); }
      } else if (co === "wchodzi") { // wdrapuje się na piłkę: przednie łapki na wierzch, a tylne szukają oparcia i się ześlizgują
        const w = Math.min(1, t0 / wejscie.ile), dyszy = smoothstep(t0, 1, 1.3) * (1 - smoothstep(t0, 2.5, 2.8)), chwieje = smoothstep(t0, 3, 3.25);
        obroc(wejscie.kat, dt, 14);
        // piłka kołysze się pod nim, a na koniec zaczyna uciekać spod łapek
        const pcha = Math.sin(t0 * 7) * 3.5 * k * Math.max(dyszy, chwieje * 0.6) + 16 * k * smoothstep(t0, 3.75, wejscie.ile);
        S.vx = wejscie.kx * pcha;
        S.vz = wejscie.kz * pcha;
        wdrapuj(wejscie, t0, m);
        ku.wygiecie = Math.sin(t0 * 12) * 0.13 * dyszy + Math.sin(t0 * 8) * 0.12 * chwieje;
        r.z = Math.sin(t0 * 8 + 0.6) * 0.07 * chwieje;
        ku.skret = Math.sin(t0 * 8) * 0.25 * chwieje;
        if (w === 1) { // traci równowagę
          przewraca = { od: zw.srodek(new T.Vector3()), kat: wejscie.katKonca, x: m.x - wejscie.kx * 29 * k, z: m.z - wejscie.kz * 29 * k, strona: Math.random() < 0.5 ? 1 : -1, klapnal: false };
          zabawki.kopnij(wejscie.kat, 34, 16);
          przejdz("leci");
        }
      } else if (co === "leci" || co === "lezy") { // bęc na plecki; macha łapkami, buja się, żeby się przekręcić, i udaje się za trzecim razem
        const P = przewraca, LOT = 0.5, l = co === "leci" ? Math.min(1, t0 / LOT) : 1;
        r.y = wejscie.kat;
        r.z *= 1 - Math.min(1, dt * 12);
        p.set(P.x, 0, P.z);
        ziemia();
        const plasko = Math.PI - 0.3 * (co === "leci" ? 1 : 1 - smoothstep(t0, 2.75, 3.3)); // leży całymi pleckami, kuperek nie wisi w powietrzu
        poza.fikol = ku.fikol = -plasko * (co === "leci" ? l * (0.55 + 0.45 * l) : 1);
        ku.macha = co === "leci" ? 0.45 : t0 < 0.55 ? 0.45 : 1 - smoothstep(t0, 3, 3.25); // najpierw leży zdziwiony z otwartymi oczami
        poza.kulka = ku.kulka = 0.3 * l * (co === "lezy" ? 1 - smoothstep(t0, 2.9, 3.3) : 1);
        if (co === "leci") {
          const katL = P.kat * (1 - smoothstep(l, 0, 0.8));
          wspin = { kat: katL, zgiecie: 0, ...puste };
          const C = P.od, w = 1 - l, wy = 1 - l * l;
          naprowadz = (sr) => sr.set((C.x - sr.x) * w, (C.y - sr.y) * wy + Math.sin(l * Math.PI) * 2.5 * k, (C.z - sr.z) * w);
          if (l === 1) {
            zw.ugnij(1.2);
            for (let i = 0; i < 26; i++) drobinki.sypnij(p.x + los(-6, 6) * k, p.y + 1, p.z + los(-6, 6) * k, { sila: 12 });
            przejdz("lezy");
          }
        } else {
          const buja = (od, ile, moc) => { const x = (t0 - od) / ile; return x > 0 && x < 1 ? Math.sin(x * Math.PI) * moc : 0; };
          const wstaje = smoothstep(t0, 2.75, 3.3);
          poza.przechyl = ku.przechyl = P.strona * (buja(0.75, 0.65, 0.55) - buja(1.35, 0.55, 0.45) + buja(1.85, 0.6, 1.05) - buja(2.4, 0.4, 0.5) + Math.PI * wstaje);
          if (Math.random() < dt * 14 && t0 > 0.6) drobinki.sypnij(p.x + los(-8, 8) * k, p.y + 1, p.z + los(-8, 8) * k, { sila: 7 });
          if (t0 > 3.3) { // stoi już na łapkach, zwrócony w drugą stronę: ta sama poza zapisana zwyczajnie
            const przed = zw.srodek(new T.Vector3());
            r.y = katPrzed = wejscie.kat + Math.PI;
            poza.fikol = ku.fikol = poza.przechyl = ku.przechyl = poza.kulka = ku.kulka = 0;
            naprowadz = (sr) => { sr.subVectors(przed, sr); wstal = sr.y; return sr; };
            zw.ugnij(0.5);
            wejsc++;
            przejdz("otrzepuje");
          }
        }
      } else if (co === "otrzepuje") { // otrzepuje się i ogląda za piłką
        ziemia();
        wstal *= Math.max(0, 1 - dt * 12);
        p.y += wstal;
        ku.otrzep = +(t0 > 0.25 && t0 < 1.15);
        if (ku.otrzep && Math.random() < dt * 40) drobinki.sypnij(p.x + los(-2, 2), p.y + 9 * k, p.z + los(-2, 2), { sila: 8 });
        if (t0 > 1.2) { obroc(Math.atan2(dx, dz), dt, 5); ku.czujny = 1; }
        if (t0 > 2.3) przejdz(Math.random() < 0.5 ? "kreci" : "cieszy");
      } else if (co === "kreci") { // siedzi zdziwiony i kręci mu się w główce
        ziemia();
        obroc(doKamery, dt, 2.5);
        ku.siad = 1;
        ku.zawrot = 1 - smoothstep(t0, 1.5, 1.9);
        ku.wygiecie = Math.sin(t0 * 6) * 0.2 * ku.zawrot;
        if (t0 > 1.9) przejdz("cieszy");
      } else {
        ziemia();
        obroc(doKamery, dt, 5);
        ku.siad = ku.radosc = 1;
        ku.macha = +(t0 > 0.4 && Math.sin(t0 * 11) > -0.2);
        return t0 > 1.8;
      }
      return false;
    } }];
  };
  // Zjeżdżalnia: po schodkach na górę, macha, zjeżdża na czterech łapkach pyszczkiem naprzód i wpada nim w kopiec, który się rozsypuje.
  // Wierci kuperkiem, siada z trocinami na główce, otrzepuje się i schodzi na bok.
  TRASY.zjezdzalnia = () => {
    const { s, k, pol, dojdz, m } = naStart(), S = zabawki.stan, r = zw.grupa.rotation, WBITY = ZJAZD.kopiec - 13, KAT = 0.95;
    let co = "celuje", t0 = 0, u = -7, v = 0, start = null;
    const przejdz = (n) => { co = n; t0 = 0; }, wierzch = (x) => (x > pol ? zabawki.wierzch(pol) : zabawki.wierzch(x));
    const pryska = (ile, opcje) => { for (let i = 0; i < ile; i++) drobinki.sypnij(KOPIEC.x + los(-9, 9) * k, wys(KOPIEC.x, KOPIEC.z) * los(0.5, 1) + 1, KOPIEC.z + los(-9, 9) * k, opcje); };
    const zjazd = (dt, ku, doKamery) => {
      t0 += dt;
      zabawki.licz(dt);
      const wzdluz = Math.atan2(m.ox, m.oz);
      if (co === "celuje" || co === "jedzie") {
        if (co === "celuje") { // przysiada na brzegu, kręci kuperkiem i zagląda w dół
          u += (1 - u) * Math.min(1, dt * 2.2);
          ku.krok = t0 < 0.7 ? 0.5 : 0;
          faza += t0 < 0.7 ? dt * 8 : 0;
          ku.kuli = +(t0 > 0.6);
          if (t0 > 1.35) { przejdz("jedzie"); v = 14; zw.ugnij(0.5); }
        } else {
          const spad = Math.max(0, wierzch(u - 1) - wierzch(u + 1)) / (2 * k);
          v = Math.max(20, v + (120 * spad - 0.35 * v) * dt);
          u = Math.min(WBITY, u + v * dt);
          ku.ciag = 0.45; // łapki szeroko, ciałko wyciągnięte
          ku.kuli = 0.45;
          ku.radosc = 1;
        }
        obroc(wzdluz, dt, 10);
        const [x, z] = zabawki.punkt(u), a = wierzch(u + 7), b = wierzch(u - 7), w = T.MathUtils.smoothstep(u, 25, WBITY);
        const poRynnie = Math.max(wierzch(u) * 0.5 + (a + b) * 0.25, 0), nach = Math.atan2(a - b, 14 * k);
        p.set(x, poRynnie + (m.y + 2 * k - poRynnie) * w, z);
        pochyl(nach + (-KAT - nach) * w);
        if (co === "celuje" && t0 > 0.6) r.z = Math.sin(t0 * 26) * 0.05;
        if (u === WBITY) {
          S.rozsyp = 1;
          zw.ugnij(1);
          pryska(80, { sila: 23, duze: 1.25 });
          przejdz("wbity");
        }
      } else if (co === "wbity") { // pyszczek w trocinach, kuperek w górze
        const szarp = Math.sin(t0 * 19) * Math.min(1, t0 * 5) * (1 - 0.6 * T.MathUtils.smoothstep(t0, 0.9, 1.5));
        pochyl(-KAT + Math.sin(t0 * 9.5) * 0.05);
        r.y = wzdluz + szarp * 0.13;
        r.z += szarp * 0.16;
        ku.macha = 0.6;
        if (Math.random() < dt * 26) pryska(1, { sila: 12 });
        if (t0 > 1.5) { start = p.clone(); przejdz("siada"); pryska(16, { sila: 11 }); }
      } else {
        const w = T.MathUtils.smoothstep(t0, 0, 0.45);
        pochyl(-KAT * (1 - w));
        const [x, z] = zabawki.punkt(WBITY + 7);
        p.set(start.x + (x - start.x) * w, start.y + (wys(x, z) - start.y) * w, start.z + (z - start.z) * w);
        if (t0 > 0.2) obroc(doKamery, dt, 6);
        if (co === "siada") {
          ku.siad = ku.czapka = 1;
          ku.radosc = +(t0 > 0.7);
          ku.macha = +(t0 > 1 && Math.sin(t0 * 11) > -0.2);
          if (t0 > 3) co = "otrzepuje";
        } else {
          ku.otrzep = 1;
          if (Math.random() < dt * 40) drobinki.sypnij(p.x + los(-2, 2), p.y + 12 * k, p.z + los(-2, 2), { sila: 8 });
          return t0 > 3.9;
        }
      }
      return false;
    };
    // schodzi z kopca na wolne miejsce, najchętniej od strony dziecka
    const R = 31 * k + 6;
    let bok = null;
    for (let i = 0; i < 16 && !bok; i++) {
      const a = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.4, x = KOPIEC.x + Math.sin(a) * R, z = KOPIEC.z + Math.cos(a) * R;
      if (wolne(x, z, 10 * k)) bok = [x, z];
    }
    bok ??= [KOPIEC.x, KOPIEC.z + R * 0.5];
    return [dojdz(-pol - 15), { jazda: spacer([{ do: -7, v: 0.36 }, { stoi: 1.9, kamera: true, macha: true, poza: { siad: 1, radosc: 1 } }, { do: -6.5, v: 0.2 }], s) }, { jazda: zjazd }, { x: bok[0], y: wys(...bok), z: bok[1], gora: 6 * k, postoj: 0.15 }];
  };
  function zacznijZabawke() {
    const l = TRASY[zabawki.miejsce.rodzaj]();
    l.at(-1).konczy = true;
    zabawki.zajmij();
    skocz(l, null, () => zacznijStan("podziwia"));
  }
  // Wchodzi z jednej strony, wystawia główkę przez dziuplę, a potem idzie dalej albo wychodzi górą i zeskakuje.
  function trasaTunelu() {
    const m = zabawki.miejsce, k = zw.skala, v = zw.predkosc * 0.5, dach = m.y + (TUNEL.rw - TUNEL.spod + 0.4 + TUNEL.rz) * k, RANT = TUNEL.dziupla[0] + 0.4, POD = RANT - 16;
    const s0 = Math.hypot(...minus(zabawki.punkt(-TUNEL.pol), p)) < Math.hypot(...minus(zabawki.punkt(TUNEL.pol), p)) ? 1 : -1, l = [];
    let s = s0, u0 = -(TUNEL.pol + 16);
    const kat = () => Math.atan2(m.ox * s, m.oz * s);
    const naZiemi = (u, b = 0) => { const [x, z] = zabawki.punkt(u * s, b); return { x, y: wys(x, z), z }; };
    const idzDalej = (u, inne) => { l.push({ ...naZiemi(u), kat: kat(), ile: Math.max(0.1, (Math.abs(u - u0) * k) / v), postoj: 0, plynnie: true, ciasno: true, ...inne }); u0 = u; };
    // brzeg dziupli, za który się łapie
    const dziupla = (inne) => { const dl = (inne.do - POD) * k; return { przezRant: true, postoj: 0, plynnie: true, kat: kat(), rant: { d: (RANT - POD) * k, y: dach + 0.7 * k, dl, kx: m.ox * s, kz: m.oz * s, sciana: () => 0 }, ...inne }; };
    function przejdz() {
      idzDalej(POD);
      l.push(dziupla({ ...naZiemi(POD), do: RANT + 9, ile: 4.4, zerka: true }));
      idzDalej(TUNEL.pol + 17);
    }
    function gora() {
      idzDalej(POD);
      const b = m.zeskoki[+(s > 0)] ? 1 : -1, [x, z] = zabawki.punkt((RANT + 9) * s);
      l.push(dziupla({ x, y: dach, z, do: RANT + 9, ile: 6.6, wychodzi: true }));
      l.push({ x, y: dach, z, siad: 1, stoi: true, cieszy: true, kat: "kamera", ile: 1.7, postoj: 0, plynnie: true });
      const [a, c] = zabawki.punkt(19 * s * b, 29);
      l.push({ x: a, y: wys(a, c), z: c, gora: 5 * k, postoj: 0.35 });
    }
    const wlot = naZiemi(u0), brak = Math.hypot(wlot.x - p.x, wlot.z - p.z);
    if (brak > 1) l.push({ ...wlot, ile: Math.max(0.15, brak / v), postoj: 0, plynnie: true });
    const zawroci = m.zakrety[+(s > 0)], jakaTrasa = tunelBylo++ === 0 ? 0 : Math.random(), zeskoczy = m.zeskoki[+(s > 0)] || m.zeskoki[+(s < 0)];
    if (zawroci && jakaTrasa < 0.65) {
      przejdz();
      s = -s;
      u0 = -u0;
      l.push({ ...naZiemi(u0), kat: kat(), stoi: true, ile: 0.95, postoj: 0.25, plynnie: true, zawraca: true });
      if (jakaTrasa < 0.5 && zeskoczy) gora();
      else przejdz();
    } else if (zeskoczy && (jakaTrasa < 0.9 || !m.wloty[+(s > 0)])) gora();
    else przejdz();
    return l;
  }
  const minus = ([x, z], q) => [x - q.x, z - q.z];
  // chwila wspinania 0..1 na postęp planu: przy zerkaniu tylko wystaje i chowa się z powrotem
  const WYSTAJE = 0.315;
  function wDziupli(c, u, W) {
    const w = c.zerka ? WYSTAJE * smoothstep(u, 0, 0.24) * (1 - smoothstep(u, 0.8, 1)) : WYSTAJE * smoothstep(u, 0, 0.19) + (1 - WYSTAJE) * T.MathUtils.lerp(smoothstep(u, 0.42, 1), Math.max(0, (u - 0.42) / 0.58), 0.7);
    return (W.tw + w * W.tc) / W.ile;
  }

  function cosNowego() {
    bylyPoDrodze = false;
    if (naZabawke()) return;
    if (prosba) return spelnij();
    if (!miejsce && odSztuczki > CO_SZTUCZKE && Math.random() < 0.65 && opieka.stan.zmeczenie < 0.85 && pokazSztuczke()) return;
    const l = Math.random();
    if (miejsce) losujCel(); // najpierw wyskakuje
    else if (stan !== "idzie" && l < 0.26) losujCel();
    else if (l < 0.82) zrob(zachcianka());
    else if (l < 0.87) nowyStan("myje", los(3.5, 8));
    else if (l < 0.89) zacznijStan("ziewa");
    else if (l < 0.94) nowyStan("siedzi", los(2, 5));
    else nowyStan("wacha", los(1.5, 3));
  }

  // ── Ruch ──
  const obroc = (ku, dt, szybko = 6) => {
    const r = zw.grupa.rotation, d = roznica(ku, r.y);
    r.y += d * Math.min(1, dt * szybko);
    return Math.abs(d);
  };
  // kierunek do celu, który płynnie opływa duże przedmioty
  function omijaj(x, z, cx, cz, zapas) {
    const d = Math.hypot(cx - x, cz - z) || 1;
    D.set((cx - x) / d, (cz - z) / d);
    for (const [a, b, r] of PRZESZKODY) {
      const ox = x - a, oz = z - b, od = Math.hypot(ox, oz) || 1, R = r + zapas;
      const doSrodka = -(D.x * ox + D.y * oz) / od; // > 0: idzie w stronę przedmiotu
      if (od > R + 6 || doSrodka <= 0 || Math.hypot(cx - x, cz - z) < od - r) continue;
      const strona = oz * D.x - ox * D.y >= 0 ? 1 : -1, w = Math.min(1, (R + 6 - od) / 6);
      D.x += ((oz / od) * strona + (ox / od) * 0.25 - D.x) * w;
      D.y += ((-ox / od) * strona + (oz / od) * 0.25 - D.y) * w;
    }
    D.normalize();
    return d;
  }
  function wypchnij(q, zapas) {
    for (const [a, b, r] of PRZESZKODY) {
      const ox = q.x - a, oz = q.z - b, od = Math.hypot(ox, oz) || 1, brak = r + zapas - od;
      if (brak > 0) { q.x += (ox / od) * brak; q.z += (oz / od) * brak; }
    }
  }
  // odsuwa całe ciało: biodra i wysuniętą do przodu głowę, także od kratki
  const q = new T.Vector3();
  function odsunCialo() {
    const s = zw.skala, kat = zw.grupa.rotation.y;
    for (const [zO, rO] of zw.obrys) {
      const przod = zO * s, promien = rO * s;
      const dx = Math.sin(kat) * przod, dz = Math.cos(kat) * przod;
      q.set(p.x + dx, 0, p.z + dz);
      wypchnij(q, promien);
      q.x = Math.max(-POL - 2 + promien, Math.min(POL + 2 - promien, q.x));
      q.z = Math.max(-GLEB - 2 + promien, Math.min(GLEB + 2 - promien, q.z));
      p.x = q.x - dx;
      p.z = q.z - dz;
    }
  }
  const syp = (ile, sila) => { for (let i = 0; i < ile; i++) drobinki.sypnij(p.x + los(-3, 3), wys(p.x, p.z) + 1, p.z + los(-3, 3), { sila }); };

  const odsuniety = { x: 0, z: 0 };
  function wKopcu(dt, t, doKamery) {
    const s = zw.skala, k = kop;
    k.t += dt;
    let glKu = 28 * s, vKu = 0;
    const podZjazd = zabawki?.kopiec; // stanęła zjeżdżalnia: podjeżdża z kopcem pod nią
    if (podZjazd && k.cel !== podZjazd && Math.hypot(podZjazd.x - p.x, podZjazd.z - p.z) > 0.4) Object.assign(k, { faza: "jedzie", t: 0, cel: podZjazd, kat: null, szybko: true });
    if (!podZjazd && k.cel && !Array.isArray(k.cel)) k.cel = null; // zjeżdżalnia zniknęła po drodze
    if (k.faza === "jedzie") {
      if (!k.cel) {
        for (let i = 0; i < 40 && !k.cel; i++) {
          const m = rKopca() * 0.85, x = los(-1, 1) * (POL - m), z = los(-1, 1) * (GLEB - m), d = Math.hypot(x - p.x, z - p.z);
          if (d > 26 && d < 75 && wolne(x, z, m)) k.cel = [x, z];
        }
        if (!KOPCE[KOPIEC.rodzaj].wedruje) k.cel = [p.x, p.z]; // gniazdko stoi w miejscu, tylko się buja
        k.cel ??= [0, 0];
        k.kat = null;
      }
      if (podZjazd) {
        const dx = podZjazd.x - p.x, dz = podZjazd.z - p.z, d = Math.hypot(dx, dz), w = Math.min(1, ((8 + d * 2) * dt) / (d || 1));
        k.v = 0;
        k.t = Math.min(k.t, 1);
        p.x += dx * w;
        p.z += dz * w;
        if (d < 0.4) Object.assign(k, { faza: "glowka", t: 0, ile: 2, szybko: false, razy: 1 });
      }
      const d = podZjazd ? 9 : omijaj(p.x, p.z, ...k.cel, rKopca() * 0.85);
      if (podZjazd) vKu = 0;
      else if (k.szybko) vKu = Math.min(55, d * 5); // „a kuku”: przemyka w inne miejsce
      else if (k.t > 0.5) vKu = Math.min(17, d * 2.5);
      k.v += (vKu - k.v) * Math.min(1, dt * (k.szybko ? 8 : 3));
      // porusza się zrywami, jak ktoś, kto się przekopuje
      const w = k.v * (0.75 + 0.45 * Math.sin(t * 7)) * dt;
      // skręca łukiem
      if (podZjazd) k.kat ??= 0;
      else k.kat = k.kat === null ? Math.atan2(D.x, D.y) : k.kat + roznica(Math.atan2(D.x, D.y), k.kat) * Math.min(1, dt * 3.5);
      p.x += Math.sin(k.kat) * w;
      p.z += Math.cos(k.kat) * w;
      // od przedmiotu, który mu zagrodził drogę, odsuwa się płynnie
      odsuniety.x = p.x;
      odsuniety.z = p.z;
      if (!podZjazd) trzymajKopiec(odsuniety);
      const brak = Math.hypot(odsuniety.x - p.x, odsuniety.z - p.z), ile = Math.min(1, ((k.szybko ? 60 : 20) * dt) / (brak || 1));
      p.x += (odsuniety.x - p.x) * ile;
      p.z += (odsuniety.z - p.z) * ile;
      if (Math.random() < dt * k.v * 1.5) drobinki.sypnij(p.x - Math.sin(k.kat) * rKopca() * 0.45 + los(-5, 5), wys(p.x, p.z) * 0.7, p.z - Math.cos(k.kat) * rKopca() * 0.45 + los(-5, 5), { kierunek: k.kat + Math.PI, rozrzut: 0.9, sila: 9 });
      if ((d < 3 && (KOPCE[KOPIEC.rodzaj].wedruje || k.t > (k.szybko ? 0.5 : 1.8))) || k.t > 7) {
        if (k.szybko) radosc = 1.6;
        Object.assign(k, { faza: "glowka", t: 0, ile: k.szybko ? 3 : los(1.6, 2.8), v: 0, szybko: false });
      }
      obroc(doKamery, dt);
    } else {
      glKu = (KOPCE[KOPIEC.rodzaj].glowka ?? 13) * s;
      if (k.t - dt === 0) syp(12, 13);
      obroc(blisko ? przodem + 0.2 : doKamery, dt);
      if (k.t > k.ile) {
        if (!blisko && --k.razy <= 0) return void (naZabawke() || losujCel()); // koniec zabawy, wyskakuje
        opieka.kopal(); // przy kopaniu część trocin ląduje za klatką
        Object.assign(k, { faza: "jedzie", t: 0, cel: null });
      }
    }
    // główka wyskakuje na sprężynce
    for (let i = 0; i < 2; i++) {
      vGl += ((glKu - gl) * 130 - vGl * 14) * (dt / 2);
      gl += vGl * (dt / 2);
    }
    const h = wysKopca() + (k.faza === "jedzie" ? Math.sin(t * 14) * 0.5 * Math.min(1, k.v / 8) : -1);
    const kreciSie = !KOPCE[KOPIEC.rodzaj].wedruje && k.faza === "jedzie" ? 1 : 0;
    KOPIEC.buja = (KOPIEC.buja ?? 0) * Math.exp(-dt * 3) + kreciSie * Math.cos(t * 11) * dt * 1.1;
    if (kreciSie && Math.random() < dt * 5) syp(1, 9);
    przesunKopiec(p.x, p.z, KOPIEC.h + (h * (1 + kreciSie * 0.07 * Math.sin(t * 17)) - KOPIEC.h) * Math.min(1, dt * 6));
    p.y = wys(p.x, p.z) - gl;
  }

  // ── Szukanie ziarenka ──
  // Wkręca główkę w kopiec od dołu, aż wystaje sam kuperek, wierci się, a potem wycofuje się z ziarenkiem i je skubie.
  const SZUKANIE = { podchodzi: 0.5, wtyka: 1.3, wierci: 2.4, wychodzi: 5, otrzasa: 5.9, koniec: 6.7 };
  const GLEBOKO = [18.5, 17, 20];
  function zacznijSzukanie() {
    ochota.kopiec = 0;
    szuk = { u: 0, d0: Math.hypot(p.x - KOPIEC.x, p.z - KOPIEC.z), kat: Math.atan2(p.x - KOPIEC.x, p.z - KOPIEC.z), h: wysKopca(), d: 0 };
    nowyStan("szuka", 99);
  }
  // wysokość trocin pod kopcem
  function podKopcem(x, z) {
    const h = KOPIEC.h;
    KOPIEC.h = 0;
    const y = wys(x, z);
    KOPIEC.h = h;
    return y;
  }
  function szukaj(dt, ku, t) {
    const { smoothstep } = T.MathUtils, S = SZUKANIE, k = zw.skala, r = zw.grupa.rotation, N = szuk;
    if (prosba && N.u > S.wierci + 0.5 && N.u < S.wychodzi) N.u = S.wychodzi; // zawołany gdzie indziej kończy szybciej
    N.u += dt;
    const u = N.u, wbity = smoothstep(u, S.podchodzi + 0.5, S.wierci) * (1 - smoothstep(u, S.wychodzi, S.wychodzi + 0.45));
    const gleboko = GLEBOKO[numer] * k; // jak blisko środka kopca: zależy od długości tułowia
    const d = N.d0 + (39 * k - N.d0) * smoothstep(u, S.podchodzi, S.wtyka) - (36 * k - gleboko) * smoothstep(u, S.wtyka, S.wierci) - 3 * k * smoothstep(u, S.wierci, S.wychodzi)
      + (N.d0 - gleboko) * smoothstep(u, S.wychodzi, S.otrzasa);
    if (N.d) faza += zw.krokZaDroge(N.d - d);
    ku.krok = Math.min(1, Math.abs(N.d ? N.d - d : 0) / Math.max(dt, 0.001) / (zw.predkosc * 0.5));
    N.d = d;
    const kreci = Math.sin(t * 9) * wbity; // wkręca się raz w jedną, raz w drugą stronę
    p.set(KOPIEC.x + Math.sin(N.kat) * d, 0, KOPIEC.z + Math.cos(N.kat) * d);
    p.y = podKopcem(p.x, p.z);
    if (u < S.otrzasa) obroc(N.kat + Math.PI, dt, 9);
    r.y += Math.cos(t * 9) * 0.9 * wbity * dt;
    r.z = kreci * 0.2;
    r.x = 0.3 * wbity; // główką w dół, kuperek do góry
    ku.wech = +(u < S.podchodzi + 0.3);
    ku.ciag = 0.75 * wbity; // przód nisko, kuperek w górze
    ku.otrzep = +(u > S.otrzasa && u < S.koniec - 0.1);
    const gdzie = (w) => [KOPIEC.x + Math.sin(N.kat) * w, KOPIEC.z + Math.cos(N.kat) * w];
    const sypnij = (ile, w, opcje) => { for (let i = 0; i < ile; i++) { const [x, z] = gdzie(w); drobinki.sypnij(x + los(-6, 6) * k, p.y + los(3, 8) * k, z + los(-6, 6) * k, opcje); } };
    if (u > S.wtyka && !N.wpadl) { N.wpadl = 1; sypnij(16, 26 * k, { sila: 11 }); }
    if (wbity > 0.8 && Math.random() < dt * 26) sypnij(1, 30 * k, { sila: 12, kierunek: N.kat, rozrzut: 0.9 }); // odgarnia trociny za siebie
    if (u > S.wierci && !N.kopal) { N.kopal = 1; opieka.kopal(); }
    if (u > S.wierci + 0.8) zListkami = 14;
    if (u > S.wychodzi + 0.2 && !N.wyszedl) { N.wyszedl = 1; sypnij(20, 24 * k, { sila: 14, kierunek: N.kat, rozrzut: 1.2 }); radosc = 0.8; }
    if (!zabawki?.kopiec) przesunKopiec(KOPIEC.x, KOPIEC.z, N.h * (1 + wbity * (0.05 + 0.035 * Math.sin(t * 18))));
    if (u > S.koniec) {
      r.x = r.z = 0;
      szuk = null;
      smak = ["slonecznik", "dynia", "kukurydza", "orzeszek", "owies"][Math.floor(Math.random() * 5)];
      nowyStan("smakolyk", STANY.smakolyk - 0.6); // ziarenko ma już w łapkach
    }
  }

  // ── Nurkowanie w kopiec ──
  // Długi skok główką w dół; główka wpada w trociny, a kuperek zwykle jeszcze chwilę wystaje i macha łapkami.
  function zaplanujNurka(a, c) {
    const k = zw.skala, dl = Math.hypot(c.x - a.x, c.z - a.z) || 1, lot = 0.4 + dl * 0.004, pupa = Math.random() < 0.7 ? los(0.9, 1.4) : 0.08, wsuw = 0.34, ogon = zw.dlugiOgon ? 1.5 : 0; // ogonek myszki sterczy jeszcze chwilę, zanim i on zniknie
    return { k, dl, lot, pupa, wsuw, ogon, ile: lot + pupa + wsuw + ogon, kx: (c.x - a.x) / dl, kz: (c.z - a.z) / dl, kat: Math.atan2(c.x - a.x, c.z - a.z), y0: a.y, szczyt: wys(c.x, c.z), h: zabawki?.kopiec ? KOPIEC.h : wysKopca(), wpadl: 0 };
  }
  function nurkuj(s, u, dt, t, ku) {
    const { smoothstep } = T.MathUtils, N = s.nurek, { k } = N, a = s.z0, r = zw.grupa.rotation, w = u * N.ile, HC = 7 * k; // HC: środek ciałka nad łapkami
    const KAT = 1.12, sr = [N.dl - Math.cos(KAT) * 11 * k, N.szczyt + 4.5 * k]; // środek ciałka, gdy główka jest już w trocinach
    const l = Math.min(1, w / N.lot), q = Math.max(0, Math.min(1, (w - N.lot) / N.pupa)), g = smoothstep(w, N.lot + N.pupa, N.ile - N.ogon), og = N.ogon ? smoothstep(w, N.ile - 0.5, N.ile) : 0;
    let d = sr[0] * l, y = N.y0 + HC + (sr[1] - N.y0 - HC) * l + 4 * l * (1 - l) * 11 * k, pochyl = -0.32 * smoothstep(l, 0, 0.2) + (KAT + 0.32) * smoothstep(l, 0.25, 1);
    ku.lot = 0.8 * (1 - l);
    ku.ciag = l < 1 ? smoothstep(l, 0.2, 0.6) : 0;
    r.y = N.kat;
    r.z = 0;
    if (l === 1) {
      const szarp = Math.sin(t * 21) * Math.min(1, q * 6) * (1 - g * 0.6), wglab = q * 3 * k + (g * 21 + og * 24) * k;
      pochyl += 0.12 * q + 0.2 * g + Math.sin(t * 10.5) * 0.07 * (1 - g);
      r.y += szarp * 0.13;
      r.z = szarp * 0.2;
      ku.macha = 0.6;
      d += Math.cos(pochyl) * wglab;
      y -= Math.sin(pochyl) * wglab;
    }
    r.x = pochyl;
    p.set(a.x + N.kx * (d - Math.sin(pochyl) * HC), y - Math.cos(pochyl) * HC, a.z + N.kz * (d - Math.sin(pochyl) * HC));
    // trociny pryskają, gdy wpada główka, potem odgarnia je łapkami do tyłu, a na koniec zamykają się nad nim
    const pryska = (ile, opcje) => { for (let i = 0; i < ile; i++) drobinki.sypnij(KOPIEC.x + los(-4, 4) * k, N.szczyt + 1, KOPIEC.z + los(-4, 4) * k, opcje); };
    if (l > 0.86 && !N.wpadl) { N.wpadl = w; pryska(34, { sila: 17 }); }
    if (l === 1 && g < 1 && Math.random() < dt * 34) pryska(1, { sila: 13, kierunek: N.kat + Math.PI, rozrzut: 0.7 });
    if (g > 0.5 && !N.zamkniete) { N.zamkniete = true; pryska(14, { sila: 11 }); }
    if (N.wpadl) { // kopiec ugina się i sprężynuje
      const c = w - N.wpadl;
      przesunKopiec(KOPIEC.x, KOPIEC.z, N.h * (1 - 0.2 * Math.exp(-5 * c) * Math.cos(c * 15) + 0.1 * g));
    }
  }

  // ── Wchodzenie do domku ──
  // Wchodzi cały główką naprzód, w środku drepcze w kółeczko, a potem wystawia pyszczek i rozgląda się, zanim zaśnie.
  function zaplanujKolko(a, c) {
    const wx = DOMEK.wejscie[0], wz = DOMEK.wejscie[1], k = zw.skala, d0 = (a.x - DOMEK.x) * wx + (a.z - DOMEK.z) * wz, d2 = (c.x - DOMEK.x) * wx + (c.z - DOMEK.z) * wz;
    const sr = c.prosto ? 2 + 3 * k : 1; // dokąd wchodzi; z ziarenkami staje bliżej wejścia, żeby pyszczek nie przebił tylnej ściany
    const wchodzi = Math.max(1, (d0 - sr) / (zw.predkosc * 0.62)), kolko = 2.5, wyglada = 2.3;
    return { k, wx, wz, d0, d2, bok0: (a.x - DOMEK.x) * wz - (a.z - DOMEK.z) * wx, wchodzi, kolko, wyglada, sr, luz: c.prosto ? 0 : 0.15, ile: c.prosto ? wchodzi : wchodzi + kolko + wyglada, strona: Math.random() < 0.5 ? 1 : -1 };
  }
  function wDomku(s, u, dt, t, ku) {
    const { smoothstep } = T.MathUtils, N = s.kolko, { k, wx, wz } = N, r = zw.grupa.rotation, w = u * N.ile, px = p.x, pz = p.z, SR = N.sr;
    const a = Math.min(1, w / N.wchodzi), b = Math.max(0, Math.min(1, (w - N.wchodzi) / N.kolko)), c = w - N.wchodzi - N.kolko;
    let d, bok = 0;
    if (a < 1) {
      d = N.d0 + (SR - N.d0) * a;
      bok = N.bok0 * (1 - smoothstep(a, 0, 0.3)); // celuje w środek wejścia, zanim włoży główkę
      r.y = DOMEK.obrot + Math.PI;
      ku.krok = 0.8;
    } else {
      // półtora obrotu: kółeczko i odwrócenie się pyszczkiem do wejścia
      const obrot = smoothstep(b, 0, 1) * 0.5 + b * 0.5, kr = Math.sin(b * Math.PI), kat = N.strona * obrot * 3 * Math.PI, wys1 = smoothstep(c, 0, 0.75), wroc = smoothstep(c, 1.7, 2.3);
      r.y = DOMEK.obrot + Math.PI + kat;
      d = SR - Math.sin(kat) * N.strona * 2 * k * kr + (N.d2 + 5 * k - SR) * wys1 - 5 * k * wroc;
      bok = (1 - Math.cos(kat)) * 1.2 * k * kr;
      ku.krok = c < 0 ? 0.6 : 0.5 * (1 - smoothstep(c, 0.5, 0.8));
      ku.wygiecie = N.strona * 0.5 * smoothstep(b, 0, 0.12) * (1 - smoothstep(b, 0.86, 1));
      if (c < 0) faza += zw.krokZaDroge(dt * 9 * k);
      if (c > 0.7) { ku.wech = +(c < 1.2); ku.skret = Math.sin((c - 0.7) * 4.2) * 0.55 * (1 - wroc); }
    }
    p.x = DOMEK.x + wx * d + wz * bok;
    p.z = DOMEK.z + wz * d - wx * bok;
    const prog = smoothstep(d, DOMEK.prog - 2, DOMEK.prog + 6);
    p.y = DOMEK.podloga * (1 - prog) + wys(p.x, p.z) * prog;
    // w środku jest ciasno: robi się odrobinę mniejszy, żeby nie wystawał przez ścianki
    zw.grupa.scale.setScalar(zw.skala * (1 - N.luz * smoothstep(a, 0.6, 1) * (1 - smoothstep(c, 0, 0.7))));
    ku.kuli = a < 1 ? +(d < DOMEK.prog + 13 * k + 6) : +(c < 0.55); // schyla się, żeby główka zmieściła się w wejściu
    ku.nisko = +(d < DOMEK.prog + 13 * k + 6); // i składa uszka
    ku.siega = ku.kuli * 0.3 * smoothstep(k, 0.45, 0.8);
    if (a < 1 || c > 0) faza += zw.krokZaDroge(Math.hypot(p.x - px, p.z - pz));
  }

  // ── Wchodzenie przez brzeg ──
  // Najwyższe miejsce między punktami a i c: brzeg naczynia, a w kołowrotku przednia obręcz.
  const odwrotnie = new T.Quaternion(), promienW = new T.Raycaster(), wDolR = new T.Vector3(0, -1, 0);
  function znajdzBrzeg(a, c) {
    const dl = Math.hypot(c.x - a.x, c.z - a.z) || 1, kx = (c.x - a.x) / dl, kz = (c.z - a.z) / dl;
    if (c.rant) return c.rant;
    if (c.przezRant) {
      const z = KOLO.bieg.z + 5 * KOLO.skala; // obręcz jest o tyle przed bieżnią
      return { d: dl * Math.min(0.95, Math.max(0.05, (z - a.z) / (c.z - a.z))), y: KOLO.bieg.y + 1.2, dl, kx, kz, sciana: () => -0.4 };
    }
    const miejsca = [KUWETA, WANIENKA], daleko = (m) => Math.min(Math.hypot(m.x - a.x, m.z - a.z), Math.hypot(m.x - c.x, m.z - c.z));
    const w = [klatka.dodatki.naczynia[+(daleko(miejsca[1]) < daleko(miejsca[0]))]], trafia = () => promienW.intersectObjects(w, true).find((h) => !h.object.isSprite);
    const naj = { d: dl / 2, y: Math.max(a.y, c.y) + 2 };
    let y = -1;
    const mierz = (d) => {
      promienW.set(q.set(a.x + kx * d, 60, a.z + kz * d), wDolR);
      const t = trafia();
      if (t && t.point.y > y) { y = t.point.y; naj.d = d; naj.y = y; }
    };
    for (let d = 0; d <= dl; d += 1.6) mierz(d);
    for (const o of [-1, -0.5, 0.5, 1]) mierz(naj.d + o);
    // ścianka od strony, z której wchodzi: jak daleko przed brzegiem jest na wysokości `h`
    const poziomo = new T.Vector3(kx, 0, kz);
    const sciana = (h) => {
      promienW.set(q.set(a.x, h, a.z), poziomo);
      const t = trafia();
      return t ? Math.min(0, t.distance - naj.d) : 0;
    };
    return { ...naj, dl, kx, kz, sciana };
  }

  // Wspinanie w jednostkach zwierzątka: odległość liczona od brzegu, wysokość od zera.
  // Każda łapka ma listę oparć [od, do, odległość, wysokość, kąt stopy] i stoi w nich nieruchomo, a między nimi robi krok.
  // Ciałko (biodra i pochylenie) płynie między klatkami kluczowymi, zawsze nad brzegiem.
  const POD_BRZUSZKIEM = 5.5;
  function zaplanuj(a, c, B, zNaczynia, wNaczyniu) {
    const { clamp } = T.MathUtils, k = zw.skala, { biodra: [H, hz], przod, tyl, doBarku: DO_BARKU } = zw.wspina;
    const G = a.y / k, F = c.y / k, R = B.y / k, wys0 = R - G, glebia = R - F, startP = -B.d / k, koniecP = (B.dl - B.d) / k;
    const nachyl = (y0, y1, max) => Math.asin(clamp((y1 - y0) / DO_BARKU, 0, Math.sin(max)));
    const katA = nachyl(G + H, R + 2.5, 1.2), xA = -(3.4 + 2.8 * Math.sin(katA)) - DO_BARKU * Math.cos(katA);
    const p0 = zNaczynia ? startP : Math.max(startP, wys0 > 5 ? -16.2 : -12.5), p1 = Math.min(koniecP, 15), h0 = p0 + hz, h1 = p1 + hz; // podejście i zejście to zwykły chód
    const yF = clamp(F + 6.5 + DO_BARKU * Math.sin(1.1), F + H + 0.2, Math.max(F + H + 0.2, R + 2)), xF = Math.min(h1 + 2, 4.5 + 0.35 * Math.max(0, R + 2 - yF));
    const katC = nachyl(R + 1, R + 6.5, 0.7) * smoothstep(wys0, 2, 9), katE = nachyl(F + 6.5, R + 6, 0.95), katF = nachyl(F + 6.5, yF, 1.1);
    // maluszek nie dosięga wysokiego brzegu: kuca, wyskakuje, łapie się go łapkami i dopiero wtedy podciąga
    const wyskok = R - (G + H + 1.8 + DO_BARKU * Math.sin(katA)) > 6.5, yW = R - DO_BARKU * 0.93 - 2.5;
    const cialo = [ // [chwila, odległość bioder, wysokość bioder, pochylenie w górę, wygięcie w dół]
      [0, h0, G + H, 0, 0],
      [0.08, h0 + (xA - h0) * 0.2, G + H + 0.3, katA * 0.65, 0],
      ...(wyskok ? [
        [0.17, h0 + (xA - h0) * 0.6, G + H - 1.6, 0.75, -0.1],
        [0.27, xA + 0.4, yW + 0.8, 1.2, 0],
        [0.33, xA + 0.8, yW, 1.2, 0.05],
      ] : [
        [0.17, h0 + (xA - h0) * 0.75, G + H + 0.8, katA, 0],
        [0.3, xA + 0.8, G + H + 1.8, katA + 0.03, 0.1],
      ]),
      [0.42, xA * 0.72, Math.max(G + H + 1, R - 5.25), Math.max(katC, katA * 0.95), 0.15],
      [0.54, -5, Math.max(G + H + 0.8, R + 1.5), katC, 0.3],
      [0.65, -2, Math.max(G + H, R + 6), -katE * 0.15, 0.3],
      [0.76, 1.2, Math.max(F + H, R + 5.8), -katE, 0.12],
      [0.87, xF, yF, -katF, -0.12],
      [0.95, Math.min(h1, xF + 3.5), F + H + 0.2, -0.08, -0.05],
      [1, h1, F + H, 0, 0],
    ];
    const naScianie = (u) => { const h = wyskok ? R - 19 * (1 - u) : G + wys0 * u; return [B.sciana(h * k) / k - 0.75, h, -1.3]; };
    const lapa = (o, spocz, posrednie, bezStartu, bezKonca, koniec) => [...(bezStartu ? [] : [[0, 0.05 + o, p0 + spocz[2], G + spocz[1], 0]]), ...posrednie, ...(bezKonca ? [] : [[koniec, 2, p1 + spocz[2] + (wNaczyniu ? 1.7 : 0), F + spocz[1], 0]])];
    const barkF = xF + DO_BARKU * Math.cos(katF);
    const reka = (o) => lapa(o, przod, [[(wyskok ? 0.25 : 0.13) + o * (wyskok ? 0.4 : 1), 0.55 + o * 0.5, 0, R + 0.55, 0.45], [0.8 + o * 0.6, 0.89 + o * 0.6, Math.min(p1 + przod[2], barkF + 0.8, wNaczyniu ? 2 * koniecP - 5 : 99), F + przod[1], 0]], zNaczynia, wNaczyniu, 0.95 + o * 0.6);
    const blizej = [Math.min(-5.6, B.sciana((G + 1.2) * k) / k - 3.8), G + tyl[1], 0], brzeg = [-0.9, R + 0.8, 0.1], zszedl = (o) => Math.min(0.97, 0.93 + o);
    const noga = wyskok
      ? [[[0.3, 0.38, ...naScianie(0.12)], [0.42, 0.48, ...naScianie(0.45)], [0.53, 0.58, ...naScianie(0.78)], [0.64, 0.82, ...brzeg]], [[0.34, 0.43, ...naScianie(0.25)], [0.47, 0.53, ...naScianie(0.6)], [0.58, 0.86, ...brzeg]]]
      : wys0 > 12
      ? [[[0.2, 0.3, ...blizej], [0.36, 0.45, ...naScianie(0.3)], [0.51, 0.58, ...naScianie(0.74)], [0.64, 0.82, ...brzeg]], [[0.24, 0.37, ...blizej], [0.43, 0.52, ...naScianie(0.52)], [0.58, 0.86, ...brzeg]]]
      : wys0 > 5
        ? [[[0.2, 0.38, ...blizej], [0.44, 0.54, ...naScianie(0.5)], [0.62, 0.82, ...brzeg]], [[0.25, 0.48, ...blizej], [0.56, 0.86, ...brzeg]]]
        : [[[0.2, 0.5, ...blizej], [0.58, 0.82, ...brzeg]], [[0.26, 0.58, ...blizej], [0.66, 0.88, ...brzeg]]];
    const v = zw.predkosc * 0.6, tw = ((p0 - startP) * k) / v, tz = ((koniecP - p1) * k) / v, tc = 1.9 + 1.7 * smoothstep(Math.max(wys0, glebia), 3, 18);
    return { ...B, k, p0, p1, startP, koniecP, tw, tz, tc, ile: tw + tc + tz, hz, H, R, cialo, przod: [reka(0), reka(0.035)], tyl: [lapa(wyskok ? 0.13 : 0.1, tyl, noga[0], false, false, zszedl(0)), lapa(0.13, tyl, noga[1], false, false, zszedl(0.035))], rozstaw: [przod[0], tyl[0]], zNaczynia, wNaczyniu };
  }
  // gładka krzywa przez klatki kluczowe, bez zatrzymywania się w każdej z nich
  function krzywa(K, u) {
    let i = 0;
    while (i < K.length - 2 && K[i + 1][0] < u) i++;
    const [A, B] = [K[i], K[i + 1]], dt = B[0] - A[0], w = Math.min(1, Math.max(0, (u - A[0]) / dt));
    const nach = (n, j) => (n <= 0 || n >= K.length - 1 ? 0 : (K[n + 1][j] - K[n - 1][j]) / (K[n + 1][0] - K[n - 1][0]));
    const w2 = w * w, w3 = w2 * w;
    return A.map((_, j) => (2 * w3 - 3 * w2 + 1) * A[j] + (w3 - 2 * w2 + w) * dt * nach(i, j) + (3 * w2 - 2 * w3) * B[j] + (w3 - w2) * dt * nach(i + 1, j));
  }
  const PALUCH = 2.2;
  function gdzieLapa(L, u, tylna) {
    let i = 0;
    while (i < L.length - 1 && L[i + 1][0] <= u) i++;
    const A = L[i], B = L[i + 1];
    // tylna stopa na koniec oparcia toczy się przez palce: pięta idzie w górę, a palce trzymają do ostatniej chwili
    const stopa = (o, kat) => [o[2] + (Math.cos(o[4]) - Math.cos(kat)) * PALUCH, o[3] + (Math.sin(kat) - Math.sin(o[4])) * PALUCH, kat];
    if (u < A[0]) return A.slice(2);
    if (!B) return A.slice(2);
    const zKtorego = (o) => (tylna ? o[4] + 0.85 : o[4]);
    if (u <= A[1]) return stopa(A, A[4] + (zKtorego(A) - A[4]) * smoothstep((u - A[0]) / (A[1] - A[0]), 0.55, 1));
    const [d0, h0, k0] = stopa(A, zKtorego(A));
    const w = smoothstep((u - A[1]) / (B[0] - A[1]), 0, 1), luk = Math.sin(w * Math.PI), dy = B[3] - h0;
    return [d0 + (B[2] - d0) * w + luk * (dy > 2 ? -1.2 : dy < -2 ? 1.6 : 0), h0 + dy * w + luk * (dy < -2 ? 0.2 : 1.3 + dy * 0.12), k0 + (B[4] - k0) * w];
  }
  // Staje przy brzegu, chwyta go łapkami i zagląda, potem odpycha się tylnymi od ziemi i ścianki,
  // przechodzi po brzegu i schodzi główką w dół: najpierw przednie łapki, na końcu tylne.
  const u0 = (s, od, doo) => (s.t - od) / (doo - od);
  function wspinaj(s, c, a, u, ku) {
    const W = s.brzeg, { k, R } = W, r = zw.grupa.rotation, czasW = u * W.ile, dalej = (d) => a.x + W.kx * (W.d + d * k), wBok = (d) => a.z + W.kz * (W.d + d * k);
    const idzie = (d) => {
      const bylo = Math.hypot(p.x - a.x, p.z - a.z), jest = W.d + d * k;
      ku.krok = 0.9;
      faza += zw.krokZaDroge(Math.max(0, jest - bylo), 0, poza.krok);
      p.x = dalej(d);
      p.z = wBok(d);
    };
    if (czasW < W.tw) { p.y = a.y; return idzie(W.startP + (W.p0 - W.startP) * (czasW / W.tw)); }
    if (W.tz > 0.01 && czasW > W.tw + W.tc) { p.y = c.y; return idzie(W.p1 + (W.koniecP - W.p1) * Math.min(1, (czasW - W.tw - W.tc) / W.tz)); }
    const w = Math.min(1, (czasW - W.tw) / W.tc);
    let [, x, y, kat, zgiecie] = krzywa(W.cialo, w);
    // brzuszek nie wchodzi w brzeg: gdy grzbiet jest za blisko, ciałko odsuwa się od niego
    const cx = Math.cos(kat), cy = Math.sin(kat), wzdluz = Math.max(-3, Math.min(11, -x * cx + (R - y) * cy)), ox = x + cx * wzdluz, oy = y + cy * wzdluz - R, od = Math.hypot(ox, oy) || 1;
    if (od < POD_BRZUSZKIEM && oy > -1) { x += (ox / od) * (POD_BRZUSZKIEM - od) * 0.8; y += (Math.abs(oy) / od) * (POD_BRZUSZKIEM - od) * 0.8; }
    p.set(dalej(x) - Math.sin(r.y) * W.hz * k, (y - W.H) * k, wBok(x) - Math.cos(r.y) * W.hz * k);
    const naMiejscu = smoothstep(w, 0.86, 1);
    p.x += (dalej(W.p1) - p.x) * naMiejscu;
    p.z += (wBok(W.p1) - p.z) * naMiejscu;
    ku.skret = w > 0.17 && w < 0.32 ? Math.sin((w - 0.17) * 42) * 0.25 : 0; // zagląda przez brzeg
    if (c.rant) { // z dziupli rozgląda się spokojnie na boki
      const v = c.zerka ? u0(s, 0.24, 0.8) : u0(s, 0.19, 0.42);
      ku.skret = v > 0 && v < 1 ? Math.sin(v * Math.PI * 2) * 0.75 : 0;
      ku.wech = +(v > 0.4 && v < 0.6);
    }
    ku.siad = W.wNaczyniu ? 0.8 * smoothstep(w, 0.88, 0.97) : +(W.zNaczynia && w < 0.04);
    const ile = smoothstep(w, 0, 0.05) * (1 - smoothstep(w, 0.965, 1)), cr = Math.cos(r.y), sr = Math.sin(r.y);
    // siedząc w naczyniu ma przednie łapki przy piersi: dopiero sięga nimi do brzegu, a po zejściu znów je podnosi
    const ilePrzod = (W.zNaczynia ? smoothstep(w, 0.05, 0.14) : 1) * (W.wNaczyniu ? 1 - smoothstep(w, 0.9, 0.96) : 1);
    const lokalnie = (L, st, rozstaw, tylna) => {
      const [d, h, katS] = gdzieLapa(L, w, tylna), naBrzegu = smoothstep(w, 0.05, 0.14) * (1 - smoothstep(w, 0.8, 0.95)), sz = st * rozstaw * (1 - 0.2 * naBrzegu) * k;
      const X = dalej(d) + W.kz * sz - p.x, Z = wBok(d) - W.kx * sz - p.z;
      return { x: (X * cr - Z * sr) / k, y: h - p.y / k, z: (X * sr + Z * cr) / k, kat: katS, ile: tylna ? ile : ile * ilePrzod };
    };
    wspin = { kat, zgiecie, przod: W.przod.map((L, i) => lokalnie(L, i ? 1 : -1, W.rozstaw[0])), tyl: W.tyl.map((L, i) => lokalnie(L, i ? 1 : -1, W.rozstaw[1], true)) };
  }

  // ── Kąpiel w piasku: każda część to osobny ruch, który dostaje swój czas `u` (0..ile) i postęp `w` (0..1) ──
  let kapany = null, ostatnieWyglupy = [];
  function planKapieli() {
    const nowe = WYGLUPY.map((n) => [n, Math.random() + (ostatnieWyglupy.includes(n) ? -0.45 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n);
    ostatnieWyglupy = nowe;
    const czesci = [...(Math.random() < 0.6 ? ["myje", "drapie"] : ["drapie", "myje"]), ...nowe, "otrzepuje"];
    kapany = { czesci, strona: Math.random() < 0.5 ? 1 : -1, ile: czesci.reduce((a, n) => a + KAPIEL[n], 0), i: -1 };
    return kapany;
  }
  // garść piasku na lewo i prawo; część przelatuje nad brzegiem
  function chlap(dt, ile, sila) {
    if (Math.random() > dt * ile) return;
    const bok = zw.grupa.rotation.y + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2;
    ostatniChlap = { kat: bok }; // dla obrazka kłębu piasku
    drobinki.sypnij(p.x + Math.sin(bok) * 4 * zw.skala, WANIENKA.podloga + 1.5, p.z + Math.cos(bok) * 4 * zw.skala, { piasek: true, kierunek: bok, rozrzut: 0.6, sila, duze: 1.3 });
  }
  const PI2 = Math.PI * 2;
  // Każdy ruch zwraca przesunięcie środka [w przód, w bok] w jednostkach zwierzątka.
  const RUCHY = {
    myje: (dt, ku, k, u, w, kat) => {
      obroc(kat + 0.35, dt, 5);
      ku.mycie = +(w > 0.12 && w < 0.92);
    },
    drapie: (dt, ku, k, u, w, kat) => {
      obroc(kat + 0.35, dt, 5);
      if (w < 0.9) ku.drapie = k.strona;
      if (w < 0.85) chlap(dt, 16, 11);
    },
    // kręci się w kółko jak za własnym ogonkiem
    kreci: (dt, ku, k, u, w) => {
      zw.grupa.rotation.y = k.od + (PI2 * k.strona + k.wzdluz) * smoothstep(w, 0, 0.95);
      faza += dt * 13;
      ku.krok = 0.6;
      ku.siad = 0.75;
      ku.radosc = 1;
      chlap(dt, 70, 18);
    },
    // kładzie się na pleckach i wierci, a potem przetacza dalej na łapki
    plecki: (dt, ku, k, u, w) => {
      const lezy = Math.min(1, w * 8) * (1 - smoothstep(w, 0.85, 1));
      poza.przechyl = ku.przechyl = Math.PI * (smoothstep(w, 0, 0.2) + smoothstep(w, 0.8, 1)) + Math.sin((w - 0.2) * 32) * 0.5 * smoothstep(w, 0.18, 0.28) * (1 - smoothstep(w, 0.72, 0.8));
      ku.siad = 0;
      ku.macha = ku.zwin = lezy;
      ku.radosc = 1;
      chlap(dt, 100, 21);
      return [-6 * lezy, 0];
    },
    // turla się jak wałek: w jedną stronę i z powrotem
    turla: (dt, ku, k, u, w) => {
      const tam = smoothstep(w, 0.04, 0.46), wraca = smoothstep(w, 0.52, 0.96), lezy = smoothstep(w, 0, 0.1) * (1 - smoothstep(w, 0.92, 1));
      poza.przechyl = ku.przechyl = PI2 * (tam - wraca);
      ku.siad = 0;
      ku.zwin = lezy * 0.6;
      ku.macha = lezy * 0.8;
      ku.radosc = 1;
      chlap(dt, 90, 20);
      return [-6 * lezy, Math.sin((tam - wraca) * Math.PI) * -2.2];
    },
    // fikołek przez główkę, ląduje na pupie zdziwiony i kręci mu się w główce
    fikolek: (dt, ku, k, u, w) => {
      const leci = smoothstep(w, 0.14, 0.56), zwija = smoothstep(w, 0.02, 0.16) * (1 - smoothstep(w, 0.5, 0.62));
      poza.fikol = ku.fikol = w > 0.57 ? 0 : PI2 * leci;
      poza.kulka = ku.kulka = zwija;
      ku.siad = +(w > 0.45);
      if (w > 0.12 && w < 0.6) chlap(dt, 110, 21);
      if (w > 0.57 && !k.klapnal) { k.klapnal = true; zw.ugnij(1.4); }
      ku.zawrot = smoothstep(w, 0.6, 0.68) * (1 - smoothstep(w, 0.9, 1));
      return [-8 + 8 * leci + 2 * Math.sin(leci * Math.PI), 0];
    },
    // siedzi, chwieje się, macha łapkami i bęc na plecki; buja się jak kołyska i wstaje
    wywrotka: (dt, ku, k, u, w) => {
      const chwieje = smoothstep(w, 0, 0.06) * (1 - smoothstep(w, 0.2, 0.26)), leci = smoothstep(w, 0.2, 0.32), wstaje = smoothstep(w, 0.84, 0.98), lezy = leci * (1 - wstaje);
      const buja = Math.sin((w - 0.32) * 34) * 0.55 * smoothstep(w, 0.3, 0.36) * (1 - smoothstep(w, 0.76, 0.86));
      poza.fikol = ku.fikol = Math.sin(u * 11) * 0.12 * chwieje - 2.1 * lezy + buja * lezy;
      poza.kulka = ku.kulka = lezy * 0.75;
      ku.macha = Math.max(chwieje, lezy * 0.9);
      ku.siad = 1 - lezy * 0.6;
      ku.radosc = +(lezy > 0.6);
      if (w > 0.31 && !k.klapnal) {
        k.klapnal = true;
        zw.ugnij(1);
        for (let i = 0; i < 14; i++) chlap(1, 1, 22);
      }
      if (lezy > 0.5) chlap(dt, 60, 18);
      return [-2 * lezy, 0];
    },
    otrzepuje: (dt, ku, k, u, w) => {
      ku.otrzep = +(w < 0.8);
      chlap(dt, 100 * ku.otrzep, 19);
    },
  };
  function kapiel(dt, ku, kat) {
    const r = zw.grupa.rotation, k = kapany;
    let u = k.ile - czas, i = 0;
    while (i < k.czesci.length - 1 && u > KAPIEL[k.czesci[i]]) u -= KAPIEL[k.czesci[i++]];
    const nazwa = k.czesci[i], szalenstwo = WYGLUPY.includes(nazwa);
    if (i !== k.i) { // nowa część zaczyna się od zera, pełne obroty nie mają wracać
      // do wygłupów potrzebuje miejsca: ustawia się wzdłuż wanienki, bokiem do nas
      const wzdluz = roznica(WANIENKA.obrot + (Math.PI / 2) * (Math.sin(kat - WANIENKA.obrot) < 0 ? -1 : 1), r.y);
      Object.assign(k, { i, klapnal: false, od: r.y, wzdluz });
      poza.przechyl = poza.fikol = 0;
    }
    ku.siad = 1;
    if (szalenstwo && nazwa !== "kreci") obroc(k.od + k.wzdluz, dt, 9);
    const [przod, bok] = RUCHY[nazwa](dt, ku, k, u, Math.min(1, u / KAPIEL[nazwa]), kat) ?? [0, 0];
    // siedząc ma środek ciężaru z tyłu, a leżąc pośrodku
    const c = srodek(WANIENKA, 3 + przod, r.y), b = bok * zw.skala;
    p.x += (c.x + Math.cos(r.y) * b - p.x) * Math.min(1, dt * 14);
    p.z += (c.z - Math.sin(r.y) * b - p.z) * Math.min(1, dt * 14);
    p.y = WANIENKA.podloga;
  }

  // ── Bieg w kołowrotku: rozpędza się, biegnie, na chwilę zwalnia i znów pędzi ──
  // Czasem pędzi za szybko, traci równowagę i koło wozi go do góry nogami, aż się wyhuśta.
  let bieg = null; // { ile, potyka: kiedy, okrazen: ile pełnych kół, wozi, kat, w: prędkość kątowa, plecki, stoi: jak długo dochodzi do siebie, potem }
  let bylaPrzygoda = false;
  function planBiegu() {
    // wygłupy prawie za każdym razem, także gdy sam tu przyszedł, a dwa zwykłe biegi pod rząd się nie zdarzają (życzenie autora)
    const przygoda = bylaPrzygoda = zw.wspina && (!bylaPrzygoda || Math.random() < 0.8);
    const potyka = przygoda ? los(8.5, 11) : Infinity; // najpierw porządnie się wybiega
    bieg = { ile: przygoda ? potyka + 3 : los(14, 17), potyka, okrazen: 2 + Math.floor(Math.random() * 2), wozi: false, kat: 0, w: 0, plecki: Math.random() < 0.45, stoi: 0, potem: null };
    return bieg.ile;
  }
  const osKola = new T.Vector3(), srodekKola = new T.Vector3(), qK = new T.Quaternion(), qB = new T.Quaternion(), eK = new T.Euler(0, 0, 0, "YXZ");
  // Fizyka koła (w radianach): na samej górze trzyma się tylko wtedy, gdy koło kręci się szybciej niż √G.
  // Dlatego przez górę przechodzi wyłącznie rozpędzony, a po zahamowaniu buja się nisko (środek ciałka najwyżej do 40% wysokości koła).
  const G = 9, W_ROZPED = 7.6, W_NA_GORZE = 1.12 * Math.sqrt(G);
  const wPoHamowaniu = () => 2 * Math.sqrt(G * (0.4 - 0.17 * zw.skala)) * 0.97; // większy sięga wyżej kuperkiem, więc buja się niżej
  const rozped = (b) => b.w * b.w * 0.5 + G * (1 - Math.cos(b.kat));
  function wozi(dt, ku) {
    const { bieg: dol, promien, pochyl } = KOLO, b = bieg, r = zw.grupa.rotation, luz = 3.5 * zw.skala;
    if (!b.stoi) {
      for (let i = 0; i < 4; i++) {
        const h = dt / 4, szczyt = -PI2 * (b.okrazen - 0.5);
        if (b.buja) b.w -= (G * Math.sin(b.kat) + 1.1 * b.w) * h; // buja się coraz niżej: w przód, lekko w drugą stronę i dopiero staje
        else if (b.kat > szczyt) { // pełne koła: na ostatnim szczycie zostaje akurat tyle pędu, żeby nie spadł
          const e = b.e0 + (2 * G + W_NA_GORZE ** 2 / 2 - b.e0) * Math.min(1, (b.kat0 - b.kat) / (b.kat0 - szczyt));
          b.w = -Math.sqrt(Math.max(W_NA_GORZE ** 2, 2 * (e - G * (1 - Math.cos(b.kat)))));
        } else b.w -= (b.w + Math.max(wPoHamowaniu(), W_NA_GORZE * Math.sqrt(Math.max(0, -Math.cos(b.kat))))) * Math.min(1, h * 14); // zjeżdża z góry i koło hamuje
        b.kat += b.w * h;
        if (b.kat <= -PI2 * b.okrazen) b.buja = true;
      }
      b.t += dt;
      if ((b.buja && rozped(b) < 0.12) || b.t > 16) b.stoi = 0.001;
    } else {
      b.stoi += dt;
      b.w = 0;
      b.kat = Math.round(b.kat / PI2) * PI2 + roznica(b.kat, 0) * Math.exp(-dt * 5);
    }
    kolowrotek.napedzaj(-b.w * promien);
    const lezy = b.plecki ? smoothstep(b.t, 0, 0.5) * (1 - smoothstep(b.stoi, 0.1, 0.7)) : 0;
    poza.przechyl = ku.przechyl = b.plecki ? Math.PI * (smoothstep(b.t, 0, 0.5) + smoothstep(b.stoi, 0.1, 0.7)) : 0;
    if (pochyl) { // na talerzu jeździ dookoła, jak na karuzeli
      osKola.set(0, Math.cos(pochyl), Math.sin(pochyl));
      srodekKola.set(dol.x, dol.y + Math.sin(pochyl) * promien, dol.z - Math.cos(pochyl) * promien);
      qK.setFromAxisAngle(osKola, b.kat);
      p.set(dol.x, dol.y, dol.z).sub(srodekKola).applyQuaternion(qK).add(srodekKola);
      qB.setFromEuler(eK.set(0, Math.PI / 2, pochyl, "YXZ")).premultiply(qK);
      r.setFromQuaternion(qB, "YXZ");
    } else {
      const lz = luz * (1 + lezy), R = promien - (1.2 + zw.naKolce) * zw.skala * lezy; // leżąc na pleckach nie dotyka główką bieżni
      p.x = dol.x + Math.sin(b.kat) * R - Math.cos(b.kat) * lz;
      p.y = dol.y + promien - Math.cos(b.kat) * R - Math.sin(b.kat) * lz;
      p.z = dol.z;
      r.x = -b.kat;
    }
    ku.trzyma = b.plecki ? 0 : 1 - smoothstep(b.stoi, 0.1, 0.5);
    ku.macha = lezy;
    ku.kulka = lezy * 0.75;
    ku.zwin = lezy ? 0 : -0.45 * zw.skala;
    ku.radosc = +(lezy > 0.5);
    ku.wech = 0;
    if (b.stoi) { // siada i kręci mu się w główce
      ku.siad = smoothstep(b.stoi, 0.5, 0.9);
      ku.zawrot = smoothstep(b.stoi, 0.6, 0.9) * (1 - smoothstep(b.stoi, 2.4, 2.9));
      ku.otrzep = +(b.stoi > 2.7 && b.stoi < 3.4);
    }
    if (b.stoi > 3.5) {
      if (!pochyl) r.x -= PI2 * Math.round(r.x / PI2);
      poza.przechyl = 0;
      const dalej = b.potem;
      bieg = { ...b, wozi: false, potyka: Infinity, potem: null };
      czas = 0;
      if (dalej) { czas = 1; dalej(); }
    }
  }
  function wKolowrotku(dt, ku) {
    if (bieg.wozi) return wozi(dt, ku);
    const { bieg: dol, promien, pochyl } = KOLO, u = bieg.ile - czas, ile = bieg.ile;
    const pedzi = smoothstep(u, bieg.potyka - 3.6, bieg.potyka - 0.3);
    let tempo = smoothstep(u, 0.5, 2.2) * (1 - smoothstep(u, ile - 1.6, ile - 0.3)) * (1 - (bieg.potyka < 99 ? 0 : 0.65) * smoothstep(u, 5, 5.7) * (1 - smoothstep(u, 6.2, 7)));
    const zwykla = zw.predkosc * 1.75, vB = zwykla * tempo + Math.max(0, W_ROZPED * promien - zwykla) * pedzi, r = zw.grupa.rotation;
    obroc(Math.PI / 2, dt, 8);
    kolowrotek.napedzaj(vB);
    ku.galop = smoothstep(tempo, 0.45, 0.8);
    faza += Math.min(zw.krokZaDroge(vB * dt, poza.galop, poza.krok), dt * 40); // łapki migają najwyżej ok. 6 razy na sekundę
    // im szybciej biegnie, tym wyżej wspina się po bieżni, a gdy nie nadąża, zjeżdża z nią do tyłu
    const wspina = pochyl ? 0 : 0.2 * tempo + Math.sin(u * 3.1) * 0.05 * tempo - 0.3 * pedzi, luz = 3.5 * zw.skala;
    p.x = dol.x + Math.sin(wspina) * promien - Math.cos(wspina) * luz;
    p.y = dol.y + (1 - Math.cos(wspina)) * promien - Math.sin(wspina) * luz;
    p.z = dol.z;
    if (pochyl) p.set(dol.x, dol.y, dol.z);
    r.x += (-wspina - r.x) * Math.min(1, dt * 9);
    r.z += (pochyl - r.z) * Math.min(1, dt * 9);
    ku.krok = tempo;
    ku.zwin = (pochyl ? -0.35 : -0.45) * zw.skala * (1 - ku.galop * 0.5); // grzbiet wygina się tak jak bieżnia
    ku.radosc = +(tempo > 0.8 && pedzi < 0.3);
    ku.wech = +(tempo < 0.4);
    if (u > bieg.potyka) { // łapki się plączą
      Object.assign(bieg, { wozi: true, kat: wspina, kat0: wspina, w: -vB / promien, e0: (vB / promien) ** 2 / 2 + G * (1 - Math.cos(wspina)), t: 0 });
      zw.ugnij(1.5);
    }
  }

  // ── Zabawy z graczem i czekanie: co robi w każdym z tych stanów ──
  const { smoothstep } = T.MathUtils;
  const trwa = () => STANY[stan] - czas;
  let wKulce = false, zwrot = null, podskok = 0, naPuf = null; // kłębek jeża: czy już jest kulką i trwająca zmiana postaci
  const STANY = { smutny: 16, zaglada: 16, cieszy: 1.9, podziwia: 3.2, laskotki: 2.8, smakolyk: 5.6, czapka: 2.6, ziewa: 3.4, niechce: 2.3, klebek: 5.5, ogonek: 5.4 };
  // ── Sztuczki (js/sztuczki.js): same z siebie i po dotknięciu ──
  const CO_SZTUCZKE = 12; // sam z siebie nie częściej niż co tyle sekund
  let szt = null, odSztuczki = 0, nastepna = false, poSztuczce = null, bylyPoDrodze = false, hopek = 0; // hopek: mały podskok w marszu
  let naZdarzenie = null;
  const ostatnie = []; // żeby się nie powtarzały
  const pustka = (x, z) => wolne(x, z, 8.5 * zw.skala) && Math.hypot(x - KOPIEC.x, z - KOPIEC.z) > KOPIEC.r + 6 * zw.skala;
  // czy z miejsca, w którym stoi, da się przejść `d` jednostek w kierunku `kat`
  function droznie(kat, d) {
    for (let i = 1; i <= 4; i++) {
      const o = (d * zw.skala * i) / 4;
      if (!pustka(p.x + Math.sin(kat) * o, p.z + Math.cos(kat) * o)) return false;
    }
    return true;
  }
  const kuGraczowi = () => (blisko ? przodem + 0.2 : Math.atan2(kamera.x - p.x, kamera.z - p.z));
  // Strona (-1 albo 1), w którą sztuczka się zmieści; 0, gdy brakuje miejsca.
  function stronaSztuczki(n) {
    const { tor, bokiem = 0 } = SZTUCZKI[n], los1 = Math.random() < 0.5 ? 1 : -1;
    if (!tor) return los1;
    const kat = kuGraczowi();
    for (const s of [los1, -los1]) {
      const przod = kat + s * bokiem;
      if (n === "apsik" ? droznie(przod + Math.PI, tor[0]) : (!tor[0] || droznie(przod, tor[0])) && (!tor[1] || droznie(kat - s * Math.PI / 2, tor[1]))) return s;
    }
    return 0;
  }
  // Oddaje nazwę sztuczki albo null. `co` wymusza konkretną.
  function pokazSztuczke(co = null) {
    if (skok || miejsce || worek || !zw.wspina) return null;
    const mozna = (co ? [co] : Object.keys(SZTUCZKI).filter((n) => !ostatnie.includes(n))).filter((n) => !SZTUCZKI[n].kto || SZTUCZKI[n].kto.includes(gatunek));
    while (mozna.length) {
      const i = Math.floor(Math.random() * mozna.length), [n] = mozna.splice(i, 1), s = stronaSztuczki(n);
      if (!s) continue;
      ostatnie.push(n);
      if (ostatnie.length > 4) ostatnie.shift();
      const byly = new Set();
      szt = { n, s, ile: SZTUCZKI[n].ile, x: p.x, z: p.z, kat: kuGraczowi(), przod: 0, bok: 0, raz: (c) => !byly.has(c) && !!byly.add(c) };
      szt.kier = szt.kat + s * (SZTUCZKI[n].bokiem ?? 0);
      poCelu = null;
      nastepna = false;
      nowyStan("sztuczka", szt.ile);
      return n;
    }
    return null;
  }
  function wystep(dt, ku) {
    const S = szt, u = S.ile - czas, k = zw.skala;
    SZTUCZKI[S.n].ruch(u, dt, ku, {
      zw, p, poza, r: zw.grupa.rotation, s: S.s, kat: S.kat, raz: S.raz, syp, obroc,
      powiedz: (z) => naZdarzenie?.(z),
      unies: (h) => { podskok = Math.max(0, h) * k; },
      przesun: (przod, bok) => {
        const dp = (przod - S.przod) * k, db = (bok - S.bok) * k;
        p.x += Math.sin(S.kier) * dp + Math.cos(S.kier) * db;
        p.z += Math.cos(S.kier) * dp - Math.sin(S.kier) * db;
        S.przod = przod;
        S.bok = bok;
      },
    });
  }
  function koniecSztuczki() {
    szt = null;
    odSztuczki = 0;
    if (zw.grupa.rotation.y) zw.grupa.rotation.y = roznica(zw.grupa.rotation.y, 0); // po piruetach bez nadmiarowych obrotów
    if (nastepna && !prosba && pokazSztuczke()) return true;
    const co = poSztuczce;
    poSztuczce = null;
    if (!co || prosba) return false;
    zrob(co, 0.5); // wraca do tego, dokąd szedł
    return true;
  }
  // Dotknięte zwierzątko. Oddaje nazwę sztuczki albo null, gdy jest zajęte i tylko się uśmiecha.
  function zaczepiony() {
    radosc = 1.6;
    if (stan === "sztuczka") { // jeszcze jedna zaraz po tej
      zw.ugnij(0.5);
      nastepna = true;
      return szt.n;
    }
    if (skok || miejsce || worek) return null;
    if (stan === "idzie" && poCelu) {
      // w drodze raz się zatrzyma i zaraz pójdzie dalej; pędzący i drugi raz zaczepiony tylko podskakuje
      const dokad = poCelu === "pije" ? "poidelko" : poCelu;
      if (!biegnie && !bylyPoDrodze && MIEJSCA[poCelu === "pije" ? "miska" : poCelu] && pokazSztuczke()) {
        poSztuczce = dokad;
        bylyPoDrodze = true;
        return szt.n;
      }
      if (hopek <= 0) hopek = 0.42;
      return null;
    }
    if (!bezczynny()) return null;
    bylyPoDrodze = false;
    return pokazSztuczke();
  }
  let szturch = 0, szturchy = 0, oswojony = false; // kulka jeża: jak mocno się kołysze i czy dziecko ją pogłaskało
  let pogon = null; // myszka goni ogonek: { s: w którą stronę, x, z: środek kółka, od: kąt na początku }
  let ostatniaNiespodzianka = null;
  const zacznijStan = (s) => { poCelu = null; nowyStan(s, STANY[s]); };
  function czekaj(dt, ku, doKamery, m, jeszcze) {
    if (!jeszcze) { // posprzątane: cieszy się, ale wejdzie dopiero, gdy sam zechce
      radosc = 1.9;
      zw.ugnij(1);
      return zacznijStan("cieszy");
    }
    const u = trwa(), kuRzeczy = Math.atan2(m.x - p.x, m.z - p.z), patrzy = u % 3.6 < 1.7;
    obroc(patrzy ? kuRzeczy : doKamery, dt, 5);
    ku.siad = 1;
    ku.smutek = m === KUWETA ? 1 : 0.45;
    ku.wech = +patrzy;
    // krzywi się i kręci główką
    if (m === KUWETA && u > 0.5 && u < 1.8) ku.skret = Math.sin(u * 14) * 0.55;
    return null;
  }
  const DODATKOWE = {
    sztuczka: (dt, ku) => wystep(dt, ku),
    // patrzy, jak zabawka się pojawia albo znika
    podziwia: (dt, ku) => {
      const m = zabawki?.miejsce;
      if (m) obroc(Math.atan2(m.x - p.x, m.z - p.z), dt, 6);
      ku.siad = ku.czujny = 1;
      if (zabawki?.gotowa) naZabawke();
    },
    // odmawia: siada przodem do gracza, tupie, mocno kręci główką i robi smutną minkę z opuszczonymi uszkami
    niechce: (dt, ku, kat) => {
      const u = trwa();
      obroc(kat, dt, 9);
      ku.siad = 1;
      ku.smutek = +(u < 2.1);
      ku.skret = u > 0.3 && u < 1.75 ? Math.sin((u - 0.3) * 13) * 0.85 : 0;
      // tupie łapkami, żeby było widać z daleka
      if (Math.floor(u / 0.36) !== Math.floor((u - dt) / 0.36) && u > 0.3 && u < 1.6) zw.ugnij(0.9);
    },
    // przeciąga się z łapkami daleko z przodu i szeroko ziewa
    ziewa: (dt, ku, kat) => {
      const u = trwa();
      obroc(kat + 0.7, dt, 4);
      ku.ciag = smoothstep(u, 0.2, 0.9) * (1 - smoothstep(u, 2.3, 2.9));
      ku.ziewa = smoothstep(u, 0.7, 1.2) * (1 - smoothstep(u, 2.0, 2.4));
    },
    smutny: (dt, ku, kat) => czekaj(dt, ku, kat, KUWETA, opieka.kuwetaPelna()),
    zaglada: (dt, ku, kat) => czekaj(dt, ku, kat, WANIENKA, opieka.maloPiasku()),
    cieszy: (dt, ku, kat) => {
      obroc(kat, dt, 8);
      ku.radosc = 1;
      ku.siad = 1;
      ku.macha = +(Math.sin(trwa() * 9) > 0);
    },
    // przewraca się na plecki i fika łapkami, a potem przetacza się dalej na łapki
    laskotki: (dt, ku) => {
      const u = trwa(), lezy = smoothstep(u, 0, 0.45) * (1 - smoothstep(u, 2.25, 2.7));
      poza.przechyl = ku.przechyl = u > 2.7 ? 0 : Math.PI * (smoothstep(u, 0, 0.45) + smoothstep(u, 2.25, 2.7)) + Math.sin(u * 17) * 0.45 * lezy;
      ku.macha = ku.zwin = lezy;
      ku.radosc = 1;
    },
    // Wystraszony jeż: zwija się w kulkę i drży, potem rozwija się skulony, węszy, czy już można, i dopiero wstaje.
    klebek: (dt, ku, kat, t) => {
      const u = trwa(), strach = 1 - smoothstep(u, 0.9, 1.6);
      obroc(kat, dt, u < 0.3 ? 14 : 3);
      // Zmiana postaci (życzenie autora: „puf!”): przysiad, podskok, a na szczycie obłoczek zasłania podmianę.
      if (u < dt * 1.5) { wKulce = false; zwrot = null; }
      const chceKulki = czas > 1.5;
      if (chceKulki !== wKulce && !zwrot) zwrot = { t: 0, na: chceKulki };
      ku.klebek = wKulce ? 1 : czas > 0.4 ? 0.15 : 0;
      if (zwrot) {
        const z = (zwrot.t += dt);
        ku.kuli = +(z < 0.2);
        podskok = 7 * zw.skala * Math.sin(Math.PI * smoothstep(z, 0.16, 0.58));
        if (z > 0.34 && wKulce !== zwrot.na) {
          wKulce = zwrot.na;
          poza.klebek = ku.klebek = wKulce ? 0.6 : 0.15;
          naPuf?.(wKulce);
        }
        if (z > 0.58) { zwrot = null; zw.ugnij(1); }
      }
      szturch *= Math.exp(-dt * 1.7);
      poza.fikol = ku.fikol = wKulce ? Math.sin(t * 7.5) * 0.45 * szturch + Math.sin(t * 46) * 0.02 * strach : 0;
      ku.wech = ku.czujny = +(!wKulce && !zwrot && !chceKulki);
      if (oswojony && czas < 1.5) radosc = 1;
    },
    // Myszka zauważa swój ogonek, goni go w kółko, a potem siada i kręci jej się w główce.
    ogonek: (dt, ku) => {
      const u = trwa(), { s, od } = pogon, r = zw.grupa.rotation, R = 5 * zw.skala, w = smoothstep(u, 0.75, 3.5), goni = 1 - smoothstep(u, 3.3, 3.7);
      const bylo = [p.x, p.z];
      r.y = od + s * PI2 * 3 * w;
      p.x = pogon.x - s * R * Math.cos(r.y);
      p.z = pogon.z + s * R * Math.sin(r.y);
      const droga = Math.hypot(p.x - bylo[0], p.z - bylo[1]);
      faza += Math.min(dt * 26, zw.krokZaDroge(droga * 2, 0, poza.krok));
      ku.krok = 0.85 * smoothstep(u, 0.7, 0.95) * (1 - smoothstep(u, 3.1, 3.5));
      ku.goni = s * goni;
      ku.wygiecie = s * 0.4 * goni;
      ku.skret = s * 0.75 * goni;
      ku.siad = +(u > 3.5);
      ku.zawrot = smoothstep(u, 3.5, 3.8) * (1 - smoothstep(u, 4.8, 5.3));
      ku.radosc = +(u > 0.7);
      if (ku.krok > 0.5 && Math.random() < dt * 14) drobinki.sypnij(p.x, wys(p.x, p.z) + 0.6, p.z, { sila: 6 });
    },
    // staje słupka, bierze w łapki i chrupie
    smakolyk: (dt, ku, kat, t) => {
      obroc(kat, dt, 8);
      const u = trwa();
      ku.siad = 1;
      ku.wech = +(u < 0.7);
      skub(u - 0.6, ku);
      okruszek(dt, ku, false);
      ku.policzki = smoothstep(u, 1.6, 4.6) * (0.85 + 0.15 * Math.sin(t * 21));
    },
    // stoi w domku tyłem do nas i wysypuje ziarenka z policzków
    chowa: (dt, ku) => {
      obroc(DOMEK.obrot + Math.PI, dt);
      ku.kuli = 1;
      ku.siega = 0.45 * smoothstep(zw.skala, 0.45, 0.8);
      if (worek && czas < worek * NA_WYSYP + 0.2) odloz(1);
    },
    czapka: (dt, ku, kat) => {
      obroc(kat, dt, 8);
      ku.siad = 1;
      ku.czapka = 1;
      ku.radosc = +(trwa() < 1.4);
      ku.skret = Math.sin(trwa() * 3) * 0.3;
    },
    glaskany: (dt, ku, kat, t) => {
      obroc(kat + 0.25, dt, 4);
      ku.siad = 1;
      ku.radosc = 1; // mruży oczy
      ku.skret = Math.sin(t * 2.2) * 0.3;
    },
  };
  const zajety = () => !!skok || !!miejsce || stan === "spi";
  // nic szczególnego nie robi: siedzi, węszy, łazi bez celu albo jest głaskany
  const bezczynny = () => (skok ? !skok.nowe : ["siedzi", "wacha", "glaskany"].includes(stan) || (stan === "idzie" && !poCelu));

  let przodem = 0;
  // swiat: { kamera: Vector3, blisko, przodem } – skąd patrzymy i czy trwa zbliżenie
  function ruch(dt, t, swiat) {
    blisko = swiat.blisko || swiat.pozuje; // przy wyborze umaszczenia zachowuje się jak w zbliżeniu
    przodem = swiat.przodem;
    const doKamery = Math.atan2(swiat.kamera.x - p.x, swiat.kamera.z - p.z), r = zw.grupa.rotation;
    czas -= dt;
    odSztuczki += dt;
    if (szt && stan !== "sztuczka" && !skok) szt = null; // przerwana
    for (const k in ochota) ochota[k] = Math.min(1, ochota[k] + dt / NABIERA[k]);
    odmowilOd += dt;
    for (const k in minelo) minelo[k] += dt;
    if (ZAJECIA[stan]) minelo[ZAJECIA[stan]] = 0;
    najedzony = Math.max(0, najedzony - dt / 40);
    kamera.copy(swiat.kamera);
    pilnujProsby(dt, blisko);
    if (stan === "szuka") czas = Math.max(czas, 0.1); // najpierw wyjmie główkę z kopca
    if (bieg?.wozi && stan === "biega") czas = Math.max(czas, 0.1); // z koła zejdzie, dopiero gdy stanie
    if (czas <= 0) {
      if (stan === "siusia") toaleta.zalatw(opieka.zalatwil());
      if (stan === "kapie") opieka.wykapal();
      if (stan === "je") opieka.zjadl(miejsce === MIEJSCA.zapas ? 0.04 : undefined);
      if (stan === "sztuczka" && koniecSztuczki());
      else if (stan === "je" && miejsce === MIEJSCA.zapas) nowyStan("chomikuje", MIEJSCA.zapas.ile);
      else if (worek && (probyZapasu < 4 || (worek = 0))) zanies(); // z pełnymi policzkami biegnie do domku, także w zbliżeniu
      else if (stan === "cieszy" && !blisko) losujCel();
      else if (stan === "niechce" && poNiechce && !blisko) {
        const f = poNiechce;
        poNiechce = null;
        f();
      } else if (stan === "czapka") nowyStan("otrzep", 0.9);
      else if (stan === "otrzep" && poOtrzepaniu) {
        const f = poOtrzepaniu;
        poOtrzepaniu = null;
        f();
      } else if (blisko && stan === "spi") nowyStan("spi", 6); // podglądany śpi dalej
      else if (blisko && !miejsce && naZabawke());
      else if (blisko && !swiat.pozuje && odSztuczki > 9 && Math.random() < 0.35 && pokazSztuczke());
      else if (blisko) {
        const l = Math.random();
        if (stan !== "siedzi" || l > 0.55) nowyStan("siedzi", 3.5);
        else if (l < 0.12 && !miejsce) zacznijStan("ziewa");
        else nowyStan("myje", los(3.5, 8));
      }
      else cosNowego();
    }
    // W domku jest za nisko, żeby siedzieć słupka (główka przebijała ścianę): umie tam tylko spać i chować ziarenka.
    if (!skok && (miejsce === MIEJSCA.domek || miejsce === MIEJSCA.spizarnia) && !["spi", "chowa"].includes(stan)) wyskocz(() => nowyStan("siedzi", 3.5), true);
    const ku = {
      siad: +["siedzi", "myje", "pije", "je", "chomikuje"].includes(stan), krok: 0, mycie: +(stan === "myje"), wech: +(stan === "wacha"), pije: +(stan === "pije"),
      radosc: +(radosc > 0), kuli: 0, macha: 0, otrzep: +(stan === "otrzep"), lot: 0, przechyl: 0, wygiecie: 0, goni: 0, skret: 0, drapie: 0, zwin: 0, spi: +(stan === "spi"), siega: 0, je: 0, kes: 0, policzki: 0, czujny: 0, ped: 0, smutek: 0, czapka: 0, galop: 0, ciag: 0, ziewa: 0, boczek: 0, kulka: 0, fikol: 0, trzyma: 0, zawrot: 0, gryzie: 0, przebiera: 0, wpycha: 0, klebek: 0, krzywi: 0, papa: 0, zaslania: 0, nisko: +(stan === "spi"),
      kolo: +(miejsce === MIEJSCA.kolowrotek || skok?.nowe === MIEJSCA.kolowrotek), wKole: +(stan === "biega"), // długi ogonek myszki idzie wtedy w górę
      worek: Math.sqrt(worek / 5), // policzki pełne ziarenek, aż do spiżarni
    };
    wspin = null;
    let ukryte = false;
    // przerwane fikołki wracają na łapki najkrótszą drogą
    if (!["kapie", "laskotki", "biega", "sztuczka"].includes(stan) && poza.przechyl > Math.PI) poza.przechyl -= Math.PI * 2;
    if (stan !== "kapie" && stan !== "sztuczka" && Math.abs(poza.fikol) > Math.PI) poza.fikol -= Math.PI * 2 * Math.sign(poza.fikol);

    if (stan === "idzie" && !poCelu && zabawki?.zaprasza && !blisko) naZabawke(); // spacerował bez celu, a zabawka już czeka
    if (stan === "idzie") {
      const d = trasa ? trasaKu() : omijaj(p.x, p.z, cel.x, cel.y, 12 * zw.skala);
      // przy wlocie do pnia bywa ciasno: gdy utknie tuż obok, po prostu do niego podchodzi
      if (d < (poCelu === "zabawka" ? (bezPostepu > 0.5 ? 34 : 4) * zw.skala : poCelu === "kolowrotek" ? 7 : poCelu === "kopiec" ? 3 : 0.8)) { // tam może wskoczyć z daleka
        const co = poCelu, m = MIEJSCA[co];
        poCelu = null;
        if ((co === "kuweta" && opieka.kuwetaPelna()) || (co === "wanienka" && opieka.maloPiasku())) zacznijStan(CZEKA[co]);
        else if (co === "zabawka") {
          if (zabawki.gotowa) zacznijZabawke();
          else if (zabawki.zaprasza) zacznijStan("podziwia"); // jeszcze się czaruje
          else czas = 0;
        } else if (co === "kopiec" && KOPIEC.znika) { nowyStan("siedzi", 2); prosba = co; prosbaOd = 0; } // trociny właśnie się wymieniają: poczeka na nowy kopiec
        else if (co === "kopiec" && szukaZiarenka) zacznijSzukanie();
        else if (m) skocz(m.droga(), m, () => zacznij(m));
        else if (co === "pije") { ochota.poidelko = 0; nowyStan("pije", 5); }
        else czas = 0;
      } else {
        if (biegnie) { // pędzi prosto do zabawy, a trociny lecą spod łapek
          doPrzerwy = 9;
          zryw = 1.85;
          if (v > zw.predkosc && Math.random() < dt * 22) drobinki.sypnij(p.x - Math.sin(r.y) * 8 * zw.skala, wys(p.x, p.z) + 0.6, p.z - Math.cos(r.y) * 8 * zw.skala, { kierunek: r.y + Math.PI, rozrzut: 0.5, sila: 8 });
        }
        // biegnie zrywami: nagle staje jak wryty i nasłuchuje albo węszy, potem znów rusza pędem
        if (przerwa > 0) przerwa -= dt;
        else if ((doPrzerwy -= dt) < 0 && d > 12) {
          zastyga = Math.random() < 0.55;
          przerwa = zastyga ? los(0.6, 1.7) : los(0.45, 1.1);
          doPrzerwy = los(0.7, 2.6);
          zryw = Math.random() < 0.4 ? los(0.55, 0.8) : los(1.05, 1.5); // raz drepcze, raz pędzi
        }
        const stoi = przerwa > 0;
        // gdyby coś zagrodziło drogę, po chwili wymyśla sobie co innego
        const zostalo = trasa ? d * 0.01 + trasa.length * 4 + Math.hypot(trasa[0][0] - p.x, trasa[0][1] - p.z) : d; // droga dookoła na początku oddala od celu
        if (zostalo < najblizej - 0.5) { najblizej = zostalo; bezPostepu = 0; }
        else if (!stoi && (bezPostepu += dt) > 1.2 && !trasa && zaplanujTrase()) { najblizej = 1e9; bezPostepu = 0; } // utknął: szuka drogi dookoła
        else if (!stoi && bezPostepu > 2.2 && poCelu === "zabawka") { bezPostepu = 0; return innaDroga(); }
        else if (!stoi && bezPostepu > (trasa ? 1.5 : 5)) { poCelu = null; czas = 0; bezPostepu = 0; }
        const skret = stoi ? 0 : obroc(Math.atan2(D.x, D.y), dt, 7);
        const vKu = stoi ? 0 : Math.min(zw.predkosc * zryw, 5 + d * 2) * Math.max(0.12, Math.cos(Math.min(1.5, skret)));
        const vByla = v;
        v += (vKu - v) * Math.min(1, dt * (stoi ? 17 : 9));
        ku.ped = Math.max(-1, Math.min(1, (v - vByla) / Math.max(dt, 0.001) / (zw.predkosc * 5)));
        // idzie tam, gdzie patrzy; tuż przed celem prosto na cel
        const prosto = Math.max(0, 1 - d / 7), kx = Math.sin(r.y) * (1 - prosto) + D.x * prosto, kz = Math.cos(r.y) * (1 - prosto) + D.y * prosto;
        const droga = Math.min(d, v * dt);
        p.x += kx * droga;
        p.z += kz * droga;
        ku.galop = zw.wspina ? (zryw > 1 && v > zw.predkosc * 0.5 ? 1 : 0) : T.MathUtils.smoothstep(v / zw.predkosc, 0.8, 1.15); // dopiero gdy pędzi
        faza += zw.krokZaDroge(droga, poza.galop, poza.krok);
        ku.krok = Math.min(1, v / (zw.predkosc * 0.6));
        ku.wech = +(stoi && !zastyga);
        ku.czujny = +(stoi && zastyga);
      }
    } else v = 0;

    if (stan !== "biega" && !skok?.brzeg && !skok?.nurek && !skok?.droga[skok.i].jazda) { r.x -= r.x * Math.min(1, dt * 9); r.z -= r.z * Math.min(1, dt * 9); }
    if (stan === "skacze") {
      const s = skok, c = s.droga[s.i], a = s.z0;
      const przezBrzeg = !!zw.wspina && (c.brzeg !== undefined || !!c.przezRant);
      if (przezBrzeg && !s.brzeg) {
        s.brzeg = zaplanuj(a, c, znajdzBrzeg(a, c), !s.nowe && !c.przezRant, !!s.nowe && !c.przezRant);
        s.ile = s.brzeg.ile;
      }
      if (c.nurek) s.nurek ??= zaplanujNurka(a, c);
      if (c.kolko) s.kolko ??= zaplanujKolko(a, c);
      if (c.jazda) s.ile = 1e4; // trwa, aż sama się skończy
      s.ile ??= s.kolko ? s.kolko.ile * (c.prosto ? 0.55 : 1) : s.nurek ? s.nurek.ile : c.ile ? c.ile : c.brzeg !== undefined ? 0.85 : !c.gora ? 1.5 : 0.36 + Math.hypot(c.x - a.x, c.z - a.z) * 0.007;
      // kat: np. pod daszek wchodzi tyłem; do kołowrotka obraca się już schodząc z obręczy
      const bokiem = przezBrzeg && c.przezRant && s.nowe && s.t * s.ile > s.brzeg.tw + s.brzeg.tc * 0.74;
      const przeciska = c.ciasno && u1(p) ? 1 : c.rant ? 0.5 : 0;
      ciasno += (przeciska - ciasno) * Math.min(1, dt * 7);
      const krzywo = c.jazda || ((s.nurek || s.kolko) && s.t >= 0) ? 0 : obroc(bokiem ? Math.PI / 2 : c.kat === "kamera" ? doKamery : c.kat ?? Math.atan2(c.x - a.x, c.z - a.z), dt, przezBrzeg ? (bokiem ? 5 : 7) : c.stoi ? 4.5 : 12);
      if (c.jazda) s.t = c.jazda(dt, ku, doKamery) ? 1 : 0;
      else s.t += dt / (s.t < 0 ? 1 : s.ile);
      if (przezBrzeg && krzywo > 0.12 && !bokiem && s.t > -0.02 && s.t < 0.04) s.t = -0.01; // najpierw staje przodem do brzegu
      if (s.nurek && s.t < 0) { // celuje: przysiada i kręci kuperkiem
        ku.kuli = 1;
        r.z = Math.sin(t * 27) * 0.075 * T.MathUtils.smoothstep(s.t, -0.42, -0.3);
      } else if (s.t < 0) { ku.kuli = +!(przezBrzeg || s.kolko || c.stoi); ku.siad = +(!!c.siad || !!c.wstaje || (przezBrzeg && !s.nowe && !c.przezRant)); }
      else {
        const u = Math.min(1, s.t);
        if (c.jazda); // już się poruszył
        else if (s.nurek) nurkuj(s, u, dt, t, ku);
        else if (s.kolko) wDomku(s, u, dt, t, ku);
        else if (przezBrzeg) wspinaj(s, c, a, c.rant ? wDziupli(c, u, s.brzeg) : u, ku);
        else if (c.stoi) { // na pniu cieszy się i macha, a przed wlotem zawraca w miejscu
          ku.siad = c.siad ?? 0;
          ku.krok = c.zawraca ? 0.55 : 0;
          if (c.zawraca) faza += dt * 9;
          if (c.cieszy) { ku.radosc = 1; ku.macha = +(u > 0.25 && u < 0.85 && Math.sin(u * 22) > -0.3); }
        }
        else if (c.brzeg !== undefined) {
          // nad brzegiem: najpierw w górę, potem na drugą stronę i w dół
          const { smoothstep } = T.MathUtils, w = smoothstep(u, 0.14, 0.74), szczyt = c.brzeg + 2.5, wGore = smoothstep(u, 0, 0.34), wDol = smoothstep(u, 0.72, 1);
          p.set(a.x + (c.x - a.x) * w, wDol > 0 ? szczyt + (c.y - szczyt) * wDol : a.y + (szczyt - a.y) * wGore, a.z + (c.z - a.z) * w);
          ku.lot = 0.55 * (smoothstep(u, 0, 0.12) - smoothstep(u, 0.22, 0.4)) - 0.35 * smoothstep(u, 0.75, 0.95);
          ku.siad = s.nowe ? smoothstep(u, 0.42, 0.62) : 1 - smoothstep(u, 0.34, 0.54);
        } else if (!c.gora) {
          // przez wycięte wejście albo do miski, po ziemi
          p.set(a.x + (c.x - a.x) * u, a.y + (c.y - a.y) * u, a.z + (c.z - a.z) * u);
          faza += zw.krokZaDroge(Math.hypot(c.x - a.x, c.z - a.z) * dt / s.ile) * (c.tylem ? -1 : 1);
          ku.krok = 0.7;
          if (c.ciasno) { // przeciska się: niżej na łapkach i kręci kuperkiem
            p.y = wys(p.x, p.z);
            ku.kuli = ciasno;
            ku.wygiecie = Math.sin(t * 9) * 0.1 * ciasno;
          }
          ku.siad = c.siad ?? +(u < (c.wstaje ?? 0));
          if (c.schyla && u < 0.55) { ku.kuli = 1; ku.nisko = 1; ku.siega = 0.3 * T.MathUtils.smoothstep(zw.skala, 0.45, 0.8); }
        } else {
          p.set(a.x + (c.x - a.x) * u, a.y + (c.y - a.y) * u + 4 * u * (1 - u) * c.gora, a.z + (c.z - a.z) * u);
          ku.lot = Math.max(-1, Math.min(1, (c.y - a.y) / 25 + (1 - 2 * u) * 0.9));
        }
        if (u === 1) {
          if (!c.plynnie && !c.jazda) zw.ugnij(przezBrzeg ? 0.4 : 1);
          if (++s.i < s.droga.length) Object.assign(s, { t: -(c.postoj ?? 0.2), z0: p.clone(), ile: undefined, brzeg: undefined });
          else {
            miejsce = s.nowe;
            skok = null;
            if (s.nurek) { p.x = KOPIEC.x; p.z = KOPIEC.z; } // schowany: kopiec rusza dokładnie stąd, gdzie stoi
            if (s.kolko) zw.grupa.scale.setScalar(zw.skala);
            else if (s.nurek) r.x = r.z = 0;
            else if (c.gora !== 0 && !c.siad) for (let i = 0; i < 12; i++) drobinki.sypnij(p.x, p.y + 0.5, p.z, { piasek: miejsce?.podloga !== undefined, sila: 7, dno: miejsce?.podloga });
            if (c.konczy) { zabawki.znikaj(); radosc = 1.5; }
            s.potem();
          }
        }
      }
    } else if (stan === "kopiec") {
      wKopcu(dt, t, doKamery);
      ku.siad = 1;
      if (kop) {
        ku.wech = +(kop.faza === "glowka" && kop.t > 0.5 && kop.t < 1.2);
        ku.skret = kop.faza === "glowka" ? Math.sin(kop.t * 2.6) * 0.5 : 0;
        ukryte = gl > 26 * zw.skala;
      }
    } else if (stan === "szuka") szukaj(dt, ku, t);
    else if (stan === "biega") wKolowrotku(dt, ku);
    else if (stan === "spi") obroc(DOMEK.obrot, dt);
    else if (stan === "kapie") {
      kapiel(dt, ku, blisko ? przodem : doKamery);
    } else if (stan === "siusia") {
      const kat = KUWETA.kryje ? KUWETA.obrot : Math.atan2(-KUWETA.x, -KUWETA.z) + 0.25;
      obroc(kat, dt);
      ku.siad = KUWETA.kryje ? 0 : 1;
    } else if (stan === "pije") {
      obroc(Math.PI / 2, dt);
      opieka.wypil(dt * 0.012);
    } else if (stan === "je") {
      // sięga do miski, siada z chrupką w łapkach i skubie ją do końca; policzki robią się coraz pełniejsze
      const u = KESY * NA_KES - czas, f = u % NA_KES, nr = Math.floor(u / NA_KES);
      if (nr !== ktorySmak) { // za każdym razem inny smakołyk
        ktorySmak = nr;
        smak = SMAKOLYKI[(SMAKOLYKI.indexOf(smak) + 1 + Math.floor(Math.random() * (SMAKOLYKI.length - 1))) % SMAKOLYKI.length];
      }
      ku.siega = +(f < 0.55);
      obroc(f > 0.6 && f < 4.75 ? 0.95 : 0, dt, 5); // ze zdobyczą odwraca się bokiem, żeby miska jej nie zasłaniała
      skub(f - 0.45, ku);
      ku.policzki = Math.min(1, (u + 1) / (KESY * NA_KES)) * (0.85 + 0.15 * Math.sin(t * 21));
      okruszek(dt, ku, true);
    }
    else if (stan === "chomikuje") {
      // raz za razem: sięga do miski, bierze ziarenko w łapki i całe wpycha do policzka
      const u = ileZiaren * NA_ZIARNO + PO_ZIARNIE - czas, nr = Math.floor(u / NA_ZIARNO), f = u - nr * NA_ZIARNO, bierze = nr < ileZiaren;
      if (nr !== ktorySmak && bierze) {
        ktorySmak = nr;
        smak = ZIARNA[Math.floor(Math.random() * ZIARNA.length)];
      }
      ku.siega = +(bierze && f < 0.38);
      ku.je = +(bierze && f > 0.3 && f < 1.1);
      poza.kes = ku.kes = +(bierze && f > 0.36 && f < 1.02);
      poza.wpycha = ku.wpycha = smoothstep(f, 0.74, 1.02);
      ku.gryzie = +(bierze && f > 0.62 && f < 1);
      obrotSmaku = 0;
      obroc(0.5, dt, 5);
      if (bierze && f > 1.02 && worek <= nr) {
        worek = nr + 1;
        wPoliczkach.push(smak);
        poza.policzki = 1; // policzek podskakuje
        zw.ugnij(0.35);
        opieka.zjadl(NA_ZIARENKO);
      }
      ku.radosc = +!bierze;
    } else if (stan === "otrzep") {
      if (Math.random() < dt * 40) drobinki.sypnij(p.x + los(-2, 2), p.y + 8 * zw.skala, p.z + los(-2, 2), { sila: 8 });
    } else if (DODATKOWE[stan]) DODATKOWE[stan](dt, ku, blisko ? przodem + 0.2 : doKamery, t);
    else if (stan === "siedzi" || stan === "myje") obroc((blisko ? przodem + 0.3 : doKamery + 0.45) - poza.boczek * 1.05, dt, 5); // myjąc boczek odwraca się tak, żeby było widać buzię

    // w kuwecie i wanience obraca się wokół własnego środka, żeby nie zahaczać o ścianki
    const naczynie = miejsce === MIEJSCA.wanienka ? WANIENKA : miejsce === MIEJSCA.kuweta && !KUWETA.kryje ? KUWETA : null;
    if (naczynie && stan !== "skacze" && stan !== "kapie") {
      const c = srodek(naczynie, 3, r.y);
      p.x = c.x;
      p.z = c.z;
      ku.siad = 1;
    }
    if (!miejsce && !["skacze", "kopiec", "szuka", "pije"].includes(stan)) odsunCialo();
    if (!["skacze", "kopiec", "szuka", "kapie", "biega"].includes(stan)) p.y = miejsce ? miejsce.podloga ?? wys(p.x, p.z) : wys(p.x, p.z);
    if (hopek > 0) {
      podskok = Math.max(podskok, 5 * zw.skala * Math.sin((Math.PI * hopek) / 0.42));
      if ((hopek -= dt) <= 0) zw.ugnij(0.8);
    }
    p.y += podskok; // jeż przy zmianie w kulkę i z powrotem
    podskok = 0;
    // mycie: najpierw buzia, potem futerko na boku
    if (stan === "myje") {
      if (stanBoku === null) stanBoku = { u: 0, s: Math.random() < 0.5 ? -1 : 1 };
      stanBoku.u += dt;
      if (stanBoku.u > 3 && czas > 0.4) { ku.boczek = stanBoku.s; ku.mycie = 0; }
    } else stanBoku = null;
    zakret += ((bieg?.wozi && stan === "biega" ? 0 : roznica(r.y, katPrzed) / Math.max(dt, 0.001)) - zakret) * Math.min(1, dt * 10);
    katPrzed = r.y;
    radosc = Math.max(0, radosc - dt);
    if (stan === "siedzi") {
      ku.skret = blisko ? -0.22 : -0.3;
      // co kilka sekund wyciąga się w słupku i nasłuchuje albo węszy w powietrzu
      if (!postawa || (postawa.za -= dt) < 0) postawa = postawa?.co ? { co: null, za: los(1.5, 5) } : { co: Math.random() < 0.6 ? "czujny" : "wech", za: los(0.7, 1.8) };
      if (postawa.co && !radosc) ku[postawa.co] = 1;
    } else postawa = { co: null, za: los(0.8, 2.5) };
    if (swiat.smrodek && !skok && !miejsce && (stan === "siedzi" || stan === "wacha")) {
      if ((krzywiZa -= dt) < -1.7) krzywiZa = los(3, 6);
      if (krzywiZa < 0) { ku.krzywi = 1; ku.smutek = 0.45; ku.wech = ku.czujny = 0; }
    }
    for (const k in ku) poza[k] += (ku[k] - poza[k]) * Math.min(1, dt * (["lot", "kuli", "ped", "czujny", "gryzie", "klebek", "zaslania"].includes(k) ? 18 : k === "krok" ? 11 : k === "boczek" ? 4.5 : 7));
    // zerka na gracza, z bliska częściej
    const gracz = { bok: roznica(doKamery, r.y) - poza.skret, gora: Math.atan2(swiat.kamera.y - p.y - 15 * zw.skala, Math.hypot(swiat.kamera.x - p.x, swiat.kamera.z - p.z)), chec: blisko ? 0.55 : 0.25 };
    if (ciasno > 0.001) { // w pniu robi się węższy i odrobinę dłuższy
      if (stan !== "skacze") ciasno = Math.max(0, ciasno - dt * 4);
      zw.grupa.scale.set(1 - 0.08 * ciasno, 1 - 0.07 * ciasno, 1 + 0.05 * ciasno).multiplyScalar(zw.skala);
    }
    zw.grupa.position.copy(p);
    zw.poza({ ...poza, faza, zakret, t, gracz, wspin, smak, obrotSmaku, promienKola: KOLO.pochyl ? 0 : KOLO.promien / zw.skala }, dt);
    if (naprowadz) {
      p.add(naprowadz(zw.srodek(new T.Vector3())));
      zw.grupa.position.copy(p);
      naprowadz = null;
    }
    zw.grupa.visible = !ukryte;
    if (KOPIEC.rodzaj === "liscie") ruchListkow(dt);
    zw.puszek(swiat.wlos - swiat.wlos * T.MathUtils.smoothstep(swiat.kamera.distanceTo(p) / zw.skala, 130, 300)); // włoski tylko z bliska
    sen(dt, t, poza.spi > 0.8, p.x + Math.sin(r.y) * 14 * zw.skala, p.y + 11 * zw.skala, p.z + Math.cos(r.y) * 14 * zw.skala, zw.skala);
    poidelko.ruch(dt, t, poza.pije > 0.8);
  }
  ustawEtap(etap);

  return {
    // Pojawiła się zabawka: jeśli nic nie robi, siada i patrzy, a potem do niej biegnie.
    zobaczZabawke() {
      if (skok || miejsce || stan === "pije" || stan === "je" || stan === "sztuczka" || worek) return; // najpierw kończy to, co robi, zabawka poczeka
      zw.ugnij(0.7);
      zacznijStan("podziwia");
    },
    // świeże trociny: daje nura do kopca, a jeśli czymś się zajmuje, to zaraz potem
    swiezeTrociny() {
      radosc = 1.6;
      if (stan === "kopiec") return;
      samNurek = true;
      if (zajecie() || miejsce || skok || worek) { prosba = "kopiec"; prosbaOd = 0; } else zrob("kopiec", 1);
    },
    get wspina() { const c = skok?.droga[skok.i]; return c?.wychodzi ? "gora" : c?.zerka ? "zerka" : null; },
    get zajete() { return zajecie(); },
    get zajety() { return (zajecie() ?? "zabawka") !== "zabawka"; },
    get wKopcu() { return stan === "kopiec" || miejsce === MIEJSCA.kopiec || !!skok?.nurek; },
    get wPniu() { return !!skok && ciasno > 0.3; },
    get trasa() { return trasa; },
    get wspin() { return wspin; },
    get nudziSie() { return !skok && !miejsce && !poCelu && ["idzie", "siedzi", "wacha", "myje"].includes(stan) && zadbany(); },
    get worek() { return worek; },
    ruch, ustawEtap, popros,
    umaszcz(klucz) {
      umaszczenie = klucz;
      zw.pomaluj(malowanie(klucz, numer));
    },
    // staje do oglądania: wychodzi z domku, koła czy kopca i siada przodem
    pozuj() {
      prosba = null;
      if (skok) return;
      if (miejsce) return wyskocz(() => nowyStan("siedzi", 3.5), true);
      poCelu = null;
      nowyStan("siedzi", 3.5);
    }, ochota, idzDo, idzPic, idzJesc, nowyStan, losujCel,
    pozycja: p,
    get chlap() { return ostatniChlap; },
    get wozi() { return !!bieg?.wozi; }, get zawrot() { return poza.zawrot; },
    get cel() { return [cel.x, cel.y, poCelu]; },
    get stan() { return stan; }, get czas() { return czas; }, get zw() { return zw; }, get kop() { return kop; },
    get chrupie() { return (stan === "je" || stan === "smakolyk") && poza.gryzie > 0.5; },
    get bieg() { return bieg; },
    get miejsce() { return Object.keys(MIEJSCA).find((k) => MIEJSCA[k] === miejsce) ?? null; },
    // poziom, na którym zwierzątko widać (także gdy jest zakopane)
    gruntY: () => (stan === "kopiec" ? wys(p.x, p.z) - 9 * zw.skala : skok?.nurek ? Math.max(p.y, wys(p.x, p.z) - 9 * zw.skala) : p.y),
    // sen ze zmęczenia: od razu leży w domku z główką na progu, cokolwiek przed chwilą robił
    zasnij() {
      odloz(worek);
      skok = kop = bieg = prosba = poNiechce = poOtrzepaniu = poCelu = null;
      biegnie = false;
      ciasno = v = radosc = hopek = 0;
      szt = poSztuczce = null;
      nastepna = false;
      miejsce = MIEJSCA.domek;
      const [c] = miejsce.droga();
      p.set(c.x, c.y, c.z);
      zw.grupa.rotation.set(0, DOMEK.obrot, 0);
      zw.grupa.scale.setScalar(zw.skala);
      nowyStan("spi", 1e9);
    },
    // Inne zwierzątko w tym samym miejscu (gra.js robi przy tym „puf!”). `przelacz` podmienia stan opieki,
    // gdy to obecne już wszystko odłożyło. Z domku, koła czy zabawki nowe trafia na najbliższe wolne trociny.
    zamien(g, e, przelacz) {
      odloz(worek);
      worek = 0;
      wPoliczkach.length = 0;
      przelacz();
      skok = kop = bieg = szuk = prosba = poNiechce = poOtrzepaniu = poCelu = miejsce = trasa = wspin = stanBoku = naprowadz = umaszczenie = szt = poSztuczce = null;
      hopek = 0;
      nastepna = false;
      biegnie = oswojony = false;
      ciasno = v = radosc = gl = vGl = zListkami = najedzony = szturch = szturchy = 0;
      for (const k in poza) poza[k] = 0;
      for (const k in ochota) ochota[k] = los(0.3, 1);
      const kat = zw.grupa.rotation.y;
      ustawEtap(e, g);
      let q = [0, 8];
      const r = 11 * zw.skala, dobre = (x, z) => wolne(x, z, r) && Math.hypot(x - KOPIEC.x, z - KOPIEC.z) > KOPIEC.r + r * 0.6;
      szukaj: for (let d = 0; d < 120; d += 5) for (let i = 0; i < (d ? 16 : 1); i++) {
        const x = p.x + Math.sin(i * 0.3927) * d, z = p.z + Math.cos(i * 0.3927) * d;
        if (dobre(x, z)) { q = [x, z]; break szukaj; }
      }
      p.set(q[0], wys(...q), q[1]);
      zw.grupa.position.copy(p);
      zw.grupa.rotation.set(0, kat, 0);
      radosc = 1.6;
      nowyStan("siedzi", 3);
    },
    // kopiec wraca do zwykłej wielkości (zabawka mogła go rozsypać na miarę poprzedniego zwierzątka)
    // k: 0..1, przy wymianie trocin znika i usypuje się od nowa
    ulozKopiec(k = 1) { przesunKopiec(KOPIEC.x, KOPIEC.z, wysKopca() * k, rKopca() * Math.max(0.05, Math.sqrt(k))); },
    // Wychodzi z kopca przed wymianą trocin; wołane co klatkę, oddaje true, dopóki jeszcze w nim siedzi albo właśnie skacze.
    zejdzZKopca() {
      if (stan === "szuka") {
        if (szuk.u < SZUKANIE.wtyka) { szuk = null; zw.grupa.rotation.x = zw.grupa.rotation.z = 0; nowyStan("siedzi", 5); return false; }
        if (szuk.u > SZUKANIE.wierci && szuk.u < SZUKANIE.wychodzi) szuk.u = SZUKANIE.wychodzi;
        return true;
      }
      if (skok) return miejsce === MIEJSCA.kopiec || skok.nowe === MIEJSCA.kopiec || !!skok.nurek;
      if (miejsce !== MIEJSCA.kopiec) return false;
      wyskocz(() => nowyStan("siedzi", 5), true);
      return true;
    },
    // pobudka: jeszcze chwilę leży, a potem wyskakuje z domku jak po zwykłej drzemce
    wstan() { if (stan === "spi") { radosc = 3; nowyStan("spi", 1.2); } },
    ziewnij() { if (bezczynny() && !skok && !miejsce) zacznijStan("ziewa"); },
    // kamera przybliża lub oddala: chodzenie się kończy, zabawa trwa dalej
    zatrzymaj(ile) {
      if (poCelu === "zabawka" || stan === "podziwia") return; // zabawka jest tylko na chwilę
      if (!bezczynny()) return; // zaczęta czynność i droga do niej trwają dalej
      poCelu = null;
      if (skok) nowyStan("siedzi", 2);
      else nowyStan("siedzi", ile);
    },
    // Kliknięcie w kopiec: najpierw wystawia główkę, a gdy już wystaje, za każdym razem jest inna niespodzianka:
    // wyskok z trocinami na głowie albo „a kuku” w innym miejscu.
    // Oddaje nazwę tego, co się stało, albo null, gdy zwierzątka nie ma w kopcu.
    zaczepWKopcu(co) {
      if (!kop || skok) return null;
      if (kop.faza !== "glowka") {
        if (kop.szybko) return null;
        Object.assign(kop, { faza: "glowka", t: 0.01, ile: 4, v: 0 });
        return "glowka";
      }
      const inne = ["wyskok", "kuku"].filter((n) => n !== ostatniaNiespodzianka);
      co ??= inne[Math.floor(Math.random() * inne.length)];
      ostatniaNiespodzianka = co;
      radosc = 1.6;
      if (co === "kuku") {
        Object.assign(kop, { faza: "jedzie", t: 0, cel: null, szybko: true });
        kop.razy = Math.max(kop.razy, 2);
      } else wyskocz(() => zacznijStan("czapka"), true);
      return co;
    },
    set naZdarzenie(f) { naZdarzenie = f; }, // f(nazwa): dźwięki i obrazki do sztuczek robi gra.js
    get sztuczka() { return stan === "sztuczka" ? szt?.n ?? null : null; },
    pokazSztuczke, zaczepiony,
    set naPuf(f) { naPuf = f; }, // f(czy zwinął się w kulkę): obłoczek i dźwięk robi gra.js
    // Stuknięcie z bliska. Jeża straszy: zwija się w kulkę (oddaje "klebek"), a stukany znowu kołysze się i siedzi w niej dłużej.
    laskotki() {
      if (zw.zwijaSie && stan === "klebek") {
        szturch = 1;
        oswojony = false;
        if (szturchy++ < 4) czas = Math.max(czas, 3.5); // nie w nieskończoność
        return "klebek";
      }
      if (zw.zwijaSie && bezczynny() && !skok && !miejsce) {
        szturch = 0.5;
        szturchy = 0;
        radosc = 0;
        oswojony = false;
        zacznijStan("klebek");
        return "klebek";
      }
      radosc = 1.6;
      if (!bezczynny() || skok) return false; // zaczętej czynności nie przerywa
      if (zw.dlugiOgon) { // myszka zamiast fikać goni swój ogonek; stuknięta w trakcie dokańcza kółka
        if (stan === "ogonek" && trwa() < 3.7) return true;
        const start = () => {
          const s = stan === "ogonek" ? -pogon.s : Math.random() < 0.5 ? 1 : -1, od = zw.grupa.rotation.y, R = 5 * zw.skala;
          pogon = { s, od, x: p.x + s * R * Math.cos(od), z: p.z - s * R * Math.sin(od) };
          zacznijStan("ogonek");
        };
        if (miejsce) wyskocz(start, true);
        else start();
        return true;
      }
      if (miejsce) wyskocz(() => zacznijStan("laskotki"), true);
      else zacznijStan("laskotki");
      return true;
    },
    smakolyk(co) {
      if (skok || stan === "spi" || stan === "smakolyk" || stan === "niechce") return false;
      if (najedzony > 2.2 && !miejsce && opieka.stan.karma >= 0.4) { // po kilku smakołykach pod rząd ma dość
        poNiechce = null;
        zacznijStan("niechce");
        return "dosc";
      }
      najedzony++;
      if (co) smak = co;
      if (miejsce) wyskocz(() => zacznijStan("smakolyk"), true);
      else zacznijStan("smakolyk");
      return true;
    },
    glaszczPalcem() {
      if (stan === "klebek") { // głaskany uspokaja się i szybciej wystawia nosek
        oswojony = true;
        czas = Math.min(czas, 2.2);
        return;
      }
      if (zajety() || !bezczynny()) { radosc = 0.6; return; } // w trakcie czynności tylko się uśmiecha
      if (stan !== "glaskany") { poCelu = null; zw.ugnij(0.5); }
      nowyStan("glaskany", 0.8);
    },
    poglaszcz() {
      radosc = 1.6;
      if (skok || !bezczynny()) return; // głaskany przez sen albo w trakcie zajęcia tylko się uśmiecha
      zw.ugnij(0.7);
      nowyStan("siedzi", 3);
    },
  };
}
