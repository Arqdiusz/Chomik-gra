// Propozycje domku dla chomika (szkice do wyboru, gra ich jeszcze nie używa).
// Każda funkcja zwraca grupę: ziemia to y = 0, wejście patrzy w +z, promień ok. 19.
import * as T from "../vendor/three.min.js";

const mat = (color, inne = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8, ...inne });
const kula = (r) => new T.SphereGeometry(r, 32, 20);
const v2 = ([x, y]) => new T.Vector2(x, y);
const v3 = (p) => new T.Vector3(...p);
const { smoothstep } = T.MathUtils;
const CIEMNO = 0x6e4639, KREM = 0xfff3d6;

function dodaj(rodzic, geo, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m.isMaterial ? m : mat(m));
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  rodzic.add(o);
  return o;
}
// Bryła obrotowa z gładkiego profilu; ksztalt(kat, y) mnoży promień, barwa(kat, y, r, c) ustawia kolor.
function obrotowa(rodzic, profil, ksztalt, barwa, inne) {
  const g = new T.LatheGeometry(new T.SplineCurve(profil.map(v2)).getPoints(70), 120);
  const p = g.attributes.position, kolory = [], c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), kat = Math.atan2(x, z), k = ksztalt(kat, y);
    p.setX(i, x * k);
    p.setZ(i, z * k);
    barwa(kat, y, Math.hypot(x, z), c);
    kolory.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(kolory, 3));
  g.computeVertexNormals();
  // zszycie bryły: normalne pierwszej i ostatniej kolumny muszą być wspólne
  const n = g.attributes.normal, rzad = 71, a = new T.Vector3(), b = new T.Vector3();
  for (let i = 0; i < rzad; i++) {
    const j = i + 120 * rzad;
    a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, j)).normalize();
    n.setXYZ(i, a.x, a.y, a.z);
    n.setXYZ(j, a.x, a.y, a.z);
  }
  return dodaj(rodzic, g, mat(0xffffff, { vertexColors: true, side: T.DoubleSide, ...inne }));
}
function luk(w, h, S = T.Shape) {
  const s = new S();
  s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, w, Math.PI, 0, true); s.lineTo(w, 0); s.closePath();
  return s;
}
// Wejście: miękka rama w kształcie łuku od z0 do z1 i ciemne wnętrze.
function wejscie(rodzic, kolor, z0, z1, w = 7, h = 5.4, grubosc = 1.7) {
  const s = luk(w + grubosc, h);
  s.holes.push(luk(w, h, T.Path));
  dodaj(rodzic, new T.ExtrudeGeometry(s, { depth: z1 - z0, bevelSize: 0.5, bevelThickness: 0.6, bevelSegments: 5, curveSegments: 72 }), kolor, 0, 0, z0);
  dodaj(rodzic, new T.ShapeGeometry(luk(w + 0.3, h), 28), new T.MeshBasicMaterial({ color: CIEMNO }), 0, 0, z1 - 0.9);
}
// Okrągłe okienko przyklejone do ściany w danym kierunku.
function okienko(rodzic, kolor, x, y, z, kat, r = 2.8) {
  const o = new T.Group();
  o.position.set(x, y, z);
  o.rotation.y = kat;
  rodzic.add(o);
  dodaj(o, new T.TorusGeometry(r, 0.85, 14, 40), kolor);
  dodaj(o, new T.CircleGeometry(r, 32), new T.MeshBasicMaterial({ color: CIEMNO }), 0, 0, 0.6);
}
function lisc(rodzic, kolor, dl, [x, y, z], [rx, ry, rz]) {
  const s = new T.Shape();
  s.moveTo(0, 0); s.quadraticCurveTo(dl * 0.38, dl * 0.45, 0, dl); s.quadraticCurveTo(-dl * 0.38, dl * 0.45, 0, 0);
  const g = new T.ExtrudeGeometry(s, { depth: 0.3, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 4, curveSegments: 20 }), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - (p.getY(i) / dl) ** 2 * dl * 0.22 + Math.abs(p.getX(i)) * 0.25);
  g.computeVertexNormals();
  dodaj(rodzic, g, kolor, x, y, z).rotation.set(rx, ry, rz);
}
function kwiatek(rodzic, kolor, [x, y, z], [rx, ry], s = 1) {
  const f = new T.Group();
  f.position.set(x, y, z);
  f.rotation.set(rx, ry, 0, "YXZ");
  f.scale.setScalar(s);
  rodzic.add(f);
  for (let i = 0; i < 5; i++) dodaj(f, kula(1.25), kolor, Math.cos(i * 1.257 + 0.3) * 1.6, Math.sin(i * 1.257 + 0.3) * 1.6).scale.z = 0.45;
  dodaj(f, kula(1), 0xffd84d, 0, 0, 0.4).scale.z = 0.6;
}

