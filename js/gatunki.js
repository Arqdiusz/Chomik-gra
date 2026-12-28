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
const KOLORY = { futro: new T.Color(0xf4ae58), grzbiet: new T.Color(0xe69a50), krem: new T.Color(0xfff0d9), roz: new T.Color(0xf4a79e), buzia: new T.Color(0xb04a58), ucho: new T.Color(0xe8a78c), srodekUcha: new T.Color(0xf79f9f) };
// Ciałko z jednej bryły. `t` przysuwa tył do przodu (młodsze mają krótszy tułów), `barwy` i `inne` nadpisują kolory i kształt.
const cialko = (plik, barwy, t = 0, inne = {}) => {
  const K = { ...KOLORY, ...barwy };
  return {
    plik, // gotowa siatka w siatki/; po zmianie kształtu lub kolorów uruchom siatki/zapisz.cjs
    barwy: K,
    stawyZ: [-5 + t, 2.6, 6.4],
    tulow: [[[0, 8.5, -5.6 + t], [6.7, 6.6, 6.7]], [[0, 8.6, -0.8 + t * 0.5], [6.2, 6.4, 5.6]], [[0, 8, 3.6], [5.7, 6, 5.2]], [[0, 11.6, 3], [4.5, 3.8, 4.4]]],
    udo: [[5.2, 6.2, -5.4 + t], [2.7, 3.9, 4.4]],
    czaszka: [[0, 14, 6.8], [5.6, 5.2, 5]],
    czub: [[[0, 18.7, 7], [0.1, 20, 5.9], 0.6, 0.2], [[0.5, 18.6, 7.2], [1.2, 19.7, 6.4], 0.55, 0.2], [[-0.5, 18.6, 7.2], [-1, 19.6, 6.2], 0.55, 0.2]],
    policzek: [[4.1, 11, 7], [3.4, 3, 3.6]],
    pyszczek: [[[0, 12, 10.8], [2.5, 2, 2.3]]],
    zuchwa: { zawias: [0, 11, 8.2], kat: 0.5, bryly: [[[0, 10, 10.9], [1.7, 0.95, 1.75]]], jama: [[0, 10, 10.9], [1.2, 0.62, 2.3], 0.24], srodek: (z) => 10 - (z - 10.9) * 0.24 },
    poduszeczka: [[1.05, 11.2, 12.1], [1.5, 1.2, 1.3]],
    bark: [4.3, 7.8, 4], lokiec: [4.2, 4.4, 3.8], nadgarstek: [3.6, 1.7, 5.1], dlon: [3.5, 0.6, 5.8], grubosc: [2.6, 1.85, 0.95],
    biodro: [4.4, 6.8, -6.4 + t], kolano: [5.3, 4.3, -2.2 + t], kostka: [5.3, 1.5, -6 + t], stopa: [5.4, 0.75, -4.4 + t],
    ogon: [[0, 6.8, -11.5 + t], [0, 7.7, -13.4 + t], 1.2, 0.95],
    ucho: { srodek: [4.5, 17.9, 5.2], r: [2.1, 2.35], obrot: [-0.1, 0.5, -0.42] },
    kolor(c, x, y, z, czesc, glebia, gl) {
      const bok = Math.abs(x);
      c.copy(K.futro);
      if (czesc === "dlon" || czesc === "stopa") return c.copy(K.roz);
      if (czesc === "jama") return plynnie(c.copy(K.buzia), K.roz, smoothstep(z, 12, 12.9) * 0.6);
      if (czesc === "ucho") return plynnie(c.copy(K.ucho), K.srodekUcha, smoothstep(-glebia, -0.35, -0.1));
      if (czesc === "ogon") return plynnie(c, K.krem, 0.75 * smoothstep(t - z, 11.9, 13.1));
      plynnie(c, K.grzbiet, 0.55 * smoothstep(y, 9, 15) * (1 - smoothstep(z, 3, 7)));
      const nizej = (a, b, v) => smoothstep(-v, -b, -a); // 1 poniżej a, 0 powyżej b
      // śliniaczek na piersi i jasny spód brzuszka
      const sliniak = nizej(0.8, 1.15, Math.hypot(x / 4.3, (y - 6.5) / 5.2)) * smoothstep(z, 4.6, 6.2);
      const spod = nizej(0.75, 1.1, Math.hypot(x / 5, (z + 1) / 9.6)) * nizej(2, 4.2, y);
      plynnie(c, K.krem, Math.max(sliniak, spod, czesc === "ramie" ? 0.9 * nizej(1.5, 2.8, y) : 0));
      if (gl) {
        const gy = y - 13.2, gz = z - 7.2, k = new T.Color().copy(K.futro);
        plynnie(k, K.grzbiet, 0.55 * smoothstep(y, 9, 15) * (1 - smoothstep(z, 3, 7)));
        plynnie(k, K.grzbiet, 0.8 * plamka(x / 1.2, 0) * smoothstep(gy, 2.4, 4.6) * smoothstep(gz, -3, 1));
        const linia = -2 + 1.9 * plamka((gz + 0.2) / 2.2, 0) + 2 * smoothstep(gz, 3.2, 5);
        const brew = 0.6 * plamka((bok - 2.6) / 1, (gy - 3.6 + 0.14 * (bok - 2.6) ** 2) / 0.42) * smoothstep(gz, 0, 2);
        plynnie(k, K.krem, Math.max(smoothstep(linia - gy, -0.3, 0.5) * smoothstep(gz, -3.4, -1.6), brew));
        c.lerp(k, gl);
      }
      return c;
    },
    ...inne,
  };
};
const RECE = { bark: [4.5, 0.2, 1.6], gruby: 2.5, stopa: [3.5, 10.8], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] };
const chomik = {
  nazwy: ["Maluszek", "Podrostek", "Dorosły chomik"],
  skala: [0.52, 0.67, 0.82],
  glowaSkala: [1.2, 1.08, 1],
  bryla: cialko("chomik-2"),
  powieki: 0xf0a656,
  futro: [0xf8d19c, 0xf8c47c, 0xf3b76e],
  grzbiet: [0xe4b27a, 0xe2a35e, 0xd8934e],
  brzuch: 0xfdf0dc,
  roz: 0xf2a49c,
  biodra: 7.3, // wysokość bioder nad ziemią
  // biodra daleko z tyłu (długi tułów), a całość przesunięta tak, żeby środek ciała został w środku
  biodraZ: -5,
  szyjaZ: 11.4, // staw szyi licząc od bioder
  piersZ: 7.6,
  przesun: 1.8,
  tulow: [[[0, 0.9, 0], [6.6, 6.2, 6.8]], [[0, 1.5, 5.4], [5.5, 5.7, 4.9]]], // przybliżony kształt do ustawiania łapek
  glowaPoz: [0, 5.9, 12.2],
  glowaSiad: [2.1, 13.6], // y i z głowy, gdy siedzi słupka
  oczy: { kier: [0.68, 0.3, 1], r: 1.2, teczowka: 0x7a4322 },
  nosek: { kier: [0, -0.1, 1], r: [0.95, 0.66, 0.55] },
  usmiech: true,
  bezRumiencow: true,
  uszy: { kier: [0.98, 0.86, -0.3], r: [1.65, 1.95], pochyl: 0.42, obrot: 0.5 },
  wasy: 4.2,
  kolorWasow: 0xfff1dc,
  ogon: { dlugosc: 1.7, grubosc: 0.9, czlony: 1 },
  rece: RECE,
  krok: 10.4, // długość pełnego kroku (4 łapki)
  predkosc: [17, 20, 23],
  obrys: [[-4.2, 7.6], [7.2, 7.2]], // koła otaczające ciało: [z, promień]
  // czym różnią się młodsze etapy (nadpisuje wpisy powyżej)
  etapy: [
    { // maluszek: wielka główka na krótkim ciałku, małe uszka, większe oczy, jaśniejszy
      bryla: cialko("chomik-0", { futro: new T.Color(0xf8c98a), grzbiet: new T.Color(0xeeb478), ucho: new T.Color(0xf0bd9c) }, 3.2, {
        tulow: [[[0, 7.9, -2.2], [5.9, 5.8, 5.8]], [[0, 7.8, 3.4], [5, 5.3, 4.8]], [[0, 11, 3.2], [4.2, 3.9, 4.2]]],
        udo: [[4.7, 5.7, -2.2], [2.5, 3.6, 3.9]],
        grubosc: [2.3, 1.65, 0.9],
        czub: null,
        ogon: [[0, 6.2, -7.2], [0, 6.9, -8.9], 1.1, 0.85],
        ucho: { srodek: [4.7, 17.3, 5.4], r: [1.6, 1.7], obrot: [-0.1, 0.5, -0.5] },
      }),
      powieki: 0xf5c184,
      oczy: { kier: [0.7, 0.22, 1], r: 1.28, teczowka: 0x7a4322 },
      biodraZ: -1.8, szyjaZ: 8.2, piersZ: 4.4, przesun: 0.4, glowaPoz: [0, 5.9, 9], glowaSiad: [2.7, 10.4],
      rece: { ...RECE, stopa: [3.5, 7.6], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] },
      krok: 8.6,
      obrys: [[-2, 6.8], [6.4, 7.4]],
    },
    { // podrostek: smuklejszy, za duże uszy, rozczochrana grzywka
      bryla: cialko("chomik-1", { futro: new T.Color(0xf6bb70), grzbiet: new T.Color(0xeaa65c), ucho: new T.Color(0xecb192) }, 1.6, {
        tulow: [[[0, 8.5, -3.9], [6, 6.1, 6.2]], [[0, 8.6, 0.2], [5.5, 5.9, 5.2]], [[0, 8.1, 3.6], [5.1, 5.6, 5]], [[0, 11.6, 3], [4.2, 3.8, 4.3]]],
        udo: [[4.8, 6.1, -3.8], [2.5, 3.8, 4.2]],
        grubosc: [2.4, 1.7, 0.9],
        czub: [[[-0.9, 18.3, 7], [0.4, 20.6, 7.2], 0.95, 0.26], [[0.1, 18.3, 7.6], [2, 20.1, 8.2], 0.95, 0.26], [[-0.7, 18, 8.4], [0.7, 19.3, 10.2], 0.8, 0.25], [[-1.2, 18.3, 6.2], [-1.5, 19.9, 5.4], 0.8, 0.25]],
        ucho: { srodek: [4.7, 18.4, 5.1], r: [2.55, 2.85], obrot: [-0.1, 0.5, -0.48] },
      }),
      powieki: 0xf3b066,
      oczy: { kier: [0.69, 0.27, 1], r: 1.24, teczowka: 0x7a4322 },
      biodraZ: -3.4, szyjaZ: 9.8, piersZ: 6, przesun: 1.1, glowaPoz: [0, 5.9, 10.6], glowaSiad: [2.4, 12],
      rece: { ...RECE, stopa: [3.5, 9.2], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] },
      krok: 9.6,
      obrys: [[-3.1, 7], [6.9, 7]],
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

// Biała myszka (propozycja, podgląd: ?zwierze=bialaMyszka): ta sama jedna bryła i te same ruchy co chomik,
// ale smukła, z ostrym noskiem, dużymi okrągłymi uszami i długim różowym ogonkiem, który jest częścią skóry.
const BIEL = { futro: new T.Color(0xf6f1f0), cien: new T.Color(0xe3dbe4), roz: new T.Color(0xf7a9b1), buzia: new T.Color(0xb04a58), ucho: new T.Color(0xf6ebeb), srodekUcha: new T.Color(0xf9a9b4) };
const cialkoMyszki = {
  plik: "myszka",
  stawyZ: [-4, 2.4, 6],
  zakres: [[-10.8, -0.6, -34.6], [10.8, 24.6, 16.8]],
  tulow: [[[0, 7.2, -4.4], [5.5, 5.5, 6]], [[0, 7.5, 0], [4.7, 5, 5]], [[0, 7.6, 3.6], [4.1, 4.7, 4.4]], [[0, 10.8, 3.2], [3.3, 3.5, 4]]],
  udo: [[4.2, 5.5, -4.2], [2.3, 3.6, 4]],
  czaszka: [[0, 14, 6.6], [5, 4.8, 4.8]],
  czub: null,
  policzek: [[2.7, 11.9, 7.6], [2.7, 2.4, 3.5]],
  pyszczek: [[[0, 12.1, 10.6], [2.5, 2.1, 3]], [[0, 11.7, 12.7], [1.5, 1.3, 1.9]]],
  zuchwa: { zawias: [0, 11, 8.4], kat: 0.5, bryly: [[[0, 10.35, 11.2], [1.5, 0.95, 1.75]]], jama: [[0, 10.35, 11.2], [1.05, 0.55, 2.3], 0.22], srodek: (z) => 10.35 - (z - 11.2) * 0.22, max: 1.05 },
  zabki: [0, 10.55, 13.1],
  poduszeczka: [[0.75, 11.25, 13], [1.1, 0.95, 1.15]],
  bark: [3.5, 7.4, 3.8], lokiec: [3.7, 4.3, 3.6], nadgarstek: [3.2, 1.7, 5], dlon: [3.1, 0.6, 5.7], grubosc: [2.1, 1.4, 0.75],
  biodro: [3.8, 6.2, -5.2], kolano: [4.6, 4, -1.2], kostka: [4.7, 1.5, -5], stopa: [4.8, 0.75, -3.4],
  ogon: [[0, 5.6, -9.2], [0, 5.6, -33.4], 1.15, 0.4],
  czlonyOgona: 11,
  faldy: 0.55, // na białej skórze cień w fałdkach musi być delikatniejszy
  ucho: { srodek: [5.6, 19, 5], r: [3.7, 3.9], obrot: [-0.12, 0.35, -0.55] },
  kolor(c, x, y, z, czesc, glebia, gl) {
    c.copy(BIEL.futro);
    if (czesc === "jama") return plynnie(c.copy(BIEL.buzia), BIEL.roz, smoothstep(z, 12.2, 13.1) * 0.6);
    const srodekUcha = y > 13 ? smoothstep(-glebia, -0.35, -0.1) : 0;
    if (czesc === "ucho") return plynnie(c.copy(BIEL.ucho), BIEL.srodekUcha, srodekUcha);
    if (srodekUcha) return plynnie(c, BIEL.srodekUcha, srodekUcha);
    if (czesc === "ogon") return plynnie(c, BIEL.roz, smoothstep(-z, 9.6, 12));
    plynnie(c, BIEL.cien, 0.5 * smoothstep(y, 8, 13) * (1 - smoothstep(z, 1, 6)) * (1 - gl)); // chłodniejszy grzbiet
    // różowe łapki przechodzą łagodnie w białe nóżki
    const przyStopie = 1 - smoothstep(Math.hypot(Math.abs(x) - 4.8, (z + 3.4) / 2), 1.5, 2.2);
    plynnie(c, BIEL.roz, smoothstep(-y, -2.3, -1.3) * (czesc === "ramie" || czesc === "dlon" || czesc === "stopa" ? 1 : przyStopie));
    plynnie(c, BIEL.roz, 0.3 * plamka((Math.abs(x) - 3.9) / 1.5, (y - 11.8) / 1.2) * smoothstep(z, 7, 9)); // rumiane policzki
    return c;
  },
};
const bialaMyszka = {
  nazwy: ["Myszątko", "Mała myszka", "Biała myszka"],
  skala: [0.4, 0.5, 0.6],
  glowaSkala: [1.2, 1.08, 1],
  bryla: cialkoMyszki,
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
  uszy: { kier: [0.9, 0.9, -0.3], r: [3.7, 3.9], pochyl: 0.55, obrot: 0.35 },
  wasy: 5.2,
  kolorWasow: 0xc9b3bb,
  ogon: { dlugosc: 21, grubosc: 0.9, czlony: 1 },
  rece: { bark: [3.7, 0.2, 1.6], gruby: 2, stopa: [3, 9.7], tyl: [4.8, 0.6], siad: [2.1, -4.4, 3.9] },
  krok: 9.4,
  predkosc: [20, 24, 27],
  obrys: [[-3.6, 6.4], [6.6, 6.4]],
};

export const GATUNKI = { chomik, bialaMyszka, myszka, szczurek };
