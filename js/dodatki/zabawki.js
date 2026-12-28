// Modele zabawek, które na chwilę pojawiają się w klatce. W grze jest na razie tunel; kiedy i gdzie się pojawia: js/zabawki.js.
import * as T from "../../vendor/three.min.js";
import { dodaj, mat } from "./pomoc.js?v=49";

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
export function tunel() {
  const { pol, rw, rz, dziupla: [dU, dA] } = TUNEL, cy = rw - TUNEL.spod + 0.4, g = new T.Group(), { smoothstep, lerp } = T.MathUtils;
  const barwa = (k) => new T.Color(k), KORY = [barwa(0x5b3a26), barwa(0x8d6040), barwa(0xb58a60)], MECH = barwa(0x86a94f), DREWNO = [barwa(0xf0cd96), barwa(0xcf9a62)], SRODEK = [barwa(0xb07c4e), barwa(0x8a5b38)];
  // odległość od środka dziupli: 1 = jej brzeg (nieregularny, jak po wypadniętym sęku)
  const brzegDziupli = (t) => 1 + 0.045 * Math.sin(3 * t + 1) + 0.03 * Math.sin(5 * t);
  // kora: podłużne spękane listwy z ciemnymi rowkami; przy dziupli i na końcach zgrubienie
  function kora(u, a) {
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
    c1.copy(KORY[1]).lerp(KORY[2], smoothstep(o.n, 0.4, 0.8)).lerp(KORY[0], o.rowek * 0.9);
    c1.lerp(MECH, 0.75 * smoothstep(o.n + 0.25 * Math.cos(a - 0.9), 0.78, 0.92) * (1 - o.rowek * 0.5)); // mech od góry
    c1.lerp(KORY[2], o.warga * 0.45);
  });
  sciana(80, 72, () => rw, (o, u, a) => c1.copy(SRODEK[0]).lerp(SRODEK[1], szum(u * 0.05, Math.cos(a) * 7 + 9, Math.sin(a) * 7 + 9)));
  // jasne drewno na końcach i w dziupli, ze słojami
  function przekroj(N, zewn, wewn) {
    const pos = [], kol = [], idx = [], W = 9;
    for (let i = 0; i <= N; i++) for (let k = 0; k <= W; k++) {
      const q = k / W, a = zewn(i / N), b = wewn(i / N);
      pos.push(...a.map((v, j) => lerp(v, b[j], q)));
      c1.copy(DREWNO[0]).lerp(DREWNO[1], k % 3 === 1 ? 0.85 : 0.1);
      if (k === 0) c1.copy(KORY[1]);
      kol.push(c1.r, c1.g, c1.b);
      if (i < N && k < W) { const v = i * (W + 1) + k; idx.push(v, v + W + 1, v + 1, v + 1, v + W + 1, v + W + 2); }
    }
    siatka(pos, kol, idx);
  }
  for (const s of [-1, 1]) przekroj(120, (q) => P(s * pol, (q - 0.5) * Math.PI * 2, kora(s * pol, (q - 0.5) * Math.PI * 2).r), (q) => P(s * (pol - 0.5), (q - 0.5) * Math.PI * 2, rw));
  const naBrzegu = (q) => { const t = q * Math.PI * 2, R = brzegDziupli(t); return [Math.cos(t) * dU * R, (Math.sin(t) * dA * R) / rz]; };
  przekroj(96, (q) => { const [u, a] = naBrzegu(q); return P(u, a, kora(u, a).r); }, (q) => P(...naBrzegu(q), rw));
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

// ── Giętki mostek (bendy bridge): patyki obok siebie, związane sznurkiem, wygięte w łuk ──
export const MOSTEK = { dl: 58, h: 13 };
export const luk = (x) => Math.max(0, MOSTEK.h * (1 - ((2 * x) / MOSTEK.dl) ** 2));
export function mostek() {
  const g = new T.Group(), { dl } = MOSTEK, N = 17, gr = dl / N / 2;
  for (let i = 0; i < N; i++) {
    const x = -dl / 2 + gr + i * gr * 2, kolor = [0xd9a066, 0xeab97c, 0xc98f58][i % 3];
    const y = luk(x) + gr * 0.55, pol = 13 + ((i * 7) % 3) * 0.7;
    dodaj(g, new T.CylinderGeometry(gr * 0.98, gr * 0.98, pol * 2, 24).rotateX(Math.PI / 2), kolor, x, y, 0);
    for (const s of [-1, 1]) {
      dodaj(g, new T.CircleGeometry(gr * 0.98, 24).rotateY(s < 0 ? Math.PI : 0), JASNE, x, y, s * (pol + 0.03));
      dodaj(g, new T.TorusGeometry(gr * 0.5, 0.14, 8, 24), 0xc98f58, x, y, s * (pol + 0.06));
    }
  }
  for (const z of [-8, 8]) {
    const pkt = Array.from({ length: 21 }, (_, i) => { const x = -dl / 2 + (i / 20) * dl; return new T.Vector3(x, luk(x) + gr * 1.55, z); });
    dodaj(g, new T.TubeGeometry(new T.CatmullRomCurve3(pkt), 80, 0.45, 10), 0xff8fa3);
  }
  return g;
}

// ── Równoważnia: deska na okrągłym klocku, przechyla się pod ciężarem (userData.deska.rotation.z) ──
export const WAZKA = { dl: 58, os: 9 };
export function rownowaznia() {
  const g = new T.Group(), deska = new T.Group(), { dl, os } = WAZKA;
  dodaj(g, new T.CylinderGeometry(os - 1.6, os - 1.6, 20, 40).rotateX(Math.PI / 2), KORA, 0, os - 1.6, 0);
  for (const s of [-1, 1]) {
    dodaj(g, new T.CircleGeometry(os - 1.6, 40).rotateY(s < 0 ? Math.PI : 0), JASNE, 0, os - 1.6, s * 10.03);
    for (const k of [0.35, 0.65]) dodaj(g, new T.TorusGeometry((os - 1.6) * k, 0.16, 8, 40), 0xd9a066, 0, os - 1.6, s * 10.06);
  }
  deska.position.y = os;
  dodaj(deska, new T.BoxGeometry(dl, 2.2, 18), 0xeab97c, 0, 0, 0);
  for (const z of [-9, 9]) dodaj(deska, new T.CapsuleGeometry(1.25, dl - 1, 6, 14).rotateZ(Math.PI / 2), 0x6fd6c8, 0, 0.3, z);
  for (let i = -3; i <= 3; i++) if (i) dodaj(deska, new T.CapsuleGeometry(0.55, 13, 6, 12).rotateX(Math.PI / 2), 0xc98f58, i * 7.5, 1.2, 0);
  for (const s of [-1, 1]) dodaj(deska, new T.SphereGeometry(2, 24, 16), 0xff8fa3, (s * dl) / 2, 0.3, 9);
  g.add(deska);
  g.userData.deska = deska;
  return g;
}
