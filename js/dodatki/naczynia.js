// misek, kuwet i wanienek. Każde naczynie to jedna bryła, z wnętrzem wydrążonym w środku.
import * as T from "../../vendor/three.min.js";
import { mat, kula, v2, dodaj, wiele, rura, obrys, biegunowo, wielokat, odsun, naczynie, piasek, karma, lisc, liscGeo, los } from "./pomoc.js?v=57";

const { sin, cos, PI, abs, hypot, sqrt } = Math;
const serce = (s) => obrys((a) => [s * 16 * sin(a) ** 3, -s * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2.5)], 60);
const kwiat = (r, n, g) => obrys(biegunowo((a) => r * (1 + g * cos(n * (a + PI / 2)))), 2);
const listek = (d, s) => obrys((a) => { const t = cos(a); return [d * t, s * sin(a) * (1 - 0.45 * t) * (1 - 0.35 * t * t)]; }, 6);
// suma kół widziana ze środka: chmurka, główka misia
const zKol = (kola, wygladz) => obrys(biegunowo((a) => Math.max(...kola.map(([x, z, r]) => {
  const b = x * cos(a) + z * sin(a), d = b * b - x * x - z * z + r * r;
  return d > 0 ? b + sqrt(d) : 0;
}))), wygladz);

const SCIANKA = [[-2.2, 0], [0, 0.3], [0.7, 2.6], [0.2, 4.9], [-0.8, 5.3], [-1.5, 4.6], [-1.8, 3]];
function miska(p, kolor, ile) {
  const g = new T.Group();
  naczynie(g, p, SCIANKA, kolor);
  karma(g, odsun(p, -1.5), 3.9, ile);
  return g;
}
// Wpis: [nazwa, budowanie, { r: promień omijania, podloga: poziom piasku, sciana: ile miejsca na boki, h: wysokość brzegu,
// obrot, wejscie: kierunek, z którego się wchodzi, kryje: promień daszku }]
export const MISKI = {
  zwykla: ["Zwykła", () => miska(obrys(biegunowo(() => 8.6)), 0x7cc4ff), { r: 10 }],
  serduszko: ["Serduszko", () => miska(serce(0.62), 0xff8fa8), { r: 11 }],
  kwiatek: ["Kwiatek", () => miska(kwiat(9, 6, 0.13), 0xffd05e), { r: 11 }],
  mis: ["Miś", () => {
    const g = miska(zKol([[0, 0, 8.6], [-7, -7, 3.7], [7, -7, 3.7]], 3), 0xc98d62);
    // pyszczek wymodelowany na przedniej ściance
    dodaj(g, kula(), 0xffe9cf, 0, 2.4, 8.6).scale.set(2.9, 1.9, 1.3);
    dodaj(g, kula(), 0x5a3a33, 0, 3.2, 9.8).scale.set(1, 0.7, 0.5);
    for (const s of [-1, 1]) dodaj(g, kula(0.75), 0x3a2523, s * 4.4, 3.3, 8.1);
    return g;
  }, { r: 11 }],
  listek: ["Listek", () => {
    const g = miska(listek(13, 9), 0x7ccc74);
    dodaj(g, rura([[-12.4, 3.2, 0], [-15, 4, 0.4], [-17.4, 6, 1.4]], 0.9), 0x5fb35c);
    return g;
  }, { r: 15 }],
  dynia: ["Dynia", () => {
    const g = new T.Group(), p = obrys(biegunowo((a) => 9.6 + 0.9 * abs(cos(5 * a)) ** 0.7), 2);
    naczynie(g, p, [[-5, 0], [-1.6, 0.4], [0, 3], [-0.3, 5.6], [-2, 7.2], [-2.7, 6.6], [-2.4, 4.6]], 0xff9f45);
    karma(g, odsun(p, -2), 5.4, 70);
    const w = new T.Group();
    w.position.set(12.6, 0.4, 5.5); w.rotation.set(0, 0.5, -0.5);
    g.add(w);
    // wieczko odłożone obok
    const c = obrys(biegunowo((a) => 5 + 0.5 * abs(cos(5 * a))), 2);
    naczynie(w, c, [[0, 0], [0.2, 1], [-2, 2.6], [-4.9, 2.4]], 0xffab57);
    dodaj(w, rura([[0, 2, 0], [0.2, 4, 0], [1.6, 5.4, 0]], 0.8), 0x6fae5a);
    return g;
  }, { r: 14 }],
  marchewka: ["Marchewka", () => {
    const g = miska(obrys((a) => { const t = cos(a); return [14 * t, 6.6 * sin(a) * (1 - 0.42 * t)]; }, 4), 0xff944d, 80);
    for (const [k, d] of [[-0.5, 8], [0, 10], [0.5, 8]]) {
      const l = new T.Group();
      l.position.set(-13, 2.8, 0); l.rotation.set(0, k, 1.15, "YXZ");
      g.add(l);
      lisc(l, d, 1.9, 0x6cc06a);
    }
    return g;
  }, { r: 16 }],
};

