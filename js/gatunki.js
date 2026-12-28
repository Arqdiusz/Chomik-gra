// Opisy zwierzątek. Szkielet, chód i wszystkie ruchy są wspólne (zwierzatko.js),
// zachowania też (mieszkaniec.js). Nowe zwierzątko to nowy wpis tutaj: kształt, kolory, uszy, ogonek.
//
// Układ: przód to +z, środek bioder to 0,0,0. Owale: [[środek x,y,z], [promienie x,y,z]].
// Tablice trzech wartości odpowiadają etapom wzrostu.
import * as T from "../vendor/three.min.js";

const lustro = ([x, y, z], r) => [[[-x, y, z], r], [[x, y, z], r]];

const { smoothstep } = T.MathUtils;
const plamka = (a, b) => Math.exp(-(a * a) - b * b);

// Wygląd według arkusza autora: przysadzisty, puszyste policzki, kremowy brzuszek i pyszczek, uszy jak miseczki.
const chomik = {
  nazwy: ["Maluszek", "Podrostek", "Dorosły chomik"],
  skala: [0.52, 0.67, 0.82],
  glowaSkala: [1.24, 1.09, 1],
  futro: [0xf8d19c, 0xf8c47c, 0xf3b76e],
  grzbiet: [0xe4b27a, 0xe2a35e, 0xd8934e],
  brzuch: 0xfdf0dc,
  roz: 0xf2a49c,
  biodra: 7.3, // wysokość bioder nad ziemią
  biodraZ: -1.6, // przesunięcie bioder, żeby środek ciała był blisko środka modelu
  szyjaZ: 8, // staw szyi licząc od bioder
  tulow: [
    [[0, 0.9, 0], [6.6, 6.2, 6.8]],
    [[0, 1.5, 5.4], [5.5, 5.7, 4.9]],
    [[0, 2.3, 7], [4.7, 4.4, 3.6]], // szyja
    ...lustro([5.1, -2, -1.2], [2.4, 4.5, 4.4]), // uda
  ],
  // kolor futerka w danym miejscu: 0 = rude, 1 = kremowe; ciemniej = pręga na grzbiecie
  krem: ({ x, y, z }) => {
    const bok = Math.abs(x);
    return Math.max(smoothstep(z, 6.6, 8.4) * smoothstep(4.3 - bok, 0, 1.3) * smoothstep(4.5 - y, 0, 1.5), smoothstep(-y, 3.7, 4.7) * smoothstep(5 - bok, 0, 1.6));
  },
  ciemniej: ({ x, y, z }) => {
    const udo = Math.hypot((y + 2) / 4.7, (z + 1.2) / 4.6); // cień dookoła uda, żeby było je widać
    return Math.min(1, smoothstep(y, 2.5, 7) * (0.4 + 0.4 * plamka(x / 3, 0)) + 0.6 * plamka((udo - 1.06) / 0.13, 0) * smoothstep(Math.abs(x), 3.5, 5) * smoothstep(z, -3, 1) + 0.5 * smoothstep(y + z * 0.5, 7, 9.5));
  },
  glowaPoz: [0, 5.9, 8.8],
  glowaSiad: [2.1, 10.2], // y i z głowy, gdy siedzi słupka
  glowa: [
    [[0, 0.6, -0.4], [5.3, 4.6, 4.9]],
    ...lustro([4, -2.4, 0.2], [3.6, 3.1, 3.7]), // policzki
    [[0, -0.8, 3.6], [2.6, 2.3, 2.5]], // nasada pyszczka
    ...lustro([1.05, -2.15, 4.9], [1.55, 1.25, 1.35]), // poduszeczki
  ],
  zlewanieGlowy: 1.7,
  kremGlowy: ({ x, y, z }) => {
    const bok = Math.abs(x), linia = -2.2 + 1.7 * plamka((z + 0.4) / 1.9, 0) + 1.9 * smoothstep(z, 4, 5.6);
    const policzek = smoothstep(linia - y, -0.35, 0.55) * smoothstep(z, -3.2, -1.6);
    const brew = 0.75 * plamka((bok - 2.6) / 1.1, (y - 3.05 + 0.12 * (bok - 2.6) ** 2) / 0.5) * smoothstep(z, 1, 2.5);
    return Math.max(policzek, brew, 0.55 * plamka(x / 0.9, (y + 0.5) / 1.1) * smoothstep(z, 3, 4.5));
  },
  ciemniejGlowy: ({ x, y, z }) => 0.55 * plamka(x / 1.1, 0) * smoothstep(y, 2.6, 5) + 0.45 * smoothstep(-z, 0, 4) + 0.4 * plamka((Math.abs(x) - 3.2) / 1.5, (y - 0.9) / 1.5) * smoothstep(z, 1, 3),
  oczy: { kier: [0.7, 0.17, 0.86], r: 1.12, teczowka: 0x7a4322 },
  nosek: { kier: [0, -0.21, 1], r: [0.85, 0.58, 0.5] },
  usmiech: true,
  bezRumiencow: true,
  uszy: { kier: [0.98, 0.86, -0.3], r: [1.65, 1.95], pochyl: 0.5, obrot: 0.72, miseczki: 0xe0aa94 },
  wasy: 4.2,
  kolorWasow: 0xfff1dc,
  czub: 1,
  ogon: { dlugosc: 1.7, grubosc: 0.9, czlony: 1, futro: 0xf6cf9a },
  rece: { bark: [4.5, 0.2, 1.6], gruby: 2.5, stopa: [3.5, 7.4], tyl: [5.3, -1.4], siad: [2.3, -5.6, 2.2] },
  krok: 8.6, // długość pełnego kroku (4 łapki)
  predkosc: [17, 20, 23],
  obrys: [[-1.6, 7.6], [5.6, 7.2]], // koła otaczające ciało: [z, promień]
  // czym różnią się młodsze etapy (nadpisuje wpisy powyżej)
  etapy: [
    { // maluszek: wielka okrągła główka, krótkie ciałko i nóżki, małe uszy, duże oczy nisko na buzi
      biodra: 6.5,
      brzuch: 0xfffaf2,
      tulow: [
        [[0, 0.6, 0.3], [6, 5.6, 6]],
        [[0, 1, 5.2], [5.1, 5.1, 4.5]],
        [[0, 1.9, 7], [4.6, 4.3, 3.6]],
        ...lustro([4.6, -1.9, -0.8], [2.2, 4, 3.9]),
      ],
      glowa: [
        [[0, 0.9, -0.4], [5.5, 5, 5]],
        ...lustro([3.4, -2, 0.2], [3.3, 2.9, 3.6]),
        [[0, -1, 3.3], [2.5, 2.1, 2.3]],
        ...lustro([0.95, -2.15, 4.4], [1.4, 1.1, 1.2]),
      ],
      oczy: { kier: [0.7, 0.07, 0.86], r: 1.2, teczowka: 0x7a4322 },
      uszy: { kier: [0.98, 0.95, -0.25], r: [1.3, 1.45], pochyl: 0.62, obrot: 0.6, miseczki: 0xe6b9a2 },
      wasy: 3.3,
      czub: 0,
      ogon: { dlugosc: 1.7, grubosc: 0.7, czlony: 1, futro: 0xfbe3bd },
    },
    { // podrostek: smuklejszy, wyższy na nóżkach, za duże uszy, rozczochrana grzywka
      biodra: 7.9,
      tulow: [
        [[0, 0.9, 0], [5.7, 5.6, 6.7]],
        [[0, 1.4, 5.4], [4.8, 5.1, 4.8]],
        [[0, 2.3, 7], [4.2, 4.1, 3.6]],
        ...lustro([4.4, -2.2, -1.2], [2.1, 4.4, 4.2]),
      ],
      glowa: [
        [[0, 0.7, -0.4], [5, 4.6, 4.9]],
        ...lustro([3.4, -2.1, 0.2], [3, 2.8, 3.5]),
        [[0, -0.8, 3.8], [2.5, 2.2, 2.6]],
        ...lustro([1, -2.1, 5.1], [1.5, 1.2, 1.35]),
      ],
      uszy: { kier: [0.96, 0.9, -0.3], r: [2.05, 2.35], pochyl: 0.52, obrot: 0.72, miseczki: 0xe0aa94 },
      wasy: 4.6,
      czub: 2,
      ogon: { dlugosc: 1.7, grubosc: 1, czlony: 1, futro: 0xf8d49c },
      rece: { bark: [3.9, 0.2, 1.6], gruby: 2.1, stopa: [3.2, 7.4], tyl: [4.8, -1.4], siad: [2.2, -5.6, 2.2] },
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

// Próba: ten sam chomik, ale całe ciałko to jedna gładka skóra (bryla.js), bez futerka. Podgląd: ?zwierze=nowy&etap=2.
// Tu układ jest „na stojąco”: ziemia y = 0, przód +z; druga strona ciała to odbicie.
const plynnie = (c, kolor, ile) => c.lerp(kolor, Math.min(1, Math.max(0, ile)));
const KOLORY = { futro: new T.Color(0xf4ae58), grzbiet: new T.Color(0xe69a50), krem: new T.Color(0xfff0d9), roz: new T.Color(0xf4a79e), buzia: new T.Color(0xb04a58), ucho: new T.Color(0xe8a78c), srodekUcha: new T.Color(0xf79f9f) };
// Ciałko z jednej bryły. `t` przysuwa tył do przodu (młodsze mają krótszy tułów), `barwy` i `inne` nadpisują kolory i kształt.
const cialko = (barwy, t = 0, inne = {}) => {
  const K = { ...KOLORY, ...barwy };
  return {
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
const nowy = {
  ...chomik,
  bryla: cialko(),
  powieki: 0xf0a656,
  glowaSkala: [1.2, 1.08, 1],
  etapy: [
    { // maluszek: wielka główka na krótkim ciałku, małe uszka, większe oczy, jaśniejszy
      bryla: cialko({ futro: new T.Color(0xf8c98a), grzbiet: new T.Color(0xeeb478), ucho: new T.Color(0xf0bd9c) }, 3.2, {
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
      rece: { ...chomik.rece, stopa: [3.5, 7.6], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] },
      krok: 8.6,
      obrys: [[-2, 6.8], [6.4, 7.4]],
    },
    { // podrostek: smuklejszy, za duże uszy, rozczochrana grzywka
      bryla: cialko({ futro: new T.Color(0xf6bb70), grzbiet: new T.Color(0xeaa65c), ucho: new T.Color(0xecb192) }, 1.6, {
        tulow: [[[0, 8.5, -3.9], [6, 6.1, 6.2]], [[0, 8.6, 0.2], [5.5, 5.9, 5.2]], [[0, 8.1, 3.6], [5.1, 5.6, 5]], [[0, 11.6, 3], [4.2, 3.8, 4.3]]],
        udo: [[4.8, 6.1, -3.8], [2.5, 3.8, 4.2]],
        grubosc: [2.4, 1.7, 0.9],
        czub: [[[-0.9, 18.3, 7], [0.4, 20.6, 7.2], 0.95, 0.26], [[0.1, 18.3, 7.6], [2, 20.1, 8.2], 0.95, 0.26], [[-0.7, 18, 8.4], [0.7, 19.3, 10.2], 0.8, 0.25], [[-1.2, 18.3, 6.2], [-1.5, 19.9, 5.4], 0.8, 0.25]],
        ucho: { srodek: [4.7, 18.4, 5.1], r: [2.55, 2.85], obrot: [-0.1, 0.5, -0.48] },
      }),
      powieki: 0xf3b066,
      oczy: { kier: [0.69, 0.27, 1], r: 1.24, teczowka: 0x7a4322 },
      biodraZ: -3.4, szyjaZ: 9.8, piersZ: 6, przesun: 1.1, glowaPoz: [0, 5.9, 10.6], glowaSiad: [2.4, 12],
      rece: { ...chomik.rece, stopa: [3.5, 9.2], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] },
      krok: 9.6,
      obrys: [[-3.1, 7], [6.9, 7]],
    },
  ],
  czub: 0,
  oczy: { kier: [0.68, 0.3, 1], r: 1.2, teczowka: 0x7a4322 },
  nosek: { kier: [0, -0.1, 1], r: [0.95, 0.66, 0.55] },
  uszy: { ...chomik.uszy, pochyl: 0.42, obrot: 0.5 },
  rece: { ...chomik.rece, stopa: [3.5, 10.8], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] },
  // dłuższy tułów niż u starego modelu: biodra dalej z tyłu, a całość przesunięta tak, żeby środek ciała został w środku
  biodraZ: -5,
  szyjaZ: 11.4,
  piersZ: 7.6,
  przesun: 1.8,
  glowaPoz: [0, 5.9, 12.2],
  glowaSiad: [2.1, 13.6],
  krok: 10.4,
  obrys: [[-4.2, 7.6], [7.2, 7.2]],
};

export const GATUNKI = { chomik, nowy, myszka, szczurek };
