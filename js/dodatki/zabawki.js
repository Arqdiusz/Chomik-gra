// Modele zabawek, które na chwilę pojawiają się w klatce. Kiedy i gdzie się pojawia: js/zabawki.js.
import * as T from "../../vendor/three.min.js";
import { dodaj, mat } from "./pomoc.js?v=79";

const KORA = 0x9a6a45, JASNE = 0xf3d09a, LISC = 0x86bf5a;

// ── Tunel z pnia: oś wzdłuż x, dziupla na górze w połowie długości, wycięta w samej bryle ──
// Wymiary w jednostkach zwierzątka (jak jego `skala`): dopasowany tak, żeby musiał się przecisnąć.
export const TUNEL = { pol: 29, rw: 9.3, rz: 11, dziupla: [10.4, 8.4], spod: 1 }; // spod: o tyle pień wciska się w trociny
const mieszaj = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
function szum(x, y, z) { // gładki szum 0..1
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), g = (t) => t * t * (3 - 2 * t), u = g(x - X), v = g(y - Y), w = g(z - Z), l = T.MathUtils.lerp;
  const k = (j, i) => l(mieszaj(X, Y + j, Z + i), mieszaj(X + 1, Y + j, Z + i), u);
  return l(l(k(0, 0), k(1, 0), v), l(k(0, 1), k(1, 1), v), w);
}
// Wersje zmieniają tylko skórkę i ozdoby: wymiary (i to, jak chomik się bawi) są te same.
const SKORKI = {
  pien: { przekroj: (c, q, k) => c.copy(DREWNO_TUN[0]).lerp(DREWNO_TUN[1], k % 3 === 1 ? 0.85 : 0.1) },
  arbuz: { przekroj: (c, q, k) => c.set(k <= 1 ? 0xb9dc7a : k === 2 ? 0xf3f7d8 : 0xff6478) },
  marchew: { przekroj: (c, q, k) => c.set(k === 0 ? 0xf0781e : k === 4 || k === 5 ? 0xffc778 : 0xffa648) },
};
const DREWNO_TUN = [new T.Color(0xf0cd96), new T.Color(0xcf9a62)];
function tunel(wersja = "pien") {
  const pien = wersja === "pien", arbuz = wersja === "arbuz";
  const { pol, rw, rz, dziupla: [dU, dA] } = TUNEL, cy = rw - TUNEL.spod + 0.4, g = new T.Group(), { smoothstep, lerp } = T.MathUtils;
  const barwa = (k) => new T.Color(k), KORY = [barwa(0x5b3a26), barwa(0x8d6040), barwa(0xb58a60)], MECH = barwa(0x86a94f), SRODEK = [barwa(0xb07c4e), barwa(0x8a5b38)];
  // odległość od środka dziupli: 1 = jej brzeg (nieregularny, jak po wypadniętym sęku)
  const brzegDziupli = (t) => 1 + 0.045 * Math.sin(3 * t + 1) + 0.03 * Math.sin(5 * t);
  // kora: podłużne spękane listwy z ciemnymi rowkami; przy dziupli i na końcach zgrubienie
  function kora(u, a) {
    if (!pien) { // gładka skórka owocu: ten sam kształt i zgrubienie przy dziupli, bez spękań
      const x = u / dU, y = (a * rz) / dA, ro = Math.hypot(x, y) / brzegDziupli(Math.atan2(y, x)), warga = Math.exp(-(((ro - 1) / 0.2) ** 2));
      const n = szum(u * 0.07 + 3, Math.cos(a) * 3 + 8, Math.sin(a) * 3 + 8), rowek = arbuz ? 0 : (1 - smoothstep(Math.abs(Math.sin(u * 0.42 + n * 5)), 0, 0.22)) * smoothstep(szum(u * 0.3, Math.cos(a) * 4, Math.sin(a) * 4), 0.45, 0.65);
      return { r: rz - rowek * 0.45 * (1 - warga) + warga * 0.6 + 0.3 * smoothstep(Math.abs(u), pol - 4, pol), rowek, n, warga };
    }
    const c = Math.cos(a), s = Math.sin(a), w = szum(u * 0.05 + 7, c * 2 + 3, s * 2 + 3) * 1.6;
    const n = szum(u * 0.075, c * 5.2 + w + 20, s * 5.2 + 20), m = szum(u * 0.16 + 40, c * 9 + w + 20, s * 9 + 20);
    const rowek = 1 - Math.min(smoothstep(Math.abs(n - 0.5), 0.0, 0.085), 0.35 + 0.65 * smoothstep(Math.abs(m - 0.5), 0.0, 0.1));
    const x = u / dU, y = (a * rz) / dA, ro = Math.hypot(x, y) / brzegDziupli(Math.atan2(y, x));
    const warga = Math.exp(-(((ro - 1) / 0.2) ** 2)), krzywizna = (szum(u * 0.045 + 90, c * 1.2 + 9, s * 1.2 + 9) - 0.5) * 1.1;
    return { r: rz + krzywizna * (1 - warga) - rowek * 0.85 * (1 - warga * 0.7) + warga * 0.75 + 0.3 * smoothstep(Math.abs(u), pol - 4, pol), rowek, n: szum(u * 0.12 + 60, c * 3 + 5, s * 3 + 5), warga };
  }
  const P = (u, a, r) => [u, cy + Math.cos(a) * r, Math.sin(a) * r], material = mat(0xffffff, { vertexColors: true, roughness: 0.95, side: T.DoubleSide });
  const siatka = (pos, kol, idx) => {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return dodaj(g, geo, material);
  };
  const c1 = new T.Color();
  // ściana walca z dziuplą: wierzchołki, które wpadłyby w otwór, przesuwają się na jego brzeg, więc krawędź jest gładka
  function sciana(NU, NA, promien, kolor) {
    const pos = [], kol = [], idx = [], wOtworze = [];
    for (let j = 0; j <= NA; j++) for (let i = 0; i <= NU; i++) {
      let u = (i / NU - 0.5) * 2 * pol, a = (j / NA - 0.5) * Math.PI * 2;
      const x = u / dU, y = (a * rz) / dA, d = Math.hypot(x, y), k = d / brzegDziupli(Math.atan2(y, x));
      wOtworze.push(k < 1);
      if (k < 1) { const m = 1 / Math.max(k, 1e-3); u *= m; a *= m; }
      const o = kora(u, a);
      pos.push(...P(u, a, promien(o)));
      kolor(o, u, a);
      kol.push(c1.r, c1.g, c1.b);
    }
    for (let j = 0; j < NA; j++) for (let i = 0; i < NU; i++) {
      const k = j * (NU + 1) + i;
      for (const t of [[k, k + NU + 1, k + 1], [k + 1, k + NU + 1, k + NU + 2]]) if (!t.every((w) => wOtworze[w])) idx.push(...t);
    }
    // szew pod spodem: normalne po obu stronach takie same
    const n = siatka(pos, kol, idx).geometry.attributes.normal, S = NA * (NU + 1);
    for (let i = 0; i <= NU; i++) for (const w of ["X", "Y", "Z"]) { const v = (n["get" + w](i) + n["get" + w](S + i)) / 2; n["set" + w](i, v); n["set" + w](S + i, v); }
  }
  sciana(120, 200, (o) => o.r, (o, u, a) => {
    if (arbuz) { // ciemne, postrzępione pasy wzdłuż
      const pas = smoothstep(Math.sin(a * 11 + (szum(u * 0.22, Math.cos(a) * 5, Math.sin(a) * 5) - 0.5) * 5), 0.05, 0.6);
      return c1.set(0x8cc94f).lerp(MECH.set(0x2f7d3a), pas).lerp(MECH.set(0xb9dc7a), o.warga * 0.5);
    }
    if (!pien) return c1.set(0xff8f2e).lerp(MECH.set(0xffa94d), o.n).lerp(MECH.set(0xd8650f), o.rowek).lerp(MECH.set(0xffc072), o.warga * 0.6);
    c1.copy(KORY[1]).lerp(KORY[2], smoothstep(o.n, 0.4, 0.8)).lerp(KORY[0], o.rowek * 0.9);
    c1.lerp(MECH, 0.75 * smoothstep(o.n + 0.25 * Math.cos(a - 0.9), 0.78, 0.92) * (1 - o.rowek * 0.5)); // mech od góry
    c1.lerp(KORY[2], o.warga * 0.45);
  });
  sciana(80, 72, () => rw, (o, u, a) => arbuz ? c1.set(0xf0506a).lerp(MECH.set(0xff7a8a), szum(u * 0.2, Math.cos(a) * 5 + 9, Math.sin(a) * 5 + 9)) : !pien ? c1.set(0xf08a32).lerp(MECH.set(0xffb060), szum(u * 0.1, Math.cos(a) * 7 + 9, Math.sin(a) * 7 + 9)) : c1.copy(SRODEK[0]).lerp(SRODEK[1], szum(u * 0.05, Math.cos(a) * 7 + 9, Math.sin(a) * 7 + 9)));
  // jasne drewno na końcach i w dziupli, ze słojami
  function przekroj(N, zewn, wewn) {
    const pos = [], kol = [], idx = [], W = 9;
    for (let i = 0; i <= N; i++) for (let k = 0; k <= W; k++) {
      const q = k / W, a = zewn(i / N), b = wewn(i / N);
      pos.push(...a.map((v, j) => lerp(v, b[j], q)));
      SKORKI[wersja].przekroj(c1, q, k);
      if (k === 0 && pien) c1.copy(KORY[1]);
      if (k === 0 && arbuz) c1.set(0x2f7d3a);
      kol.push(c1.r, c1.g, c1.b);
      if (i < N && k < W) { const v = i * (W + 1) + k; idx.push(v, v + W + 1, v + 1, v + 1, v + W + 1, v + W + 2); }
    }
    siatka(pos, kol, idx);
  }
  for (const s of [-1, 1]) przekroj(120, (q) => P(s * pol, (q - 0.5) * Math.PI * 2, kora(s * pol, (q - 0.5) * Math.PI * 2).r), (q) => P(s * (pol - 0.5), (q - 0.5) * Math.PI * 2, rw));
  const naBrzegu = (q) => { const t = q * Math.PI * 2, R = brzegDziupli(t); return [Math.cos(t) * dU * R, (Math.sin(t) * dA * R) / rz]; };
  przekroj(96, (q) => { const [u, a] = naBrzegu(q); return P(u, a, kora(u, a).r); }, (q) => P(...naBrzegu(q), rw));
  if (arbuz) { // pestki w środku i na przekrojach, a na górze zakręcony ogonek z listkiem
    const pestka = (x, y, z, rx, ry, rz2) => { const o = dodaj(g, new T.SphereGeometry(1, 12, 10).scale(0.95, 0.28, 0.55), 0x3a2320, x, y, z); o.rotation.set(rx, ry, rz2); };
    for (let i = 0; i < 46; i++) { const u = ((i * 37) % 46) / 46 * 2 * (pol - 3) - (pol - 3), a = i * 2.399; if (Math.hypot(u / dU, (Math.atan2(Math.sin(a), Math.cos(a)) * rz) / dA) > 1.3) pestka(...P(u, a, rw - 0.15), a, mieszaj(i, 1, 2) - 0.5, 0); }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3, [x, y, z] = P(s * (pol + 0.05), a, lerp(rw, rz, 0.3)); pestka(x, y, z, a, 0, Math.PI / 2); }
    const [x, y, z] = P(17, 0, rz - 0.3);
    sznurek(g, [[x, y, z], [x + 0.5, y + 2.6, z], [x - 1.2, y + 4, z + 0.8], [x - 2.4, y + 2.8, z + 0.4], [x - 1.6, y + 2, z]], 0.55, 0x4f9a46);
    listek(g, x + 2.6, y + 1.4, z + 0.6, 1.9, 0.35, 0x6db84e);
    return g;
  }
  if (!pien) { // dwa pióropusze naci
    for (const [u, a, ile] of [[-19, -0.2, 9], [21, 0.55, 6]]) {
      const o = new T.Group();
      o.position.set(...P(u, a, rz - 0.6));
      o.rotation.set(a, 0, u < 0 ? 0.35 : -0.35);
      for (let i = 0; i < ile; i++) {
        const k = i * 2.399, d = 1.2 + (i % 3) * 0.9, h = 5.5 + (i % 4) * 0.9, koniec = [Math.cos(k) * d * 1.6, h, Math.sin(k) * d * 1.6];
        sznurek(o, [[0, 0, 0], [koniec[0] * 0.35, h * 0.6, koniec[2] * 0.35], koniec], 0.35, 0x4f9a46, 16);
        listek(o, ...koniec, 1.05, Math.PI / 2 - Math.cos(k) * 0.6, i % 2 ? 0x6db84e : 0x8fcc5a);
      }
      g.add(o);
    }
    return g;
  }
  // ułamany sęk i gałązka z listkami
  const sek = (u, a, r, dl, pochyl) => {
    const o = new T.Group();
    o.position.set(...P(u, a, rz - 1));
    o.rotation.set(a, 0, pochyl);
    dodaj(o, new T.CylinderGeometry(r * 0.8, r * 1.25, dl, 24), 0x8d6040, 0, dl / 2, 0);
    dodaj(o, new T.CylinderGeometry(r * 0.72, r * 0.72, 0.2, 24), 0xf0cd96, 0, dl + 0.02, 0);
    dodaj(o, new T.TorusGeometry(r * 0.38, 0.1, 8, 24).rotateX(Math.PI / 2), 0xcf9a62, 0, dl + 0.12, 0);
    g.add(o);
    return o;
  };
  sek(20, 0.75, 1.9, 4.2, -0.35);
  const galaz = sek(-20, -0.25, 1.5, 5, 0.35);
  for (const [y, k, s] of [[3.6, 0.4, 1], [4.4, 2.6, 0.85], [2.6, 4.4, 0.7]]) {
    const l = dodaj(galaz, new T.SphereGeometry(2.4 * s, 20, 12).scale(1.5, 0.2, 0.8), LISC, Math.cos(k) * 3.2 * s, y, -Math.sin(k) * 3.2 * s);
    l.rotation.set(0, k, 0.3);
  }
  return g;
}

