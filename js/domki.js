// Domki do wyboru. Każda funkcja zwraca grupę: ziemia to y = 0, wejście patrzy w +z, promień do ok. 21.
// Nowy domek: napisz funkcję i dopisz ją do DOMKI na końcu pliku.
import * as T from "../vendor/three.min.js";

const mat = (color, inne = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8, ...inne });
const kula = (r) => new T.SphereGeometry(r, 32, 20);
const v3 = (p) => new T.Vector3(...p);
const { smoothstep } = T.MathUtils;
const CIEMNO = 0x6e4639;

function dodaj(rodzic, geo, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m.isMaterial ? m : mat(m));
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  rodzic.add(o);
  return o;
}
// Wiele takich samych brył rysowanych jednym poleceniem, żeby telefon miał lekko: [kolor, miejsce, obrót, skala].
function wiele(rodzic, geo, lista) {
  const m = new T.InstancedMesh(geo, mat(0xffffff), lista.length), o = new T.Object3D(), c = new T.Color();
  lista.forEach(([kolor, miejsce, obrot, skala], i) => {
    o.position.set(...miejsce);
    o.rotation.set(...obrot);
    o.scale.set(...skala);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.set(kolor));
  });
  m.castShadow = m.receiveShadow = true;
  rodzic.add(m);
}
function luk(w, h, S = T.Shape) {
  const s = new S();
  s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, w, Math.PI, 0, true); s.lineTo(w, 0); s.closePath();
  return s;
}
// Wejście: miękka rama w kształcie łuku od z0 do z1.
function wejscie(rodzic, kolor, z0, z1, w = 7, h = 5.4, grubosc = 1.7) {
  const s = luk(w + grubosc, h);
  s.holes.push(luk(w, h, T.Path));
  dodaj(rodzic, new T.ExtrudeGeometry(s, { depth: z1 - z0, bevelSize: 0.5, bevelThickness: 0.6, bevelSegments: 5, curveSegments: 72 }), kolor, 0, 0, z0);
}

function drewniany() {
  const d = new T.Group(), DREWNO = [0xf0bd7c, 0xe8ae69, 0xf5c88d], W = 15, G = 12;
  // ściany z okrągłych bali o jaśniejszych końcach
  const bale = [], konce = [];
  const bal = (dl, k, x, y, z, bok) => {
    bale.push([DREWNO[k % 3], [x, y, z], [bok ? Math.PI / 2 : 0, 0, bok ? 0 : Math.PI / 2], [1, dl / 30, 1]]);
    for (const s of [-1, 1]) konce.push([0xffe3b3, [x + (bok ? 0 : s * (dl / 2 + 1.3)), y, z + (bok ? s * (dl / 2 + 1.3) : 0)], [0, 0, 0], bok ? [1.25, 1.25, 0.63] : [0.63, 1.25, 1.25]]);
  };
  const polBala = (dl, k, x, y) => {
    for (const q of [-1, 1]) {
      bale.push([DREWNO[k % 3], [q * x, y, G], [0, 0, Math.PI / 2], [1, dl / 33.5, 1]]);
      konce.push([0xffe3b3, [q * (W + 2.8), y, G], [0, 0, 0], [0.63, 1.25, 1.25]]);
    }
  };
  for (let i = 0; i < 6; i++) {
    const y = 1.7 + i * 3;
    // przednie bale są przecięte wejściem, chowają się pod jego ramą
    const pol = y < 5.4 ? 7.9 : Math.sqrt(Math.max(0, 7.9 ** 2 - (y - 5.4) ** 2)), dl = W + 1.5 - pol;
    for (const s of [-1, 1]) {
      if (s < 0 || y > 13) bal(W * 2 + 3, i, 0, y, s * G, false);
      else polBala(dl, i, pol + dl / 2, y);
      bal(G * 2 + 3, i + 1, s * W, y + 0.3, 0, true);
    }
  }
  wiele(d, new T.CapsuleGeometry(1.75, 30, 8, 18), bale);
  wiele(d, kula(1), konce);
  // wnętrze: ściany widać tylko od środka, w głębi ciemniejsze
  const izba = new T.BoxGeometry(W * 2 - 3, 17, G * 2 + 1, 1, 1, 6).translate(0, 8.5, 0), ip = izba.attributes.position, ik = [], c1 = new T.Color(CIEMNO), c2 = new T.Color(0x94603f), c = new T.Color();
  for (let i = 0; i < ip.count; i++) {
    c.copy(c1).lerp(c2, smoothstep(ip.getZ(i), -G, G + 4) * (ip.getY(i) < 1 ? 1 : 0.7));
    ik.push(c.r, c.g, c.b);
  }
  izba.setAttribute("color", new T.Float32BufferAttribute(ik, 3));
  dodaj(d, izba, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })).castShadow = false;
  poslanie(d, 0.5, 11);
  // szczyt i dach z zaokrąglonych gontów
  const t = new T.Shape();
  t.moveTo(-W - 0.5, 0); t.lineTo(W + 0.5, 0); t.lineTo(0, 13); t.closePath();
  dodaj(d, new T.ExtrudeGeometry(t, { depth: G * 2, bevelSize: 0.4, bevelThickness: 0.4 }), 0xf5c88d, 0, 17, -G);
  const kat = Math.atan2(13, W + 0.5), GONT = [0x6fc3b8, 0x7fd0c4, 0x62b5ab];
  const gonty = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
    const q = (i + 0.35) / 5.3;
    gonty.push([GONT[(i * 2 + j * 3) % 3], [s * (W + 3.6) * q, 32.4 - 15.6 * q, -13.8 + j * 4.6 + (i % 2 ? 0.8 : -0.8)], [0, 0, -s * (kat - 0.14)], [3.2, 0.95, 2.75]]);
  }
  wiele(d, kula(1), gonty);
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
  d.scale.setScalar(0.92); // rogi mieszczą się w kole omijanym przez chomika
  return d;
}

