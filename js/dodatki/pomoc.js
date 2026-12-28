// Wspólne klocki do dodatków. Ziemia to y = 0, przód patrzy w +z.
import * as T from "../../vendor/three.min.js";
import { SMAKOLYKI, bryla, material as smakMat } from "../smakolyki.js?v=52";

export const PIASEK = 0xf5ead6;
export const mat = (color, inne = {}) => new T.MeshStandardMaterial({ color, roughness: 0.75, ...inne });
export const kula = (r = 1) => new T.SphereGeometry(r, 32, 20);
export const v2 = (l) => l.map(([x, y]) => new T.Vector2(x, y));
export const v3 = (l) => l.map((p) => new T.Vector3(...p));
let ziarno = 11;
export const los = (a, b) => a + ((ziarno = (ziarno * 16807) % 2147483647) / 2147483647) * (b - a);

export function dodaj(rodzic, geo, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m.isMaterial ? m : mat(m));
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  rodzic.add(o);
  return o;
}
// Wiele takich samych brył jednym poleceniem: [kolor, miejsce, skala, obrót z ewentualną kolejnością osi]
export function wiele(rodzic, geo, lista, m = mat(0xffffff)) {
  const w = new T.InstancedMesh(geo, m, lista.length), o = new T.Object3D(), c = new T.Color();
  lista.forEach(([k, p, s, r = [0, 0, 0, "XYZ"]], i) => {
    o.position.set(...p);
    o.scale.set(...(Array.isArray(s) ? s : [s, s, s]));
    o.rotation.set(...r);
    o.updateMatrix();
    w.setMatrixAt(i, o.matrix);
    w.setColorAt(i, c.set(k));
  });
  w.castShadow = w.receiveShadow = true;
  w.frustumCulled = false;
  rodzic.add(w);
  return w;
}
export const rura = (pkt, r, zamk = false, ile = 80) => new T.TubeGeometry(new T.CatmullRomCurve3(v3(pkt), zamk), ile, r, 14, zamk);
export const tarcza = (g, m, z) => dodaj(g, new T.CircleGeometry(1, 48), m, 0, 0, z);

// ── Obrysy naczyń: zamknięta linia w płaszczyźnie x, z; `wygladz` zaokrągla rogi ──
export function obrys(f, wygladz = 0, N = 200) {
  let p = new T.CatmullRomCurve3(Array.from({ length: 240 }, (_, i) => { const [x, z] = f((i / 240) * Math.PI * 2); return new T.Vector3(x, 0, z); }), true)
    .getSpacedPoints(N).slice(0, -1).map((q) => new T.Vector2(q.x, q.z));
  for (let k = 0; k < wygladz; k++) p = p.map((q, i) => q.clone().multiplyScalar(2).add(p[(i + 1) % N]).add(p[(i + N - 1) % N]).multiplyScalar(0.25));
  if (T.ShapeUtils.area(p) < 0) p.reverse();
  return p;
}
export const biegunowo = (r, sx = 1, sz = 1) => (a) => [Math.cos(a) * r(a) * sx, Math.sin(a) * r(a) * sz];
export const wielokat = (rogi) => (a) => {
  const t = (a / (Math.PI * 2)) * rogi.length, i = Math.floor(t) % rogi.length, f = t - Math.floor(t), [x, z] = rogi[i], [x2, z2] = rogi[(i + 1) % rogi.length];
  return [x + (x2 - x) * f, z + (z2 - z) * f];
};
const normalne = (p) => p.map((_, i) => {
  const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
  return new T.Vector2(b.y - a.y, a.x - b.x).normalize();
});
export function odsun(p, d) { const n = normalne(p); return p.map((q, i) => q.clone().addScaledVector(n[i], d)); }