export function jablko() {
  const d = new T.Group(), czerwien = new T.Color(0xf25b5b), zolty = new T.Color(0xffc85e), zielen = new T.Color(0xb9d765);
  obrotowa(d, [[0.1, 1.5], [6, 0], [12.5, 1.5], [17, 8], [19, 17], [17.4, 25], [12, 29.6], [6, 29.6], [2.2, 27], [0.1, 25]],
    (kat, y) => 1 + 0.025 * Math.cos(kat * 5) * (0.4 + Math.abs(y - 15) / 15),
    (kat, y, r, c) => {
      c.copy(czerwien).lerp(zolty, 0.75 * smoothstep(Math.sin(kat + 2.5) + 0.18 * Math.sin(kat * 9), 0.45, 1.15));
      if (y > 24) c.lerp(zielen, smoothstep(9 - r, 0, 6) * 0.9);
    }, { roughness: 0.38 });
  dodaj(d, new T.TubeGeometry(new T.CatmullRomCurve3([[0, 24, 0], [0.3, 30, 0], [2.2, 35, 0]].map(v3)), 20, 1.1, 12), 0x8a5d42);
  dodaj(d, kula(1.45), 0x9a6b4a, 2.3, 35.1, 0);
  lisc(d, 0x74c465, 13, [0.6, 30.5, 0.4], [0.35, 0.35, -1.15]);
  wejscie(d, KREM, 6, 19.8);
  okienko(d, KREM, 13.4, 19.5, 13.8, 0.77);
  return d;
}

export function drewniany() {
  const d = new T.Group(), DREWNO = [0xf0bd7c, 0xe8ae69, 0xf5c88d], W = 15, G = 12;
  // ściany z okrągłych bali
  const bal = (dl, k, x, y, z, bok) => {
    const o = dodaj(d, new T.CapsuleGeometry(1.75, dl, 8, 18), DREWNO[k % 3], x, y, z);
    o.rotation.set(bok ? Math.PI / 2 : 0, 0, bok ? 0 : Math.PI / 2);
    for (const s of [-1, 1]) { // jaśniejsze końce bali
      const e = dodaj(d, kula(1.25), 0xffe3b3, x + (bok ? 0 : s * (dl / 2 + 1.3)), y, z + (bok ? s * (dl / 2 + 1.3) : 0));
      e.scale[bok ? "z" : "x"] = 0.5;
    }
  };
  for (let i = 0; i < 6; i++) {
    const y = 1.7 + i * 3;
    for (const s of [-1, 1]) {
      bal(W * 2 + 3, i, 0, y, s * G, false);
      bal(G * 2 + 3, i + 1, s * W, y + 0.3, 0, true);
    }
  }
  // szczyt i dach z zaokrąglonych gontów
  const t = new T.Shape();
  t.moveTo(-W - 0.5, 0); t.lineTo(W + 0.5, 0); t.lineTo(0, 13); t.closePath();
  dodaj(d, new T.ExtrudeGeometry(t, { depth: G * 2, bevelSize: 0.4, bevelThickness: 0.4 }), 0xf5c88d, 0, 17, -G);
  const kat = Math.atan2(13, W + 0.5), GONT = [0x6fc3b8, 0x7fd0c4, 0x62b5ab];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
    const q = (i + 0.35) / 5.3, g = dodaj(d, kula(1), GONT[(i * 2 + j * 3) % 3], s * (W + 3.6) * q, 32.4 - 15.6 * q, -13.8 + j * 4.6 + (i % 2 ? 0.8 : -0.8));
    g.scale.set(3.2, 0.95, 2.75);
    g.rotation.z = -s * (kat - 0.14);
  }
  dodaj(d, new T.CapsuleGeometry(1.7, 30, 8, 18), 0x559f96, 0, 33, 0).rotation.x = Math.PI / 2;
  // komin z kapturkiem
  dodaj(d, new T.CylinderGeometry(2.3, 2.5, 11, 24), 0xff9f8e, 9, 30.5, -5);
  dodaj(d, new T.TorusGeometry(2.4, 0.8, 12, 28), 0xffc0b0, 9, 36, -5).rotation.x = Math.PI / 2;
  wejscie(d, 0xb9794a, G - 1, G + 3.4);
  // okienko-serduszko w szczycie
  const h = new T.Shape();
  h.moveTo(0, -2.4); h.bezierCurveTo(-4.6, 0.6, -2.4, 3.8, 0, 1.6); h.bezierCurveTo(2.4, 3.8, 4.6, 0.6, 0, -2.4);
  dodaj(d, new T.ExtrudeGeometry(h, { depth: 0.5, bevelSize: 0.7, bevelThickness: 0.4, bevelSegments: 4 }), 0xfff3d6, 0, 22, G + 0.4);
  dodaj(d, new T.ShapeGeometry(h), new T.MeshBasicMaterial({ color: CIEMNO }), 0, 22, G + 1.4);
  return d;
}

