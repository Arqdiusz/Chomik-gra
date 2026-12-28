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
const KOLORY = { futro: new T.Color(0xf4ae58), grzbiet: new T.Color(0xe69a50), krem: new T.Color(0xfff0d9), roz: new T.Color(0xf4a79e), buzia: new T.Color(0xb04a58), ucho: new T.Color(0xe8a78c), srodekUcha: new T.Color(0xf79f9f), rumieniec: new T.Color(0xff8f86) };
// Ciałko z jednej bryły. `t` przysuwa tył do przodu (młodsze mają krótszy tułów), `barwy` i `inne` nadpisują kolory i kształt.
const cialko = (plik, barwy, t = 0, inne = {}) => {
  const K = { ...KOLORY, ...barwy }, ogon = inne.ogon ?? [[0, 7.6, -12.3 + t], [0, 8.3, -13.5 + t], 1.1, 1.05];
  return {
    plik, // gotowa siatka w siatki/; po zmianie kształtu lub kolorów uruchom siatki/zapisz.cjs
    barwy: K,
    stawyZ: [-5 + t, 2.6, 6.4],
    tulow: [[[0, 8.3, -5.6 + t], [7.1, 7, 6.9]], [[0, 8.4, -0.8 + t * 0.5], [6.6, 6.7, 5.8]], [[0, 7.9, 3.6], [5.6, 5.9, 5.2]], [[0, 11.8, 3], [4.6, 3.9, 4.4]], [[0, 5.9, -7.6 + t], [5.4, 4.4, 5.2]]],
    udo: [[4.9, 5.6, -5.6 + t], [3, 4, 4.7]],
    czaszka: [[0, 14.1, 6.7], [5.9, 5.3, 5.2]],
    czub: [[[-0.5, 18.9, 6.4], [0.3, 20.6, 7], 0.8, 0.3], [[0.3, 18.9, 6.8], [1.6, 19.9, 7.8], 0.7, 0.28]],
    policzek: [[3.5, 11.5, 7.3], [3.3, 2.9, 3.4]],
    pyszczek: [[[0, 12, 10.8], [2.5, 2, 2.3]]],
    zuchwa: { zawias: [0, 11, 8.2], kat: 0.5, bryly: [[[0, 10, 10.9], [1.7, 0.95, 1.75]]], jama: [[0, 10, 10.9], [1.2, 0.62, 2.3], 0.24], srodek: (z) => 10 - (z - 10.9) * 0.24 },
    poduszeczka: [[1.05, 11.2, 12.1], [1.5, 1.2, 1.3]],
    bark: [4.2, 7.6, 4], lokiec: [4.2, 4.4, 3.8], nadgarstek: [3.6, 1.7, 5.1], dlon: [3.5, 0.6, 5.8], grubosc: [2.3, 1.7, 0.95],
    biodro: [4.4, 6.8, -6.4 + t], kolano: [5.3, 4.3, -2.2 + t], kostka: [5.3, 1.5, -6 + t], stopa: [5.4, 0.75, -4.4 + t],
    ogon,
    ucho: { srodek: [4.5, 18.1, 5], r: [2.2, 2.4], obrot: [-0.1, 0.42, -0.42] },
    kolor(c, x, y, z, czesc, glebia, gl) {
      const bok = Math.abs(x);
      c.copy(K.futro);
      if (czesc === "dlon" || czesc === "stopa") return c.copy(K.roz);
      if (czesc === "jama") return plynnie(c.copy(K.buzia), K.roz, smoothstep(z, 12, 12.9) * 0.6);
      if (czesc === "ucho") return plynnie(c.copy(K.ucho), K.srodekUcha, smoothstep(-glebia, -0.35, -0.1));
      if (czesc === "ogon") return plynnie(c, K.krem, 0.85 * smoothstep(ogon[0][2] - z, 0, 1.3));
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
        const linia = -1.7 + 1.9 * plamka((gz + 0.2) / 2.2, 0) + 2 * smoothstep(gz, 3.2, 5);
        const brew = 0.6 * plamka((bok - 2.6) / 1, (gy - 3.6 + 0.14 * (bok - 2.6) ** 2) / 0.42) * smoothstep(gz, 0, 2);
        plynnie(k, K.krem, Math.max(smoothstep(linia - gy, -0.3, 0.5) * smoothstep(gz, -3.4, -1.6), brew));
        plynnie(k, K.rumieniec, 0.6 * plamka((bok - 4.6) / 1.35, (gy + 1.3) / 1.05) * smoothstep(gz, 0, 2.2));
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
  powieki: 0xf4ae5a,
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
  oczy: { kier: [0.56, 0.26, 1], r: 1.42, teczowka: 0x8a4a22 },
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
        tulow: [[[0, 7.7, -2.2], [6.3, 6.2, 6]], [[0, 7.7, 3.4], [5.1, 5.4, 4.8]], [[0, 11.2, 3.2], [4.3, 3.9, 4.2]], [[0, 5.2, -3.4], [4.7, 3.9, 4.6]]],
        udo: [[4.4, 5.2, -2.3], [2.7, 3.6, 4]],
        grubosc: [2.1, 1.6, 0.9],
        czub: null,
        ogon: [[0, 6.6, -7.6], [0, 7.1, -8.5], 0.95, 0.9],
        ucho: { srodek: [4.7, 17.3, 5.4], r: [1.6, 1.7], obrot: [-0.1, 0.5, -0.5] },
      }),
      powieki: 0xf8c888,
      oczy: { kier: [0.58, 0.21, 1], r: 1.48, teczowka: 0x8a4a22 },
      biodraZ: -1.8, szyjaZ: 8.2, piersZ: 4.4, przesun: 0.4, glowaPoz: [0, 5.9, 9], glowaSiad: [2.7, 10.4],
      rece: { ...RECE, stopa: [3.5, 7.6], tyl: [5.4, 0.6], siad: [2.7, -4.6, 3.9] },
      krok: 8.6,
      obrys: [[-2, 6.8], [6.4, 7.4]],
    },
    { // podrostek: smuklejszy, za duże uszy, rozczochrana grzywka
      bryla: cialko("chomik-1", { futro: new T.Color(0xf6bb70), grzbiet: new T.Color(0xeaa65c), ucho: new T.Color(0xecb192) }, 1.6, {
        tulow: [[[0, 8.3, -3.9], [6.3, 6.4, 6.3]], [[0, 8.4, 0.2], [5.7, 6.1, 5.3]], [[0, 8, 3.6], [5.1, 5.6, 5]], [[0, 11.8, 3], [4.3, 3.8, 4.3]], [[0, 5.6, -5.7], [4.9, 4.2, 4.9]]],
        udo: [[4.5, 5.6, -4], [2.7, 3.8, 4.4]],
        grubosc: [2.15, 1.6, 0.9],
        czub: [[[-0.9, 18.3, 7], [0.4, 20.6, 7.2], 0.95, 0.26], [[0.1, 18.3, 7.6], [2, 20.1, 8.2], 0.95, 0.26], [[-0.7, 18, 8.4], [0.7, 19.3, 10.2], 0.8, 0.25], [[-1.2, 18.3, 6.2], [-1.5, 19.9, 5.4], 0.8, 0.25]],
        ucho: { srodek: [4.7, 18.4, 5.1], r: [2.55, 2.85], obrot: [-0.1, 0.5, -0.48] },
      }),
      powieki: 0xf6ba6e,
      oczy: { kier: [0.57, 0.22, 1], r: 1.46, teczowka: 0x8a4a22 },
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

// Próba (podgląd ?zwierze=pierwszy): umaszczenie pierwszego chomika autora na obecnym ciałku. Biała strzałka na czole,
// biały pyszczek z policzkami i biały brzuszek, soczyście pomarańczowy grzbiet, różowe kropki na policzkach.
const BIEL = new T.Color(0xfffaf0), ROZ = new T.Color(0xffa3b5), KROPKA = new T.Color(0xff9aae);
const umaszczenie = (b, futro, grzbiet, st) => {
  const F = new T.Color(futro), G = new T.Color(grzbiet), uszko = F.clone().lerp(G, 0.5);
  return { ...b, plik: null, kolor(c, x, y, z, czesc, glebia, gl) {
    const bok = Math.abs(x);
    if (czesc === "dlon" || czesc === "stopa") return c.copy(ROZ);
    if (czesc === "jama") return b.kolor(c, x, y, z, czesc, glebia, gl);
    if (czesc === "ucho") return plynnie(c.copy(uszko), ROZ, smoothstep(-glebia, -0.35, -0.1));
    if (czesc === "ogon") return c.copy(ROZ).lerp(BIEL, 0.45);
    // tułów: pomarańczowy grzbiet, biały brzuszek z wyraźną, falującą granicą na bokach
    const granica = 5.6 + 0.5 * Math.sin(z * 0.75 + 0.6) + 2.4 * smoothstep(z, 2, 6);
    c.copy(F).lerp(G, smoothstep(y, 8.5, 13.5) * 0.9 * (1 - 0.5 * smoothstep(z, 3, 8)));
    plynnie(c, BIEL, Math.max(smoothstep(granica - y, -0.55, 0.55), czesc === "ramie" ? smoothstep(6.6 - y, -0.5, 0.6) : 0));
    if (gl) {
      const gy = y - 13.2, gz = z - 7.2, k = F.clone().lerp(G, 0.9 * smoothstep(gy, 0.6, 4.2) * (1 - 0.35 * smoothstep(gz, 1.5, 4)));
      // strzałka: szeroka nad noskiem, zwęża się ku czubkowi główki
      const szer = 0.35 + 1.55 * (1 - smoothstep(gy, -0.4, 4.9)), strz = smoothstep(szer - bok, -0.3, 0.3) * smoothstep(gz, -1.2, 0.6) * (1 - smoothstep(gy, 4.7, 5.6));
      const linia = -1.15 + 0.75 * plamka((bok - 5) / 1.7, 0) + 2.1 * smoothstep(gz, 3.1, 4.6);
      const dol = smoothstep(linia - gy, -0.25, 0.3) * smoothstep(gz, -3.2, -1.8);
      plynnie(k, BIEL, Math.max(strz, dol));
      plynnie(k, KROPKA, 0.8 * smoothstep(1.3 - Math.hypot((bok - 4.75) / 1.05, (gy + 1.7) / 0.82), 0, 0.75) * smoothstep(gz, 0, 1.6));
      c.lerp(k, gl);
    }
    return c;
  } };
};
// Kształt bliższy pierwszemu chomikowi: tułów dłuższy o `o` (tył odsuwa się od piersi razem z tylnymi łapkami),
// pyszczek dłuższy o `d`. Pyszczek z umiarem: d = 1.2 autor już raz odrzucił.
const wydluz = (e, o, d) => {
  const b = e.bryla, dalej = ([x, y, z]) => [x, y, z - o], [bz] = b.stawyZ;
  const bryla = {
    ...b,
    stawyZ: [bz - o, ...b.stawyZ.slice(1)],
    tulow: b.tulow.map(([[x, y, z], [rx, ry, rz]]) => {
      const w = 1 - smoothstep(z, bz + 0.9, 3.4);
      return [[x, y, z - o * w], [rx, ry, rz + o * 1.2 * w * (1 - w)]];
    }),
    udo: [dalej(b.udo[0]), b.udo[1]],
    biodro: dalej(b.biodro), kolano: dalej(b.kolano), kostka: dalej(b.kostka), stopa: dalej(b.stopa),
    ogon: [dalej(b.ogon[0]), dalej(b.ogon[1]), ...b.ogon.slice(2)],
    pyszczek: [[[0, 12 + 0.6 * d, 10.8 - 1.2 * d], [2.5 + 0.6 * d, 2 + 0.5 * d, 2.3 + 1.1 * d]], [[0, 12.05, 10.8 + d], [2.35, 1.85, 2.3]]], // klin od czoła do noska
    zuchwa: { ...b.zuchwa, kat: 0.5 - 0.06 * d, bryly: [[[0, 10, 10.9 + 0.6 * d], [1.65, 0.95, 1.75 + 0.5 * d]]], jama: [[0, 10, 10.9 + 1.1 * d], [1.12, 0.61, 2.35], 0.22], srodek: (z) => 10 - (z - 10.9 - 1.1 * d) * 0.22, kacik: d },
    poduszeczka: [[1.02, 11.2, 12.1 + d], [1.45, 1.18, 1.32]],
  };
  const [x, y, z] = e.glowaPoz, [[z0, r0], [z1, r1]] = e.obrys;
  return {
    ...e, bryla, pyszczekDl: d,
    biodraZ: e.biodraZ - o, szyjaZ: e.szyjaZ + o, piersZ: e.piersZ + o, przesun: e.przesun + o * 0.45,
    glowaPoz: [x, y, z + o], glowaSiad: [e.glowaSiad[0] - 0.19 * o, e.glowaSiad[1] + 0.88 * o],
    rece: { ...e.rece, stopa: [e.rece.stopa[0], e.rece.stopa[1] + o] },
    krok: e.krok + 0.3 * o,
    obrys: [[z0 - 0.55 * o, r0], [z1 + 0.45 * o + d, r1]],
  };
};
const FUTRA = [[0xffcf9e, 0xf9bf88], [0xffb765, 0xf09c48], [0xf9a54a, 0xe0832f]];
const pierwszy = {
  ...chomik, bryla: umaszczenie(chomik.bryla, ...FUTRA[2]), powieki: 0xf39a42, roz: 0xffa3b5, brzuch: 0xfffaf0,
  etapy: chomik.etapy.map((e, i) => ({ ...e, bryla: umaszczenie(e.bryla, ...FUTRA[i]), powieki: [0xfdc793, 0xfbad58][i] })),
};
const DLUZEJ = [[1.3, 0.4], [2, 0.6], [2.6, 0.8]]; // [tułów, pyszczek] w kolejnych etapach
const dluzszy = { ...wydluz(pierwszy, ...DLUZEJ[2]), etapy: pierwszy.etapy.map((e, i) => wydluz(e, ...DLUZEJ[i])) };
export const GATUNKI = { chomik, myszka, szczurek, pierwszy, dluzszy };