// Naczynie z jednego kawałka: profil ścianki [odsunięcie od obrysu, wysokość] ciągnięty wzdłuż obrysu.
// `podnies(x, z)` mnoży wysokość, np. wyższy tył.
export function naczynie(rodzic, p, profil, kolor, podnies = () => 1, inne = {}) {
  const pr = new T.SplineCurve(v2(profil)).getPoints(36), n = normalne(p), N = p.length, pos = [], idx = [];
  for (const q of pr) for (let i = 0; i <= N; i++) {
    const j = i % N;
    pos.push(p[j].x + n[j].x * q.x, q.y * podnies(p[j].x, p[j].y), p[j].y + n[j].y * q.x);
  }
  for (let a = 0; a < pr.length - 1; a++) for (let i = 0; i < N; i++) {
    const k = a * (N + 1) + i;
    idx.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return dodaj(rodzic, g, mat(kolor, { side: T.DoubleSide, roughness: 0.45, ...inne }));
}
export function plaska(rodzic, p, kolor, y) {
  return dodaj(rodzic, new T.ShapeGeometry(new T.Shape(p.map((q) => new T.Vector2(q.x, -q.y)))).rotateX(-Math.PI / 2), mat(kolor, { roughness: 1 }), 0, y, 0);
}
export function wSrodku(p, x, z) {
  let w = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i].y > z !== p[j].y > z && x < ((p[j].x - p[i].x) * (z - p[i].y)) / (p[j].y - p[i].y) + p[i].x) w = !w;
  return w;
}
function rozrzuc(p, ile, f) {
  const X = p.map((q) => q.x), Z = p.map((q) => q.y), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Z), d = Math.max(...Z);
  for (let i = 0, proby = 0; i < ile && proby < ile * 20; proby++) { const x = los(a, b), z = los(c, d); if (wSrodku(p, x, z)) f(x, z, i++); }
}
export function piasek(rodzic, p, y, ile = 150) {
  const sypki = new T.Group(); // osobno, bo w wanience piasku ubywa
  sypki.userData.piasek = true;
  rodzic.add(sypki);
  plaska(sypki, p, PIASEK, y);
  const l = [];
  rozrzuc(odsun(p, -0.7), ile, (x, z, i) => l.push([[0xe6d5b4, 0xfffaf0, 0xdcc7a2][i % 3], [x, y, z], 0.28]));
  wiele(sypki, new T.SphereGeometry(1, 6, 4), l);
}
const drobne = {}, drobny = (n) => (drobne[n] ??= bryla(n, 28, 14));
export function karma(rodzic, p, y, ile = 90) {
  plaska(rodzic, p, 0xfff1dc, y - 0.3); // dno, widoczne, gdy karmy ubywa
  // mieszanka tych samych smakołyków, które chomik bierze w łapki; wszystko w jednej siatce
  const poz = [], nor = [], kol = [], idx = [], konce = [0], o = new T.Object3D(), q = new T.Vector3(), nm = new T.Matrix3();
  rozrzuc(odsun(p, -0.7), Math.round(ile * 0.62), (x, z, i) => {
    if (!p.every((r) => Math.hypot(r.x - x, r.y - z) > 1.1)) return;
    const g = drobny(SMAKOLYKI[(i * 4) % SMAKOLYKI.length]), od = poz.length / 3;
    o.position.set(x, y + los(0.1, 0.8), z);
    o.rotation.set(-Math.PI / 2 + los(-0.35, 0.35), los(-0.3, 0.3), los(0, 6), "YXZ");
    o.scale.setScalar(0.52);
    o.updateMatrix();
    nm.getNormalMatrix(o.matrix);
    const { position: gp, normal: gn, color: gc } = g.attributes;
    for (let k = 0; k < gp.count; k++) {
      poz.push(...q.fromBufferAttribute(gp, k).applyMatrix4(o.matrix).toArray());
      nor.push(...q.fromBufferAttribute(gn, k).applyMatrix3(nm).normalize().toArray());
      kol.push(gc.getX(k), gc.getY(k), gc.getZ(k));
    }
    for (const k of g.index.array) idx.push(k + od);
    konce.push(idx.length);
  });
  const g = new T.BufferGeometry();
  for (const [n, d] of [["position", poz], ["normal", nor], ["color", kol]]) g.setAttribute(n, new T.Float32BufferAttribute(d, 3));
  g.setIndex(idx);
  dodaj(rodzic, g, smakMat.clone());
  let widac = konce.length - 1;
  rodzic.userData.karma = { get count() { return widac; }, set count(n) { g.setDrawRange(0, konce[(widac = n)]); } };
}
// Zaokrąglony listek w płaszczyźnie x, y, z nerwem; wygięty do przodu
export function liscGeo(dl, szer, wygiecie = 0.15) {
  const s = new T.SphereGeometry(1, 28, 20), p = s.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = (p.getY(i) + 1) / 2, x = p.getX(i);
    p.setXYZ(i, x * szer * (1 - y * 0.35), y * dl, p.getZ(i) * 0.45 + wygiecie * dl * y * y + Math.abs(x) * szer * 0.22);
  }
  s.computeVertexNormals();
  return s;
}
export const lisc = (rodzic, dl, szer, kolor, wygiecie) => dodaj(rodzic, liscGeo(dl, szer, wygiecie), kolor);
// zwalnia pamięć karty po zdjętym przedmiocie
export function sprzatnij(grupa) {
  grupa.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    o.material.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
  grupa.clear();
}

// Górka trocin: kopiec z płatków. Leży za klatką do zgarnięcia i jest obrazkiem trocin w sklepiku.
export function kopczyk({ ciemny, platki }, numer = 0) {
  const g = new T.Group(), kolor = new T.Color(ciemny);
  dodaj(g, new T.LatheGeometry(v2([[9.5, 0], [8.4, 1.4], [5.6, 3.6], [2.6, 5.2], [0, 5.7]]), 28), mat(kolor, { roughness: 1 })).scale.z = 0.8;
  const l = [];
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4 + numer, q = Math.sqrt((i + 0.5) / 90), r = q * 10.5;
    l.push([platki[i % platki.length], [Math.cos(a) * r, Math.max(0.3, 6 * (1 - q * q)) + (i % 3) * 0.2, Math.sin(a) * r * 0.8], [1.7, 0.34, 0.85], [Math.sin(i * 1.3) * 0.6, a + i, Math.cos(i * 0.7) * 0.6]]);
  }
  wiele(g, new T.SphereGeometry(1, 10, 6), l, mat(0xffffff, { roughness: 1 }));
  return g;
}
// Kupka piasku wysypana przy kąpieli: gładki kopczyk z rozsypanymi dookoła ziarenkami
export function kupkaPiasku() {
  const g = new T.Group(), l = [];
  dodaj(g, new T.LatheGeometry(new T.SplineCurve(v2([[6.6, -0.4], [5.6, 0.35], [3.9, 2.2], [1.8, 4.3], [0, 4.9]])).getPoints(24), 40), mat(0xdfae62, { roughness: 1 })).scale.z = 0.85;
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4, r = 4.4 + ((i * 7) % 11) * 0.42;
    l.push([i % 3 ? 0xf0cd8a : 0xc8934a, [Math.cos(a) * r, Math.max(0.15, 1.25 - (r - 4.4) * 0.6), Math.sin(a) * r * 0.85], 0.32 + (i % 4) * 0.07]);
  }
  wiele(g, new T.SphereGeometry(1, 8, 6), l, mat(0xffffff, { roughness: 1 }));
  return g;
}
