// „Kopiec” myszki i jeża: gniazdko z włóczki i strzępków papieru oraz kupka jesiennych liści.
// Kształt daje górka trocin w klatce (`wys()` i KOPIEC w klatka.js), a ten plik ją przebiera, więc nurkowanie,
// szukanie i wystawianie główki działają tak samo jak w kopcu chomika.
import * as T from "../vendor/three.min.js";

const los = (a, b) => a + Math.random() * (b - a), wybierz = (l) => l[Math.floor(Math.random() * l.length)];
const { smoothstep } = T.MathUtils;

// wysokość (0..1) w odległości d od środka; gniazdko ma okrągłe boki i miękki dołek na wierzchu
export const PROFILE = {
  trociny: (d) => Math.cos((d ** 1.55 * Math.PI) / 2) ** 2,
  liscie: (d) => Math.cos((d ** 1.7 * Math.PI) / 2) ** 1.5,
  gniazdko: (d) => (1 - d ** 3.2) * (1 - 0.42 * (1 - smoothstep(d, 0.1, 0.62))),
};
// r, h: wielkość w jednostkach zwierzątka; glowka: jak głęboko siedzi, gdy wystawia pyszczek; dol, gora: barwy spodu;
// kolysze: buja się w drodze; zjazd: wielkość pod zjeżdżalnią (większy zasypałby rynnę)
export const KOPCE = {
  trociny: { r: 31, h: 20 },
  gniazdko: { r: 34, h: 21, dol: 0xcf9fa8, gora: 0xf3d9d2, glowka: 4, kolysze: true, zjazd: { r: 27, h: 17 } },
  liscie: { r: 37, h: 23, dol: 0xb8672e, gora: 0xdb8c3e, zjazd: { r: 31, h: 19 } },
};

// płaski kształt wzdłuż osi z: `szer(u)` to połowa szerokości, środek jest zagięty i ciemniejszy jak nerw liścia
function platek(szer, { n = 14, dl = 2, zgiecie = 0.18, podwin = 0.35, nerw = 0.72 } = {}) {
  const p = [], c = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = szer(u), z = (u - 0.5) * dl, y = podwin * (2 * u - 1) ** 2;
    for (const s of [-1, -0.12, 0.12, 1]) {
      const m = Math.abs(s) < 0.5;
      p.push(s * (m ? Math.min(1, w * 3) * 0.55 : w), y + (m ? 0 : w * zgiecie), z);
      c.push(...Array(3).fill(m ? nerw : 1));
    }
    if (i) for (let k = 0; k < 3; k++) { const a = (i - 1) * 4 + k, b = i * 4 + k; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  return zGotowych(p, c, idx);
}
function zGotowych(p, c, idx) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const ogonekLiscia = (u) => (u < 0.2 ? 0.05 : 0);
const brzoza = () => platek((u) => ogonekLiscia(u) || Math.sin(((u - 0.2) / 0.8) ** 0.72 * Math.PI) * 0.62 + 0.02);
const dab = () => platek((u) => ogonekLiscia(u) || Math.sin(((u - 0.2) / 0.8) ** 0.95 * Math.PI) * (0.5 + 0.17 * Math.cos(u * 34)) + 0.03, { n: 30 });
// klon: pięć ostrych klap wokół środka i ogonek
function klon() {
  const obrys = [], klapy = [[0, 1.15], [0.95, 1], [-0.95, 1], [1.9, 0.68], [-1.9, 0.68]];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI;
    let r = 0.36;
    for (const [k, dl] of klapy) { const o = Math.abs(a - k); r = Math.max(r, dl * (1 - o / 0.62) + 0.1 * Math.max(0, 1 - Math.abs(o - 0.2) / 0.09)); }
    obrys.push([Math.sin(a) * r, 0.16 * r * r + 0.05 * Math.cos(a * 5), Math.cos(a) * r]);
  }
  const p = [0, 0, 0], c = [0.72, 0.72, 0.72], idx = [];
  obrys.forEach((q, i) => { p.push(...q); const s = 0.9 + 0.1 * Math.min(1, Math.hypot(q[0], q[2])); c.push(s, s, s); idx.push(0, i + 1, ((i + 1) % 60) + 1); });
  const k = p.length / 3;
  p.push(-0.05, 0, 0, 0.05, 0, 0, 0.04, -0.12, -1.15, -0.04, -0.12, -1.15);
  c.push(...Array(12).fill(0.7));
  idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  return zGotowych(p, c, idx);
}
const strzepek = () => platek(() => 0.24, { dl: 3, zgiecie: 0, podwin: 0.75, nerw: 0.97 });

