// Opisy zwierzątek. Szkielet, chód i wszystkie ruchy są wspólne (zwierzatko.js),
// zachowania też (mieszkaniec.js). Nowe zwierzątko to nowy wpis tutaj: kształt, kolory, uszy, ogonek.
//
// Układ: przód to +z, środek bioder to 0,0,0. Owale: [[środek x,y,z], [promienie x,y,z]].
// Tablice trzech wartości odpowiadają etapom wzrostu.
import * as T from "../vendor/three.min.js";

const lustro = ([x, y, z], r) => [[[-x, y, z], r], [[x, y, z], r]];

const { smoothstep } = T.MathUtils;
const plamka = (a, b) => Math.exp(-(a * a) - b * b);

// Chomik: całe ciałko to jedna gładka skóra bez futerka (bryla.js). Po zmianie kształtu lub kolorów uruchom siatki/zapisz.cjs.
// Tu układ jest „na stojąco”: ziemia y = 0, przód +z; druga strona ciała to odbicie.
const plynnie = (c, kolor, ile) => c.lerp(kolor, Math.min(1, Math.max(0, ile)));
const KOLORY = { futro: new T.Color(0xf9a54a), grzbiet: new T.Color(0xe0832f), biel: new T.Color(0xfffaf0), roz: new T.Color(0xffa3b5), kropka: new T.Color(0xff9aae), buzia: new T.Color(0xb04a58) };
// Malowanie skóry. Umaszczenie pierwszego chomika autora: biała strzałka na czole, biały pyszczek, policzki i brzuszek, pomarańczowy grzbiet.
// Inne umaszczenia (UMASZCZENIA) to te same miejsca w innych barwach, czasem z dodatkowym wzorem `wzor`.
const malarz = (K, wzor) => {
  const uszko = K.futro.clone().lerp(K.grzbiet, 0.5), k = new T.Color();
  const skora = (c, x, y, z, czesc, glebia, gl) => {
    const bok = Math.abs(x);
    if (czesc === "dlon" || czesc === "stopa") return c.copy(K.roz);
    if (czesc === "jama") return plynnie(c.copy(K.buzia), K.roz, smoothstep(z, 12, 12.9) * 0.6);
    if (czesc === "ucho") return plynnie(c.copy(uszko), K.roz, smoothstep(-glebia, -0.35, -0.1));
    if (czesc === "ogon") return c.copy(K.roz).lerp(K.biel, 0.45);
    // tułów: granica bieli na bokach lekko faluje
    const granica = 5.6 + 0.5 * Math.sin(z * 0.75 + 0.6) + 2.4 * smoothstep(z, 2, 6);
    c.copy(K.futro).lerp(K.grzbiet, smoothstep(y, 8.5, 13.5) * 0.9 * (1 - 0.5 * smoothstep(z, 3, 8)));
    plynnie(c, K.biel, Math.max(smoothstep(granica - y, -0.55, 0.55), czesc === "ramie" ? smoothstep(6.6 - y, -0.5, 0.6) : 0));
    if (gl) {
      const gy = y - 13.2, gz = z - 7.2;
      k.copy(K.futro).lerp(K.grzbiet, 0.9 * smoothstep(gy, 0.6, 4.2) * (1 - 0.35 * smoothstep(gz, 1.5, 4)));
      // strzałka: szeroka nad noskiem, zwęża się ku czubkowi główki
      const szer = 0.35 + 1.55 * (1 - smoothstep(gy, -0.4, 4.9)), strzalka = smoothstep(szer - bok, -0.3, 0.3) * smoothstep(gz, -1.2, 0.6) * (1 - smoothstep(gy, 4.7, 5.6));
      const linia = -1.15 + 0.75 * plamka((bok - 5) / 1.7, 0) + 2.1 * smoothstep(gz, 3.1, 4.6);
      plynnie(k, K.biel, Math.max(strzalka, smoothstep(linia - gy, -0.25, 0.3) * smoothstep(gz, -3.2, -1.8)));
      plynnie(k, K.kropka, 0.8 * smoothstep(1.3 - Math.hypot((bok - 4.75) / 1.05, (gy + 1.7) / 0.82), 0, 0.75) * smoothstep(gz, 0, 1.6));
      c.lerp(k, gl);
    }
    return c;
  };
  if (!wzor) return skora;
  return (c, x, y, z, czesc, glebia, gl) => {
    skora(c, x, y, z, czesc, glebia, gl);
    if (czesc !== "dlon" && czesc !== "stopa" && czesc !== "jama" && czesc !== "ogon") wzor(c, x, y, z, czesc, glebia, K);
    return c;
  };
};
// Łaty: owale na skórze [x, y, z, promień] o lekko falującym brzegu; po lewej i prawej różne.
const LATY = [[5.5, 15, -9, 6.2], [-6.5, 10, -3, 4.6], [-2, 16, -11, 4], [5, 16.5, 9, 4.3], [-4.8, 19.5, 4.5, 3.6], [4.8, 19.5, 4.5, 3], [0, 9, -16, 3.5]];
const laty = (c, x, y, z, czesc, glebia, K) => {
  let ile = 0;
  for (const [a, b, d, r] of LATY) ile = Math.max(ile, smoothstep(r + 0.45 * Math.sin(x * 1.3 + y) * Math.sin(z * 1.1 - y * 0.7) - Math.hypot(x - a, y - b, z - d), -0.35, 0.35));
  if (czesc === "ucho") ile *= 1 - smoothstep(-glebia, -0.35, -0.1); // wnętrze uszka zostaje różowe
  plynnie(c, K.lata, ile);
};
// Biały pas dookoła brzuszka i grzbietu.
const pas = (c, x, y, z, czesc, glebia, K) => {
  if (czesc === "tulow") plynnie(c, K.biel, smoothstep(2.9 - Math.abs(z + 3 + 0.35 * Math.sin(y * 0.9)), -0.35, 0.35) * (1 - smoothstep(z, 0.5, 2)));
};
// Umaszczenia do wyboru w sklepiku; pierwsze jest na start i nic nie kosztuje. Nowe = nowy wpis tutaj.
// `futro` boki, `grzbiet` wierzch, `powieki` = kolor futerka nad okiem.
export const UMASZCZENIA = {
  rudasek: { nazwa: "Rudasek" },
  smietanka: { nazwa: "Śmietanka", futro: 0xffe2b4, grzbiet: 0xf5c98d, powieki: 0xf8d09a },
  czekoladka: { nazwa: "Czekoladka", futro: 0xb0714a, grzbiet: 0x84502f, powieki: 0x9a603c },
  popiolek: { nazwa: "Popiołek", futro: 0xbdb6c2, grzbiet: 0x8f8899, powieki: 0xa59eae },
  latek: { nazwa: "Łatek", futro: 0xfff6e8, grzbiet: 0xfdeedb, powieki: 0xfbefdd, lata: 0xe8913c, wzor: laty },
  pandzik: { nazwa: "Pandzik", futro: 0x6a5862, grzbiet: 0x4a3c46, powieki: 0x58474f, wzor: pas },
};
// Barwy danego umaszczenia na danym etapie (młodsze są jaśniejsze); null dla pierwszego, bo tak pomalowana jest gotowa siatka.
export function malowanie(klucz, etap) {
  const u = UMASZCZENIA[klucz];
  if (!u?.futro) return null;
  const jasniej = (barwa) => new T.Color(barwa).lerp(KOLORY.biel, [0.06, 0.02, 0][etap]);
  const K = { ...KOLORY, futro: jasniej(u.futro), grzbiet: jasniej(u.grzbiet), ...(u.lata && { lata: jasniej(u.lata) }) };
  return { kolor: malarz(K, u.wzor), powieki: jasniej(u.powieki).getHex() };
}
// Pyszczek o długości `d` (0 = płaski, 1.2 autor odrzucił jako za długi). To samo `d` wpisz w `pyszczekDl` opisu zwierzątka.
const pysk = (d) => ({
  pyszczek: [[[0, 12 + 0.6 * d, 10.8 - 1.2 * d], [2.5 + 0.6 * d, 2 + 0.5 * d, 2.3 + 1.1 * d]], [[0, 12.05, 10.8 + d], [2.35, 1.85, 2.3]]], // klin od czoła do noska
  zuchwa: { zawias: [0, 11, 8.2], kat: 0.5 - 0.06 * d, bryly: [[[0, 10, 10.9 + 0.6 * d], [1.65, 0.95, 1.75 + 0.5 * d]]], jama: [[0, 10, 10.9 + 1.1 * d], [1.12, 0.61, 2.35], 0.22], srodek: (z) => 10 - (z - 10.9 - 1.1 * d) * 0.22, kacik: d }, // kacik = o ile dalej z przodu zaczyna się rozcięcie pyszczka
  poduszeczka: [[1.02, 11.2, 12.1 + d], [1.45, 1.18, 1.32]],
});
// Ciałko z jednej bryły. `t` przysuwa tył do przodu (młodsze mają krótszy tułów), `d` to długość pyszczka.
// `barwy` i `inne` nadpisują kolory i kształt.
const cialko = (plik, { t = 0, d = 0.8 }, barwy, inne) => {
  const K = { ...KOLORY, ...barwy };
  return {
    plik, // gotowa siatka w siatki/; po zmianie kształtu lub kolorów uruchom siatki/zapisz.cjs
    barwy: K,
    stawyZ: [-7.6 + t, 2.6, 6.4],
    tulow: [[[0, 8.3, -8.2 + t], [7.1, 7, 6.9]], [[0, 8.4, -2.33 + t * 0.6], [6.6, 6.7, 6.55]], [[0, 8.5, 2.9], [5.6, 5.9, 4.9]], [[0, 11.8, 3], [4.6, 3.9, 4.4]], [[0, 5.9, -10.2 + t], [5.4, 4.4, 5.2]]],
    udo: [[4.9, 5.6, -8.2 + t], [3, 4, 4.7]],
    czaszka: [[0, 14.1, 6.7], [5.9, 5.3, 5.2]],
    czub: [[[-0.5, 18.9, 6.4], [0.3, 20.6, 7], 0.8, 0.3], [[0.3, 18.9, 6.8], [1.6, 19.9, 7.8], 0.7, 0.28]],
    policzek: [[3.5, 11.5, 7.3], [3.3, 2.9, 3.4]],
    ...pysk(d),
    gardlo: 3.5, faldaGardla: 0.1, // pyszczek przechodzi gładko w pierś, bez „brody” (życzenie autora)
    bark: [4.2, 7.6, 4], lokiec: [4.2, 4.4, 3.8], nadgarstek: [3.6, 1.7, 5.1], dlon: [3.5, 0.6, 5.8], grubosc: [2.3, 1.7, 0.95],
    biodro: [4.4, 6.8, -9 + t], kolano: [5.3, 4.3, -4.8 + t], kostka: [5.3, 1.5, -8.6 + t], stopa: [5.4, 0.75, -7 + t],
    ogon: [[0, 7.6, -14.9 + t], [0, 8.3, -16.1 + t], 1.1, 1.05],
    ucho: { srodek: [4.5, 18.1, 5], r: [2.2, 2.4], obrot: [-0.1, 0.42, -0.42] },
    kolor: malarz(K),
    ...inne,
  };
};
const RECE = { bark: [4.5, 0.2, 1.6], gruby: 2.5, stopa: [3.5, 13.4], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] };
const chomik = {
  nazwy: ["Maluszek", "Podrostek", "Dorosły chomik"],
  skala: [0.52, 0.67, 0.82],
  glowaSkala: [1.2, 1.08, 1],
  bryla: cialko("chomik-2", {}),
  pyszczekDl: 0.8, // to samo co `d` w cialko(): przesuwa uśmiech, ząbki, języczek i trzymany smakołyk
  powieki: 0xf39a42,
  futro: [0xffcf9e, 0xffb765, 0xf9a54a],
  grzbiet: [0xf9bf88, 0xf09c48, 0xe0832f],
  brzuch: 0xfffaf0,
  roz: 0xffa3b5,
  biodra: 7.3, // wysokość bioder nad ziemią
  // biodra daleko z tyłu (długi tułów), a całość przesunięta tak, żeby środek ciała został w środku
  biodraZ: -7.6,
  szyjaZ: 14, // staw szyi licząc od bioder
  piersZ: 10.2,
  przesun: 3,
  tulow: [[[0, 0.9, 0], [6.6, 6.2, 6.8]], [[0, 1.5, 5.4], [5.5, 5.7, 4.9]]], // przybliżony kształt do ustawiania łapek
  glowaPoz: [0, 5.9, 14.8],
  glowaSiad: [1.6, 15.9], // y i z głowy, gdy siedzi słupka
  oczy: { kier: [0.56, 0.26, 1], r: 1.42, teczowka: 0x8a4a22 },
  nosek: { kier: [0, -0.1, 1], r: [0.95, 0.66, 0.55] },
  usmiech: true,
  bezRumiencow: true,
  uszy: { kier: [0.98, 0.86, -0.3], r: [1.65, 1.95], pochyl: 0.42, obrot: 0.5, sklad: { ku: [0.62, -0.42, -0.66], roz: [-0.7, -0.7, 0] } },
  wasy: 4.2,
  kolorWasow: 0xfff1dc,
  ogon: { dlugosc: 1.7, grubosc: 0.9, czlony: 1 },
  rece: RECE,
  krok: 11.2, // długość pełnego kroku (4 łapki)
  predkosc: [17, 20, 23],
  obrys: [[-5.6, 7.6], [9.2, 7.2]], // koła otaczające ciało: [z, promień]
  // czym różnią się młodsze etapy (nadpisuje wpisy powyżej)
  etapy: [
    { // maluszek: wielka główka na krótkim ciałku, małe uszka, większe oczy, jaśniejszy
      bryla: cialko("chomik-0", { t: 4.5, d: 0.4 }, { futro: new T.Color(0xffcf9e), grzbiet: new T.Color(0xf9bf88) }, {
        tulow: [[[0, 7.7, -3.5], [6.3, 6.2, 6]], [[0, 8.3, 2.7], [5.1, 5.4, 4.5]], [[0, 11.2, 3.2], [4.3, 3.9, 4.2]], [[0, 5.2, -4.7], [4.7, 3.9, 4.6]]],
        udo: [[4.4, 5.2, -3.6], [2.7, 3.6, 4]],
        grubosc: [2.1, 1.6, 0.9],
        czub: null,
        ogon: [[0, 6.6, -8.9], [0, 7.1, -9.8], 0.95, 0.9],
        ucho: { srodek: [4.7, 17.3, 5.4], r: [1.6, 1.7], obrot: [-0.1, 0.5, -0.5] },
      }),
      pyszczekDl: 0.4,
      powieki: 0xfdc793,
      oczy: { kier: [0.58, 0.21, 1], r: 1.48, teczowka: 0x8a4a22 },
      biodraZ: -3.1, szyjaZ: 9.5, piersZ: 5.7, przesun: 1, glowaPoz: [0, 5.9, 10.3], glowaSiad: [2.45, 11.5],
      rece: { ...RECE, stopa: [3.5, 8.9], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] },
      krok: 9,
      obrys: [[-2.7, 6.8], [7.4, 7.4]],
    },
    { // podrostek: smuklejszy, za duże uszy, rozczochrana grzywka
      bryla: cialko("chomik-1", { t: 2.2, d: 0.6 }, { futro: new T.Color(0xffb765), grzbiet: new T.Color(0xf09c48) }, {
        tulow: [[[0, 8.3, -5.9], [6.3, 6.4, 6.3]], [[0, 8.4, -0.93], [5.7, 6.1, 5.9]], [[0, 8.6, 2.9], [5.1, 5.6, 4.7]], [[0, 11.8, 3], [4.3, 3.8, 4.3]], [[0, 5.6, -7.7], [4.9, 4.2, 4.9]]],
        udo: [[4.5, 5.6, -6], [2.7, 3.8, 4.4]],
        grubosc: [2.15, 1.6, 0.9],
        czub: [[[-0.9, 18.3, 7], [0.4, 20.6, 7.2], 0.95, 0.26], [[0.1, 18.3, 7.6], [2, 20.1, 8.2], 0.95, 0.26], [[-0.7, 18, 8.4], [0.7, 19.3, 10.2], 0.8, 0.25], [[-1.2, 18.3, 6.2], [-1.5, 19.9, 5.4], 0.8, 0.25]],
        ucho: { srodek: [4.7, 18.4, 5.1], r: [2.55, 2.85], obrot: [-0.1, 0.5, -0.48] },
      }),
      pyszczekDl: 0.6,
      powieki: 0xfbad58,
      oczy: { kier: [0.57, 0.22, 1], r: 1.46, teczowka: 0x8a4a22 },
      biodraZ: -5.4, szyjaZ: 11.8, piersZ: 8, przesun: 2, glowaPoz: [0, 5.9, 12.6], glowaSiad: [2, 13.8],
      rece: { ...RECE, stopa: [3.5, 11.2], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] },
      krok: 10.2,
      obrys: [[-4.2, 7], [8.4, 7]],
    },
  ],
};