const PATYKI = [0xd9a066, 0xe8b678, 0xc98f58, 0xdfaa6e], SZNUR = 0xf4e3bf, ROZ = 0xff9db4;
const walec = (r1, r2, h, n = 28) => new T.CylinderGeometry(r1, r2, h, n);
const drazek = (g, a, b, r, kolor) => { // zaokrąglony kijek między dwoma punktami
  const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), o = dodaj(g, new T.CapsuleGeometry(r, d.length(), 8, 20), kolor);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  return o;
};
const sznurek = (g, pkt, r, kolor = SZNUR, n = 60) => dodaj(g, new T.TubeGeometry(new T.CatmullRomCurve3(pkt.map((q) => new T.Vector3(...q))), n, r, 10), kolor);
// przekrój pieńka: jasne drewno ze słojami; patrzy w stronę s na osi z
function sloje(g, r, x, y, z, s = 1) {
  dodaj(g, new T.CircleGeometry(r, 40).rotateY(s < 0 ? Math.PI : 0), JASNE, x, y, z);
  for (const k of [0.32, 0.6, 0.84]) dodaj(g, new T.TorusGeometry(r * k, Math.min(0.16, r * 0.07), 6, 36), 0xcf9a62, x, y, z + s * 0.03);
}
function stokrotka(g, x, y, z, s, kolor) {
  const o = new T.Group();
  for (let i = 0; i < 6; i++) dodaj(o, new T.SphereGeometry(0.62, 14, 10).scale(1, 1, 0.45), kolor, Math.cos(i * 1.047) * 0.82, Math.sin(i * 1.047) * 0.82, 0);
  dodaj(o, new T.SphereGeometry(0.55, 14, 10), 0xffcf4a, 0, 0, 0.2);
  o.position.set(x, y, z);
  o.scale.setScalar(s);
  g.add(o);
  return o;
}
const kulka = (g, r, kolor, x, y, z) => dodaj(g, new T.SphereGeometry(r, 24, 16), kolor, x, y, z);
function gwiazdka(g, r, kolor, x, y, z) { // pękata gwiazdka, płaska strona na osi z
  const k = new T.Shape();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + Math.PI / 2, R = i % 2 ? r * 0.55 : r; k[i ? "lineTo" : "moveTo"](Math.cos(a) * R, Math.sin(a) * R); }
  return dodaj(g, new T.ExtrudeGeometry(k, { depth: r * 0.2, bevelEnabled: true, bevelThickness: r * 0.18, bevelSize: r * 0.14, bevelSegments: 4 }).translate(0, 0, -r * 0.1), kolor, x, y, z);
}
function chmurka(g, s, x, y, z) {
  const o = new T.Group();
  for (const [a, b, r] of [[-1.3, 0, 0.85], [0, 0.35, 1.25], [1.35, 0, 0.9], [0.1, -0.2, 1]]) dodaj(o, new T.SphereGeometry(r, 20, 14).scale(1, 0.85, 0.7), 0xffffff, a, b, 0);
  o.position.set(x, y, z);
  o.scale.setScalar(s);
  g.add(o);
  return o;
}
function truskawka(g, s, x, y, z) {
  const o = new T.Group(), kontur = [[0.05, -1.45], [0.6, -1.1], [1.05, -0.25], [1.05, 0.4], [0.65, 0.75], [0.05, 0.8]].map(([a, b]) => new T.Vector2(a, b));
  dodaj(o, new T.LatheGeometry(new T.SplineCurve(kontur).getPoints(24), 24), 0xf2455f);
  for (let i = 0; i < 12; i++) { const a = i * 2.4, h = -0.8 + (i % 3) * 0.5, r = h < -0.5 ? 0.8 : 1.05; kulka(o, 0.11, 0xffe27a, Math.cos(a) * r, h, Math.sin(a) * r); }
  for (let i = 0; i < 5; i++) { const l = listek(o, Math.cos(i * 1.257) * 0.55, 0.85, -Math.sin(i * 1.257) * 0.55, 0.45, 0, 0x5da84a); l.rotation.set(-Math.PI / 2, 0, i * 1.257); }
  o.position.set(x, y, z);
  o.scale.setScalar(s);
  g.add(o);
  return o;
}
function muszelka(g, s, kolor, x, y, z) {
  const o = new T.Group();
  for (let i = -3; i <= 3; i++) { const p = dodaj(o, new T.CapsuleGeometry(0.34, 1.7, 6, 10), i % 2 ? kolor : 0xfff1e6, Math.sin(i * 0.34) * 1.05, Math.cos(i * 0.34) * 1.05, 0); p.rotation.z = -i * 0.34; }
  kulka(o, 0.6, kolor, 0, 0, 0);
  o.position.set(x, y, z);
  o.scale.setScalar(s);
  g.add(o);
  return o;
}
const listek = (g, x, y, z, s, kat, kolor = LISC) => { const l = dodaj(g, new T.SphereGeometry(1, 16, 10).scale(1.5 * s, 0.75 * s, 0.25 * s), kolor, x, y, z); l.rotation.z = kat; return l; };

