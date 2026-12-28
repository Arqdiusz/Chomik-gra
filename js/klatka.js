// Sceneria: łąka z drzewami i krzakami, kolorowa kuweta, trociny z kopcem,
// domek (domki.js), kołowrotek, miska, poidełko, kuweta i słoik z piaskiem.
import * as T from "../vendor/three.min.js";
import { DOMKI } from "./domki.js?v=8";

export const POL = 96, GLEB = 56; // połowa szerokości i głębokości wybiegu
export const POIDLO = { x: POL - 1, z: 4 };
export const PRZESZKODY = [ // x, z, promień
  [-68, -34, 19], [62, -41, 16], [-20, 43, 10], [-74, 34, 15], [60, 30, 22],
];
export const KOPIEC = { x: -4, z: -26, r: 20, h: 13 }; // górka trocin; wędruje, gdy zwierzątko jest w środku, i rośnie razem z nim
export const KUWETA = { x: -74, z: 34, r: 15, podloga: 2.1 };
// Pękaty słoik po przyprawach, leży na skosie szyjką w stronę środka klatki. x, y, z to środek brzuśca.
const NACHYL = (28 * Math.PI) / 180, SZYJKA = new T.Vector3(-0.96, 0, 0.28); // kierunek szyjki w poziomie
const OS = SZYJKA.clone().multiplyScalar(Math.cos(NACHYL)).setY(Math.sin(NACHYL));
const SCIANA = new T.SplineCurve([[9, -11], [13.4, -9.4], [16.6, -4], [17, 1], [15.4, 7.5], [12.4, 12], [10.9, 14], [10.8, 15.5], [12.2, 16.6], [12.4, 19.4], [11.3, 20.4]].map(([r, u]) => new T.Vector2(r, u))).getPoints(60);
export const SLOIK = {
  x: 60, y: 16, z: 30, r: 22, podloga: 8.5, // podloga = poziom piasku
  bok: Math.atan2(-SZYJKA.z, SZYJKA.x) + Math.PI, // zwierzątko siada bokiem do szyjki, przodem do nas
  prog: { x: 60 + SZYJKA.x * 21, y: 15.5, z: 30 + SZYJKA.z * 21 }, // dolna krawędź szyjki
  wejscie: { x: 60 + SZYJKA.x * 40, z: 30 + SZYJKA.z * 40 }, // skąd się wskakuje
  // czy punkt jest w środku słoika, z zapasem na grubość szkła
  wSrodku(p, zapas = 0.7) {
    const dx = p.x - this.x, dy = p.y - this.y, dz = p.z - this.z, u = dx * OS.x + dy * OS.y + dz * OS.z;
    if (u < -11 + zapas || u > 20) return false;
    let i = 1;
    while (i < SCIANA.length - 1 && SCIANA[i].y < u) i++;
    return Math.hypot(dx - OS.x * u, dy - OS.y * u, dz - OS.z * u) < SCIANA[i].x - zapas;
  },
  // jak daleko od punktu p do ścianki w kierunku k
  doSciany(p, k) {
    const q = new T.Vector3();
    let a = 0;
    while (a < 30 && this.wSrodku(q.copy(k).multiplyScalar(a + 0.4).add(p))) a += 0.4;
    return a;
  },
};
// wysokość trocin w danym miejscu
export function wys(x, z) {
  const d = Math.hypot(x - KOPIEC.x, (z - KOPIEC.z) * 1.15) / KOPIEC.r;
  const fale = 0.5 + 0.35 * Math.sin(x * 0.21 + z * 0.13) + 0.35 * Math.sin(z * 0.3 - x * 0.09);
  return fale + (d < 1 ? KOPIEC.h * Math.cos((d ** 1.55 * Math.PI) / 2) ** 2 : 0);
}
const mat = (color, inne = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8, ...inne });