// piasek w kuwecie; obrys zostaje zapamiętany, żeby kupki lądowały w środku
function pole(g, p, y) {
  piasek(g, p, y);
  g.userData.pole = p;
}
const RANT = [[-1.6, 0], [0.2, 0.2], [0.6, 2], [0.7, 3.6], [-0.3, 4.4], [-1.3, 3.6], [-1.5, 2]];
function kuweta(p, kolor, podnies) {
  const g = new T.Group();
  naczynie(g, p, RANT, kolor, podnies);
  pole(g, odsun(p, -1.3), 2.1);
  return g;
}
const zaokraglony = (X, Z, R) => obrys((a) => { const c = cos(a), q = sin(a), e = 2 / R; return [X * Math.sign(c) * abs(c) ** e, Z * Math.sign(q) * abs(q) ** e]; });
export const KUWETY = {
  zwykla: ["Zwykła", () => kuweta(zaokraglony(14.2, 11.7, 5), 0xb79bf0), { r: 15 }],
  chmurka: ["Chmurka", () => kuweta(zKol([[0, 0, 9.5], [-8.5, 2.5, 6.5], [8.5, 2.5, 6.5], [-4.5, -5, 6.8], [5, -4.5, 6.2], [0, 4, 7]], 3), 0x9fd4ff), { r: 16 }],
  serduszko: ["Serduszko", () => kuweta(serce(0.98), 0xffa3b8), { r: 17, srodek: [0, -1.5] }],
  listek: ["Listek", () => {
    const g = kuweta(listek(16, 14), 0x86d07c);
    dodaj(g, rura([[-15.4, 2.6, 0], [-18, 3.6, 0.4], [-20, 5.6, 1.4]], 1), 0x62b55e);
    return g;
  }, { r: 17 }],
  narozna: ["Narożna z wysokim tyłem", () => kuweta(obrys(wielokat([[-14.5, -13.5], [14.5, -13.5], [14.5, -1], [0, 14.5], [-14.5, 14.5]]), 60), 0xb79bf0,
    (x, z) => 1 + 2 * T.MathUtils.smoothstep(-(x + z), -4, 14)), { r: 18, srodek: [-0.5, -0.5] }],
  truskawka: ["Truskawka", () => {
    const p = obrys((a) => { const t = sin(a); return [cos(a) * 13.5 * (1 - 0.4 * t - 0.1 * t * t), 13 * t]; }, 6), g = kuweta(p, 0xff6f7d);
    const n = [], o = odsun(p, 0.55);
    for (let i = 0; i < o.length; i += 8) n.push([0xffe08a, [o[i].x, 1.7 + (i % 16 ? 1.2 : 0), o[i].y], [0.4, 0.6, 0.4]]);
    wiele(g, kula(), n);
    for (let i = -2; i <= 2; i++) {
      const l = new T.Group();
      l.position.set(i * 2.2, 3.4, -11.6); l.rotation.set(-1.15, -i * 0.5, 0, "YXZ");
      g.add(l);
      lisc(l, 8 - abs(i), 2.3, 0x6cc06a);
    }
    return g;
  }, { r: 15 }],
  igloo: ["Igloo z wejściem", () => {
    const g = new T.Group();
    kopula(g, 18.75, 1.6, 9, 7.4, 0x9be0d6);
    pole(g, obrys(biegunowo(() => 17)), 1.9);
    return g;
  }, { r: 19, podloga: 1.9, wejscie: [0.999, 0.05], obrot: 1.521, kryje: 19 }],
};
// Kopuła, w której wejście jest dziurą w samej bryle: siatka biegnie od łuku wejścia, przez czubek, do podstawy z tyłu.
function kopula(rodzic, R, grub, w, h, kolor) {
  const U = 72, V = 48, pos = [], nor = [], idx = [], brzeg = [];
  const luk = (u) => { // od lewej stopy wejścia, górą, do prawej
    const dl = 2 * h + PI * w; let s = u * dl;
    if (s < h) return [-w, s];
    s -= h;
    if (s < PI * w) return [-w * cos(s / w), h + w * sin(s / w)];
    return [w, h - (s - PI * w)];
  };
  const fi = Math.asin(w / R), kier = (u, v) => {
    const [x, y] = luk(u), A = new T.Vector3(x, y, sqrt(R * R - x * x - y * y)).normalize();
    const b = -fi - (2 * PI - 2 * fi) * u, G = new T.Vector3(sin(b), 0, cos(b));
    return A.multiplyScalar((1 - v) ** 2).add(new T.Vector3(0, 2 * v * (1 - v) * 1.3 * sin(PI * u), 0)).addScaledVector(G, v * v).normalize();
  };
  const warstwa = (r, zn) => {
    const s = pos.length / 3;
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const k = kier(i / U, j / V);
      pos.push(k.x * r, k.y * r, k.z * r); nor.push(k.x * zn, k.y * zn, k.z * zn);
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const k = s + j * (U + 1) + i; idx.push(k, k + 1, k + U + 1, k + 1, k + U + 2, k + U + 1); }
  };
  warstwa(R, 1); warstwa(R - grub, -1);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  dodaj(rodzic, g, mat(kolor, { side: T.DoubleSide, roughness: 0.5 }));
  // krawędź ścianki zaokrąglona, w tym samym kolorze
  for (let i = 0; i <= U; i++) brzeg.push(kier(i / U, 0).multiplyScalar(R - grub / 2).toArray());
  dodaj(rodzic, rura(brzeg, grub / 2 + 0.03, false, 160), mat(kolor, { roughness: 0.5 }));
}