// Szkice na później: działają na tych samych ruchach co chomik, wygląd jest do dopracowania.
const myszka = {
  brzuch: 0xfffaf0,
  roz: 0xffa3b5,
  biodra: 6.3,
  oczy: { kier: [0.62, 0.2, 0.86], r: 1.25 },
  nazwy: ["Myszątko", "Mała myszka", "Myszka"],
  skala: [0.42, 0.52, 0.64],
  glowaSkala: [1.2, 1.05, 0.95],
  futro: [0xd9d3da, 0xc3bcc8, 0xb1a9b8],
  grzbiet: [0xc4bcc8, 0xa79eb0, 0x91889d],
  strzalka: [0, 0, 0],
  tulow: [
    [[0, 0.3, 0], [5.2, 5.3, 6.6]],
    [[0, -0.2, 6.5], [4.3, 4.4, 6]],
    [[0, 0.8, 11], [3.4, 3.4, 3.8]],
    ...lustro([3.7, -1.9, 0], [2.4, 3.6, 4]),
  ],
  glowaPoz: [0, 1.6, 12.8],
  glowa: [
    [[0, 0.3, 0], [4.6, 4.4, 5]],
    ...lustro([2, -1.2, 2], [2.4, 2.2, 3]),
    [[0, -0.9, 5.4], [1.7, 1.5, 3]],
  ],
  uszy: { kier: [0.8, 0.8, -0.3], r: [2.9, 3.1], pochyl: 0.6 },
  wasy: 5,
  ogon: { dlugosc: 21, grubosc: 0.6, czlony: 10 },
  krok: 11,
  predkosc: [20, 24, 27],
};
const szczurek = {
  ...myszka,
  nazwy: ["Szczurzątko", "Młody szczurek", "Szczurek"],
  skala: [0.6, 0.8, 1],
  glowaSkala: [1.12, 1, 0.92],
  futro: [0xcbb7a6, 0xb29a87, 0x9c8371],
  grzbiet: [0xb39c8a, 0x927a68, 0x7c6555],
  tulow: [
    [[0, 0.3, -0.6], [5.6, 5.5, 7.6]],
    [[0, 0, 6.5], [4.8, 4.8, 6.6]],
    [[0, 0.8, 11.4], [3.8, 3.7, 4]],
    ...lustro([4, -1.9, -0.4], [2.6, 3.8, 4.6]),
  ],
  glowa: [
    [[0, 0.3, 0], [4.7, 4.4, 5.4]],
    ...lustro([2.1, -1.2, 2.4], [2.5, 2.3, 3.4]),
    [[0, -1, 6], [2, 1.8, 3.4]],
  ],
  uszy: { kier: [0.8, 0.85, -0.35], r: [2, 2.2], pochyl: 0.55 },
  ogon: { dlugosc: 20, grubosc: 0.85, czlony: 10 },
  krok: 12,
};