// Zabawki leżą wzdłuż osi x (tak chomik na nie wchodzi). `userData.ustaw(stan)` układa ruchome części.
// ── Giętki mostek: patyki obok siebie, przewleczone sznurkiem, wygięte w łuk; ugina się pod chomikiem ──
export const MOSTEK = { pol: 30, h: 11.5, gora: 3.1 };
export const luk = (x) => MOSTEK.h * Math.max(0, Math.cos((Math.PI * Math.min(1, Math.abs(x) / MOSTEK.pol)) / 2)) ** 1.25;
const MOSTKI = {
  patyki: { belki: PATYKI, sznur: ROZ, wezel: 0xf0708f },
  wafle: { belki: [0xf2c277, 0xe9ad5b, 0x8a5236, 0xf6cf8b], sznur: 0x7a4630, wezel: 0xf2455f },
  marchewki: { belki: [0xff922f, 0xffa23f, 0xf5821f, 0xff9a38], sznur: 0x6fa348, wezel: 0x4f9a46 },
};
function mostek(wersja = "patyki") {
  const M = MOSTKI[wersja];
  const g = new T.Group(), luzem = new T.Group(), { pol } = MOSTEK, N = 19, gr = pol / N, y0 = MOSTEK.gora - gr * 2; // y0: patyk leży na trocinach
  for (let i = 0; i < N; i++) {
    const x = -pol + gr + i * gr * 2, y = y0 + luk(x) + gr, dl = 13.4 + ((i * 7) % 4) * 0.45, r = gr * (0.97 + ((i * 5) % 3) * 0.025);
    if (wersja === "marchewki") { // na zmianę nacią w prawo i w lewo
      const s = i % 2 ? 1 : -1, o = dodaj(luzem, new T.LatheGeometry([[0.05, -dl], [r * 0.45, -dl + 0.5], [r * 0.82, -dl * 0.4], [r, dl - 1.2], [r * 0.7, dl - 0.1], [0.05, dl]].map(([a, b]) => new T.Vector2(a, b)), 22).rotateX((s * Math.PI) / 2), M.belki[i % 4], x, y, 0);
      for (const k of [-1, 0, 1]) { const l = dodaj(o, new T.SphereGeometry(1, 14, 10).scale(0.55, 0.4, 1.9), k ? 0x6db84e : 0x4f9a46, k * 0.55, 0.25, s * (dl + 1.3)); l.rotation.y = s * k * 0.4; }
      continue;
    }
    const o = dodaj(luzem, walec(r, r * 0.96, dl * 2, 26).rotateX(Math.PI / 2), M.belki[(i * 3) % 4], x, y, ((i * 5) % 3 - 1) * 0.35);
    if (wersja === "patyki") for (const s of [-1, 1]) sloje(o, r * 0.96, 0, 0, s * (dl + 0.02), s);
    else { // rurki waflowe z kremem w środku i posypką
      for (const s of [-1, 1]) {
        dodaj(o, new T.CircleGeometry(r * 0.96, 30).rotateY(s < 0 ? Math.PI : 0), 0xc98a45, 0, 0, s * (dl + 0.01));
        dodaj(o, new T.SphereGeometry(r * 0.6, 20, 12).scale(1, 1, 0.45), [0xfff3d6, 0xff9db4, 0x8a5236][i % 3], 0, 0, s * dl);
      }
      for (let j = 0; j < 4; j++) { const p = dodaj(o, new T.CapsuleGeometry(0.16, 0.6, 4, 8).rotateX(Math.PI / 2), [0xff8fab, 0xffffff, 0x8fdcc4, 0xffd45e][(i + j) % 4], ((i + j) % 3 - 1) * r * 0.35, r * 0.93, (j - 1.5) * 4.2 + (i % 3)); p.rotation.y = i + j * 2; }
    }
  }
  for (const z of [-8.8, 8.8]) {
    for (const [dy, kolor] of [[gr * 2 + 0.12, M.sznur], [-0.05, M.sznur]]) sznurek(luzem, Array.from({ length: 25 }, (_, i) => { const x = -pol + gr * 0.6 + (i / 24) * (pol - gr * 0.6) * 2; return [x, y0 + luk(x) + dy, z]; }), 0.42, kolor, 110);
    for (const s of [-1, 1]) { // kokardki na końcach
      const x = s * (pol - gr), y = y0 + luk(x) + gr * 2 + 0.5;
      for (const k of [-1, 1]) dodaj(luzem, new T.SphereGeometry(1, 16, 12).scale(1.35, 0.7, 0.75), M.sznur, x + k * 1.25, y + 0.3, z).rotation.z = k * 0.45;
      dodaj(luzem, new T.SphereGeometry(0.62, 14, 10), M.wezel, x, y + 0.15, z);
    }
  }
  g.add(luzem);
  g.userData.ustaw = ({ ugiecie }) => { luzem.scale.y = 1 - ugiecie; };
  return g;
}

