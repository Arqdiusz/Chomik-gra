// kołowrotków. Każdy zwraca grupę; userData.kolo to część, która się kręci (oś z, wejście od +z),
// userData.bieznia to promień bieżni od środka, a bieg to miejsce biegu, gdy nie jest na samym dole.
import * as T from "../../vendor/three.min.js";
import { mat, kula, v2, dodaj, wiele, rura, tarcza, lisc, liscGeo } from "./pomoc.js?v=20";

const { sin, cos, PI } = Math, R = 13;
// bieżnia z plecami i przednią obręczą zrobiona jako jedna toczona bryła
function beben(kolo, kolor, plecy = kolor, szer = 9) {
  const h = szer / 2;
  dodaj(kolo, new T.LatheGeometry(new T.SplineCurve(v2([[R - 0.5, -h], [R + 0.7, -h], [R + 0.7, 0], [R + 0.9, h - 0.4], [R + 0.4, h + 0.8], [R - 0.7, h + 0.4], [R - 0.6, 0], [R - 0.7, -h + 0.6]])).getPoints(60), 80).rotateX(PI / 2), mat(kolor, { side: T.DoubleSide, roughness: 0.5 }));
  dodaj(kolo, new T.CylinderGeometry(R + 0.3, R + 0.3, 1, 72).rotateX(PI / 2), mat(plecy, { roughness: 0.6 }), 0, 0, -h);
  return -h + 0.52;
}
function szczebelki(kolo, kolory, n = 24, szer = 8) {
  wiele(kolo, new T.CapsuleGeometry(0.45, szer - 1, 4, 10), Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * PI;
    return [kolory[i % kolory.length], [cos(a) * (R - 0.7), sin(a) * (R - 0.7), 0], 1, [PI / 2, 0, 0]];
  }));
}
function podstawa(y = 17) {
  const g = new T.Group(), kolo = new T.Group();
  kolo.position.y = y;
  g.add(kolo);
  g.userData.kolo = kolo;
  g.userData.bieznia = R - 1.15;
  return [g, kolo];
}
const nogi = (g, kolor, y = 17) => {
  for (const s of [-1, 1]) dodaj(g, rura([[0, y, -6.6], [s * 4, y - 6, -6.8], [s * 10, 0.6, -7]], 1.3), kolor);
  dodaj(g, rura([[-10, 0.8, -7], [0, 0.8, -7], [10, 0.8, -7]], 1.2), kolor);
  for (const s of [-1, 1]) dodaj(g, rura([[s * 10, 0.8, -7], [s * 11, 0.8, 0], [s * 10, 0.8, 5]], 1.2), kolor);
};
const krazek = (kolo, kolor, r, z, x = 0, y = 0) => { const t = tarcza(kolo, mat(kolor), z); t.scale.setScalar(r); t.position.x = x; t.position.y = y; return t; };