const BARWY = {
  liscie: [0xe9793a, 0xf2a43c, 0xd9553c, 0xf6c750, 0xc67b3e, 0xefb052, 0xb9b550],
  gniazdko: [0xfffaf0, 0xff9fb6, 0xffdf8e, 0xa9dcc0, 0xc6b2ee],
};
const WLOCZKA = [0xf4a9b8, 0xf7bfc9, 0xfbe3dc, 0xef97aa, 0xf6d5c4];
const matowy = (inne) => new T.MeshStandardMaterial({ roughness: 0.85, side: T.DoubleSide, vertexColors: true, ...inne });

// włóczka nawinięta w gniazdko: długie łuki biegnące dookoła, przeplatane w górę i w dół (układ znormalizowany: promień 1, wysokość 1)
function nawin(ile, r, h) {
  const geo = [], c = new T.Color();
  const gdzie = (a, d, wyzej) => new T.Vector3(Math.sin(a) * d * r, PROFILE.gniazdko(Math.min(1, d)) * h + wyzej, (Math.cos(a) * d * r) / 1.15);
  for (let i = 0; i < ile; i++) {
    const a0 = los(0, 6.28), luk = los(1.1, 2.6) * (Math.random() < 0.5 ? -1 : 1), d0 = i % 4 ? los(0.42, 0.98) : los(0.05, 0.5), fala = los(0.05, 0.16), f = los(0, 6.28), pkt = [];
    for (let k = 0; k <= 12; k++) { const u = k / 12; pkt.push(gdzie(a0 + luk * u, Math.max(0.03, Math.min(1, d0 + fala * Math.sin(u * 5 + f))), 0.35 + 0.45 * Math.sin(u * Math.PI) + (i % 3) * 0.2)); }
    const t = new T.TubeGeometry(new T.CatmullRomCurve3(pkt), 26, los(0.34, 0.52), 6);
    c.set(wybierz(WLOCZKA));
    t.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: t.attributes.position.count }, () => c.toArray()).flat(), 3));
    geo.push(t);
  }
  return zlacz(geo);
}
// kłębek: włóczka owinięta w wielu kierunkach wokół kuli
function klebek(R, ile = 26) {
  const geo = [], c = new T.Color(), os = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3();
  const kula = new T.SphereGeometry(R * 0.95, 24, 18);
  kula.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: kula.attributes.position.count }, () => c.set(0x7fb8d8).toArray()).flat(), 3));
  geo.push(kula);
  for (let i = 0; i < ile; i++) {
    const grupa = Math.floor(i / (ile / 4)), w = ((i % (ile / 4)) / (ile / 4) - 0.5) * 1.5;
    os.set([0.2, 1, -0.8, 0.5][grupa], [1, 0.3, 0.6, -0.6][grupa], [0.1, 0.4, 0.5, 1][grupa]).normalize();
    x.set(1, 0.3, -0.2).cross(os).normalize();
    y.crossVectors(os, x);
    const pkt = Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2; return x.clone().multiplyScalar(Math.cos(a) * Math.cos(w)).addScaledVector(y, Math.sin(a) * Math.cos(w)).addScaledVector(os, Math.sin(w)).multiplyScalar(R * (1 + grupa * 0.02)); });
    const t = new T.TubeGeometry(new T.CatmullRomCurve3(pkt, true), 40, R * 0.085, 6, true);
    c.set(i % 3 ? 0x9fd0ea : 0x86c0e0);
    t.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: t.attributes.position.count }, () => c.toArray()).flat(), 3));
    geo.push(t);
  }
  return zlacz(geo);
}
function zlacz(lista) {
  const g = new T.BufferGeometry(), idx = [];
  let od = 0;
  for (const s of lista) { for (const i of s.index.array) idx.push(i + od); od += s.attributes.position.count; }
  for (const n of ["position", "normal", "color"]) {
    const t = new Float32Array(od * 3);
    let o = 0;
    for (const s of lista) { t.set(s.attributes[n].array, o); o += s.attributes[n].array.length; }
    g.setAttribute(n, new T.BufferAttribute(t, 3));
  }
  g.setIndex(idx);
  lista.forEach((s) => s.dispose());
  return g;
}