export function zbudujKlatke(scena) {
  const dodaj = (geo, m, x = 0, y = 0, z = 0, rodzic = scena, cien = true) => {
    const o = new T.Mesh(geo, m.isMaterial ? m : mat(m));
    o.position.set(x, y, z);
    o.castShadow = cien;
    o.receiveShadow = true;
    rodzic.add(o);
    return o;
  };
  const kula = (r) => new T.SphereGeometry(r, 32, 20);
  const los = (a, b) => a + Math.random() * (b - a);
  const prostokat = (X, Z, R) => { // z zaokrąglonymi rogami
    const s = new T.Shape();
    s.moveTo(-X + R, -Z); s.lineTo(X - R, -Z); s.absarc(X - R, -Z + R, R, -Math.PI / 2, 0);
    s.lineTo(X, Z - R); s.absarc(X - R, Z - R, R, 0, Math.PI / 2);
    s.lineTo(-X + R, Z); s.absarc(-X + R, Z - R, R, Math.PI / 2, Math.PI);
    s.lineTo(-X, -Z + R); s.absarc(-X + R, -Z + R, R, Math.PI, Math.PI * 1.5);
    return s;
  };

  // ── Tło: niebo, łąka, pagórki, chmurki. Widać je z każdej strony, bo kamera krąży wokół klatki ──
  const c = document.createElement("canvas");
  c.width = 4; c.height = 256;
  const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#8fd6ff"); gr.addColorStop(1, "#e4f8ff");
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  scena.background = new T.CanvasTexture(c);
  scena.background.colorSpace = T.SRGBColorSpace;
  scena.fog = new T.Fog(0xc9ecf5, 560, 1550);
  dodaj(new T.CircleGeometry(1500, 64), 0x9fd97f, 0, -5, 0, scena, false).rotation.x = -Math.PI / 2;
  przyroda(scena);

  const kwiatek = (x, z, k, s = 1, y = -5) => {
    const f = new T.Group();
    f.position.set(x * 1.65, y, z * 1.65);
    f.scale.setScalar(s);
    dodaj(new T.CylinderGeometry(0.4, 0.4, 6, 8), 0x5fb760, 0, 3, 0, f);
    for (let i = 0; i < 6; i++) dodaj(kula(1.5), k, Math.cos((i * Math.PI) / 3) * 2, 6.5 + Math.sin((i * Math.PI) / 3) * 2, 0, f).scale.z = 0.5;
    for (const przod of [0.6, -0.6]) dodaj(kula(1.3), 0xffd84d, 0, 6.5, przod, f);
    f.rotation.y = Math.atan2(x, z);
    scena.add(f);
  };
  [[-82, -30, 0xff9ec0], [-90, 6, 0xffffff], [-78, 34, 0xc9aef5], [82, -34, 0xffffff], [92, 0, 0xff9ec0], [80, 32, 0xffb37a], [-52, -58, 0xffffff], [-8, -60, 0xff9ec0], [52, -58, 0xc9aef5], [-46, 58, 0xffb37a], [12, 62, 0xffffff], [58, 56, 0xff9ec0]]
    .forEach(([x, z, k]) => kwiatek(x, z, k, los(1.1, 1.6)));

  // ── Kuweta z zaokrąglonymi rogami ──
  const R = 16, X = POL + 4, Z = GLEB + 4;
  const obrys = prostokat(X, Z, R);
  const podloga = dodaj(new T.ExtrudeGeometry(obrys, { depth: 5, bevelEnabled: false, curveSegments: 20 }), 0xffe3ae, 0, 0, 0, scena, false);
  podloga.rotation.x = Math.PI / 2;
  const punkty = obrys.getSpacedPoints(256).slice(0, -1).map((p) => new T.Vector3(p.x, 0, p.y));
  const brzeg = new T.CatmullRomCurve3(punkty, true);
  dodaj(new T.TubeGeometry(brzeg, 200, 3, 14, true), 0x6fd3cf, 0, 0.6, 0);

  // ── Kratka dookoła: 16 kawałków, z których każdy potrafi osobno zniknąć ──
  const pastele = [0xffa9bd, 0xffd27f, 0xa5e3a0, 0x93d1ff, 0xcdb4f6], WYS = 25;
  const kraty = [], pret = new T.CapsuleGeometry(0.75, WYS, 4, 12), KAWALKI = 16, NA = punkty.length / KAWALKI;
  for (let i = 0; i < KAWALKI; i++) {
    const grupa = new T.Group(), m = mat(0xffffff);
    const pkt = Array.from({ length: Math.floor(NA) + 2 }, (_, j) => punkty[(Math.floor(i * NA) + j) % punkty.length]);
    const prety = new T.InstancedMesh(pret, m, 4), o = new T.Object3D();
    for (let j = 0; j < 4; j++) {
      o.position.set(pkt[j * 4].x, WYS / 2, pkt[j * 4].z);
      o.updateMatrix();
      prety.setMatrixAt(j, o.matrix);
      prety.setColorAt(j, new T.Color(pastele[(i * 4 + j) % 5]));
    }
    prety.castShadow = true;
    grupa.add(prety);
    for (const [y, r] of [[WYS, 1.3], [WYS * 0.52, 0.6]]) dodaj(new T.TubeGeometry(new T.CatmullRomCurve3(pkt.map((p) => new T.Vector3(p.x, y, p.z))), 20, r, 10), m, 0, 0, 0, grupa);
    scena.add(grupa);
    // kierunek na zewnątrz: prostopadle do kawałka
    const a = pkt[0], b = pkt[pkt.length - 1], n = new T.Vector2(b.z - a.z, a.x - b.x).normalize();
    const srodek = pkt[Math.floor(pkt.length / 2)];
    kraty.push({ grupa, m, n, x: srodek.x, z: srodek.z, widac: 1 });
  }
  // Kratka między kamerą a wnętrzem klatki jest zawsze wygaszona. Przy obracaniu wygaszenie płynnie przechodzi na kolejne ściany.
  const kratka = {
    kraty,
    ruch(dt, kamera) {
      for (const k of kraty) {
        const dx = kamera.x - k.x, dz = kamera.z - k.z;
        const zPrzodu = (k.n.x * dx + k.n.y * dz) / (Math.hypot(dx, dz) || 1); // > 0: patrzymy na ten kawałek z zewnątrz
        const ku = 1 - T.MathUtils.smoothstep(zPrzodu, -0.22, 0.02);
        if (k.widac === ku) continue;
        k.widac += (ku - k.widac) * Math.min(1, dt * 10);
        if (Math.abs(ku - k.widac) < 0.01) k.widac = ku;
        const szklane = k.widac < 1;
        if (k.m.transparent !== szklane) { k.m.transparent = szklane; k.m.needsUpdate = true; }
        k.m.opacity = k.widac;
        k.grupa.visible = k.widac > 0;
      }
    },
  };
  kratka.ruch(1, { x: 0, z: 200 }); // na starcie patrzymy z przodu

  // ── Trociny: miękka, pofalowana warstwa z wędrującym kopcem, a na niej płatki ──
  const KOL = 160, RZ = 96, sciolka = new T.PlaneGeometry(X * 2, Z * 2, KOL, RZ).rotateX(-Math.PI / 2);
  const pp = sciolka.attributes.position, pn = sciolka.attributes.normal, barwy = [];
  const jasny = new T.Color(0xffedc4), ciemny = new T.Color(0xf7cf90), barwa = new T.Color(), nor = new T.Vector3();
  const kolory = new T.BufferAttribute(new Float32Array(pp.count * 3), 3), DOL = new T.Color(0xe0a45c), GORA = new T.Color(0xfff4d6);
  const uloz = (i) => { // wysokość, nachylenie i kolor jednego wierzchołka
    const x = pp.getX(i), z = pp.getZ(i), y = wys(x, z);
    pp.setY(i, y);
    nor.set(y - wys(x + 0.5, z), 0.5, y - wys(x, z + 0.5)).normalize();
    pn.setXYZ(i, nor.x, nor.y, nor.z);
    // kopiec jest ciemniejszy u podnóża i jaśniejszy na czubku, żeby było go widać z daleka
    const d = Math.hypot(x - KOPIEC.x, (z - KOPIEC.z) * 1.15) / KOPIEC.r;
    barwa.fromArray(barwy, i * 3);
    if (d < 1.1) barwa.lerp(DOL, 0.55 * Math.max(0, 1 - Math.abs(d - 0.82) / 0.28)).lerp(GORA, 0.8 * Math.max(0, 1 - d / 0.6));
    barwa.toArray(kolory.array, i * 3);
  };
  for (let i = 0; i < pp.count; i++) {
    let x = pp.getX(i), z = pp.getZ(i);
    // wierzchołki z rogów dosuwamy do zaokrąglenia
    const rx = Math.abs(x) - (X - R), rz = Math.abs(z) - (Z - R), rd = Math.hypot(rx, rz);
    if (rx > 0 && rz > 0 && rd > R) {
      x = Math.sign(x) * (X - R + (rx / rd) * R);
      z = Math.sign(z) * (Z - R + (rz / rd) * R);
    }
    pp.setXYZ(i, x, 0, z);
    barwa.copy(ciemny).lerp(jasny, 0.5 + 0.3 * Math.sin(x * 0.5 + z * 0.8) + los(-0.2, 0.2));
    barwy.push(barwa.r, barwa.g, barwa.b);
    uloz(i);
  }
  sciolka.setAttribute("color", kolory);
  dodaj(sciolka, mat(0xffffff, { vertexColors: true, roughness: 1 }), 0, 0, 0, scena).frustumCulled = false;

  // pierwsze NA_KOPCU płatków jedzie razem z kopcem, reszta leży i tylko się na nim unosi
  const PLATKI = 1500, NA_KOPCU = 340, platki = new T.InstancedMesh(new T.SphereGeometry(1, 8, 5), mat(0xffffff), PLATKI), o = new T.Object3D(), opis = [];
  const polozPlatek = (i) => {
    const f = opis[i], x = i < NA_KOPCU ? f.x * KOPIEC.r + KOPIEC.x : f.x, z = i < NA_KOPCU ? f.z * KOPIEC.r + KOPIEC.z : f.z;
    o.position.set(x, wys(x, z) + 0.15, z);
    o.rotation.set(f.rx, f.ry, f.rz);
    o.scale.set(f.sx, 0.28, f.sz);
    o.updateMatrix();
    platki.setMatrixAt(i, o.matrix);
  };
  for (let i = 0; i < PLATKI; i++) {
    let x, z;
    if (i < NA_KOPCU) {
      const a = los(0, 6.28), r = Math.sqrt(Math.random()) * 0.9; // w promieniach kopca
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
    } else do {
      x = los(-POL + 1, POL - 1);
      z = los(-GLEB + 1, GLEB - 1);
    } while (Math.hypot(x - KUWETA.x, z - KUWETA.z) < KUWETA.r + 1 || (Math.abs(x) > POL - 10 && Math.abs(z) > GLEB - 10));
    opis.push({ x, z, rx: los(-0.45, 0.45), ry: los(0, 6), rz: los(-0.45, 0.45), sx: los(1, 2), sz: los(0.5, 0.9) });
    polozPlatek(i);
    platki.setColorAt(i, new T.Color([0xfff2cf, 0xffd391, 0xffc97f, 0xf3bd78][i % 4]));
  }
  platki.receiveShadow = true;
  platki.frustumCulled = false;
  scena.add(platki);
  // przesuwa kopiec; przelicza tylko trociny w starym i nowym miejscu
  function przesunKopiec(x, z, h = KOPIEC.h, pr = KOPIEC.r) {
    const s = { ...KOPIEC }, r = Math.max(KOPIEC.r, pr) + 2;
    Object.assign(KOPIEC, { x, z, h, r: pr });
    const x0 = Math.min(s.x, x) - r, x1 = Math.max(s.x, x) + r, z0 = Math.min(s.z, z) - r, z1 = Math.max(s.z, z) + r;
    const dx = (X * 2) / KOL, dz = (Z * 2) / RZ, k = KOL + 1;
    const c0 = Math.max(0, Math.floor((x0 + X) / dx)), c1 = Math.min(KOL, Math.ceil((x1 + X) / dx));
    const w0 = Math.max(0, Math.floor((z0 + Z) / dz)), w1 = Math.min(RZ, Math.ceil((z1 + Z) / dz));
    for (let w = w0; w <= w1; w++) for (let c = c0; c <= c1; c++) uloz(w * k + c);
    for (const a of [pp, pn, kolory]) {
      a.addUpdateRange(w0 * k * 3, (w1 - w0 + 1) * k * 3);
      a.needsUpdate = true;
    }
    for (let i = 0; i < PLATKI; i++) {
      const f = opis[i];
      if (i < NA_KOPCU || (f.x > x0 && f.x < x1 && f.z > z0 && f.z < z1)) polozPlatek(i);
    }
    platki.instanceMatrix.needsUpdate = true;
  }

  // ── Domek: jeden z DOMKI, można go podmienić w trakcie gry ──
  const dom = new T.Group(), zaslonaDomku = { srodek: new T.Vector3(-68, 15, -34), r: 19, grupa: dom };
  dom.position.set(-68, 0, -34);
  dom.rotation.y = 0.35;
  scena.add(dom);
  const postawDomek = (co) => {
    dom.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    dom.clear();
    dom.add((DOMKI[co] ?? DOMKI.drewniany).zbuduj());
    // nowe materiały do przezroczystości, gdy domek zasłania chomika
    zaslonaDomku.widac = 1;
    zaslonaDomku.materialy = new Set();
    dom.traverse((o) => o.isMesh && zaslonaDomku.materialy.add(o.material));
  };
  postawDomek(new URLSearchParams(location.search).get("domek")); // podgląd: ?domek=jablko

  // ── Kołowrotek ──
  const kolo = new T.Group();
  const stojak = new T.Group(); // koło razem z nóżkami
  scena.add(stojak);
  kolo.position.set(62, 16.5, -41);
  stojak.add(kolo);
  for (const z of [-4.5, 4.5]) dodaj(new T.TorusGeometry(13.5, 1.5, 14, 48), 0xffd05e, 0, 0, z, kolo);
  for (let i = 0; i < 20; i++) {
    const a = (i / 10) * Math.PI;
    dodaj(new T.CapsuleGeometry(0.8, 8, 4, 10), pastele[i % 5], Math.cos(a) * 13.5, Math.sin(a) * 13.5, 0, kolo).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 3; i++) dodaj(new T.CapsuleGeometry(0.8, 26, 4, 10), 0xffa9bd, 0, 0, -4.5, kolo).rotation.z = (i * Math.PI) / 3;
  dodaj(kula(3), 0xff7f8e, 0, 0, -4, kolo);
  for (const s of [-1, 1]) dodaj(new T.CapsuleGeometry(1.3, 18, 6, 12), 0x93d1ff, 62 + s * 5, 8, -48, stojak).rotation.z = s * 0.55;

  // ── Miska ──
  const mx = -20, mz = 43;
  const misa = [[5, 0], [8.4, 0.4], [9.2, 2.6], [8.8, 4.6], [7.6, 4.6], [7, 3]].map(([x, y]) => new T.Vector2(x, y));
  dodaj(new T.LatheGeometry(misa, 48), mat(0x7cc4ff, { side: T.DoubleSide, roughness: 0.4 }), mx, 0, mz);
  const karma = [];
  for (let i = 0; i < 46; i++) {
    const r = Math.sqrt(i / 46) * 7, a = i * 2.4;
    const z = dodaj(new T.SphereGeometry(1, 12, 8), [0xffd97a, 0xc98a55, 0xffb765, 0x9bd68a][i % 4], mx + Math.cos(a) * r, 4.3 + (1 - r / 7) * 1.2, mz + Math.sin(a) * r);
    z.scale.set(1.35, 0.85, 0.95);
    z.rotation.y = a;
    karma.push(z);
  }
  // ile karmy leży w misce (0–1); znika od brzegów
  const miska = { x: mx, z: mz, ustawPoziom: (p) => karma.forEach((k, i) => (k.visible = i < Math.ceil(p * karma.length))) };

  // ── Poidełko: butelka na płotku, rurka z kulką skierowana do środka ──
  const poidlo = new T.Group();
  poidlo.position.set(POIDLO.x, 0, POIDLO.z);
  scena.add(poidlo);
  const metal = mat(0xd5dde8, { metalness: 0.35, roughness: 0.25 });
  const szklo = new T.MeshStandardMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.35, roughness: 0.08, depthWrite: false });
  const H = 17, r = 5.2;
  const woda = dodaj(new T.CylinderGeometry(r - 0.6, r - 0.6, H, 32).translate(0, H / 2, 0), mat(0x4fb8ff, { transparent: true, opacity: 0.85, roughness: 0.2 }), 0, 5, 0, poidlo, false);
  const butelka = dodaj(new T.CapsuleGeometry(r, H - 3, 12, 32), szklo, 0, 5 + H / 2 + 0.8, 0, poidlo, false);
  butelka.renderOrder = 2;
  const polysk = dodaj(new T.CapsuleGeometry(0.5, 8, 4, 10), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), -2.6, 15, 4.3, poidlo, false);
  polysk.renderOrder = 3;
  dodaj(new T.CylinderGeometry(r + 0.5, r + 0.3, 4, 32), 0xff7f8e, 0, 4, 0, poidlo);
  dodaj(new T.TorusGeometry(r + 0.3, 0.7, 10, 40), 0xffd05e, 0, 13, 0, poidlo).rotation.x = Math.PI / 2;
  const rurka = new T.CatmullRomCurve3([[0, 3, 0], [-0.4, 0.8, 0], [-3, -0.6, 0], [-8, -2, 0]].map((p) => new T.Vector3(...p)));
  dodaj(new T.TubeGeometry(rurka, 24, 1, 12), metal, 0, 0, 0, poidlo);
  const kulka = dodaj(kula(0.95), mat(0xffffff, { metalness: 0.5, roughness: 0.15 }), -8.2, -2.1, 0, poidlo);
  const bable = Array.from({ length: 5 }, (_, i) => {
    const b = dodaj(kula(0.55 + (i % 3) * 0.2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), 0, 0, 0, poidlo, false);
    b.visible = false;
    b.renderOrder = 1;
    return b;
  });
  let poziom = 0.9;
  const poidelko = {
    grupa: poidlo,
    wylot: -8.6, // x końca rurki względem butelki
    ustawWysokosc: (y) => (poidlo.position.y = y + 2.1),
    ustawPoziom: (p) => (poziom = 0.12 + 0.78 * p), // 0–1
    ruch(dt, t, pije) {
      woda.scale.y += (poziom - woda.scale.y) * Math.min(1, dt * 4);
      kulka.position.x = -8.2 + (pije ? Math.sin(t * 12) * 0.25 : 0);
      bable.forEach((b, i) => {
        const f = (t * 0.7 + i / 5) % 1;
        b.visible = pije;
        b.position.set(Math.sin(i * 2.4) * 2.4, 6 + f * (H * woda.scale.y - 2), 3.6 + Math.cos(i * 2.4) * 0.6);
      });
    },
  };
  // duże przedmioty, które mogą zasłonić chomika: środek, promień, grupa
  const zaslony = [
    zaslonaDomku,
    { srodek: new T.Vector3(62, 16, -41), r: 16, grupa: stojak },
  ];
  // ── Kuweta z drobnym piaskiem: na siusiu i kupki ──
  const PIASEK = 0xf5ead6;
  const kuweta = new T.Group();
  kuweta.position.set(KUWETA.x, 0, KUWETA.z);
  scena.add(kuweta);
  const plasko = (geo, m, y, rodzic) => {
    const o = dodaj(geo, m, 0, y, 0, rodzic, false);
    o.rotation.x = -Math.PI / 2;
    return o;
  };
  const ksztaltK = prostokat(14, 11.5, 5);
  plasko(new T.ExtrudeGeometry(ksztaltK, { depth: 1.9, bevelEnabled: false, curveSegments: 12 }), 0xb79bf0, 0, kuweta);
  plasko(new T.ShapeGeometry(prostokat(13.5, 11, 4.6), 12), PIASEK, 2.1, kuweta);
  const rant = new T.CatmullRomCurve3(ksztaltK.getSpacedPoints(80).slice(0, -1).map((p) => new T.Vector3(p.x, 0, p.y)), true);
  dodaj(new T.TubeGeometry(rant, 120, 1.2, 10, true), 0xcdb4f6, 0, 2.6, 0, kuweta);
  const ziarenka = (rodzic, ile, y, gdzie) => {
    const m = new T.InstancedMesh(new T.SphereGeometry(0.28, 6, 4), mat(0xffffff), ile), o = new T.Object3D();
    for (let i = 0; i < ile; i++) {
      o.position.set(...gdzie(y));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new T.Color([0xe6d5b4, 0xfffaf0, 0xdcc7a2][i % 3]));
    }
    rodzic.add(m);
  };
  ziarenka(kuweta, 130, 2.1, (y) => [los(-11.5, 11.5), y, los(-9, 9)]);
  const plama = plasko(new T.CircleGeometry(3.4, 28), new T.MeshStandardMaterial({ color: 0xe5c878, roughness: 1, transparent: true, opacity: 0 }), 2.16, kuweta);
  const kupki = Array.from({ length: 9 }, (_, i) => {
    const k = dodaj(kula(1), 0x7a4b34, Math.cos(i * 2.4) * (4 + (i % 3) * 2.2), 2.5, Math.sin(i * 2.4) * (3 + (i % 3) * 1.8), kuweta);
    k.scale.set(0.95, 0.55, 0.6);
    k.rotation.y = i * 1.7;
    k.visible = false;
    return k;
  });
  let ileKupek = 0;
  const toaleta = {
    get brudna() { return ileKupek > 0; },
    get ile() { return ileKupek; },
    ustaw(ile) {
      ileKupek = Math.min(ile, kupki.length);
      kupki.forEach((k, i) => (k.visible = i < ileKupek));
    },
    zalatw(ile) { // ile nowych kupek; siusiu zawsze
      this.ustaw(ileKupek + ile);
      plama.material.opacity = Math.min(0.9, plama.material.opacity + 0.45);
    },
    posprzataj() {
      this.ustaw(0);
      plama.material.opacity = 0;
    },
  };

  // ── Słoik po przyprawach z piaskiem do kąpieli ──
  const sloik = new T.Group();
  sloik.position.set(SLOIK.x, SLOIK.y, SLOIK.z);
  sloik.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), OS);
  scena.add(sloik);
  // szkło: prawie niewidoczne na wprost, wyraźne na krawędziach
  const szkloS = new T.MeshStandardMaterial({ color: 0xd6f1fa, transparent: true, roughness: 0.05, depthWrite: false, side: T.DoubleSide });
  szkloS.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `
      float brzegSzkla = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
      diffuseColor.a = mix(0.10, 0.92, brzegSzkla);
      outgoingLight = mix(outgoingLight, vec3(0.80, 0.94, 0.98), brzegSzkla * 0.6);
      #include <opaque_fragment>`);
  };
  dodaj(new T.LatheGeometry([new T.Vector2(0, -11), ...SCIANA], 64), szkloS, 0, 0, 0, sloik, false).renderOrder = 2;
  for (const [r, u, g] of [[11.7, 19.6, 1.5], [11.2, 14.8, 0.8]]) { // gruby brzeg i zwężenie szyjki
    const t = dodaj(new T.TorusGeometry(r, g, 14, 64), szkloS, 0, u, 0, sloik, false);
    t.rotation.x = Math.PI / 2;
    t.renderOrder = 3;
  }
  // piasek: od środka poziomej tafli aż do ścianek słoika
  const srodekP = new T.Vector3(SLOIK.x, SLOIK.podloga, SLOIK.z), kierP = new T.Vector3(), pktP = [], ind = [], NK = 48, NP = 9;
  for (let j = 0; j <= NP; j++) for (let i = 0; i < NK; i++) {
    const a = (i / NK) * Math.PI * 2, b = (j / NP) * (Math.PI / 2);
    kierP.set(Math.cos(a) * Math.cos(b), -Math.sin(b), Math.sin(a) * Math.cos(b));
    const d = SLOIK.doSciany(srodekP, kierP);
    pktP.push(kierP.x * d, kierP.y * d, kierP.z * d);
    if (j < NP) { const q = j * NK + i, n = j * NK + ((i + 1) % NK); ind.push(q, n, q + NK, n, n + NK, q + NK); }
  }
  const dol = new T.BufferGeometry();
  dol.setAttribute("position", new T.Float32BufferAttribute(pktP, 3));
  dol.setIndex(ind);
  dol.computeVertexNormals();
  dodaj(dol, mat(0xf3e4ca, { side: T.DoubleSide, roughness: 1, emissive: 0xf3e4ca, emissiveIntensity: 0.25 }), srodekP.x, srodekP.y, srodekP.z, scena, false);
  const tafla = new T.Shape(Array.from({ length: NK }, (_, i) => new T.Vector2(pktP[i * 3], -pktP[i * 3 + 2])));
  const wierzch = dodaj(new T.ShapeGeometry(tafla), mat(PIASEK, { roughness: 1 }), srodekP.x, srodekP.y, srodekP.z, scena, false);
  wierzch.rotation.x = -Math.PI / 2;
  const ziarnaS = new T.Group();
  ziarnaS.position.copy(srodekP);
  scena.add(ziarnaS);
  ziarenka(ziarnaS, 150, 0, (y) => {
    const i = Math.floor(Math.random() * NK) * 3, q = Math.sqrt(Math.random()) * 0.97;
    return [pktP[i] * q, y, pktP[i + 2] * q];
  });

  return { kolo, poidelko, miska, zaslony, toaleta, kratka, przesunKopiec, postawDomek };
}