export const WANIENKI = {
  wanna: ["Wanna na nóżkach", () => {
    const g = new T.Group(), p = obrys((a) => [16 * cos(a), 12.8 * sin(a)]);
    naczynie(g, p, [[-6, 1.6], [-2.6, 2.4], [-0.9, 6], [0, 10.4], [1.1, 11.6], [0.6, 12.4], [-0.7, 11.8], [-1.6, 8], [-2.4, 4.6]], 0xffb3c7, (x) => 1 + 0.16 * (x / 16) ** 2, { roughness: 0.3 });
    piasek(g, odsun(p, -2.3), 4.6);
    const zloto = mat(0xffd05e, { roughness: 0.3 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      dodaj(g, rura([[x * 9, 4, z * 7.6], [x * 10.6, 2.6, z * 8.8], [x * 10.6, 1, z * 8.8]], 1.1), zloto);
      dodaj(g, kula(1.6), zloto, x * 10.8, 1, z * 9);
    }
    return g;
  }, { r: 17, podloga: 4.6, sciana: 12, h: 16 }],
  filizanka: ["Filiżanka", () => {
    const g = new T.Group(), b = mat(0x8fd0ff, { roughness: 0.3, side: T.DoubleSide });
    dodaj(g, new T.LatheGeometry(new T.SplineCurve(v2([[7, 0.4], [12, 0.8], [16.6, 2.4], [16.2, 3], [12, 1.8], [7, 1.4]])).getPoints(40), 64), mat(0xfff3dc, { roughness: 0.3, side: T.DoubleSide }));
    dodaj(g, new T.LatheGeometry(new T.SplineCurve(v2([[6, 1.2], [8.4, 1.8], [11.8, 5], [13, 9.5], [13.5, 13], [12.9, 13.5], [12.2, 12.6], [11.8, 9], [10.8, 5.4]])).getPoints(50), 64), b);
    dodaj(g, rura([[12.4, 11, 0], [16.4, 11.8, 0], [18.4, 9, 0], [16.4, 5.8, 0], [11.4, 4.8, 0]], 1.2), b);
    const kr = [];
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; kr.push([0xffffff, [cos(a) * 12.75, 8.6, sin(a) * 12.75], [1.5, 1.5, 0.35], [0, PI / 2 - a, 0]]); }
    wiele(g, kula(), kr);
    piasek(g, obrys(biegunowo(() => 10.9)), 5.6);
    g.scale.setScalar(1.1);
    return g;
  }, { r: 20, podloga: 6.2, sciana: 12, h: 19 }],
  muszla: ["Muszla", () => {
    const g = new T.Group(), AM = 1.25, D = 28;
    // połówka: żebra zbiegają się w zawiasie z tyłu
    const wys = (a, t, H) => H * (1 - (1 - (abs(a) / AM) ** 3) * sin(PI * t ** 0.8) ** 0.6) + 0.45 * t * cos(a * 14);
    const pkt = (a, t, H) => { const r = t * D * (1 - 0.18 * (a / AM) ** 2 + 0.03 * cos(a * 14)); return [sin(a) * r * 0.86, wys(a, t, H), cos(a) * r - 13.5]; };
    const polowka = (kolor, H) => {
      const geo = new T.PlaneGeometry(1, 1, 140, 50), p = geo.attributes.position, uv = geo.attributes.uv, kol = [], c = new T.Color(), j = new T.Color(0xfff1ea);
      for (let i = 0; i < p.count; i++) {
        const a = (uv.getX(i) - 0.5) * 2 * AM, t = 0.03 + uv.getY(i) * 0.97;
        p.setXYZ(i, ...pkt(a, t, H));
        c.set(kolor).lerp(j, 0.5 + 0.5 * cos(a * 14)); kol.push(c.r, c.g, c.b);
      }
      geo.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
      geo.computeVertexNormals();
      const s = new T.Group();
      dodaj(s, geo, mat(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.4 }));
      const kr = [];
      for (let i = 0; i <= 90; i++) kr.push(pkt(((i / 90) * 2 - 1) * AM, 1, H));
      dodaj(s, rura([pkt(-AM, 0.04, H), pkt(-AM, 0.5, H), ...kr, pkt(AM, 0.5, H), pkt(AM, 0.04, H)], 0.6, false, 300), 0xffd9d2);
      g.add(s);
      return s;
    };
    polowka(0xff9fb0, 7).position.y = 0.6;
    // piasek kończy się tam, gdzie dno muszli przecina jego poziom
    piasek(g, obrys((k) => {
      let lo = 0, hi = 16;
      for (let i = 0; i < 24; i++) {
        const m = (lo + hi) / 2, x = (cos(k) * m) / 0.86, z = sin(k) * m + 13.5, a = Math.atan2(x, z);
        const t = hypot(x, z) / (D * (1 - 0.18 * (a / AM) ** 2 + 0.03 * cos(a * 14)));
        if (abs(a) < AM && t < 1 && wys(a, t, 7) + 0.6 < 4.4) lo = m; else hi = m;
      }
      return [cos(k) * lo, sin(k) * lo];
    }), 4.4);
    const gora = polowka(0xff9fb0, -7);
    gora.position.set(0, 7.6, -13.5); gora.rotation.x = -1.6;
    gora.children.forEach((o) => (o.position.z = 13.5));
    dodaj(g, new T.CapsuleGeometry(1.7, 7, 8, 16), 0xffc0c4, 0, 7.4, -13.7).rotation.z = PI / 2;
    g.scale.setScalar(1.1);
    return g;
  }, { r: 20, podloga: 4.85, sciana: 10.5, h: 11, srodek: [0, 1], obrot: -0.6, wejscie: [-0.9, 0.43] }],
  kokos: ["Połówka kokosa", () => {
    const g = new T.Group();
    dodaj(g, new T.LatheGeometry(new T.SplineCurve(v2([[4, 0], [9, 0.8], [13.4, 4.4], [15, 9.4], [15.1, 12]])).getPoints(40), 64), mat(0x9a6240, { side: T.DoubleSide, roughness: 1 }));
    dodaj(g, new T.LatheGeometry(new T.SplineCurve(v2([[15.1, 11.9], [14.6, 12.7], [13.2, 12.8], [12.4, 12], [12, 8.6], [10.6, 5]])).getPoints(40), 64), mat(0xfffaf0, { side: T.DoubleSide, roughness: 0.5 }));
    const w = [], prof = new T.SplineCurve(v2([[4, 0], [9, 0.8], [13.4, 4.4], [15, 9.4], [15.1, 12]]));
    for (let i = 0; i < 620; i++) { const q = prof.getPoint(los(0.35, 0.99)), a = los(0, 2 * PI); w.push([[0xb98055, 0x7d4c31, 0xc99468][i % 3], [cos(a) * q.x, q.y, sin(a) * q.x], [0.16, los(0.9, 1.6), 0.16], [0, 0, los(-0.4, 0.4)]]); }
    wiele(g, new T.SphereGeometry(1, 6, 5), w);
    piasek(g, obrys(biegunowo(() => 11.2)), 5.8);
    return g;
  }, { r: 16, podloga: 5.8, sciana: 11.8, h: 14 }],
  balia: ["Drewniana balia", () => {
    const g = new T.Group(), N = 24, kl = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 * PI, ucho = i % 12 === 0 ? 1 : 0;
      kl.push([[0xf0bd7c, 0xe5aa66, 0xf6cb92][(i * 2) % 3], [cos(a) * 14, 5.6 + ucho * 1.6, sin(a) * 14], [1.95, 6 + ucho * 1.8, 0.95], [0, PI / 2 - a, 0]]);
    }
    const klepka = new T.CapsuleGeometry(1, 1, 8, 20).scale(1, 1 / 1.5, 1);
    wiele(g, klepka, kl);
    for (const y of [2.8, 8.6]) dodaj(g, new T.TorusGeometry(14.7, 0.6, 12, 72), 0x6fc3b8, 0, y, 0).rotation.x = PI / 2;
    piasek(g, obrys(biegunowo(() => 13.7)), 4);
    return g;
  }, { r: 16, podloga: 4, sciana: 12.8, h: 14 }],
  lilia: ["Kwiat lilii wodnej", () => {
    const g = new T.Group();
    for (const [n, r, dl, pochyl, k, f] of [[9, 9.6, 11, 0.95, 0xff9fc0, 0], [9, 9.8, 9.5, 0.45, 0xffc4d8, 0.35]]) wiele(g, liscGeo(dl, 4.4, -0.18), Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * PI + f;
      return [k, [sin(a) * r, 0.6, cos(a) * r], 1, [pochyl, a, 0, "YXZ"]];
    }));
    dodaj(g, new T.CylinderGeometry(11.4, 10, 3, 48), 0xffb3cc, 0, 1.5, 0);
    piasek(g, obrys(biegunowo(() => 11.3)), 3.05);
    g.scale.setScalar(1.1);
    return g;
  }, { r: 20, podloga: 3.4, sciana: 12.5, h: 16 }],
};