// Jeż (próbka wg arkusza autora, podgląd: ?zwierze=jez): bryła i ruchy chomika, krótszy i wyższy tułów, długi ryjek,
// a na grzbiecie płaszczyk z kolców (kolce.js).
const JEZ = { krem: new T.Color(0xf6e3bd), jasny: new T.Color(0xfff3da), brzuszek: new T.Color(0xeccf9f), podKolcami: new T.Color(0x6d452b), lapki: new T.Color(0xeb9d92), ucho: new T.Color(0xb98058), srodekUcha: new T.Color(0xe59a90), ryjek: new T.Color(0xd9a184), rumieniec: new T.Color(0xf7a58f), buzia: new T.Color(0x9c4048) };
// Granica płaszczyka z boku [z, y]: nad łapkami i brzuszkiem, za policzkiem w górę i nad czołem.
const PLASZCZ = [[-16, 4], [-9, 4.6], [-3, 6.2], [0.4, 8], [2.6, 10.6], [4.2, 14], [5.6, 16.4], [8, 17.4], [10, 19], [16, 26]];
const plaszcz = (x, y, z) => {
  let i = 1;
  while (i < PLASZCZ.length - 1 && z > PLASZCZ[i][0]) i++;
  const [za, ya] = PLASZCZ[i - 1], [zb, yb] = PLASZCZ[i];
  return (y - T.MathUtils.lerp(ya, yb, T.MathUtils.clamp((z - za) / (zb - za), 0, 1)) + 0.9 * plamka(x / 1.5, 0) * smoothstep(z, 5, 8)) / Math.hypot(1, (yb - ya) / (zb - za));
};
const KOLCE = { gora: new T.Color(0xb88b5a), dol: new T.Color(0x774a2f), ciemna: new T.Color(0x5e3a22), jasna: new T.Color(0xe0b67c), czubek: new T.Color(0xf7e2b8), ciemnaKremu: new T.Color(0xdcb987) };
// Kolce rosną razem z jeżem: maluszek ma krótkie, miękkie i jasne, podrostek rozczochrane, dorosły równe i ciemniejsze.
// `dl` długość, `szer` szerokość, `czupryna` jak bardzo sterczą na główce, `balagan` rozrzut na boki, `ucho` ile miejsca zostawiają na uszy.
const FAZY_KOLCOW = [
  { ...KOLCE, gora: new T.Color(0xdcb685), dol: new T.Color(0xb08058), ciemna: new T.Color(0x94683f), jasna: new T.Color(0xf6dcae), dl: 0.68, szer: 0.92, czupryna: 0, balagan: 0.6, ucho: 0.84 },
  { ...KOLCE, gora: new T.Color(0xc99c66), dol: new T.Color(0x8b5b3a), ciemna: new T.Color(0x6e4629), jasna: new T.Color(0xebc68e), dl: 1.12, szer: 0.92, czupryna: 0.75, balagan: 1.7, ucho: 1.16 },
  { ...KOLCE, dl: 1, szer: 1, czupryna: 0, balagan: 0.35, ucho: 1 },
];
const kolceJeza = (F) => ({
  odstep: 0.98,
  gesto: (x, y, z) => 1 - 0.46 * smoothstep(z, -2, 1.5) * smoothstep(y, 11, 14), // kark i czubek główki
  gdzie: (x, y, z) => Math.min(plaszcz(x, y, z) - 0.15, Math.hypot((Math.abs(x) - 5) / 2, (y - 16.8) / 1.9, (z - 6.9) / 1.9) - F.ucho),
  kolec(x, y, z, los) {
    const glowa = smoothstep(z, 2, 6) * smoothstep(y, 13, 16), brzeg = 1 - smoothstep(plaszcz(x, y, z), 0, 2.2);
    const barwa = F.dol.clone().lerp(F.gora, smoothstep(y, 5, 16)).multiplyScalar(0.9 + los() * 0.2);
    return {
      dl: F.dl * (3.1 + 0.5 * smoothstep(z, -2, 1) * (1 - smoothstep(z, 4, 6)) - glowa * 0.7 - brzeg * 0.35) * (0.88 + los() * 0.24), szer: F.szer * (0.6 - glowa * 0.1), wstan: 0.42 + glowa * (0.4 + F.czupryna * los()) + 0.3 * smoothstep(z, -2, 1.5) * (1 - smoothstep(z, 3, 6)) * smoothstep(y, 12, 14) + los() * 0.14,
      kier: [x * 0.09 + (los() - 0.5) * F.balagan, -0.45 + glowa * 0.4, -1], barwa, ciemna: F.ciemna, jasna: F.jasna.clone().lerp(barwa, 0.55 * (1 - smoothstep(y, 5, 15))),
    };
  },
});
// kremowe kosmyki na brzegu policzków, zachodzą na kolce
const kosmykiJeza = (F) => ({
  odstep: 0.8,
  gdzie: (x, y, z) => (y > 9.3 && y < 16.5 && z > 1.5 ? 0.6 - Math.abs(plaszcz(x, y, z) + 0.6) : -1),
  kolec: (x, y, z, los) => ({ dl: F.dl * (2.7 + los() * 0.8), szer: 0.52, wstan: 0.26 + los() * 0.1, kier: [x * 0.05, -0.35 + (los() - 0.5) * 0.3, -1], barwa: JEZ.krem, ciemna: KOLCE.ciemnaKremu, jasna: JEZ.jasny }),
});
// Zwinięty w kłębek, wzór: zdjęcia od autora. Kolce drobniejsze i bardziej nastroszone niż na grzbiecie, z jasnymi czubkami.
const klebekJeza = (F, r = 8.8, skala = 0.98) => ({
  r, okno: { gora: 0.06, a: 0.98, b: 0.7 },
  glowa: { poz: [0, 1.3, 3.1], skala, pochyl: 0.1 },
  kolce: [
    {
      odstep: 0.82,
      pas: (a, x, y, z) => Math.min(a - 0.02 + 0.07 * smoothstep(y, 4, 6), Math.hypot(Math.abs(x) - 5.1, y - 5.8, z - 3.7) - 1.9 * F.ucho), // miejsce na uszy
      kolec(x, y, z, los) {
        const barwa = F.dol.clone().lerp(F.gora, smoothstep(y, -8, 6)).multiplyScalar(0.88 + los() * 0.24);
        return { dl: Math.max(0.88, F.dl) * (2.5 + los() * 0.6), szer: F.szer * 0.42, wstan: 0.72 + los() * 0.3, kier: [x * 0.03 + (los() - 0.5) * 0.7, y * 0.03 + (los() - 0.5) * 0.7, -1], barwa, ciemna: F.ciemna, jasna: F.czubek, czubek: 0.85 };
      },
    },
    { odstep: 0.62, pas: (a, x, y) => (y < 4.5 ? 0.07 - Math.abs(a + 0.02) : -1), kolec: (x, y, z, los) => ({ ...kosmykiJeza(F).kolec(x, y, z, los), dl: Math.min(1, F.dl) * (1.5 + los() * 0.5), szer: 0.36, wstan: 0.45 + los() * 0.2, kier: [x * 0.12, y * 0.12, -0.6] }) },
  ],
  lapki: [
    { poz: [4.9, -2.7, 7], obrot: [-0.1, 0.45, 0.35], dl: 0.95 }, // przednie, przy policzkach
    { poz: [1.75, -4.9, 7.4], obrot: [0.3, 0.12, -0.25], dl: 1.3 }, // tylne, pod bródką
  ],
  barwy: { krem: JEZ.krem, spod: JEZ.podKolcami, lapki: JEZ.lapki, poduszki: 0xf8bcb0 },
});
// Ciałko jeża. `t` przysuwa tył do przodu, `s` skraca ryjek (o tyle samo mniejsze ma być `pyszczekDl`), `barwy` i `inne` nadpisują kolory i kształt.
const cialkoJeza = (plik, { t = 0, s = 0 }, barwy, inne) => { const K = { ...JEZ, ...barwy }; return {
  plik, barwy: K, skrot: s,
  stawyZ: [-4.6 + t, 2.6, 6.4],
  zakres: [[-9.6, -0.6, -15], [9.6, 22.5, 18]],
  tulow: [[[0, 8.4, -5], [7.1, 7.3, 6.7]], [[0, 10.2, -2.6], [6.6, 6.9, 6.4]], [[0, 8.6, 2.6], [5.7, 6, 5]], [[0, 12, 2.6], [5, 4.6, 4.6]]],
  udo: [[4.7, 5.2, -5.2 + t], [2.8, 3.7, 4.3]],
  czaszka: [[0, 14.1, 6.4], [6.4, 5.4, 5]],
  czub: null,
  policzek: [[4.1, 11.8, 6.9], [3.5, 3.1, 3.5]],
  pyszczek: [[[0, 12.7, 10 - s * 0.4], [3.6, 3.1, 3.6 - s * 0.3]], [[0, 12.1, 12.9 - s], [2, 1.75, 3 - s * 0.2]]],
  zuchwa: { zawias: [0, 11, 8.2], kat: 0.3, bryly: [[[0, 10.6, 12.2 - s], [1.4, 0.9, 2.2 - s * 0.2]]], jama: [[0, 10.7, 12.9 - s], [1, 0.45, 2.1], 0.15], srodek: (z) => 10.7 - (z - 12.9 + s) * 0.15, kacik: 1.8 - s },
  poduszeczka: [[0.85, 11.4, 13.9 - s], [1.3, 1.1, 1.5]],
  gardlo: 2.6, faldaGardla: 0.3,
  bark: [4.2, 7.6, 4], lokiec: [4.2, 4.4, 3.8], nadgarstek: [3.6, 1.7, 5.1], dlon: [3.5, 0.6, 5.8], grubosc: [2.3, 1.7, 0.95],
  biodro: [4.4, 6.8, -6 + t], kolano: [5.3, 4.3, -1.8 + t], kostka: [5.3, 1.5, -5.6 + t], stopa: [5.4, 0.75, -4 + t],
  ogon: [[0, 4.6, -10.6 + t], [0, 5, -13.4 + t], 1, 0.35],
  ucho: { srodek: [5.4, 18.2, 5.6], r: [2.35, 2.5], obrot: [-0.1, 0.5, -0.5] },
  kolor(c, x, y, z, czesc, glebia, gl) {
    const bok = Math.abs(x);
    if (czesc === "dlon" || czesc === "stopa") return c.copy(K.lapki);
    if (czesc === "jama") return plynnie(c.copy(K.buzia), K.lapki, smoothstep(z + s, 14, 15) * 0.6);
    if (czesc === "ucho") return plynnie(c.copy(K.ucho), K.srodekUcha, smoothstep(-glebia, -0.35, -0.1));
    if (czesc === "ogon") return c.copy(KOLCE.gora);
    c.copy(K.krem).lerp(K.brzuszek, 0.7 * (1 - gl) * smoothstep(bok, 1, 5)); // jaśniejsza pierś, ciemniejsze boki
    plynnie(c, K.lapki, 0.8 * smoothstep(-y, -2.4, -1.3) * (czesc === "ramie" ? 1 : smoothstep(bok, 3, 4.4))); // łapki różowieją ku dołowi
    if (gl) {
      plynnie(c, K.jasny, 0.8 * gl * plamka(bok / 3, (y - 16) / 1.8) * smoothstep(z, 7, 9));
      plynnie(c, K.ryjek, 0.75 * gl * smoothstep(z + s, 12.2, 15.4));
      plynnie(c, K.rumieniec, 0.6 * gl * plamka((bok - 5) / 1.3, (y - 12) / 1) * smoothstep(z, 7, 9));
    }
    return czesc === "ramie" ? c : plynnie(c, K.podKolcami, smoothstep(plaszcz(x, y, z), -0.1, 0.5));
  },
  ...inne,
}; };
const jez = {
  nazwy: ["Jeżyk", "Mały jeż", "Jeż"],
  kopiec: "liscie",
  skala: [0.52, 0.67, 0.82],
  glowaSkala: [1.2, 1.08, 1],
  bryla: cialkoJeza("jez-2", {}),
  kolce: [kolceJeza(FAZY_KOLCOW[2]), kosmykiJeza(FAZY_KOLCOW[2])],
  klebek: klebekJeza(FAZY_KOLCOW[2]),
  nisko: 0.45,
  pyszczekDl: 1.6,
  powieki: 0xf3dcb0,
  futro: [0xf6e3bd, 0xf6e3bd, 0xf6e3bd],
  grzbiet: [0xb98a54, 0xb98a54, 0xb98a54],
  brzuch: 0xfff3da,
  roz: 0xeb9d92,
  biodra: 7.3,
  biodraZ: -4.6, szyjaZ: 11, piersZ: 7.2, przesun: 1.6,
  tulow: [[[0, 0.9, 0], [6.6, 6.2, 6.8]], [[0, 1.5, 5.4], [5.5, 5.7, 4.9]]],
  glowaPoz: [0, 5.9, 11.8],
  glowaSiad: [1.8, 13],
  oczy: { kier: [0.6, 0.2, 1], r: 1.5, wglab: 0.5, teczowka: 0x6a3a1e, obwodka: 0x4a2c1c },
  nosek: { kier: [0, -0.12, 1], r: [1.15, 0.9, 0.8], kolor: 0x53302e },
  usmiech: true,
  usmiechSzer: 1.2,
  bezRumiencow: true,
  uszy: { kier: [0.98, 0.86, -0.3], r: [2.35, 2.5], pochyl: 0.5, obrot: 0.5, sklad: { ku: [0.62, -0.42, -0.66], roz: [-0.7, -0.7, 0], zawsze: 1 } },
  wasy: 2.6,
  kolorWasow: 0xc9a27c,
  ogon: { dlugosc: 1.7, grubosc: 0.9, czlony: 1 },
  rece: { bark: [4.5, 0.2, 1.6], gruby: 2.5, stopa: [3.5, 10.4], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] },
  krok: 9.6,
  predkosc: [14, 17, 19],
  obrys: [[-3.4, 8], [8.4, 7.4]],
  etapy: [
    { // maluszek: okrągły, wielka główka, krótki ryjek, małe uszka, miękkie jasne kolce
      bryla: cialkoJeza("jez-0", { t: 1.9, s: 1.1 }, { krem: new T.Color(0xfbecd0), brzuszek: new T.Color(0xf4ddb6), podKolcami: new T.Color(0xa87a52), lapki: new T.Color(0xf4aca2), ucho: new T.Color(0xd9a67c), srodekUcha: new T.Color(0xf2aaa0), ryjek: new T.Color(0xeeb79c) }, {
        tulow: [[[0, 7.8, -2.9], [6.3, 6.4, 5.8]], [[0, 9.2, -1], [5.9, 6, 5.6]], [[0, 8.3, 2.6], [5.1, 5.5, 4.6]], [[0, 11.4, 2.9], [4.6, 4.3, 4.4]]],
        udo: [[4.3, 5, -3.2], [2.6, 3.5, 3.9]],
        policzek: [[4, 11.7, 6.9], [3.6, 3.2, 3.5]],
        ogon: [[0, 4.6, -7], [0, 4.9, -9.2], 0.9, 0.35],
        ucho: { srodek: [5.2, 17.5, 5.9], r: [1.75, 1.85], obrot: [-0.1, 0.5, -0.5] },
      }),
      kolce: [kolceJeza(FAZY_KOLCOW[0]), kosmykiJeza(FAZY_KOLCOW[0])],
      klebek: klebekJeza(FAZY_KOLCOW[0], 8.5, 0.93),
      pyszczekDl: 0.5,
      powieki: 0xf8e2bd,
      oczy: { kier: [0.6, 0.16, 1], r: 1.62, wglab: 0.5, teczowka: 0x6a3a1e, obwodka: 0x4a2c1c },
      nosek: { kier: [0, -0.12, 1], r: [1, 0.8, 0.7], kolor: 0x6b3f3a },
      wasy: 2,
      biodraZ: -2.7, szyjaZ: 9.1, piersZ: 5.3, przesun: 0.8, glowaPoz: [0, 5.9, 9.9], glowaSiad: [2.5, 11.1],
      rece: { bark: [4.5, 0.2, 1.6], gruby: 2.5, stopa: [3.5, 8.5], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] },
      krok: 8.6,
      obrys: [[-2.2, 7], [7.4, 7.4]],
    },
    { // podrostek: smuklejszy, za duże uszy, rozczochrane kolce
      bryla: cialkoJeza("jez-1", { t: 0.8, s: 0.4 }, { krem: new T.Color(0xf8e7c5), podKolcami: new T.Color(0x82553a), ucho: new T.Color(0xc68d62), srodekUcha: new T.Color(0xeca196) }, {
        tulow: [[[0, 8.3, -4.2], [6.3, 6.5, 6.2]], [[0, 9.8, -2], [5.7, 6.1, 5.9]], [[0, 8.6, 2.6], [5.2, 5.7, 4.8]], [[0, 11.9, 2.7], [4.6, 4.4, 4.4]]],
        udo: [[4.4, 5.3, -4.4], [2.6, 3.7, 4.2]],
        policzek: [[3.8, 11.8, 6.9], [3.3, 3, 3.4]],
        ucho: { srodek: [5.5, 18.6, 5.6], r: [2.85, 3.05], obrot: [-0.1, 0.5, -0.5] },
      }),
      kolce: [kolceJeza(FAZY_KOLCOW[1]), kosmykiJeza(FAZY_KOLCOW[1])],
      klebek: klebekJeza(FAZY_KOLCOW[1], 8.5),
      pyszczekDl: 1,
      powieki: 0xf5e0b8,
      oczy: { kier: [0.6, 0.18, 1], r: 1.55, wglab: 0.5, teczowka: 0x6a3a1e, obwodka: 0x4a2c1c },
      biodraZ: -3.8, szyjaZ: 10.2, piersZ: 6.4, przesun: 1.2, glowaPoz: [0, 5.9, 11], glowaSiad: [2.1, 12.2],
      rece: { bark: [4.5, 0.2, 1.6], gruby: 2.5, stopa: [3.5, 9.6], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] },
      krok: 9.2,
      obrys: [[-2.9, 7.4], [8, 7.3]],
    },
  ],
};