// Drzewa, krzaki, pagórki i chmurki dookoła klatki.
// Kamera krąży w promieniu do ok. 305, dlatego wysokie rzeczy stoją dalej niż 340.
function przyroda(scena) {
  let ziarno = 7; // stały układ, taki sam przy każdym uruchomieniu
  const los = (a, b) => {
    ziarno = (ziarno * 16807) % 2147483647;
    return a + (ziarno / 2147483647) * (b - a);
  };
  const czesci = { kula: [], stozek: [], pien: [], chmura: [] };
  const M = 1.65; // odsunięcie i powiększenie całej okolicy razem z klatką
  const dodaj = (co, k, x, y, z, sx, sy = sx, sz = sx) => czesci[co].push([k, x * M, (y + 5) * M - 5, z * M, sx * M, sy * M, sz * M]);
  const ZIELEN = [0x5fb55a, 0x74c465, 0x4fa65a, 0x8bcf6b], IGLY = [0x3f9468, 0x4aa172, 0x358560];
  const zKolei = (t) => t[Math.floor(los(0, t.length))];

  const krzak = (x, z, s, jagody) => {
    const k = zKolei(ZIELEN);
    dodaj("kula", k, x, -5 + s * 0.45, z, s, s * 0.85, s);
    for (let i = 0, a = los(0, 6); i < 4; i++, a += 1.57) dodaj("kula", k, x + Math.cos(a) * s * 0.8, -5 + s * 0.25, z + Math.sin(a) * s * 0.8, s * los(0.6, 0.75));
    if (jagody) for (let i = 0; i < 9; i++) {
      const a = i * 2.4, w = 0.25 + (i % 3) * 0.25;
      dodaj("kula", 0xff6f7d, x + Math.cos(a) * s * Math.cos(w), -5 + s * 0.45 + Math.sin(w) * s * 0.85, z + Math.sin(a) * s * Math.cos(w), s * 0.11);
    }
  };
  const lisciaste = (x, z, s) => {
    const k = zKolei(ZIELEN);
    dodaj("pien", 0x9a6b4a, x, -5 + s * 7, z, s * 2.2, s * 14, s * 2.2);
    dodaj("kula", k, x, s * 21, z, s * 11);
    for (let i = 0, a = los(0, 6); i < 5; i++, a += 1.257) dodaj("kula", k, x + Math.cos(a) * s * 7.5, s * los(14, 19), z + Math.sin(a) * s * 7.5, s * los(6.5, 8.5));
  };
  const iglaste = (x, z, s) => {
    const k = zKolei(IGLY);
    dodaj("pien", 0x8a5d42, x, -5 + s * 4, z, s * 1.8, s * 8, s * 1.8);
    for (let i = 0; i < 3; i++) dodaj("stozek", k, x, s * (8 + i * 8.5), z, s * (11 - i * 2.7), s * (15 - i * 1.5), s * (11 - i * 2.7));
  };

  // pas drzew, a pod nimi krzaki
  const ILE = 46;
  for (let i = 0; i < ILE; i++) {
    const a = ((i + los(-0.3, 0.3)) / ILE) * Math.PI * 2, r = i % 2 ? los(222, 245) : los(262, 300);
    const x = Math.cos(a) * r, z = Math.sin(a) * r, s = los(1, 1.45);
    (los(0, 1) < 0.62 ? lisciaste : iglaste)(x, z, s);
    if (i % 2) krzak(x * 0.96 + los(-8, 8), z * 0.96 + los(-8, 8), los(6, 9), i % 4 === 1);
  }
  // niskie krzaczki tuż przy klatce, żeby nie zasłaniały zbliżenia
  for (const [x, z, s, j] of [[-88, -46, 7, 1], [-70, -60, 6, 0], [-28, -62, 6, 1], [24, -60, 7, 0], [74, -56, 7, 1], [94, -20, 6, 0], [96, 22, 7, 1], [-98, 18, 7, 0], [-84, 50, 6, 1], [80, 52, 6, 0]]) krzak(x, z, s, j);

  // pagórki za drzewami i chmurki
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + los(-0.1, 0.1), r = los(420, 480);
    dodaj("kula", [0x93d67c, 0xb4e79a, 0x9bdb84][i % 3], Math.cos(a) * r, -8, Math.sin(a) * r, 135, los(38, 62), 105);
    if (i % 2) continue;
    const s = los(2, 3), x = Math.cos(a + 0.3) * 430, z = Math.sin(a + 0.3) * 430, y = los(105, 140);
    for (const [d, dy, q] of [[-9, 0, 6], [0, 3, 9], [9, 0, 7]]) dodaj("chmura", 0xffffff, x - Math.sin(a + 0.3) * d * s, y + dy * s, z + Math.cos(a + 0.3) * d * s, q * s);
  }

  const kula = new T.SphereGeometry(1, 20, 14);
  const bryly = {
    kula: [kula, mat(0xffffff)],
    stozek: [new T.LatheGeometry([[0, -0.5], [0.8, -0.5], [1, -0.42], [0.95, -0.32], [0.12, 0.45], [0, 0.5]].map(([x, y]) => new T.Vector2(x, y)), 20), mat(0xffffff)],
    pien: [new T.CylinderGeometry(0.8, 1.15, 1, 12), mat(0xffffff)],
    chmura: [kula, new T.MeshBasicMaterial({ color: 0xffffff, fog: false })],
  };
  // każdy rodzaj bryły rysowany jednym poleceniem, żeby telefon miał lekko
  const o = new T.Object3D(), kolor = new T.Color();
  for (const co in czesci) {
    const m = new T.InstancedMesh(...bryly[co], czesci[co].length);
    czesci[co].forEach(([k, x, y, z, sx, sy, sz], i) => {
      o.position.set(x, y, z);
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, kolor.set(k));
    });
    m.frustumCulled = false;
    scena.add(m);
  }
}