// Przebranie górki. `ulozNa(KOPIEC, wys)` wołać po każdym przesunięciu, `ruch(dt)` co klatkę.
export function przebierz(rodzaj, scena) {
  const grupa = new T.Group(), liscie = rodzaj === "liscie", ksztalty = liscie ? [brzoza(), dab(), klon()] : [strzepek()], kolor = new T.Color();
  scena.add(grupa);
  const siatka = (geo, ile) => {
    const m = new T.InstancedMesh(geo, matowy(), ile);
    for (let i = 0; i < ile; i++) m.setColorAt(i, kolor.set(wybierz(BARWY[rodzaj])).multiplyScalar(los(0.9, 1.04)));
    m.castShadow = liscie;
    m.receiveShadow = true;
    m.frustumCulled = false;
    grupa.add(m);
    return m;
  };
  const o = new T.Object3D(), N = new T.Vector3(), Y = new T.Vector3(0, 1, 0), obrot = new T.Quaternion(), e = new T.Euler();
  // leżące: miejsce w promieniach kopca, żeby jechały razem z nim
  const lezace = ksztalty.map((g) => {
    const ile = liscie ? 290 : 70, m = siatka(g, ile);
    return [m, Array.from({ length: ile }, () => {
      const a = los(0, 6.28), d = liscie ? (Math.random() < 0.12 ? los(0.95, 1.25) : Math.sqrt(Math.random()) * 0.97) : (Math.random() < 0.2 ? los(1, 1.2) : los(0.35, 1));
      return { x: Math.sin(a) * d, z: (Math.cos(a) * d) / 1.15, d, wyzej: liscie ? los(0.1, 1) : los(0.5, 1.2), q: new T.Quaternion().setFromEuler(e.set(los(-0.5, 0.5), los(0, 6.28), los(-0.5, 0.5))), s: liscie ? los(1.7, 2.7) : los(0.9, 1.5) };
    })];
  });
  let gniazdo = null, welna = null;
  if (!liscie) {
    gniazdo = new T.Mesh(nawin(150, 17, 11), matowy({ roughness: 0.95 }));
    gniazdo.castShadow = gniazdo.receiveShadow = true;
    welna = new T.Mesh(klebek(3.6), matowy({ roughness: 0.95 }));
    welna.castShadow = true;
    grupa.add(gniazdo, welna);
  }
  // fruwające: opadają powoli, kołysząc się na boki
  const LOTNE = 72, lotne = ksztalty.map((g) => siatka(g, LOTNE / ksztalty.length)), leca = Array.from({ length: LOTNE }, () => ({ zycie: 0 }));
  let nast = 0, droga = 0, bylX = null, bylZ = 0; // droga: ile kopiec przejechał, od niej zależy szelest listków i toczenie kłębka
  return {
    grupa,
    ulozNa(K, wys) {
      const maly = K.r / 25, dx = K.x - (bylX ?? K.x), dz = K.z - bylZ, krok = bylX === null ? 0 : Math.hypot(dx, dz), szelest = K.szelest ?? 0;
      droga += krok;
      bylX = K.x;
      bylZ = K.z;
      for (const [m, lista] of lezace) {
        lista.forEach((f, i) => {
          const x = K.x + f.x * K.r, z = K.z + f.z * K.r, y = wys(x, z);
          N.set(y - wys(x + 0.8, z), 0.8, y - wys(x, z + 0.8)).normalize();
          o.position.set(x, y, z).addScaledVector(N, f.wyzej * (f.d > 1 ? 0.4 : 1) + szelest * 1.6 * Math.max(0, Math.sin(droga * 0.9 + i * 2.4)));
          o.quaternion.copy(obrot.setFromUnitVectors(Y, N)).multiply(f.q);
          o.scale.setScalar(f.s * Math.max(0.75, maly));
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      }
      if (gniazdo) {
        const buja = K.buja ?? 0, ziemia = 0.5;
        gniazdo.position.set(K.x, ziemia, K.z);
        gniazdo.scale.set(K.r / 17, K.h / 11, K.r / 17);
        gniazdo.rotation.set(buja * 0.5, 0, buja);
        const a = -0.9, d = 1.12; // kłębek leży z przodu, przy samym gniazdku
        welna.scale.setScalar(K.r / 17);
        welna.position.set(K.x + Math.sin(a) * d * K.r, wys(K.x + Math.sin(a) * d * K.r, K.z + (Math.cos(a) * d * K.r) / 1.15) + 3.1 * (K.r / 17), K.z + (Math.cos(a) * d * K.r) / 1.15);
        if (krok > 1e-4) welna.quaternion.premultiply(obrot.setFromAxisAngle(N.set(dz / krok, 0, -dx / krok), krok / (3.6 * (K.r / 17)))); // toczy się obok gniazdka
      }
    },
    sypnij(x, y, z, { kierunek = 0, rozrzut = Math.PI, sila = 14 } = {}) {
      const a = kierunek + los(-rozrzut, rozrzut), v = los(0.3, 1) * sila * 0.9;
      leca[nast] = { zycie: 2.6, x, y, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: los(0.9, 1.9) * sila, f: los(0, 6.28), s: liscie ? los(1.5, 2.3) : los(1.1, 1.7) };
      nast = (nast + 1) % LOTNE;
    },
    ruch(dt, wys) {
      leca.forEach((l, i) => {
        if (l.zycie > 0) {
          l.zycie -= dt;
          l.vy = Math.max(-11, l.vy - 38 * dt);
          const opada = l.vy < 0 ? 1 : 0;
          l.vx *= 1 - dt * 1.4; l.vz *= 1 - dt * 1.4;
          l.x += (l.vx + Math.sin(l.zycie * 6 + l.f) * 7 * opada) * dt;
          l.y += l.vy * dt;
          l.z += l.vz * dt;
          const dno = wys(l.x, l.z) + 0.4;
          if (l.y < dno) { l.y = dno; l.vx = l.vz = 0; l.zycie = Math.min(l.zycie, 0.5); }
        }
        o.position.set(l.x ?? 0, l.y ?? 0, l.z ?? 0);
        o.rotation.set(Math.sin((l.zycie ?? 0) * 5 + l.f) * 0.9, (l.zycie ?? 0) * 3 + l.f, Math.cos((l.zycie ?? 0) * 4) * 0.7);
        o.scale.setScalar(l.zycie > 0 ? l.s * Math.min(1, l.zycie * 4) : 0);
        o.updateMatrix();
        lotne[i % lotne.length].setMatrixAt(Math.floor(i / lotne.length), o.matrix);
      });
      for (const m of lotne) m.instanceMatrix.needsUpdate = true;
    },
    usun() {
      grupa.removeFromParent();
      grupa.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); m.dispose?.(); } });
    },
  };
}

// Listki, które zostają jeżowi na kolcach po wyjściu z kupki (jednostki zwierzątka, środek = staw piersi).
export function listkiNaKolcach() {
  const g = new T.Group();
  // kształt, kolor, kąt od środka grzbietu na bok, odległość od osi ciałka, przód/tył, obrót listka, wielkość
  [[klon(), 0xe9793a, 0.62, 11.3, -1, 0.5, 3.4], [dab(), 0xf6c750, -0.72, 11.3, -3, 2.4, 3.2], [brzoza(), 0xd9553c, 0.95, 10.6, -8.5, 3.6, 2.8], [klon(), 0xf2a43c, -0.3, 11.6, -7.5, 4.2, 2.6]].forEach(([geo, kolor, kat, R, z, obrot, s]) => {
    const l = new T.Mesh(geo, matowy({ color: kolor }));
    l.position.set(Math.sin(kat) * R, Math.cos(kat) * R + 1, z);
    l.quaternion.setFromEuler(new T.Euler(-0.12, 0, -kat)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, obrot, 0)));
    l.scale.setScalar(s);
    l.castShadow = true;
    g.add(l);
  });
  return g;
}
