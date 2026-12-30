// Sceneria: łąka z drzewami i krzakami, kolorowa kuweta, trociny z kopcem,
// domek (domki.js) i poidełko. Resztę ustawia dodatki.js.
import { KOPCE, PROFILE, przebierz } from "./kopce.js?v=87";
import * as T from "../vendor/three.min.js";
import { DOMKI } from "./domki.js?v=87";
import { zbudujDodatki, KUWETA, MISKA } from "./dodatki.js?v=87";
import { wiele } from "./dodatki/pomoc.js?v=87";
import { TROCINY } from "./dodatki/trociny.js?v=87";

export const POL = 96, GLEB = 56; // połowa szerokości i głębokości wybiegu
export const POIDLO = { x: POL - 1, z: 4 };
export const PRZESZKODY = [ // x, z, promień
  [-68, -34, 19], [62, -41, 16], [-6, 43, 10], [-74, 34, 15], [60, 28, 17],
];
export const KOPIEC = { x: -4, z: -26, r: 20, h: 13, rodzaj: "trociny" }; // górka trocin; wędruje, gdy zwierzątko jest w środku, i rośnie razem z nim
export { KUWETA, WANIENKA, KOLO, DOMEK } from "./dodatki.js?v=87";
export const BARWY_TROCIN = { ...TROCINY.naturalne[1] }; // kolory aktualnie wsypanych trocin
// wysokość trocin w danym miejscu
export function wys(x, z) {
  const d = Math.hypot(x - KOPIEC.x, (z - KOPIEC.z) * 1.15) / KOPIEC.r;
  const fale = 0.5 + 0.35 * Math.sin(x * 0.21 + z * 0.13) + 0.35 * Math.sin(z * 0.3 - x * 0.09);
  return fale + (d < 1 ? KOPIEC.h * PROFILE[KOPIEC.rodzaj](d) : 0);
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

  // ── Las: podstawowe tło. Widać je z każdej strony, bo kamera krąży wokół klatki ──
  const las = (tlo) => {
    const c = document.createElement("canvas");
    c.width = 4; c.height = 256;
    const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#8fd6ff"); gr.addColorStop(1, "#e4f8ff");
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    tlo.userData.niebo = new T.CanvasTexture(c);
    tlo.userData.niebo.colorSpace = T.SRGBColorSpace;
    tlo.userData.mgla = new T.Fog(0xc9ecf5, 560, 1550);
    dodaj(new T.CircleGeometry(1500, 64), 0x8fd06c, 0, -5, 0, tlo, false).rotation.x = -Math.PI / 2;
    przyroda(tlo);

    // kwiatki: wszystkie łodygi jednym poleceniem i wszystkie płatki jednym
    const lodygi = [], platkiKw = [];
    const kwiatek = (x, z, k, s) => {
      const kat = Math.atan2(x, z), c = Math.cos(kat), d = Math.sin(kat);
      const pkt = (a, y, b) => [x * 1.65 + (a * c + b * d) * s, y * s - 5, z * 1.65 + (b * c - a * d) * s];
      lodygi.push([0x5fb760, pkt(0, 3, 0), [0.4 * s, 6 * s, 0.4 * s]]);
      for (let i = 0; i < 6; i++) platkiKw.push([k, pkt(Math.cos((i * Math.PI) / 3) * 2, 6.5 + Math.sin((i * Math.PI) / 3) * 2, 0), [1.5 * s, 1.5 * s, 0.75 * s], [0, kat, 0]]);
      for (const przod of [0.6, -0.6]) platkiKw.push([0xffd84d, pkt(0, 6.5, przod), 1.3 * s]);
    };
    [[-82, -30, 0xff9ec0], [-90, 6, 0xffffff], [-78, 34, 0xc9aef5], [82, -34, 0xffffff], [92, 0, 0xff9ec0], [80, 32, 0xffb37a], [-52, -58, 0xffffff], [-8, -60, 0xff9ec0], [52, -58, 0xc9aef5], [-46, 58, 0xffb37a], [12, 62, 0xffffff], [58, 56, 0xff9ec0]]
      .forEach(([x, z, k]) => kwiatek(x, z, k, los(1.1, 1.6)));
    wiele(tlo, new T.CylinderGeometry(1, 1, 1, 8), lodygi);
    wiele(tlo, new T.SphereGeometry(1, 16, 12), platkiKw);
  };

  // ── Kuweta z zaokrąglonymi rogami ──
  const R = 16, X = POL + 4, Z = GLEB + 4;
  const obrys = prostokat(X, Z, R);
  const podloga = dodaj(new T.ExtrudeGeometry(obrys, { depth: 5, bevelEnabled: false, curveSegments: 20 }), 0xffe3ae, 0, 0, 0, scena, false);
  podloga.rotation.x = Math.PI / 2;
  podloga.position.y = -0.6; // nie prześwituje w dołkach trocin
  const punkty = obrys.getSpacedPoints(256).slice(0, -1).map((p) => new T.Vector3(p.x, 0, p.y));
  const brzeg = new T.CatmullRomCurve3(punkty, true);
  dodaj(new T.TubeGeometry(brzeg, 200, 3, 14, true), 0x6fd3cf, 0, 0.6, 0);

  // miękki cień całej klatki na trawie
  const pc = document.createElement("canvas");
  pc.width = 256; pc.height = 160;
  const pg = pc.getContext("2d");
  pg.shadowColor = "#1d3a24"; pg.shadowBlur = 26; pg.shadowOffsetX = 400;
  pg.beginPath(); pg.roundRect(34 - 400, 34, 188, 92, 18); pg.fill();
  const cienKlatki = dodaj(new T.PlaneGeometry(X * 2 * (256 / 188), Z * 2 * (160 / 92)).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(pc), transparent: true, opacity: 0.55, depthWrite: false }), 3, -4.9, 3, scena, false);
  cienKlatki.receiveShadow = false;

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
    const srodek = pkt[Math.floor(pkt.length / 2)];
    kraty.push({ grupa, m, x: srodek.x, z: srodek.z, widac: 1 });
  }
  // Znika cała połowa kratki bliższa kamerze. Przy obracaniu wygaszenie płynnie przechodzi na kolejne ściany.
  const kratka = {
    kraty,
    ruch(dt, kamera) {
      for (const k of kraty) {
        // gdzie leży kawałek w stronę kamery: -1 najdalej, 0 w połowie klatki, 1 najbliżej
        const d = Math.hypot(kamera.x, kamera.z) || 1, cx = kamera.x / d, cz = kamera.z / d;
        const blizej = (k.x * cx + k.z * cz) / (Math.abs(cx) * X + Math.abs(cz) * Z);
        const ku = 1 - T.MathUtils.smoothstep(blizej, -0.1, 0.22);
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
  const jasny = new T.Color(), ciemny = new T.Color(), barwa = new T.Color(), nor = new T.Vector3();
  const cien = new Float32Array(pp.count).fill(1); // przyciemnienie przy rzeczach i brzegu
  const kolory = new T.BufferAttribute(new Float32Array(pp.count * 3), 3), DOL = new T.Color(), GORA = new T.Color(), SPOD = new T.Color(), szum = [];
  const barwyKopca = () => {
    const { dol, gora } = KOPCE[KOPIEC.rodzaj];
    if (dol) return void (DOL.set(dol), GORA.set(gora));
    DOL.set(BARWY_TROCIN.ciemny).multiplyScalar(0.72);
    GORA.set(BARWY_TROCIN.jasny).lerp(barwa.set(0xffffff), 0.4);
  };
  barwyKopca();
  jasny.set(BARWY_TROCIN.jasny);
  ciemny.set(BARWY_TROCIN.ciemny);
  const uloz = (i) => { // wysokość, nachylenie i kolor jednego wierzchołka
    const x = pp.getX(i), z = pp.getZ(i), y = wys(x, z);
    pp.setY(i, y);
    nor.set(y - wys(x + 0.5, z), 0.5, y - wys(x, z + 0.5)).normalize();
    pn.setXYZ(i, nor.x, nor.y, nor.z);
    // kopiec jest ciemniejszy u podnóża i jaśniejszy na czubku, żeby było go widać z daleka
    const d = Math.hypot(x - KOPIEC.x, (z - KOPIEC.z) * 1.15) / KOPIEC.r;
    barwa.fromArray(barwy, i * 3);
    if (KOPCE[KOPIEC.rodzaj].dol) barwa.lerp(SPOD.copy(DOL).lerp(GORA, Math.max(0, 1 - d)), 1 - T.MathUtils.smoothstep(d, 0.9, 1));
    else if (d < 1.1) barwa.lerp(DOL, 0.55 * Math.max(0, 1 - Math.abs(d - 0.82) / 0.28)).lerp(GORA, 0.8 * Math.max(0, 1 - d / 0.6));
    barwa.multiplyScalar(cien[i]).toArray(kolory.array, i * 3);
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
    szum.push(0.5 + 0.3 * Math.sin(x * 0.5 + z * 0.8) + los(-0.2, 0.2));
    barwa.copy(ciemny).lerp(jasny, szum[i]);
    barwy.push(barwa.r, barwa.g, barwa.b);
    uloz(i);
  }
  sciolka.setAttribute("color", kolory);
  const podsciolka = dodaj(sciolka, mat(0xffffff, { vertexColors: true, roughness: 1 }), 0, 0, 0, scena);
  podsciolka.frustumCulled = false;

  // pierwsze NA_KOPCU płatków jedzie razem z kopcem, reszta leży i tylko się na nim unosi
  const PLATKI = 1500, NA_KOPCU = 340, platki = new T.InstancedMesh(new T.SphereGeometry(1, 7, 4), mat(0xffffff), PLATKI), o = new T.Object3D(), opis = [];
  const polozPlatek = (i) => {
    const f = opis[i], x = i < NA_KOPCU ? f.x * KOPIEC.r + KOPIEC.x : f.x, z = i < NA_KOPCU ? f.z * KOPIEC.r + KOPIEC.z : f.z;
    o.position.set(x, wys(x, z) + 0.15, z);
    o.rotation.set(f.rx, f.ry, f.rz);
    o.scale.set(f.sx, 0.28, f.sz);
    if (KOPIEC.rodzaj !== "trociny" && (i < NA_KOPCU || Math.hypot(x - KOPIEC.x, (z - KOPIEC.z) * 1.15) < KOPIEC.r * 0.97)) o.scale.setScalar(0); // gniazdko i liście mają własne przebranie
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
  }
  platki.receiveShadow = true;
  platki.frustumCulled = false;
  scena.add(platki);
  // wsypuje trociny w innym kolorze
  function kolorTrocin(barwy1) {
    Object.assign(BARWY_TROCIN, barwy1);
    barwyKopca();
    jasny.set(BARWY_TROCIN.jasny);
    ciemny.set(BARWY_TROCIN.ciemny);
    szum.forEach((s, i) => {
      barwa.copy(ciemny).lerp(jasny, s).toArray(barwy, i * 3);
      uloz(i);
    });
    kolory.clearUpdateRanges();
    kolory.needsUpdate = true;
    const { platki: k } = BARWY_TROCIN;
    for (let i = 0; i < PLATKI; i++) platki.setColorAt(i, barwa.set(k[(i * 7 + (i >> 3)) % k.length]));
    platki.instanceColor.needsUpdate = true;
  }
  // Miękki cień w trocinach wokół rzeczy i przy brzegu klatki, żeby nic nie wyglądało na położone „na” podłodze.
  // Wołać po każdej podmianie wyposażenia.
  function cienPrzyRzeczach() {
    const { smoothstep } = T.MathUtils;
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i), z = pp.getZ(i);
      let c = 1 - 0.24 * (1 - smoothstep(Math.min(X - 3 - Math.abs(x), Z - 3 - Math.abs(z)), 0, 11));
      for (const [a, b, r, zabawka] of PRZESZKODY) if (!zabawka) c *= 1 - 0.34 * (1 - smoothstep(Math.hypot(x - a, z - b), r * 0.72, r * 0.95 + 5));
      cien[i] = c;
      uloz(i);
    }
    kolory.clearUpdateRanges();
    kolory.needsUpdate = true;
  }
  let przebranie = null;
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
    przebranie?.ulozNa(KOPIEC, wys);
  }
  // Górka zależy od zwierzątka: trociny chomika, gniazdko myszki, liście jeża (KOPCE w kopce.js)
  function ustawKopiec(rodzaj = "trociny") {
    if (rodzaj === KOPIEC.rodzaj) return;
    przebranie?.usun();
    KOPIEC.rodzaj = rodzaj;
    przebranie = rodzaj === "trociny" ? null : przebierz(rodzaj, scena);
    KOPIEC.sypnij = przebranie?.sypnij;
    KOPIEC.ruch = przebranie && ((dt) => przebranie.ruch(dt, wys));
    barwyKopca();
    przesunKopiec(KOPIEC.x, KOPIEC.z);
  }

  // ── Domek: jeden z DOMKI, można go podmienić w trakcie gry ──
  const dom = new T.Group();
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
  };

  // ── Poidełko: butelka na płotku, rurka z kulką skierowana do środka ──
  const poidlo = new T.Group();
  poidlo.position.set(POIDLO.x, 0, POIDLO.z);
  scena.add(poidlo);
  const metal = mat(0xd5dde8, { metalness: 0.35, roughness: 0.25 });
  const szklo = new T.MeshStandardMaterial({ color: 0xa9dcff, transparent: true, opacity: 0.42, roughness: 0.08, depthWrite: false });
  const H = 17, r = 5.2;
  const woda = dodaj(new T.CylinderGeometry(r - 0.6, r - 0.6, H, 32).translate(0, H / 2, 0), mat(0x4fb8ff, { transparent: true, opacity: 0.85, roughness: 0.2 }), 0, 5, 0, poidlo, false);
  const butelka = dodaj(new T.CapsuleGeometry(r, H - 3, 12, 32), szklo, 0, 5 + H / 2 + 0.8, 0, poidlo, false);
  butelka.renderOrder = 2;
  // korek i podziałka: butelkę widać także wtedy, gdy jest pusta
  dodaj(new T.CapsuleGeometry(1.5, 1.4, 6, 20), 0xff7f8e, 0, 5 + H + 4.6, 0, poidlo);
  dodaj(new T.CylinderGeometry(3.6, 4.4, 1.6, 32), 0xffd05e, 0, 5 + H + 2.6, 0, poidlo);
  for (let i = 0; i < 3; i++) dodaj(new T.TorusGeometry(r + 0.12, 0.16, 6, 20, 0.9), 0xffffff, 0, 9 + i * 4.5, 0, poidlo, false).rotation.set(Math.PI / 2, 0, -Math.PI / 2 - 0.45 + Math.PI);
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
  // duże przedmioty, które robią się przezroczyste, gdy zasłaniają chomika: środek, promień, grupa.
  // Domku tu nie ma: autor chce, żeby zawsze był pełny.
  const zaslony = [];
  const dodatki = zbudujDodatki({ scena, PRZESZKODY, zaslony, las, kolorTrocin, postawDomek });
  const miska = { ...MISKA, ustawPoziom: dodatki.ustawKarme };
  return { poidelko, miska, zaslony, toaleta: dodatki.toaleta, kolowrotek: dodatki.kolowrotek, kratka, przesunKopiec, ustawKopiec, cienPrzyRzeczach, postawDomek, dodatki, trociny: { sciolka: podsciolka, platki } };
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

  const kula = new T.SphereGeometry(1, 18, 11);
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