// Wpis: [nazwa, budowanie, { r: promień omijania, y: środek i zasięg przy zasłanianiu chomika }]
export const KOLOWROTKI = {
  kolorowy: ["Kolorowy", () => {
    const [g, kolo] = podstawa(16.5);
    g.userData.bieznia = 12.7;
    const P = [0xffa9bd, 0xffd27f, 0xa5e3a0, 0x93d1ff, 0xcdb4f6];
    for (const z of [-4.5, 4.5]) dodaj(kolo, new T.TorusGeometry(13.5, 1.5, 14, 48), 0xffd05e, 0, 0, z);
    wiele(kolo, new T.CapsuleGeometry(0.8, 8, 4, 10), Array.from({ length: 20 }, (_, i) => [P[i % 5], [cos(i * PI / 10) * 13.5, sin(i * PI / 10) * 13.5, 0], 1, [PI / 2, 0, 0]]));
    wiele(kolo, new T.CapsuleGeometry(0.8, 26, 4, 10), [0, 1, 2].map((i) => [0xffa9bd, [0, 0, -4.5], 1, [0, 0, (i * PI) / 3]]));
    dodaj(kolo, kula(3), 0xff7f8e, 0, 0, -4);
    for (const s of [-1, 1]) dodaj(g, new T.CapsuleGeometry(1.3, 18, 6, 12), 0x93d1ff, s * 5, 8, -7).rotation.z = s * 0.55;
    return g;
  }],
  slonecznik: ["Słonecznik", () => {
    const [g, kolo] = podstawa(18.5);
    for (const [f, k, z] of [[0, 0xffc53d, -4.6], [PI / 16, 0xffd968, -3.6]]) wiele(kolo, liscGeo(6.4, 2.6, 0.06), Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * 2 * PI + f;
      return [k, [-sin(a) * (R - 1), cos(a) * (R - 1), z], 1, [0, 0, a]];
    }));
    const z = beben(kolo, 0xffb52e, 0x9a6440), n = [];
    for (let i = 0; i < 170; i++) { const r = Math.sqrt(i / 170) * (R - 1.4), a = i * 2.39996; n.push([i % 3 ? 0x7a4a30 : 0xc08a52, [cos(a) * r, sin(a) * r, z], [0.55, 0.55, 0.3]]); }
    wiele(kolo, kula(), n);
    szczebelki(kolo, [0xffe39a]);
    // łodyga z liśćmi zamiast nóżek
    dodaj(g, rura([[0, 18, -6.4], [0.6, 9, -7.6], [0, 0, -7]], 1.6), 0x6cc06a);
    for (const s of [-1, 1]) {
      const l = new T.Group();
      l.position.set(0, 0.6, -6.6); l.rotation.set(0.25, 0, -s * 1.32);
      g.add(l);
      lisc(l, 15, 4, 0x7fd07a, 0.05);
    }
    return g;
  }],
  arbuz: ["Arbuz", () => {
    const [g, kolo] = podstawa();
    const z = beben(kolo, 0x4fae62, 0x4fae62);
    krazek(kolo, 0xeaf8cf, R - 0.8, z);
    krazek(kolo, 0xff6b78, R - 2.2, z + 0.06);
    const n = [], pasy = [];
    for (const [il, r] of [[6, 4], [11, 7.6]]) for (let i = 0; i < il; i++) { const a = (i / il) * 2 * PI + r; n.push([0x4a2b2b, [cos(a) * r, sin(a) * r, z + 0.1], [0.5, 0.85, 0.3], [0, 0, a - PI / 2]]); }
    wiele(kolo, kula(), n);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI; pasy.push([0x2f8a4b, [cos(a) * (R + 0.65), sin(a) * (R + 0.65), 0.3], [0.35, 1.1, 5], [0, 0, a]]); }
    wiele(kolo, kula(), pasy);
    szczebelki(kolo, [0xc9f0b0]);
    nogi(g, 0x8fd694);
    return g;
  }],
  slimak: ["Ślimak", () => {
    const [g, kolo] = podstawa(18);
    const z = beben(kolo, 0xf2a36b, 0xffc99a), sp = [];
    for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * PI * 5; sp.push([cos(a) * (1 + t * 10.8), sin(a) * (1 + t * 10.8), z + 0.1]); }
    dodaj(kolo, rura(sp, 0.75, false, 240), 0xe58a55);
    szczebelki(kolo, [0xffe0bd]);
    const cialo = mat(0xa9dd8f, { roughness: 0.6 });
    // ciało: miękki wałek zwężony w ogonek, głowa uniesiona z boku
    const os = new T.CatmullRomCurve3([[-23, 0.8, 0], [-12, 1.6, 0], [0, 2, 0], [11, 2.4, 0], [17, 5, 0], [19.5, 10, 0], [20.5, 14, 0]].map((p) => new T.Vector3(...p)));
    const l = [];
    for (let i = 0; i <= 90; i++) { const t = i / 90, p = os.getPoint(t), r = Math.min(1, 0.25 + t * 3) * (t > 0.6 ? 1 - (t - 0.6) * 0.5 : 1); l.push([0xffffff, p.toArray(), [2.8 * r, 2.6 * r, 5.4 * r]]); }
    wiele(g, kula(), l, cialo);
    dodaj(g, kula(), cialo, 21, 15.5, 0).scale.set(4, 3.9, 4);
    for (const s of [-1, 1]) {
      dodaj(g, rura([[21 + s * 0.8, 18, s * 1.2], [21.4 + s * 2, 21, s * 1.6], [21.6 + s * 2.8, 23.4, s * 1.8]], 0.6), cialo);
      dodaj(g, kula(1.5), 0xffffff, 21.7 + s * 2.8, 24, s * 1.8);
      dodaj(g, kula(0.85), 0x2b1a1c, 21.9 + s * 2.8, 24.1, s * 1.8 + 1);
    }
    dodaj(g, rura([[22, 14.3, 3.75], [23, 13.8, 3.6], [24, 14.5, 2.9]], 0.25), 0x5b7f4a);
    dodaj(g, kula(), 0xffa9bd, 21.2, 15, 3.8).scale.set(0.9, 0.6, 0.3);
    g.scale.setScalar(0.92);
    return g;
  }, { r: 21 }],
  drewniany: ["Drewniany", () => {
    const [g, kolo] = podstawa(), D = [0xf0bd7c, 0xe5aa66, 0xf6cb92], n = 30;
    wiele(kolo, new T.CapsuleGeometry(1.35, 7, 6, 14).scale(1, 1, 0.55), Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [D[(i * 2) % 3], [cos(a) * R, sin(a) * R, 0], 1, [PI / 2, a + PI / 2, 0, ]]; }));
    for (const z of [-4.6, 4.6]) dodaj(kolo, new T.TorusGeometry(R, 1.2, 14, 72), 0xc98a55, 0, 0, z);
    for (let i = 0; i < 4; i++) dodaj(kolo, new T.CapsuleGeometry(1, 24, 6, 14), D[i % 3], 0, 0, -4.8).rotation.z = (i * PI) / 4;
    dodaj(kolo, kula(2.6), 0xb9794a, 0, 0, -4.6).scale.z = 0.6;
    nogi(g, 0xb9794a);
    return g;
  }],
  biedronka: ["Biedronka", () => {
    const [g, kolo] = podstawa(16.5), z = beben(kolo, 0xff6262, 0xff7a76), kr = 0x4a3538;
    const s = dodaj(kolo, new T.CapsuleGeometry(0.4, 23, 4, 10), kr, 0, 0, z);
    s.scale.z = 0.4;
    for (const [x, y, r] of [[5.6, 5.6, 2.2], [-5.6, 5.6, 2.2], [7.6, -2, 1.8], [-7.6, -2, 1.8], [3.6, -7.4, 2], [-3.6, -7.4, 2], [3.3, 0.3, 1.5], [-3.3, 0.3, 1.5]]) krazek(kolo, kr, r, z + 0.05, x, y);
    szczebelki(kolo, [0xffc2bd]);
    // główka na stojaku, nie kręci się z kołem
    dodaj(g, kula(), kr, 0, 29.5, -5.6).scale.set(6.4, 5, 3.4);
    for (const q of [-1, 1]) {
      dodaj(g, kula(1.6), 0xffffff, q * 2.6, 32, -3.2).scale.z = 0.6;
      dodaj(g, kula(0.85), 0x2b1a1c, q * 2.4, 32, -2.3).scale.z = 0.5;
      dodaj(g, rura([[q * 2.4, 33.4, -5.6], [q * 3.6, 36.4, -5.6], [q * 5.8, 37.4, -5.4]], 0.45), kr);
      dodaj(g, kula(1), kr, q * 5.9, 37.4, -5.4);
    }
    nogi(g, kr, 16.5);
    return g;
  }],
  talerz: ["Latający talerz", () => {
    const g = new T.Group(), os = new T.Group(), kolo = new T.Group();
    os.position.set(0, 9, 0); os.rotation.x = -PI / 2 + 0.5; os.add(kolo); g.add(os);
    g.userData.kolo = kolo;
    g.userData.bieg = [0, -7.6, 1.7];
    dodaj(kolo, new T.LatheGeometry(new T.SplineCurve(v2([[0, -1.6], [6, -1.2], [12, 0.6], [16, 3.8], [16.7, 4.8], [16, 5.2], [14.8, 4.6], [11, 2.2], [6, 0.7], [0, 0.4]])).getPoints(80), 80).rotateX(PI / 2), mat(0x8fe0cf, { side: T.DoubleSide, roughness: 0.45 }));
    const pr = [];
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI; pr.push([0xd6fff4, [cos(a) * 11.4, sin(a) * 11.4, 2.4], [2.6, 0.32, 0.3], [0, -0.45, a, ]]); }
    wiele(kolo, kula(), pr);
    dodaj(kolo, kula(2.4), 0xffd05e, 0, 0, 0.6).scale.z = 0.5;
    dodaj(g, rura([[0, 8, -0.6], [0, 4, -1.6], [0, 1, -1.6]], 2), 0xb79bf0);
    dodaj(g, new T.LatheGeometry(new T.SplineCurve(v2([[0, 2.4], [5, 2.2], [10, 1.4], [11, 0.4], [10.6, 0]])).getPoints(30), 48), 0xb79bf0, 0, 0, -1.6);
    return g;
  }],
};