// ── Równoważnia: deska na pieńku, przechyla się tam, gdzie stoi chomik ──
export const WAZKA = { pol: 31, os: 10.2, gora: 1.25 };
WAZKA.kat = Math.asin((WAZKA.os - 0.9) / WAZKA.pol);
const WAZKI = {
  pien: { pien: KORA, listwy: [0x7d5338, 0xb08558], deska: 0xe8b678, szczebel: 0xc98f58, pasy: [ROZ, 0x6fd0c4], kulki: 0xffd45e, os: 0xc98f58 },
  arbuz: { pien: 0x3f8a3c, listwy: [0x2f6e31, 0x8cc94f], deska: 0xff7385, szczebel: 0xf2556b, pasy: [0x5da84a, 0x5da84a], kulki: 0xf3f7d8, os: 0x5da84a },
  morska: { pien: 0x5fb4e8, listwy: [0xffffff, 0x8fd0f2], deska: 0x7fdcd0, szczebel: 0xffffff, pasy: [0xff8f7a, 0xffd45e], kulki: 0xffffff, os: 0x4a9fd6 },
};
function rownowaznia(wersja = "pien") {
  const M = WAZKI[wersja], g = new T.Group(), deska = new T.Group(), { pol, os } = WAZKA, r = (os - 0.75) / 2 + 0.3;
  const pien = dodaj(g, walec(r, r, 23, 48).rotateX(Math.PI / 2), M.pien, 0, r - 0.6, 0);
  for (let i = 0; i < 17; i++) { // kora: miękkie listwy
    const a = i * 0.37 + 2.2, dl = 5 + ((i * 7) % 9);
    dodaj(pien, new T.CapsuleGeometry(0.42, dl, 6, 10).rotateX(Math.PI / 2), M.listwy[i % 2], Math.cos(a) * r, Math.sin(a) * r, ((i * 5) % 11) - 5);
  }
  for (const s of [-1, 1]) {
    if (wersja === "pien") sloje(pien, r * 0.97, 0, 0, s * 11.53, s);
    else if (wersja === "arbuz") {
      for (const [k, kolor, d] of [[0.97, 0xf3f7d8, 0.01], [0.8, 0xff6478, 0.04]]) dodaj(pien, new T.CircleGeometry(r * k, 40).rotateY(s < 0 ? Math.PI : 0), kolor, 0, 0, s * (11.5 + d));
      for (let i = 0; i < 7; i++) dodaj(pien, new T.SphereGeometry(0.42, 10, 8).scale(0.7, 1.2, 0.5), 0x3a2320, Math.cos(i * 0.9) * r * 0.5, Math.sin(i * 0.9) * r * 0.5, s * 11.6).rotation.z = i * 0.9 - Math.PI / 2;
    } else {
      dodaj(pien, new T.CircleGeometry(r * 0.97, 40).rotateY(s < 0 ? Math.PI : 0), 0xfff6e6, 0, 0, s * 11.51);
      gwiazdka(pien, r * 0.72, 0xff8f7a, 0, 0, s * 11.7);
    }
    dodaj(pien, new T.TorusGeometry(r - 0.2, 0.5, 10, 48), M.pien, 0, 0, s * 11.4);
  }
  // deska z zaokrąglonymi rogami
  const k = new T.Shape(), a = pol, b = 9.6, q = 5;
  k.moveTo(-a + q, -b); k.lineTo(a - q, -b); k.quadraticCurveTo(a, -b, a, -b + q); k.lineTo(a, b - q); k.quadraticCurveTo(a, b, a - q, b); k.lineTo(-a + q, b); k.quadraticCurveTo(-a, b, -a, b - q); k.lineTo(-a, -b + q); k.quadraticCurveTo(-a, -b, -a + q, -b);
  dodaj(deska, new T.ExtrudeGeometry(k, { depth: 1.3, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.5, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -0.65).rotateX(Math.PI / 2), M.deska);
  if (wersja === "arbuz") for (let i = 0; i < 22; i++) dodaj(deska, new T.SphereGeometry(0.55, 10, 8).scale(1.3, 0.4, 0.75), 0x3a2320, ((i * 17) % 22) * 2.6 - 27.3, WAZKA.gora - 0.15, ((i * 7) % 5 - 2) * 3.4);
  for (const z of [-9.9, 9.9]) if (wersja !== "pien") dodaj(deska, new T.CapsuleGeometry(0.7, 50, 8, 16).rotateZ(Math.PI / 2), wersja === "arbuz" ? 0x8cc94f : 0xffffff, 0, 0.2, z);
  for (let i = -4; i <= 4; i++) if (i) dodaj(deska, new T.CapsuleGeometry(0.42, 13, 6, 12).rotateX(Math.PI / 2), M.szczebel, i * 6.2, WAZKA.gora - 0.1, 0); // szczebelki, żeby łapki się nie ślizgały
  for (const s of [-1, 1]) {
    const pas = dodaj(deska, new T.CapsuleGeometry(0.75, 13.5, 8, 16).rotateX(Math.PI / 2), M.pasy[+(s > 0)], s * (pol - 1.6), WAZKA.gora - 0.1, 0);
    pas.scale.y = 0.7;
    for (const z of [-1, 1]) dodaj(deska, new T.SphereGeometry(1.15, 20, 14), M.kulki, s * (pol - 1.6), WAZKA.gora - 0.1, z * 8);
  }
  for (const z of [-1, 1]) { dodaj(g, new T.SphereGeometry(1.5, 22, 16), M.kulki, 0, os - 0.2, z * 11.2); }
  dodaj(g, walec(0.9, 0.9, 21.6).rotateX(Math.PI / 2), M.os, 0, os - 0.35, 0);
  deska.position.y = os;
  g.add(deska);
  g.userData.ustaw = ({ kat }) => { deska.rotation.z = kat; };
  return g;
}

// ── Huśtawka: dwie nogi w kształcie litery A, belka z girlandą i siedzisko na sznurkach; buja się wzdłuż osi x ──
export const HUSTAWKA = { os: 45, sznur: 37.5 }; // wysokość belki i długość od belki do wierzchu siedziska
const HUSTAWKI = {
  kwiatowa: { nogi: [PATYKI[0], PATYKI[3]], poprzeczka: PATYKI[2], belka: PATYKI[1], sznur: SZNUR, deski: PATYKI, poducha: 0xffb3c6, kulki: 0xffd45e },
  chmurka: { nogi: [0x93d1ff, 0x93d1ff], poprzeczka: 0xc8e8ff, belka: 0x7fc0f5, sznur: 0xffffff, deski: [0xc8e8ff, 0xb3dcff, 0xc8e8ff, 0xb3dcff], poducha: 0xffffff, kulki: 0xffd45e },
  truskawkowa: { nogi: [0x7fbf55, 0x7fbf55], poprzeczka: 0x9bd06c, belka: 0x6aae48, sznur: 0xfff3e0, deski: [0x9bd06c, 0x86bf5a, 0x9bd06c, 0x86bf5a], poducha: 0xf2556b, kulki: 0xffffff },
};
function hustawka(wersja = "kwiatowa") {
  const M = HUSTAWKI[wersja], g = new T.Group(), buja = new T.Group(), { os, sznur } = HUSTAWKA, W = 15.5;
  for (const z of [-W, W]) {
    for (const s of [-1, 1]) {
      drazek(g, [s * 16, -1, z * 1.08], [-s * 1.3, os + 2.6, z], 1.5, M.nogi[+(s > 0)]);
      for (let i = 0; i < 3; i++) dodaj(g, new T.TorusGeometry(2.1, 0.36, 8, 24).rotateX(Math.PI / 2), M.sznur, 0, 0, 0).position.set(s * (15 - i * 0.28), 3.4 + i * 0.75, z * 1.07);
    }
    drazek(g, [-10.5, 15.5, z * 1.05], [10.5, 15.5, z * 1.05], 0.95, M.poprzeczka);
    for (let i = -2; i <= 2; i++) dodaj(g, new T.TorusGeometry(2.25, 0.42, 8, 28), M.sznur, 0, os - 0.4, z + i * 0.75); // wiązanie
  }
  drazek(g, [0, os, -W - 3], [0, os, W + 3], 1.75, M.belka);
  for (const s of [-1, 1]) if (wersja === "kwiatowa") sloje(g, 1.2, 0, os, s * (W + 4.72), s); else kulka(g, 2.3, M.kulki, 0, os, s * (W + 4));
  // girlanda: gałązka z listkami i stokrotkami, zwisa z belki po obu stronach
  for (const s of [-1, 1]) {
    if (wersja === "chmurka") { // girlanda z chmurek i gwiazdek na nitkach
      const o = new T.Group(), y = (q) => -2.2 * Math.sin(q * Math.PI * 3) ** 2 - 0.9;
      sznurek(o, Array.from({ length: 25 }, (_, i) => [-13 + (i / 24) * 26, y(i / 24), 0]), 0.28, 0xffffff);
      [0.1, 0.5, 0.9].forEach((q) => chmurka(o, 1.25, -13 + q * 26, y(q), 0.3));
      [0.3, 0.7].forEach((q) => { drazek(o, [-13 + q * 26, y(q), 0], [-13 + q * 26, y(q) - 2.6, 0], 0.12, 0xffffff); gwiazdka(o, 1.9, 0xffd45e, -13 + q * 26, y(q) - 4, 0); });
      o.rotation.y = (s * Math.PI) / 2;
      o.position.set(s * 2, os, 0);
      g.add(o);
      continue;
    }
    const galaz = new T.Group(), y = (q) => -2.6 * Math.sin(q * Math.PI * 3) ** 2 - 0.9;
    sznurek(galaz, Array.from({ length: 25 }, (_, i) => [-13 + (i / 24) * 26, y(i / 24), 0]), 0.28, 0x6fa348);
    for (let i = 0; i < 18; i++) { const q = (i + 0.5) / 18; listek(galaz, -13 + q * 26, y(q) + (i % 2 ? 0.7 : -0.7), 0.1, 0.8 + (i % 3) * 0.12, (i % 2 ? 0.7 : -0.8) + (i % 5) * 0.2, i % 3 ? LISC : 0xa3cf73); }
    if (wersja === "truskawkowa") [0.14, 0.4, 0.62, 0.86].forEach((q) => truskawka(galaz, 1.45, -13 + q * 26, y(q) - 1.4, 0.4));
    else [0.08, 0.3, 0.5, 0.7, 0.92].forEach((q, i) => stokrotka(galaz, -13 + q * 26, y(q), 0.55, 1.15, [0xffffff, 0xffc2d6, 0xffffff, 0xd9c7ff, 0xffffff][i]));
    galaz.rotation.y = (s * Math.PI) / 2;
    galaz.position.set(s * 2, os, 0);
    g.add(galaz);
  }
  // siedzisko z poduszką; sznurki od belki do czterech rogów
  buja.position.y = os;
  const dno = -sznur - 2.3;
  for (let i = -2; i <= 2; i++) drazek(buja, [i * 4.7, dno, -9.6], [i * 4.7, dno, 9.6], 1.25, M.deski[(i + 2) % 4]);
  for (const z of [-10.6, 10.6]) {
    drazek(buja, [-11, dno, z], [11, dno, z], 0.95, M.poprzeczka);
    for (const x of [-10.6, 10.6]) {
      sznurek(buja, [[x, dno, z], [x * 0.55, dno * 0.5, z], [0, -0.4, z]], 0.42, M.sznur);
      dodaj(buja, new T.SphereGeometry(1.05, 16, 12), M.kulki, x, dno + 0.5, z);
    }
    dodaj(buja, new T.TorusGeometry(2.2, 0.45, 8, 28), M.sznur, 0, 0, z);
  }
  const p = new T.Shape(), a = 10.6, b = 8.8, q = 4;
  p.moveTo(-a + q, -b); p.lineTo(a - q, -b); p.quadraticCurveTo(a, -b, a, -b + q); p.lineTo(a, b - q); p.quadraticCurveTo(a, b, a - q, b); p.lineTo(-a + q, b); p.quadraticCurveTo(-a, b, -a, b - q); p.lineTo(-a, -b + q); p.quadraticCurveTo(-a, -b, -a + q, -b);
  dodaj(buja, new T.ExtrudeGeometry(p, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.8, bevelSegments: 6, curveSegments: 12 }).translate(0, 0, -0.25).rotateX(Math.PI / 2), M.poducha, 0, -sznur - 0.75, 0);
  if (wersja === "chmurka") for (let i = 0; i < 16; i++) { // puchaty brzeg poduszki
    const t = (i / 16) * Math.PI * 2;
    kulka(buja, 2.2, 0xffffff, Math.max(-9.6, Math.min(9.6, Math.cos(t) * 12.5)), -sznur - 1.7, Math.max(-8, Math.min(8, Math.sin(t) * 10.5)));
  }
  if (wersja === "truskawkowa") {
    for (let i = 0; i < 14; i++) dodaj(buja, new T.SphereGeometry(0.42, 10, 8).scale(0.75, 0.35, 1.1), 0xffe27a, ((i * 5) % 7 - 3) * 2.7, -sznur + 0.15, ((i * 3) % 5 - 2) * 2.9);
    for (const x of [-10.8, 10.8]) for (const z of [-7, 0, 7]) listek(buja, x, -sznur - 0.6, z, 1.5, 0, 0x5da84a).rotation.set(-Math.PI / 2, 0, x < 0 ? Math.PI : 0);
  }
  g.add(buja);
  g.userData.ustaw = ({ kat }) => { buja.rotation.z = kat; };
  return g;
}