export function kokos() {
  const d = new T.Group(), braz = new T.Color(0xa8714a), ciemny = new T.Color(0x8a5838);
  const R = 18, profil = Array.from({ length: 13 }, (_, i) => [Math.max(0.1, Math.sin((i / 12) * Math.PI) * R), 14.2 - Math.cos((i / 12) * Math.PI) * 15.4]);
  obrotowa(d, profil, (kat, y) => 1 + 0.008 * Math.sin(kat * 23 + y), (kat, y, r, c) => c.copy(braz).lerp(ciemny, 0.5 + 0.5 * Math.sin(kat * 11 + y * 0.6)), { roughness: 1 });
  // włókna skorupy
  const ILE = 1500, w = new T.InstancedMesh(new T.CapsuleGeometry(0.13, 2.6, 3, 6), mat(0xffffff, { roughness: 1 }), ILE), o = new T.Object3D(), n = new T.Vector3();
  for (let i = 0; i < ILE; i++) {
    const b = Math.acos(1 - (1.86 * (i + 0.5)) / ILE), a = i * 2.39996;
    n.set(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a));
    o.position.set(n.x * 18.05, 14.2 + n.y * 15.45, n.z * 18.05);
    o.lookAt(o.position.x + n.x, o.position.y + n.y, o.position.z + n.z);
    o.rotateZ(Math.sin(i * 5.3) * 0.28);
    o.rotateX(Math.sin(i * 3.1) * 0.12);
    o.updateMatrix();
    w.setMatrixAt(i, o.matrix);
    w.setColorAt(i, new T.Color([0xc08a5a, 0xb07a4e, 0x96623f, 0xcd9c6a][i % 4]));
  }
  w.castShadow = w.receiveShadow = true;
  d.add(w);
  wejscie(d, 0xfffdf6, 6, 19.6, 7, 5.4, 2);
  okienko(d, 0xfffdf6, -11.8, 19.5, 12.4, -0.76, 2.5);
  lisc(d, 0x5fb55a, 17, [0.5, 29.4, 0.5], [0.25, 0.3, -1.25]);
  lisc(d, 0x74c465, 15, [-0.5, 29.4, 0.5], [0.25, -0.3, 1.25]);
  lisc(d, 0x8bcf6b, 12, [0, 29.4, -0.5], [-0.7, 0, 0.35]);
  kwiatek(d, 0xff9ec0, [0.5, 30.6, 2], [-0.6, 0.1], 1.7);
  return d;
}

export function pieniek() {
  const d = new T.Group(), kora = new T.Color(0xa9764f), rowek = new T.Color(0x80543a), drewno = new T.Color(0xf6d3a0), sloj = new T.Color(0xdca86c), mech = new T.Color(0x86c95f);
  const rowki = (kat, y) => Math.abs(Math.sin(kat * 11 + Math.sin(y * 0.25) * 0.5));
  obrotowa(d, [[19.5, -0.5], [16.6, 3], [15.2, 9], [14.8, 17], [15.4, 23.5], [14.9, 25], [13.6, 25.2], [7, 25], [0.1, 25]],
    (kat, y) => (y > 24.4 ? 1 : 1 + 0.035 * rowki(kat, y) + 0.1 * smoothstep(9 - y, 0, 9) * Math.cos(kat * 5 + Math.PI)),
    (kat, y, r, c) => {
      if (y > 24.6 && r < 14.6) return void c.copy(drewno).lerp(sloj, smoothstep(Math.sin(r * 2.6 + 0.5 * Math.sin(kat * 3)), 0.1, 0.9));
      c.copy(rowek).lerp(kora, smoothstep(rowki(kat, y), 0.1, 0.6));
    }, { roughness: 0.95 });
  // mech spływający z krawędzi
  for (let i = 0; i < 26; i++) {
    const a = 0.75 + i * 0.13, r = 14.6 + Math.sin(i * 2.1) * 0.5;
    const m = dodaj(d, kula(1), [0x86c95f, 0x74b956, 0x9bd873][i % 3], Math.sin(a) * r, 24.4 - Math.abs(Math.sin(i * 1.7)) * 1.8, Math.cos(a) * r);
    m.scale.set(2.3, 1.7 + Math.abs(Math.sin(i * 1.7)) * 1.6, 2.1);
  }
  // ucięta gałązka z listkami
  const g = new T.Group();
  g.position.set(-13.5, 16, 4);
  g.rotation.z = 0.95;
  d.add(g);
  dodaj(g, new T.CylinderGeometry(2, 2.7, 9, 24), 0xa9764f, 0, 3.5, 0);
  dodaj(g, new T.CylinderGeometry(1.7, 1.7, 0.4, 24), 0xf6d3a0, 0, 8.1, 0);
  lisc(g, 0x74c465, 8, [1.6, 5.5, 0], [0, 0.4, -0.5]);
  lisc(g, 0x8bcf6b, 7, [1.6, 5, 0.8], [0.9, 0, -0.3]);
  wejscie(d, 0xf6d3a0, 8, 17.6);
  okienko(d, 0xf6d3a0, 9.6, 17.6, 11.8, 0.68, 2.3);
  kwiatek(d, 0xffffff, [-7, 26.6, 9], [-0.7, -0.3], 1.1);
  kwiatek(d, 0xffb37a, [-10.6, 26.2, 5.5], [-0.7, -0.6], 0.85);
  return d;
}

export const DOMKI = { jablko, drewniany, kokos, pieniek };