// Biała myszka (propozycja, podgląd: ?zwierze=bialaMyszka): ta sama jedna bryła i te same ruchy co chomik,
// ale smukła, z ostrym noskiem, dużymi okrągłymi uszami i długim różowym ogonkiem, który jest częścią skóry.
const BIEL = { futro: new T.Color(0xf6f1f0), cien: new T.Color(0xe3dbe4), roz: new T.Color(0xf7a9b1), buzia: new T.Color(0xb04a58), ucho: new T.Color(0xf6ebeb), srodekUcha: new T.Color(0xf9a9b4) };
// `d` skraca pyszczek maluszkowi, `barwy` nadpisują BIEL, `inne` to wpisy zmieniające kształt młodszych etapów
const cialkoMyszki = (plik, d = 0, barwy = {}, inne = {}) => {
  const B = { ...BIEL, ...barwy };
  return {
  plik,
  stawyZ: [-4, 2.4, 6],
  zakres: [[-10.8, -0.6, -34.6], [10.8, 24.6, 16.8]],
  tulow: [[[0, 7.2, -4.4], [5.5, 5.5, 6]], [[0, 7.5, 0], [4.7, 5, 5]], [[0, 7.6, 3.6], [4.1, 4.7, 4.4]], [[0, 10.8, 3.2], [3.3, 3.5, 4]]],
  udo: [[4.2, 5.5, -4.2], [2.3, 3.6, 4]],
  czaszka: [[0, 14, 6.6], [5, 4.8, 4.8]],
  czub: null,
  policzek: [[2.7, 11.9, 7.6], [2.7, 2.4, 3.5]],
  pyszczek: [[[0, 12.1, 10.6 - d * 0.6], [2.5 + d * 0.25, 2.1 + d * 0.2, 3]], [[0, 11.7, 12.7 - d], [1.5 + d * 0.15, 1.3, 1.9]]],
  zuchwa: { zawias: [0, 11, 8.4], kat: 0.5, bryly: [[[0, 10.35, 11.2 - d], [1.5, 0.95, 1.75]]], jama: [[0, 10.35, 11.2 - d], [1.05, 0.55, 2.3], 0.22], srodek: (z) => 10.35 - (z - 11.2 + d) * 0.22, max: 1.05 },
  zabki: [0, 10.55, 13.1 - d],
  poduszeczka: [[0.75, 11.25, 13 - d], [1.1, 0.95, 1.15]],
  bark: [3.5, 7.4, 3.8], lokiec: [3.7, 4.3, 3.6], nadgarstek: [3.2, 1.7, 5], dlon: [3.1, 0.6, 5.7], grubosc: [2.1, 1.4, 0.75],
  biodro: [3.8, 6.2, -5.2], kolano: [4.6, 4, -1.2], kostka: [4.7, 1.5, -5], stopa: [4.8, 0.75, -3.4],
  ogon: [[0, 5.6, -9.2], [0, 5.6, -33.4], 1.15, 0.4],
  czlonyOgona: 11,
  faldy: 0.55, // na białej skórze cień w fałdkach musi być delikatniejszy
  ucho: { srodek: [5.6, 19, 5], r: [3.7, 3.9], obrot: [-0.12, 0.35, -0.55] },
  kolor(c, x, y, z, czesc, glebia, gl) {
    c.copy(B.futro);
    if (czesc === "jama") return plynnie(c.copy(B.buzia), B.roz, smoothstep(z, 12.2 - d, 13.1 - d) * 0.6);
    const srodekUcha = smoothstep(-glebia, -0.35, -0.1); // glebia jest znana tylko w uszach
    if (czesc === "ucho") return plynnie(c.copy(B.ucho), B.srodekUcha, srodekUcha);
    if (czesc === "ogon") return plynnie(c, B.roz, smoothstep(-z, 9.6, 12));
    plynnie(c, B.cien, 0.5 * smoothstep(y, 8, 13) * (1 - smoothstep(z, 1, 6)) * (1 - gl)); // chłodniejszy grzbiet
    // różowe łapki przechodzą łagodnie w białe nóżki
    const przyStopie = 1 - smoothstep(Math.hypot(Math.abs(x) - 4.8, (z + 3.4) / 2), 1.5, 2.2);
    plynnie(c, B.roz, smoothstep(-y, -2.3, -1.3) * (czesc === "ramie" || czesc === "dlon" || czesc === "stopa" ? 1 : przyStopie));
    plynnie(c, B.roz, 0.3 * plamka((Math.abs(x) - 3.9) / 1.5, (y - 11.8) / 1.2) * smoothstep(z, 7, 9)); // rumiane policzki
    return c;
  },
  ...inne };
};
const bialaMyszka = {
  nazwy: ["Myszątko", "Mała myszka", "Biała myszka"],
  kopiec: "gniazdko",
  skala: [0.4, 0.5, 0.6],
  glowaSkala: [1.2, 1.08, 1],
  bryla: cialkoMyszki("myszka"),
  powieki: 0xf1e6e8,
  polysk: 0xffffff,
  futro: [0xf6f1f0, 0xf6f1f0, 0xf6f1f0],
  grzbiet: [0xe3dbe4, 0xe3dbe4, 0xe3dbe4],
  brzuch: 0xfffaf7,
  roz: 0xf58f9f,
  biodra: 6.9,
  biodraZ: -4,
  szyjaZ: 10,
  piersZ: 6.4,
  przesun: 0.8,
  tulow: [[[0, 0.3, 0], [5.4, 5.6, 6]], [[0, 0.7, 5], [4.5, 4.9, 4.7]]],
  glowaPoz: [0, 6.3, 11.2],
  glowaSiad: [2.7, 12.4],
  oczy: { kier: [0.74, 0.32, 1], r: 1.3, wglab: 0.45, teczowka: 0x4a2636, obwodka: 0x8a5a68 },
  nosek: { kier: [0, -0.16, 1], r: [0.72, 0.56, 0.5] },
  usmiech: true,
  bezRumiencow: true,
  usmiechSzer: 0.72,
  uszy: { kier: [0.9, 0.9, -0.3], r: [3.7, 3.9], pochyl: 0.55, obrot: 0.35, sklad: { ku: [0.42, -0.42, -0.8], roz: [-0.8, -0.6, 0.1], zwez: 0.85 } },
  wasy: 5.2,
  kolorWasow: 0xc9b3bb,
  ogon: { dlugosc: 21, grubosc: 0.9, czlony: 1 },
  rece: { bark: [3.7, 0.2, 1.6], gruby: 2, stopa: [3, 9.7], tyl: [4.8, 0.6], siad: [2.1, -4.4, 3.9] },
  krok: 9.4,
  predkosc: [20, 24, 27],
  obrys: [[-3.6, 6.4], [6.6, 6.4]],
  etapy: [
    { // myszątko: pękaty, różowawy, wielka główka z krótkim noskiem, małe uszka i krótki ogonek
      bryla: cialkoMyszki("myszka-0", 1.3, { futro: new T.Color(0xf9e9e6), cien: new T.Color(0xf3d3d3), ucho: new T.Color(0xf8dcdc) }, {
        tulow: [[[0, 7.2, -3.6], [5.8, 5.6, 5.6]], [[0, 7.4, 0.2], [5.2, 5.2, 4.9]], [[0, 7.6, 3.4], [4.5, 4.8, 4.2]], [[0, 10.8, 3.4], [3.8, 3.6, 4]]],
        czaszka: [[0, 14, 6.4], [5.4, 5, 5]],
        policzek: [[2.9, 11.8, 7.4], [3, 2.6, 3.4]],
        grubosc: [2.15, 1.6, 0.85],
        ogon: [[0, 5.6, -8.4], [0, 5.6, -22], 1.2, 0.5],
        ucho: { srodek: [5.2, 18.1, 5], r: [2.35, 2.45], obrot: [-0.12, 0.4, -0.6] },
      }),
      glowaSkala: [1.22, 1.08, 1],
      pyszczekDl: -1.3,
      powieki: 0xf6dcda,
      oczy: { kier: [0.72, 0.24, 1], r: 1.45, wglab: 0.45, teczowka: 0x4a2636, obwodka: 0x8a5a68 },
      wasy: 3.6,
      krok: 8.2,
    },
    { // podrostek: smukła, za duże uszy, rozczochrana grzywka i długi, cienki ogonek
      bryla: cialkoMyszki("myszka-1", 0.4, {}, {
        tulow: [[[0, 7.3, -4.4], [4.9, 5, 5.8]], [[0, 7.6, 0], [4.1, 4.5, 5]], [[0, 7.7, 3.6], [3.7, 4.3, 4.3]], [[0, 10.8, 3.2], [3, 3.2, 3.9]]],
        czub: [[[-0.9, 18, 7.2], [0.3, 20.4, 7.6], 0.85, 0.24], [[0.2, 18, 7.8], [1.9, 19.8, 8.6], 0.85, 0.24], [[-0.9, 18, 6.4], [-1.6, 19.7, 5.8], 0.75, 0.22]],
        ogon: [[0, 5.6, -9], [0, 5.6, -33.4], 0.95, 0.34],
        ucho: { srodek: [5.8, 19.5, 5], r: [4.1, 4.4], obrot: [-0.12, 0.35, -0.6] },
      }),
      pyszczekDl: -0.4,
      oczy: { kier: [0.73, 0.28, 1], r: 1.38, wglab: 0.45, teczowka: 0x4a2636, obwodka: 0x8a5a68 },
      uszy: { kier: [0.9, 0.9, -0.3], r: [4.1, 4.4], pochyl: 0.62, obrot: 0.35, sklad: { ku: [0.42, -0.42, -0.8], roz: [-0.8, -0.6, 0.1], zwez: 0.76 } },
      krok: 9,
    },
  ],
};

// Miejsce na próby wyglądu chomika, zanim trafią do gry (instrukcja: AGENTS.md). Podgląd obok obecnego: podglad.html, w grze: ?zwierze=proba.
// `bryla` nadpisuje wpisy z cialko(), `opis` wpisy z `chomik`; oba dostają etap 0–2 (maluszek, podrostek, dorosły).
const wariant = ({ bryla = () => ({}), opis = () => ({}) }) => {
  const zmien = (e, i) => ({ ...e, ...opis(i, e), bryla: { ...e.bryla, ...bryla(i, e.bryla), plik: null } });
  return { ...zmien(chomik, 2), etapy: chomik.etapy.map(zmien) };
};
const proba = wariant({
  bryla: (etap, b) => ({}), // np. policzek: [[3.7, 11.4, 7.5], [3.4, 3, 3.5]]
  opis: (etap, e) => ({}), // np. oczy: { ...e.oczy, r: 1.5 }
});
export const GATUNKI = { chomik, jez, bialaMyszka, myszka, szczurek, proba };