// ── Piłeczka: gałązki i sianko splecione w ażurową kulę, w środku złoty dzwonek. Toczy się po klatce ──
export const PILKA = { r: 9 };
const osadz = (g, kula) => { kula.position.y = PILKA.r - 0.5; g.add(kula); g.userData.kula = kula; return g; };
function pilka(wersja = "sianko") {
  const g = new T.Group(), kula = new T.Group(), { r } = PILKA;
  if (wersja === "arbuz") { // gładka, pękata piłka w paski, z ogonkiem
    const geo = new T.SphereGeometry(r, 96, 64), p = geo.attributes.position, c = new T.Color(), ciemny = new T.Color(0x2f7d3a), kol = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), fala = szum(x * 0.6, y * 0.6, z * 0.6) - 0.5;
      c.set(0x8cc94f).lerp(ciemny, T.MathUtils.smoothstep(Math.sin(Math.atan2(z, x) * 8 + fala * 5), 0.05, 0.55));
      kol.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
    dodaj(kula, geo, mat(0xffffff, { vertexColors: true, roughness: 0.45 }));
    sznurek(kula, [[0, r - 0.4, 0], [0.3, r + 1.6, 0], [-0.9, r + 2.4, 0.3]], 0.5, 0x6b8f3a, 20);
    listek(kula, 2, r + 0.6, 0.5, 1.5, 0.35, 0x6db84e);
    return osadz(g, kula);
  }
  if (wersja === "wloczka") { // kłębek: nawinięte pasma w trzech odcieniach i luźny koniec nitki
    kulka(kula, r - 0.9, 0xf58fb0, 0, 0, 0);
    const os = new T.Vector3(), q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1);
    for (let n = 0; n < 9; n++) { // każda wiązka to kilka nitek obok siebie
      const y = 1 - 2 * mieszaj(n, 1, 7), f = mieszaj(n, 5, 3) * 6.283, k = Math.sqrt(1 - y * y);
      q.setFromUnitVectors(Z, os.set(k * Math.cos(f), y, k * Math.sin(f)));
      for (let i = -3; i <= 3; i++) {
        const h = i * 1.05, R = Math.sqrt((r - 0.55 + (n % 3) * 0.16) ** 2 - h * h), o = dodaj(kula, new T.TorusGeometry(R, 0.55, 8, 64), [0xff9dbd, 0xffb9cf, 0xc9a8f0][n % 3], 0, 0, 0);
        o.quaternion.copy(q);
        o.position.copy(os).multiplyScalar(h);
      }
    }
    sznurek(kula, [[0, -r * 0.6, r * 0.75], [3, -r + 0.6, r * 0.9], [7, -r + 0.9, r * 0.7], [9, -r + 0.6, r], [11, -r + 0.6, r * 0.6]], 0.45, 0xff9dbd);
    return osadz(g, kula);
  }
  const pos = [], nor = [], kol = [], idx = [];
  const doloz = (geo, kolor) => { // wszystko trafia do jednej siatki
    const c = new T.Color(kolor), od = pos.length / 3;
    pos.push(...geo.attributes.position.array);
    nor.push(...geo.attributes.normal.array);
    for (let i = 0; i < geo.attributes.position.count; i++) kol.push(c.r, c.g, c.b);
    for (const i of geo.index.array) idx.push(od + i);
  };
  // obręcz po powierzchni kuli, lekko falująca; `ile` < 1 to źdźbło, które nie domyka się i odstaje końcem
  const os = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
  function pasmo(n, ile, grubosc, promien, kolor, fala, odstaje = 0) {
    const z = 1 - 2 * mieszaj(n, 1, 7), f = mieszaj(n, 5, 3) * 6.283, s = Math.sqrt(1 - z * z), pkt = [], N = 26;
    os.set(s * Math.cos(f), z, s * Math.sin(f));
    a.set(os.y, -os.x, 0.3).cross(os).normalize();
    b.crossVectors(os, a);
    const start = mieszaj(n, 2, 9) * 6.283;
    for (let i = 0; i < N + (ile < 1 ? 1 : 0); i++) {
      const q = i / N, t = start + q * ile * 6.283, w = Math.sin(t * 3 + n) * fala, R = promien + Math.sin(t * 5 + n * 2) * 0.22 + odstaje * Math.max(0, (q - 0.75) * 4) ** 2;
      pkt.push(new T.Vector3().addScaledVector(a, Math.cos(t)).addScaledVector(b, Math.sin(t)).addScaledVector(os, w).normalize().multiplyScalar(R));
    }
    doloz(new T.TubeGeometry(new T.CatmullRomCurve3(pkt, ile >= 1), ile >= 1 ? 72 : 40, grubosc, 8, ile >= 1), kolor);
  }
  for (let i = 0; i < 13; i++) pasmo(i + 1, 1, 0.52 + (i % 3) * 0.09, r - 0.75 + (i % 2) * 0.35, [0xb57a45, 0xcf955a, 0x9c6638, 0xdba769][i % 4], 0.1);
  for (let i = 0; i < 34; i++) pasmo(i + 40, 0.35 + (i % 4) * 0.1, 0.2, r - 0.35, [0xa9c25a, 0xe6cf6e, 0x8fb14c, 0xf0dd8f][i % 4], 0.16, 0.9);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
  geo.setIndex(idx);
  dodaj(kula, geo, mat(0xffffff, { vertexColors: true, roughness: 0.85 }));
  // dzwonek: złota kuleczka z paskiem i szczeliną
  const zloto = mat(0xffc531, { roughness: 0.25, metalness: 0.35, emissive: 0x7a4a00, emissiveIntensity: 0.35 });
  dodaj(kula, new T.SphereGeometry(4, 32, 24), zloto);
  dodaj(kula, new T.TorusGeometry(4, 0.36, 10, 40).rotateX(Math.PI / 2), 0xf0a81e);
  dodaj(kula, new T.CapsuleGeometry(0.42, 3.4, 6, 12).rotateZ(Math.PI / 2), 0x6b4320, 0, -2.6, 2.75);
  for (const x of [-1.9, 1.9]) dodaj(kula, new T.SphereGeometry(0.72, 14, 10), 0x6b4320, x, -2.6, 2.6);
  // dwie stokrotki wplecione w gałązki
  for (const [k, kolor] of [[new T.Vector3(0.5, 0.75, 0.62), 0xffffff], [new T.Vector3(-0.8, 0.1, 0.6), 0xffc2d6], [new T.Vector3(0.3, -0.5, -0.8), 0xffffff]]) {
    k.normalize();
    const o = stokrotka(kula, k.x * r, k.y * r, k.z * r, 1.25, kolor);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), k);
  }
  return osadz(g, kula);
}

