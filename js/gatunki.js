// Opisy zwierzątek. Szkielet, chód i wszystkie ruchy są wspólne (zwierzatko.js),
// zachowania też (mieszkaniec.js). Nowe zwierzątko to nowy wpis tutaj: kształt, kolory, uszy, ogonek.
//
// Układ: przód to +z, środek bioder to 0,0,0. Owale: [[środek x,y,z], [promienie x,y,z]].
// Tablice trzech wartości odpowiadają etapom wzrostu.
const lustro = ([x, y, z], r) => [[[-x, y, z], r], [[x, y, z], r]];

const chomik = {
  nazwy: ["Maluszek", "Podrostek", "Dorosły chomik"],
  skala: [0.66, 0.79, 0.92],
  glowaSkala: [1.32, 1.14, 1.02],
  futro: [0xffcf9e, 0xffb765, 0xf9a54a],
  grzbiet: [0xf9bf88, 0xf09c48, 0xe0832f],
  brzuch: 0xfffaf0,
  roz: 0xffa3b5,
  strzalka: [0, 0.6, 1], // jasna strzałka na czole
  biodra: 6.3, // wysokość bioder nad ziemią
  tulow: [
    [[0, 0.3, 0], [6.4, 5.9, 6.6]],
    [[0, 0.1, 6.5], [5.6, 5.2, 6]],
    [[0, 1.4, 11], [4.4, 4.2, 3.6]], // szyja
    ...lustro([4.5, -1.9, 0.4], [2.9, 3.8, 4.4]), // uda
  ],
  glowaPoz: [0, 2.4, 12.4],
  glowa: [
    [[0, 0.3, 0], [5.6, 5.1, 5.4]],
    ...lustro([3.3, -1.9, 1.5], [3.1, 2.7, 3.2]), // policzki
    [[0, -1.2, 4.6], [2.5, 2, 2.6]], // pyszczek
  ],
  oczy: { kier: [0.62, 0.2, 0.86], r: 1.25 },
  uszy: { kier: [0.72, 0.9, -0.25], r: [1.9, 2.1], pochyl: 0.5 },
  wasy: 4.6,
  ogon: { dlugosc: 2.4, grubosc: 0.75, czlony: 1 },
  krok: 10, // długość pełnego kroku (4 łapki)
  predkosc: [17, 20, 23],
};

// Szkice na później: działają na tych samych ruchach co chomik, wygląd jest do dopracowania.
const myszka = {
  ...chomik,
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

export const GATUNKI = { chomik, myszka, szczurek };