// ── Domki wydrążone w bryle (jabłko, kokos, pieniek) ──
// Skorupa rozpięta wokół wejścia: pierwszy pierścień siatki leży dokładnie na brzegu dziury, ostatni
// z tyłu bryły. Dzięki temu dziura jest wycięta w samej bryle, a jej brzeg pokazuje grubość miąższu.
//   profil: [promień, y] od dołu do góry, widziany ze środka bryły bez zakrętów wstecz
//   ksztalt(kat, y) mnoży promień, barwa(kat, y, r, c) ustawia kolor skórki
//   dziura: { y, w, h } to środek i połowy wymiarów wejścia
function skorupa(rodzic, { profil, srodek, ksztalt, barwa, dziura, grubosc, miazsz, wnetrze, gladkosc = 0.8, boki = 144, rzedy = 110 }) {
  const krzywa = new T.SplineCurve(profil.map(([x, y]) => new T.Vector2(x, y))).getPoints(400).map((p) => [Math.atan2(p.y - srodek, p.x), Math.hypot(p.x, p.y - srodek)]);
  const promien = (a) => { // odległość skórki od środka przy danym kącie w górę
    let i = 0, j = krzywa.length - 1;
    while (j - i > 1) { const m = (i + j) >> 1; if (krzywa[m][0] < a) i = m; else j = m; }
    const [a0, r0] = krzywa[i], [a1, r1] = krzywa[j];
    return r0 + (r1 - r0) * Math.min(1, Math.max(0, (a - a0) / (a1 - a0 || 1)));
  };
  const naSkorce = (d, wglab = 0) => {
    const r = promien(Math.asin(Math.max(-1, Math.min(1, d.y)))) - wglab, y = srodek + d.y * r, k = ksztalt(Math.atan2(d.x, d.z), y);
    return new T.Vector3(d.x * r * k, y, d.z * r * k);
  };
  const os = new T.Vector3(0, dziura.y - srodek, profil.reduce((m, [x]) => Math.max(m, x), 0)).normalize();
  const bok = new T.Vector3(1, 0, 0), gora = os.clone().cross(bok);
  const kier = (fi, a) => os.clone().multiplyScalar(Math.cos(a)).addScaledVector(bok, Math.sin(a) * Math.cos(fi)).addScaledVector(gora, Math.sin(a) * Math.sin(fi));
  const wDziurze = (p) => p.z > 0 && Math.abs(p.x / dziura.w) ** 2.5 + Math.abs((p.y - dziura.y) / dziura.h) ** 2.5 < 1;
  const brzeg = Array.from({ length: boki }, (_, i) => {
    let a = 0, b = 1.4;
    for (let n = 0; n < 24; n++) { const m = (a + b) / 2; if (wDziurze(naSkorce(kier((i / boki) * Math.PI * 2, m)))) a = m; else b = m; }
    return a;
  });
  // siatka z pierścieni punktów; punkt(i, j) zwraca miejsce, kolor(p, i, j, c) barwę
  const siatka = (ile, punkt, kolor, material) => {
    const poz = [], kol = [], ind = [], c = new T.Color();
    for (let j = 0; j < ile; j++) for (let i = 0; i < boki; i++) {
      const p = punkt(i, j);
      poz.push(p.x, p.y, p.z);
      kolor(p, i, j, c);
      kol.push(c.r, c.g, c.b);
      if (j === ile - 1) continue;
      const n = (i + 1) % boki, a = j * boki;
      ind.push(a + i, a + i + boki, a + n, a + n, a + i + boki, a + n + boki);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(poz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    return dodaj(rodzic, g, material);
  };
  const fi = (i) => (i / boki) * Math.PI * 2, BRZEG = [0, 0.012, 0.028, 0.05];
  const kat = (i, j, n) => brzeg[i] + (j < 4 ? BRZEG[j] : 0.05 + (Math.PI - brzeg[i] - 0.05) * ((j - 3) / (n - 4)));
  const zawin = [0.45, 0.16, 0.03, 0]; // skórka łagodnie zawija się do środka dziury
  siatka(rzedy, (i, j) => naSkorce(kier(fi(i), kat(i, j, rzedy)), zawin[j] ?? 0),
    (p, i, j, c) => barwa(Math.atan2(p.x, p.z), p.y, Math.hypot(p.x, p.z), c), mat(0xffffff, { vertexColors: true, roughness: gladkosc, side: T.DoubleSide }));
  // miąższ: zaokrąglony brzeg dziury od skórki do wnętrza
  const jasny = new T.Color(miazsz), ciemny = new T.Color(wnetrze), K = 9;
  siatka(K, (i, j) => {
    const q = j / (K - 1);
    return naSkorce(kier(fi(i), brzeg[i] - Math.sin(q * Math.PI) * 0.035), 0.45 + (grubosc - 0.45) * q);
  }, (p, i, j, c) => c.copy(jasny), mat(0xffffff, { vertexColors: true, roughness: 0.7, side: T.DoubleSide, emissive: miazsz, emissiveIntensity: 0.22 }));
  // wnętrze, coraz ciemniejsze w głębi
  const N = 40, srodkowe = siatka(N, (i, j) => naSkorce(kier(fi(i), kat(i, j, N)), grubosc),
    (p, i, j, c) => c.copy(ciemny).lerp(jasny, 0.35 * smoothstep(p.z, 2, 16)), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  srodkowe.castShadow = false;
  // czy kierunek ze środka bryły trafia w wejście (z zapasem)
  return (d, zapas = 0) => {
    const a = Math.acos(Math.min(1, d.dot(os))), f = Math.atan2(d.dot(gora), d.dot(bok));
    return a < brzeg[Math.round(((f / (Math.PI * 2) + 1) % 1) * boki) % boki] + zapas;
  };
}
// trociny w środku domku
const poslanie = (d, y, r) => dodaj(d, kula(1), new T.MeshBasicMaterial({ color: 0xc9965a }), 0, y, 0).scale.set(r, 1, r);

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

function jablko() {
  const d = new T.Group(), czerwien = new T.Color(0xf25b5b), zolty = new T.Color(0xffc85e), zielen = new T.Color(0xb9d765);
  skorupa(d, {
    profil: [[0.1, 1.5], [6, 0], [12.5, 1.5], [17, 8], [19, 17], [17.4, 25], [12, 29.6], [6, 29.6], [2.2, 27], [0.1, 25]],
    srodek: 14, grubosc: 2.6, miazsz: 0xfff3d6, wnetrze: 0x8f5a3c, gladkosc: 0.38, dziura: { y: 9.6, w: 7.6, h: 7.4 },
    ksztalt: (kat, y) => 1 + 0.025 * Math.cos(kat * 5) * (0.4 + Math.abs(y - 15) / 15),
    barwa: (kat, y, r, c) => {
      c.copy(czerwien).lerp(zolty, 0.75 * smoothstep(Math.sin(kat + 2.5) + 0.18 * Math.sin(kat * 9), 0.45, 1.15));
      if (y > 24) c.lerp(zielen, smoothstep(9 - r, 0, 6) * 0.9);
    },
  });
  poslanie(d, 2.9, 11);
  dodaj(d, new T.TubeGeometry(new T.CatmullRomCurve3([[0, 24, 0], [0.3, 30, 0], [2.2, 35, 0]].map(v3)), 20, 1.1, 12), 0x8a5d42);
  dodaj(d, kula(1.45), 0x9a6b4a, 2.3, 35.1, 0);
  lisc(d, 0x74c465, 13, [0.6, 30.5, 0.4], [0.35, 0.35, -1.15]);
  return zaglebiony(d, 1.6);
}

function kokos() {
  const d = new T.Group(), braz = new T.Color(0xa8714a), ciemny = new T.Color(0x8a5838), R = 18, SR = 14.2, RY = 15.4;
  const wWejsciu = skorupa(d, {
    profil: Array.from({ length: 25 }, (_, i) => [Math.max(0.05, Math.sin((i / 24) * Math.PI) * R), SR - Math.cos((i / 24) * Math.PI) * RY]),
    srodek: SR, grubosc: 3, miazsz: 0xfffdf6, wnetrze: 0x8a6248, gladkosc: 1, dziura: { y: 9.6, w: 7.6, h: 7.4 },
    ksztalt: () => 1,
    barwa: (kat, y, r, c) => c.copy(braz).lerp(ciemny, 0.5 + 0.5 * Math.sin(kat * 11 + y * 0.6)),
  });
  poslanie(d, 2.6, 11);
  // włókna skorupy, z przerwą na wejście
  const wlokna = [], o = new T.Object3D(), n = new T.Vector3(), ILE = 1500;
  for (let i = 0; i < ILE; i++) {
    const b = Math.acos(1 - (1.86 * (i + 0.5)) / ILE), a = i * 2.39996;
    n.set(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a));
    o.position.set(n.x * (R + 0.05), SR + n.y * (RY + 0.05), n.z * (R + 0.05));
    if (wWejsciu(new T.Vector3(o.position.x, o.position.y - SR, o.position.z).normalize(), 0.1)) continue;
    o.lookAt(o.position.x + n.x, o.position.y + n.y, o.position.z + n.z);
    o.rotateZ(Math.sin(i * 5.3) * 0.28);
    o.rotateX(Math.sin(i * 3.1) * 0.12);
    wlokna.push([[0xc08a5a, 0xb07a4e, 0x96623f, 0xcd9c6a][i % 4], o.position.toArray(), [o.rotation.x, o.rotation.y, o.rotation.z], [1, 1, 1]]);
  }
  wiele(d, new T.CapsuleGeometry(0.13, 2.6, 1, 5), wlokna);
  lisc(d, 0x5fb55a, 17, [0.5, 29.4, 0.5], [0.25, 0.3, -1.25]);
  lisc(d, 0x74c465, 15, [-0.5, 29.4, 0.5], [0.25, -0.3, 1.25]);
  lisc(d, 0x8bcf6b, 12, [0, 29.4, -0.5], [-0.7, 0, 0.35]);
  kwiatek(d, 0xff9ec0, [0.5, 30.6, 2], [-0.6, 0.1], 1.7);
  return zaglebiony(d, 1.6);
}

function pieniek() {
  const d = new T.Group(), kora = new T.Color(0xa9764f), rowek = new T.Color(0x80543a), drewno = new T.Color(0xf6d3a0), sloj = new T.Color(0xdca86c), slojeDrewna = new T.Color();
  const rowki = (kat, y) => Math.abs(Math.sin(kat * 11 + Math.sin(y * 0.25) * 0.5));
  skorupa(d, {
    profil: [[0.1, -3], [12, -3], [20, -1.5], [16.6, 3], [15.2, 9], [14.8, 17], [15.2, 23], [14.9, 24.6], [13.8, 25], [7, 25], [0.1, 25]],
    srodek: 11, grubosc: 2.6, miazsz: 0xf6d3a0, wnetrze: 0x7d4f35, gladkosc: 0.95, boki: 220, rzedy: 150, dziura: { y: 6.6, w: 7.4, h: 7.8 },
    ksztalt: (kat, y) => 1 + 0.035 * rowki(kat, y) * smoothstep(24.8 - y, 0, 2) + 0.1 * smoothstep(9 - y, 0, 9) * Math.cos(kat * 5 + Math.PI),
    barwa: (kat, y, r, c) => {
      c.copy(rowek).lerp(kora, smoothstep(rowki(kat, y), 0.1, 0.6));
      if (y < 24) return;
      slojeDrewna.copy(drewno).lerp(sloj, smoothstep(Math.sin(r * 2.6 + 0.5 * Math.sin(kat * 3)), 0.1, 0.9));
      c.lerp(slojeDrewna, smoothstep(14.7 - r, 0, 0.7));
    },
  });
  poslanie(d, 0.7, 12);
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
  kwiatek(d, 0xffffff, [-7, 26.6, 9], [-0.7, -0.3], 1.1);
  kwiatek(d, 0xffb37a, [-10.6, 26.2, 5.5], [-0.7, -0.6], 0.85);
  return d;
}

// owoce stoją lekko wkopane w trociny, żeby próg wejścia był nisko
function zaglebiony(d, ile) {
  const g = new T.Group();
  d.position.y = -ile;
  g.add(d);
  return g;
}

// prog: jak daleko od środka jest wejście, podloga: wysokość podłogi. Śpiący chomik leży z główką na progu.
export const DOMKI = {
  drewniany: { nazwa: "Drewniany domek", zbuduj: drewniany, prog: 13.6, podloga: 0.7 },
  jablko: { nazwa: "Jabłko", zbuduj: jablko, prog: 16.6, podloga: 1.5 },
  kokos: { nazwa: "Kokos", zbuduj: kokos, prog: 16, podloga: 1.2 },
  pieniek: { nazwa: "Pieniek", zbuduj: pieniek, prog: 15.6, podloga: 0.9 },
};