// ── Zjeżdżalnia: schodki z patyczków, podest i rynna, z której wpada się w kopiec ──
// Schodki zaczynają się przy x = -pol, rynna kończy przy x = pol, nad brzegiem kopca.
export const ZJAZD = { pol: 38, h: 25, podest: [-16, 1], szer: 10.5, koniec: 6.5, kopiec: 57 }; // kopiec: tak daleko jest środek kopca
// wysokość dna rynny: łagodny początek, stromo, a na końcu lekko podbita
export const rynna = (x) => { const { pol, h, koniec, podest: [, a] } = ZJAZD, q = Math.max(0, Math.min(1, (x - a) / (pol - a))); return koniec + (h - koniec) * (1 - T.MathUtils.smootherstep(q * 0.93, 0, 0.93)) + 1.6 * Math.max(0, (q - 0.8) / 0.2) ** 2; };
const ZJAZDY = {
  mietowa: { rynna: 0x86dccf, brzeg: ROZ, patyki: PATYKI, sznur: SZNUR, galki: [0xffd45e, ROZ] },
  morska: { rynna: 0x5fb4e8, brzeg: 0xffffff, patyki: [0xf0d9a8, 0xf7e4ba, 0xe4c890, 0xf0d9a8], sznur: 0xffffff, galki: [0xff8f7a, 0xffd45e] },
  zamek: { rynna: 0xc9a8f0, brzeg: 0xffd45e, patyki: [0xf2e6d8, 0xfaf0e4, 0xe6d6c4, 0xf2e6d8], sznur: 0xff8fab, galki: [0xf4718f, 0x6fb8e8] },
};
function zjezdzalnia(wersja = "mietowa") {
  const M = ZJAZDY[wersja], P = M.patyki, g = new T.Group(), { pol, h, podest: [A, B], szer: W } = ZJAZD, N = 6;
  // rynna: obrys ścianki ciągnięty wzdłuż zjazdu
  const wn = [[W, 6.2], [W - 0.15, 3.6], [W - 1.3, 1.3], [W - 4, 0.15], [0, 0]], zew = [[0, -1.5], [W - 3.4, -1.4], [W + 0.4, 0.2], [W + 1.6, 3.2], [W + 1.7, 6.2]];
  const lustro = (l) => [...l.map(([z, y]) => [-z, y]), ...l.slice(0, -1).reverse()];
  const obrys = [...new T.CatmullRomCurve3(lustro(wn).map(([z, y]) => new T.Vector3(z, y, 0)), false, "centripetal").getPoints(48), ...new T.CatmullRomCurve3(lustro(zew.slice().reverse()).map(([z, y]) => new T.Vector3(-z, y, 0)), false, "centripetal").getPoints(48)];
  const pos = [], idx = [], NO = obrys.length, K = 70, x0 = B - 1;
  for (let i = 0; i <= K; i++) {
    const x = x0 + ((pol - x0) * i) / K, n = Math.atan2(rynna(x + 0.2) - rynna(x - 0.2), 0.4), s = 1 + 0.12 * Math.max(0, i / K - 0.8) * 5 * (i / K);
    for (const q of obrys) pos.push(x - Math.sin(n) * q.y, rynna(x) + Math.cos(n) * q.y, q.x * s);
  }
  for (let i = 0; i < K; i++) for (let j = 0; j < NO; j++) { const a = i * NO + j, b = i * NO + ((j + 1) % NO); idx.push(a, b, a + NO, b, b + NO, a + NO); }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  dodaj(g, geo, mat(M.rynna, { side: T.DoubleSide, roughness: 0.5 }));
  // zaokrąglone różowe brzegi rynny
  for (const z of [-1, 1]) {
    const l = Array.from({ length: 36 }, (_, i) => { const x = x0 + ((pol - x0) * i) / 35, n = Math.atan2(rynna(x + 0.2) - rynna(x - 0.2), 0.4), q = i / 35; return [x - Math.sin(n) * 6.4, rynna(x) + Math.cos(n) * 6.4, z * (W + 0.85) * (1 + 0.6 * Math.max(0, q - 0.8) * q)]; });
    sznurek(g, l, 1.25, M.brzeg, 120);
    for (const k of [l[0], l[35]]) dodaj(g, new T.SphereGeometry(1.25, 20, 14), M.brzeg, ...k);
  }
  // podest z patyczków na czterech słupkach
  for (let i = 0; i < 6; i++) drazek(g, [A + 1.4 + i * 2.85, h - 1.5, -W + 0.5], [A + 1.4 + i * 2.85, h - 1.5, W - 0.5], 1.45, P[i % 4]);
  for (const z of [-1, 1]) {
    drazek(g, [A, h - 3.4, z * (W + 0.6)], [B, h - 3.4, z * (W + 0.6)], 1.15, P[2]);
    for (const x of [A + 0.5, B - 0.5]) {
      drazek(g, [x, -2, z * (W + 1.4)], [x, h + 12, z * (W + 1.4)], 1.5, P[x < -8 ? 0 : 3]);
      const Z = z * (W + 1.4), G = M.galki[z * (x + 8) > 0 ? 0 : 1];
      if (wersja === "zamek") { // wieżyczki ze spiczastym daszkiem i chorągiewką
        dodaj(g, walec(2.3, 2.3, 3), P[1], x, h + 12.5, Z);
        dodaj(g, new T.ConeGeometry(3.3, 6, 28), G, x, h + 17, Z);
        drazek(g, [x, h + 19, Z], [x, h + 24, Z], 0.25, P[2]);
        const f = new T.Shape();
        f.moveTo(0, 0); f.lineTo(4.2, 1.3); f.lineTo(0, 2.6);
        dodaj(g, new T.ExtrudeGeometry(f, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2 }), M.brzeg, x + 0.2, h + 21.2, Z);
      } else if (wersja === "morska") gwiazdka(g, 3.3, G, x, h + 14, Z);
      else kulka(g, 2.3, G, x, h + 13.5, Z);
      for (let i = -1; i <= 1; i++) dodaj(g, new T.TorusGeometry(2, 0.38, 8, 26).rotateX(Math.PI / 2), M.sznur, x, h - 3.4 + i * 0.7, z * (W + 1.4));
    }
    drazek(g, [A + 0.5, h + 9.5, z * (W + 1.4)], [B - 0.5, h + 9.5, z * (W + 1.4)], 0.95, P[1]); // poręcz
    drazek(g, [A + 1, 2.5, z * (W + 1.4)], [B - 1, h - 7, z * (W + 1.4)], 0.8, P[2]);
    drazek(g, [22, -2, z * (W - 2)], [20, rynna(20) - 1.5, z * (W - 2)], 1.3, P[0]); // podpórka rynny
  }
  drazek(g, [20.6, 3.2, -W + 1], [20.6, 3.2, W - 1], 0.9, P[2]);
  // schodki: belki po bokach i stopnie z dwóch patyczków
  const xs = (i) => -pol + 2 + ((A + pol - 2) * i) / N, ys = (i) => (h * (i + 1)) / (N + 1) - 1.4;
  for (const z of [-1, 1]) drazek(g, [-pol - 0.5, -1.2, z * (W - 0.4)], [A + 0.5, h - 3, z * (W - 0.4)], 1.35, P[3]);
  for (let i = 0; i < N; i++) for (const d of [0, 2.3]) drazek(g, [xs(i) + d, ys(i), -W + 0.8], [xs(i) + d, ys(i), W - 0.8], 1.3, P[(i * 2 + (d ? 1 : 0)) % 4]);
  // girlanda na poręczach
  for (const z of [-1, 1]) {
    const y = (q) => h + 8.8 - 3 * Math.sin(q * Math.PI), Z = z * (W + 2.6), obroc = (o) => { o.rotation.y = z < 0 ? Math.PI : 0; };
    sznurek(g, Array.from({ length: 16 }, (_, i) => [A + 0.5 + (i / 15) * (B - A - 1), y(i / 15), Z]), 0.28, wersja === "mietowa" ? 0x6fa348 : M.sznur);
    if (wersja === "morska") [0.15, 0.38, 0.62, 0.85].forEach((q, i) => obroc(muszelka(g, 1.15, i % 2 ? 0xff8f7a : 0xffb3c6, A + q * (B - A), y(q) - 1.6, Z + z * 0.3)));
    else if (wersja === "zamek") for (let i = 0; i < 7; i++) { // proporczyki
      const q = (i + 0.5) / 7, f = dodaj(g, new T.ConeGeometry(1.15, 2.8, 3).rotateX(Math.PI).scale(1, 1, 0.3), [0xf4718f, 0xffd45e, 0x6fb8e8][i % 3], A + 0.5 + q * (B - A - 1), y(q) - 1.6, Z);
      obroc(f);
    } else {
      for (let i = 0; i < 8; i++) listek(g, A + 1.5 + i * 2, y((i + 0.5) / 8) + (i % 2 ? 0.7 : -0.7), Z, 0.8, i % 2 ? 0.7 : -0.7, i % 3 ? LISC : 0xa3cf73);
      [0.18, 0.5, 0.82].forEach((q, i) => obroc(stokrotka(g, A + q * (B - A), y(q), Z + z * 0.5, 1.2, [0xffffff, 0xffc2d6, 0xffffff][i])));
    }
    if (wersja === "morska") for (let i = 0; i < 14; i++) { const x = x0 + 4 + i * 3.7; kulka(g, 1 + (i % 3) * 0.3, 0xffffff, x, rynna(x) + 6.6, z * (W + 0.9) * (1 + 0.5 * Math.max(0, i / 14 - 0.75))); } // piana na brzegach
  }
  return g;
}

