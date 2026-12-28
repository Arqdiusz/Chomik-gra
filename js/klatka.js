// Sceneria: łąka z drzewami i krzakami, kolorowa kuweta, domek-grzybek, kołowrotek, miska i poidełko.
import * as T from "../vendor/three.min.js";

export const POL = 60, GLEB = 32; // połowa szerokości i głębokości wybiegu
export const POIDLO = { x: POL - 1, z: 4 };
export const PRZESZKODY = [ // x, z, promień
  [-40, -17, 19], [30, -21, 16], [-30, 21, 10],
];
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

  // ── Tło: niebo, łąka, pagórki, chmurki. Widać je z każdej strony, bo kamera krąży wokół klatki ──
  const c = document.createElement("canvas");
  c.width = 4; c.height = 256;
  const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#8fd6ff"); gr.addColorStop(1, "#e4f8ff");
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  scena.background = new T.CanvasTexture(c);
  scena.background.colorSpace = T.SRGBColorSpace;
  scena.fog = new T.Fog(0xc9ecf5, 330, 900);
  dodaj(new T.CircleGeometry(850, 64), 0x9fd97f, 0, -5, 0, scena, false).rotation.x = -Math.PI / 2;
  przyroda(scena);

  const kwiatek = (x, z, k, s = 1, y = -5) => {
    const f = new T.Group();
    f.position.set(x, y, z);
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
  const obrys = new T.Shape();
  obrys.moveTo(-X + R, -Z); obrys.lineTo(X - R, -Z); obrys.absarc(X - R, -Z + R, R, -Math.PI / 2, 0);
  obrys.lineTo(X, Z - R); obrys.absarc(X - R, Z - R, R, 0, Math.PI / 2);
  obrys.lineTo(-X + R, Z); obrys.absarc(-X + R, Z - R, R, Math.PI / 2, Math.PI);
  obrys.lineTo(-X, -Z + R); obrys.absarc(-X + R, -Z + R, R, Math.PI, Math.PI * 1.5);
  const podloga = dodaj(new T.ExtrudeGeometry(obrys, { depth: 5, bevelEnabled: false, curveSegments: 20 }), 0xffe3ae, 0, 0, 0, scena, false);
  podloga.rotation.x = Math.PI / 2;
  const punkty = obrys.getSpacedPoints(160).slice(0, -1).map((p) => new T.Vector3(p.x, 0, p.y));
  const brzeg = new T.CatmullRomCurve3(punkty, true);
  dodaj(new T.TubeGeometry(brzeg, 200, 3, 14, true), 0x6fd3cf, 0, 0.6, 0);

  // płotek: miękkie słupki w pastelowych kolorach, z tyłu i po bokach
  const pastele = [0xffa9bd, 0xffd27f, 0xa5e3a0, 0x93d1ff, 0xcdb4f6];
  const slupki = punkty.filter((p) => p.z < 14), gora = [];
  // kolejność od lewego przodu, przez tył, do prawego przodu
  slupki.sort((a, b) => Math.atan2(a.x, -(a.z - 20)) - Math.atan2(b.x, -(b.z - 20)));
  slupki.forEach((p, i) => {
    gora.push(new T.Vector3(p.x, 21, p.z));
    if (i % 4 === 0) dodaj(new T.CapsuleGeometry(0.75, 21, 4, 12), pastele[(i / 4) % 5], p.x, 11, p.z);
  });
  const porecz = new T.CatmullRomCurve3(gora);
  dodaj(new T.TubeGeometry(porecz, 160, 1.3, 12), 0xffffff);
  for (const p of [gora[0], gora[gora.length - 1]]) dodaj(kula(2.4), 0xffa9bd, p.x, p.y, p.z);

  // trociny: miękkie płatki
  const platki = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), mat(0xffffff), 200), o = new T.Object3D();
  for (let i = 0; i < 200; i++) {
    o.position.set(los(-POL + 2, POL - 2), 0.1, los(-GLEB + 2, GLEB - 2));
    o.rotation.y = los(0, 3);
    o.scale.set(los(0.9, 1.6), 0.3, los(0.5, 0.8));
    o.updateMatrix();
    platki.setMatrixAt(i, o.matrix);
    platki.setColorAt(i, new T.Color([0xfff2cf, 0xffd391, 0xffc97f][i % 3]));
  }
  platki.receiveShadow = true;
  scena.add(platki);

  // ── Domek-grzybek ──
  const dom = new T.Group();
  dom.position.set(-40, 0, -17);
  scena.add(dom);
  const profil = [[0, 0], [13, 0], [13.5, 3], [12.2, 9], [11.4, 16], [0, 17]].map(([x, y]) => new T.Vector2(x, y));
  dodaj(new T.LatheGeometry(new T.SplineCurve(profil.slice(1, 5)).getPoints(20), 40), mat(0xfff6e6, { side: T.DoubleSide }), 0, 0, 0, dom);
  dodaj(new T.SphereGeometry(19, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), 0xff7f8e, 0, 14.5, 0, dom).scale.y = 0.78;
  const spod = dodaj(new T.SphereGeometry(19, 40, 12), 0xffe6e0, 0, 14.5, 0, dom);
  spod.scale.y = 0.1;
  for (const [a, b, r] of [[0.1, 0.75, 3.6], [0.9, 0.95, 2.7], [-0.75, 0.9, 3], [0.55, 0.3, 2.6], [-0.35, 0.28, 2.3], [2, 0.7, 3.4], [-2, 0.7, 3.4]]) {
    const n = new T.Vector3(Math.sin(a) * Math.sin(b * 1.4), Math.cos(b * 1.4), Math.cos(a) * Math.sin(b * 1.4));
    const k = dodaj(kula(r), 0xffffff, n.x * 18.6, 14.5 + n.y * 18.6 * 0.78, n.z * 18.6, dom);
    k.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
    k.scale.z = 0.25;
  }
  const luk = (w, h) => {
    const s = new T.Shape();
    s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, w, Math.PI, 0, true); s.lineTo(w, 0);
    return s;
  };
  const drzwi = new T.Group();
  drzwi.position.set(0, 0, 12.2);
  dom.add(drzwi);
  dodaj(new T.ExtrudeGeometry(luk(7.4, 5.4), { depth: 1.2, bevelSize: 0.5, bevelThickness: 0.5 }), 0xffc27a, 0, 0, 0, drzwi);
  dodaj(new T.ShapeGeometry(luk(5.8, 5)), new T.MeshBasicMaterial({ color: 0x8a5a4a }), 0, 0, 1.9, drzwi, false);
  dom.rotation.y = 0.35;

  // ── Kołowrotek ──
  const kolo = new T.Group();
  const stojak = new T.Group(); // koło razem z nóżkami
  scena.add(stojak);
  kolo.position.set(30, 16.5, -21);
  stojak.add(kolo);
  for (const z of [-4.5, 4.5]) dodaj(new T.TorusGeometry(13.5, 1.5, 14, 48), 0xffd05e, 0, 0, z, kolo);
  for (let i = 0; i < 20; i++) {
    const a = (i / 10) * Math.PI;
    dodaj(new T.CapsuleGeometry(0.8, 8, 4, 10), pastele[i % 5], Math.cos(a) * 13.5, Math.sin(a) * 13.5, 0, kolo).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 3; i++) dodaj(new T.CapsuleGeometry(0.8, 26, 4, 10), 0xffa9bd, 0, 0, -4.5, kolo).rotation.z = (i * Math.PI) / 3;
  dodaj(kula(3), 0xff7f8e, 0, 0, -4, kolo);
  for (const s of [-1, 1]) dodaj(new T.CapsuleGeometry(1.3, 18, 6, 12), 0x93d1ff, 30 + s * 5, 8, -28, stojak).rotation.z = s * 0.55;

  // ── Miska ──
  const mx = -30, mz = 21;
  const misa = [[5, 0], [8.4, 0.4], [9.2, 2.6], [8.8, 4.6], [7.6, 4.6], [7, 3]].map(([x, y]) => new T.Vector2(x, y));
  dodaj(new T.LatheGeometry(misa, 48), mat(0x7cc4ff, { side: T.DoubleSide, roughness: 0.4 }), mx, 0, mz);
  for (let i = 0; i < 46; i++) {
    const r = Math.sqrt(i / 46) * 7, a = i * 2.4;
    const z = dodaj(new T.SphereGeometry(1, 12, 8), [0xffd97a, 0xc98a55, 0xffb765, 0x9bd68a][i % 4], mx + Math.cos(a) * r, 4.3 + (1 - r / 7) * 1.2, mz + Math.sin(a) * r);
    z.scale.set(1.35, 0.85, 0.95);
    z.rotation.y = a;
  }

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
    dolej: () => (poziom = 0.9),
    ruch(dt, t, pije) {
      if (pije) poziom = Math.max(0.2, poziom - dt * 0.02);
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
    { srodek: new T.Vector3(-40, 13, -17), r: 19, grupa: dom },
    { srodek: new T.Vector3(30, 16, -21), r: 16, grupa: stojak },
  ];
  return { kolo, poidelko, zaslony };
}

// Drzewa, krzaki, pagórki i chmurki dookoła klatki.
// Kamera krąży w promieniu do ok. 190, dlatego wysokie rzeczy stoją dalej niż 215.
function przyroda(scena) {
  let ziarno = 7; // stały układ, taki sam przy każdym uruchomieniu
  const los = (a, b) => {
    ziarno = (ziarno * 16807) % 2147483647;
    return a + (ziarno / 2147483647) * (b - a);
  };
  const czesci = { kula: [], stozek: [], pien: [], chmura: [] };
  const dodaj = (co, k, x, y, z, sx, sy = sx, sz = sx) => czesci[co].push([k, x, y, z, sx, sy, sz]);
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