// Wszystkie zabawki w jednostkach zwierzątka: pół długości, pół szerokości, środek i pół wysokości (dla czarów).
// `wersje` to wzory do kupienia w sklepiku (pierwszy darmowy). Nowa zabawka = wpis tutaj, trasa w TRASY (js/mieszkaniec.js) i obrazek ikony/ui/zabawka-<nazwa>.webp (ikony/zabawki.cjs).
export const ZABAWKI = {
  tunel: { nazwa: "Tunel z pnia", zbuduj: tunel, pol: TUNEL.pol, szer: 11, srodek: 9.3, wys: 6, wersje: { pien: "Pień", arbuz: "Arbuz", marchew: "Marchewka" } },
  hustawka: { nazwa: "Huśtawka", zbuduj: hustawka, pol: 22, szer: 18, srodek: 24, wys: 20, wersje: { kwiatowa: "Kwiatowa", chmurka: "Chmurka", truskawkowa: "Truskawka" } },
  rownowaznia: { nazwa: "Równoważnia", zbuduj: rownowaznia, pol: WAZKA.pol, szer: 13, srodek: 8, wys: 6, wersje: { pien: "Pieniek", arbuz: "Arbuz", morska: "Morska" } },
  zjezdzalnia: { nazwa: "Zjeżdżalnia", zbuduj: zjezdzalnia, pol: ZJAZD.pol, szer: 13, srodek: 17, wys: 14, wersje: { mietowa: "Miętowa", morska: "Morska", zamek: "Zamek" } },
  pilka: { nazwa: "Piłeczka z dzwonkiem", zbuduj: pilka, pol: 12, szer: 10, srodek: 9, wys: 8, wersje: { sianko: "Sianko", wloczka: "Włóczka", arbuz: "Arbuzik" } },
  mostek: { nazwa: "Giętki mostek", zbuduj: mostek, pol: MOSTEK.pol, szer: 14, srodek: 8, wys: 6, wersje: { patyki: "Patyki", wafle: "Wafelki", marchewki: "Marchewki" } },
};
export const WLOT = 16; // tyle przed zabawką chomik staje, zanim na nią wejdzie
