// okolicy wokół klatki. Ziemia to y = -5. Wymiary są dla mniejszej klatki, całość powiększa SKALA,
// więc wysokie rzeczy stoją tu dalej niż 280 od środka. Bliżej krąży kamera: to, co tam wysokie, idzie do `grupa()`,
// a grupy od strony kamery chowają się same (patrz `ruch` w dodatki.js).
import * as T from "../../vendor/three.min.js";
import { mat, kula, v2, dodaj, wiele, rura, obrys, biegunowo, liscGeo } from "./pomoc.js?v=20";

const { sin, cos, PI, abs, hypot } = Math, Y = -5;
export const SKALA = 1.222;
const GEO = {
  kula: new T.SphereGeometry(1, 18, 12), drobina: new T.SphereGeometry(1, 8, 6), walec: new T.CylinderGeometry(0.8, 1.1, 1, 14),
  stozek: new T.LatheGeometry(v2([[0, -0.5], [0.8, -0.5], [1, -0.42], [0.95, -0.32], [0.12, 0.45], [0, 0.5]]), 24),
};
function swiat(scena) {
  let z = 7;
  const los = (a, b) => a + ((z = (z * 16807) % 2147483647) / 2147483647) * (b - a), cz = {};
  const daj = (co, k, x, y, zz, s, r) => (cz[co] ??= []).push([k, [x, y, zz], s, r]);
  scena.userData.znikaja = [];
  const w = {
    los, daj, zKolei: (t) => t[Math.floor(los(0, t.length))],
    niebo(...barwy) {
      const c = document.createElement("canvas"); c.width = 4; c.height = 256;
      const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
      barwy.forEach((b, i) => gr.addColorStop(i / (barwy.length - 1), b));
      g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
      scena.userData.niebo = new T.CanvasTexture(c); scena.userData.niebo.colorSpace = T.SRGBColorSpace;
    },
    mgla: (k, a = 450, b = 1250) => (scena.userData.mgla = new T.Fog(k, a * SKALA, b * SKALA)),
    ziemia(k) { const o = dodaj(scena, new T.CircleGeometry(1200, 64).rotateX(-PI / 2), k, 0, Y, 0); o.castShadow = false; },
    plama(p, k, y, inne) { const o = dodaj(scena, new T.ShapeGeometry(new T.Shape(p.map((q) => new T.Vector2(q.x, -q.y)))).rotateX(-PI / 2), mat(k, inne), 0, Y + y, 0); o.castShadow = false; return o; },
    // miejsca w pierścieniu dookoła klatki
    krag(ile, a, b, f) { for (let i = 0; i < ile; i++) { const k = ((i + los(-0.35, 0.35)) / ile) * 2 * PI, r = los(a, b); f(sin(k) * r, cos(k) * r, i, k); } },
    // drobiazgi na ziemi blisko klatki, ale poza nią
    drobne(ile, f, od = 1.15, dok = 2.4) { for (let i = 0; i < ile; i++) { const k = los(0, 2 * PI), q = los(od, dok); f(sin(k) * 105 * q, cos(k) * 72 * q, i); } },
    chmury(k = 0xffffff, ile = 7) {
      const m = [];
      for (let i = 0; i < ile; i++) { const a = PI + (i / ile) * 2 * PI + 0.25, s = los(2, 3), y = los(110, 145); for (const [d, dy, q] of [[-9, 0, 6], [0, 3, 9], [9, 0, 7]]) m.push([k, [sin(a) * 430 + cos(a) * d * s, y + dy * s, cos(a) * 430 - sin(a) * d * s], q * s]); }
      const o = wiele(scena, GEO.kula, m, new T.MeshBasicMaterial({ color: 0xffffff, fog: false })); o.castShadow = false;
    },
    wzgorza(kol, h = [38, 62]) { for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI + los(-0.1, 0.1), r = los(430, 490); daj("kula", kol[i % kol.length], sin(a) * r, -8, cos(a) * r, [135, los(...h), 105]); } },
    lisciaste(x, zz, s, k, pien = 0x9a6b4a) {
      daj("walec", pien, x, Y + s * 9, zz, [s * 3, s * 18, s * 3]);
      daj("kula", k, x, s * 29, zz, s * 15);
      for (let i = 0, a = los(0, 6); i < 5; i++, a += 1.257) daj("kula", k, x + cos(a) * s * 10, s * los(20, 26), zz + sin(a) * s * 10, s * los(9, 11.5));
    },
    iglaste(x, zz, s, k, snieg) {
      daj("walec", 0x8a5d42, x, Y + s * 5, zz, [s * 2.4, s * 10, s * 2.4]);
      for (let i = 0; i < 3; i++) {
        const r = s * (15 - i * 3.6), h = s * (20 - i * 2), y = s * (11 + i * 11.5);
        daj("stozek", k, x, y, zz, [r, h, r]);
        if (snieg) daj("stozek", 0xffffff, x, y + h * 0.2, zz, [r * 0.72, h * 0.72, r * 0.72]);
      }
    },
    krzak(x, zz, s, k, jag) {
      daj("kula", k, x, Y + s * 0.45, zz, [s, s * 0.85, s]);
      for (let i = 0, a = los(0, 6); i < 4; i++, a += 1.57) daj("kula", k, x + cos(a) * s * 0.8, Y + s * 0.25, zz + sin(a) * s * 0.8, s * los(0.6, 0.75));
      if (jag) for (let i = 0; i < 10; i++) { const a = i * 2.4, q = 0.25 + (i % 3) * 0.25; daj("kula", jag, x + cos(a) * s * cos(q), Y + s * 0.45 + sin(q) * s * 0.85, zz + sin(a) * s * cos(q), s * 0.12); }
    },
    kwiat(x, zz, s, k, sr = 0xffd84d) {
      daj("walec", 0x5fb760, x, Y + s * 1.6, zz, [s * 0.25, s * 3.2, s * 0.25]);
      for (let i = 0; i < 6; i++) daj("drobina", k, x + cos(i * PI / 3) * s, Y + s * 3.6 + sin(i * PI / 3) * s * 0.75, zz + sin(i * PI / 3) * s * 0.65, [s * 0.75, s * 0.6, s * 0.5]);
      daj("kula", sr, x, Y + s * 3.7, zz + s * 0.25, s * 0.62);
    },
    // liść palmy albo paproci: wszystkie rysowane jednym poleceniem
    lisc: (k, x, y, zz, s, pochyl, a) => daj("lisc", k, x, y, zz, s, [pochyl, a, 0, "YXZ"]),
    koniec() {
      for (const co in cz) wiele(scena, co === "lisc" ? liscGeo(27, 4.6, 0.5) : GEO[co].clone(), cz[co]);
      scena.traverse((o) => { if (o.isMesh) o.castShadow = false; }); // cienie rzuca tylko to, co w klatce
    },
    grupa(x, zz, s = 1, obr = 0) { const g = new T.Group(); g.position.set(x, Y, zz); g.scale.setScalar(s); g.rotation.y = obr; g.userData.s = s; scena.add(g); scena.userData.znikaja.push(g); return g; },
  };
  return w;
}
const BLISKO = [[-128, -66], [-96, -92], [-42, -92], [30, -90], [98, -84], [136, -34], [138, 34], [-140, 20], [-116, 74], [112, 78]];

function palma(w, x, z, s, pochyl = 0.25) {
  const h = 46 * s, L = 15;
  for (let i = 0; i <= L; i++) { const t = i / L; w.daj("walec", i % 2 ? 0xc99a6a : 0xb98656, x + pochyl * h * t * t, Y + h * t, z, [s * (3 - t), h / L * 1.25, s * (3 - t)]); }
  for (let i = 0, a = w.los(0, 6); i < 9; i++) w.lisc([0x58b865, 0x6cc873, 0x4aa85c][i % 3], x + pochyl * h, Y + h, z, s, 0.95 + (i % 3) * 0.16, a + (i / 9) * 2 * PI);
  for (let i = 0; i < 3; i++) w.daj("kula", 0x8d5a3a, x + pochyl * h + cos(i * 2.1) * 3 * s, Y + h - 2.6 * s, z + sin(i * 2.1) * 3 * s, 2.4 * s);
}
const rozgwiazda = (w, x, z, s, k) => { const g = w.grupa(x, z, s, w.los(0, 6)); const o = dodaj(g, new T.ExtrudeGeometry(new T.Shape(obrys(biegunowo((a) => 3 + 1.7 * cos(5 * a)), 3)), { depth: 0.5, bevelSize: 0.5, bevelThickness: 0.6, bevelSegments: 5 }), k, 0, 0.6, 0); o.rotation.x = -PI / 2; };

export const TLA = {
  plaza: ["Plaża", (scena) => {
    const w = swiat(scena), { los } = w;
    w.niebo("#6fc8ff", "#d8f5ff"); w.mgla(0xd3f1fa, 600, 1500); w.ziemia(0xffe5ae);
    // morze z tyłu, z falistym brzegiem i pianą
    const brzeg = (d) => { const p = []; for (let x = -1200; x <= 1200; x += 12) p.push(new T.Vector2(x, -175 + d + 9 * sin(x * 0.021) + 5 * sin(x * 0.047 + 1) - abs(x) * 0.12)); p.push(new T.Vector2(1200, -1200), new T.Vector2(-1200, -1200)); return p; };
    w.plama(brzeg(16), 0xf3d294, 0.15); w.plama(brzeg(7), 0xffffff, 0.3); w.plama(brzeg(0), 0x8fe6e2, 0.45); w.plama(brzeg(-24), 0x5fd0de, 0.6); w.plama(brzeg(-75), 0x45b6da, 0.75);
    for (let i = 0; i < 34; i++) w.daj("kula", 0xe6fbff, los(-420, 420), Y + 0.8, los(-620, -240), [los(8, 18), 0.4, 1.1]);
    // wysepki i żaglówki
    for (const [x, z, s] of [[-250, -560, 1], [290, -620, 1.3]]) { w.daj("kula", 0xffe5ae, x, Y, z, [70 * s, 10 * s, 40 * s]); w.daj("kula", 0x7ccf78, x, Y + 4, z, [48 * s, 22 * s, 28 * s]); palma(w, x + 10, z + 22, 1.2 * s, 0.3); }
    for (const [x, z, k] of [[-60, -390, 0xff8fa0], [130, -470, 0xffd05e]]) {
      const g = w.grupa(x, z, 1.5, 0.3);
      dodaj(g, new T.SphereGeometry(1, 32, 16, 0, 2 * PI, PI / 2, PI / 2), mat(0xb9794a, { side: T.DoubleSide }), 0, 6, 0).scale.set(15, 7, 6);
      dodaj(g, new T.CylinderGeometry(14.8, 14.8, 0.8, 40), 0xf0bd7c, 0, 6, 0).scale.z = 0.4;
      dodaj(g, new T.CapsuleGeometry(0.7, 34, 4, 10), 0xf0bd7c, 0, 23, 0);
      const zg = (r) => new T.ExtrudeGeometry(new T.Shape(v2(r)), { depth: 0.4, bevelSize: 0.7, bevelThickness: 0.5 });
      dodaj(g, zg([[1.8, 10], [15, 10], [1.8, 39]]), k); dodaj(g, zg([[-1.8, 11], [-11, 11], [-1.8, 33]]), 0xffffff);
    }
    // palmy: rzadko od strony morza, gęściej z pozostałych stron
    w.krag(22, 300, 345, (x, z, i) => { if (z > -165) palma(w, x, z, los(1.1, 1.45), los(-0.3, 0.3)); });
    palma(w, -252, -168, 1.35, 0.3); palma(w, -292, -150, 1.1, -0.2); palma(w, 262, -160, 1.4, -0.3); palma(w, 300, -140, 1.1, 0.2);
    w.krag(26, 235, 330, (x, z, i) => { if (z > -120) w.krzak(x, z, los(8, 12), w.zKolei([0x74c465, 0x5fb55a]), i % 3 ? 0 : 0xff8fb0); });
    w.krag(12, 430, 480, (x, z) => { if (z > -150) w.daj("kula", 0x93d67c, x, -8, z, [120, 42, 95]); });
    // parasol z leżącym ręcznikiem
    const p = w.grupa(-150, -88, 1.25);
    p.rotation.z = -0.13;
    dodaj(p, new T.CapsuleGeometry(0.8, 38, 4, 12), 0xfff3dc, 0, 18, 0);
    for (let i = 0; i < 10; i++) dodaj(p, new T.SphereGeometry(23, 12, 14, (i / 10) * 2 * PI, PI / 5, 0, PI / 2.5), mat(i % 2 ? 0xffffff : 0xff7f8e, { side: T.DoubleSide }), 0, 17, 0);
    dodaj(p, kula(1.6), 0xffd05e, 0, 40.4, 0);
    const re = dodaj(scena, new T.CapsuleGeometry(10, 26, 6, 24), 0x7cc4ff, -112, Y + 0.3, -100); re.rotation.set(PI / 2, 0, 1.2); re.scale.z = 0.05;
    // zamek z piasku
    const z = w.grupa(112, -92, 1.15), PI2 = 0xf2c987;
    dodaj(z, new T.CylinderGeometry(15, 17, 7, 40), PI2, 0, 3.5, 0);
    for (const [x, y, q, h] of [[-9, 6, 0, 13], [9, 6, 0, 13], [0, 6, -4, 20]]) {
      dodaj(z, new T.CylinderGeometry(4.4, 5, h, 28), PI2, x, y + h / 2, q);
      dodaj(z, new T.ConeGeometry(5.6, 7, 32), 0xe8b56c, x, y + h + 3.4, q);
    }
    dodaj(z, new T.CapsuleGeometry(0.35, 8, 4, 8), 0xffffff, 0, 34, -4); dodaj(z, kula(), 0xff7f8e, 2.8, 36.4, -4).scale.set(2.8, 1.6, 0.4);
    dodaj(z, kula(), 0xb98147, 0, 4, 15.6).scale.set(2.6, 3.6, 1);
    // piłka plażowa, rozgwiazdy, muszelki
    const pi = w.grupa(150, 8, 1); for (let i = 0; i < 6; i++) dodaj(pi, new T.SphereGeometry(10, 12, 24, (i / 6) * 2 * PI, PI / 3), [0xff7f8e, 0xffffff, 0xffd05e, 0xffffff, 0x7cc4ff, 0xffffff][i], 0, 10, 0); pi.children.forEach((o) => (o.rotation.x = 0.5));
    for (const [x, q, k] of [[-68, 82, 0xff9a76], [74, 84, 0xffb84d], [-132, -20, 0xff8fa8], [24, -106, 0xff9a76]]) rozgwiazda(w, x, q, 1.6, k);
    w.drobne(46, (x, q, i) => { if (q > -140) w.daj("drobina", [0xffffff, 0xffc9cf, 0xffd9a8, 0xe9c98f][i % 4], x, Y + 0.6, q, [los(1.2, 2.2), 1, los(1.2, 2)]); });
    w.chmury(); w.koniec();
  }, 0x5fd0de],
  jesien: ["Jesienny park", (scena) => {
    const w = swiat(scena), { los } = w, K = [0xff9d45, 0xf4793f, 0xffc64a, 0xe3603f, 0xd9b545];
    w.niebo("#8fd0f5", "#fff0d6"); w.mgla(0xf9e8cc); w.ziemia(0xc9cf72);
    w.krag(46, 300, 390, (x, z, i) => (i % 6 === 2 ? w.iglaste(x, z, los(1.1, 1.5), 0x4f9268) : w.lisciaste(x, z, los(1, 1.45), w.zKolei(K))));
    w.krag(24, 280, 320, (x, z, i) => w.krzak(x, z, los(8, 12), w.zKolei([0xe98a45, 0xb9b04f, 0xf0b04a]), i % 2 ? 0xd94f4f : 0));
    w.wzgorza([0xe0c268, 0xd6a75a, 0xc5c56a]);
    w.drobne(420, (x, z, i) => w.daj("drobina", K[i % 5], x, Y + 0.4, z, [los(1.8, 3), 0.35, los(1.1, 1.8)], [los(-0.3, 0.3), los(0, 6), los(-0.3, 0.3)]), 1.12, 3.2);
    BLISKO.forEach(([x, z], i) => {
      if (i % 3 === 0) w.krzak(x, z, 9, K[i % 5]);
      else if (i % 3 === 1) for (const [d, e, s] of [[0, 0, 7], [11, 5, 4.6]]) { // dynie
        for (let k = 0; k < 9; k++) { const a = (k / 9) * 2 * PI; w.daj("kula", k % 2 ? 0xff9a3d : 0xffab55, x + d + cos(a) * s * 0.5, Y + s * 0.72, z + e + sin(a) * s * 0.5, [s * 0.55, s * 0.75, s * 0.55]); }
        w.daj("walec", 0x6f9a4f, x + d, Y + s * 1.6, z + e, [s * 0.16, s * 0.6, s * 0.16], [0, 0, 0.3]);
      } else for (const [d, e, s] of [[0, 0, 1], [8, 4, 0.7], [-6, 5, 0.6]]) { // borowiki
        w.daj("walec", 0xfff0d8, x + d, Y + 4 * s, z + e, [3 * s, 8 * s, 3 * s]); w.daj("kula", 0xb4683f, x + d, Y + 8.6 * s, z + e, [7 * s, 4.2 * s, 7 * s]);
      }
    });
    w.chmury(0xfffaf0); w.koniec();
  }, 0xff9d45],
  zima: ["Zima", (scena) => {
    const w = swiat(scena), { los } = w;
    w.niebo("#9ccdf2", "#f3f9ff"); w.mgla(0xe6f2fb); w.ziemia(0xe3eefa);
    w.krag(44, 300, 390, (x, z, i) => w.iglaste(x, z, los(1.1, 1.6), w.zKolei([0x4a9a7c, 0x3f8a72, 0x5aa88a]), true));
    w.krag(22, 275, 310, (x, z, i) => { const s = los(8, 12); w.krzak(x, z, s, 0x7fb8a0, i % 2 ? 0xff6f7d : 0); w.daj("kula", 0xffffff, x, Y + s * 0.75, z, [s * 0.95, s * 0.6, s * 0.95]); });
    w.wzgorza([0xffffff, 0xe6f0fb, 0xf3f8ff]);
    BLISKO.forEach(([x, z], i) => i !== 1 && i !== 4 && w.daj("kula", 0xffffff, x, Y, z, [los(12, 18), los(4, 7), los(9, 12)]));
    // bałwanek i zamarznięty staw
    for (const [x, z, s, sz] of [[-104, -96, 1.15, 0xff7f8e], [112, -92, 0.85, 0x7cc4ff]]) {
      const g = w.grupa(x, z, s, 0);
      dodaj(g, kula(11), 0xffffff, 0, 9, 0); dodaj(g, kula(8), 0xffffff, 0, 23, 0); dodaj(g, kula(6), 0xffffff, 0, 34, 0);
      dodaj(g, new T.TorusGeometry(5.6, 1.5, 12, 32), sz, 0, 29, 0).rotation.x = PI / 2; dodaj(g, new T.CapsuleGeometry(1.4, 7, 6, 12), sz, 3.4, 24.6, 6.8).rotation.z = 0.2;
      dodaj(g, new T.ConeGeometry(1.1, 6, 16), 0xff9a3d, 0, 34, 8).rotation.x = PI / 2;
      for (const q of [-1, 1]) { dodaj(g, kula(0.85), 0x3a2f3a, q * 2.2, 36, 5.2); dodaj(g, rura([[q * 7, 25, 0], [q * 13, 29, 1], [q * 17, 33, 1]], 0.7), 0x9a6b4a); }
      for (const y of [20, 24]) dodaj(g, kula(0.9), 0x3a2f3a, 0, y, 7.6);
      dodaj(g, new T.SphereGeometry(6.3, 28, 14, 0, 2 * PI, 0, PI / 2.2), sz, 0, 35.4, 0).rotation.x = -0.15; dodaj(g, kula(2), 0xffffff, 0, 42.4, -1);
    }
    w.plama(obrys(biegunowo((a) => 60 + 7 * sin(2 * a) + 5 * cos(3 * a), 1.5, 0.7)).map((q) => q.clone().add(new T.Vector2(-10, -205))), 0xb9e4fb, 0.2, { roughness: 0.15 });
    const p = []; for (let i = 0; i < 200; i++) p.push([0xffffff, [los(-260, 260), los(8, 190), los(-260, 260)], los(0.7, 1.5)]);
    // dwie warstwy śniegu jedna nad drugą spadają na zmianę
    const snieg = [0, 190].map((y) => [y, wiele(scena, new T.SphereGeometry(1, 8, 6), p, new T.MeshBasicMaterial({ color: 0xffffff }))]);
    scena.userData.ruch = (t) => snieg.forEach(([y, o]) => { o.position.y = ((y + 380 - ((t * 9) % 380)) % 380) - 190; o.position.x = sin(t * 0.4) * 4; });
    w.chmury(); w.koniec();
  }, 0xe3eefa],
  dzungla: ["Dżungla", (scena) => {
    const w = swiat(scena), { los } = w, Z = [0x3fa65c, 0x57b85f, 0x2f9560, 0x74c95f];
    w.niebo("#8fe0e6", "#e9fbe0"); w.mgla(0xc4efd2, 380, 1050); w.ziemia(0x7cc862);
    w.krag(30, 300, 340, (x, z, i) => (i % 2 ? palma(w, x, z, los(1.2, 1.6), los(-0.25, 0.25)) : w.lisciaste(x, z, los(1.5, 2), w.zKolei(Z), 0x8a5d42)));
    w.krag(34, 360, 430, (x, z) => w.lisciaste(x, z, los(1.8, 2.5), w.zKolei(Z), 0x7a5540));
    w.krag(40, 262, 300, (x, z, i) => w.krzak(x, z, los(10, 16), w.zKolei(Z), i % 3 ? 0 : 0xff7fae));
    w.wzgorza([0x5dbb66, 0x79ca70], [50, 90]);
    // kępy wielkich liści i egzotyczne kwiaty
    BLISKO.forEach(([x, z], i) => {
      for (let k = 0; k < 7; k++) w.lisc(Z[(k + i) % 4], x, Y, z, 0.68 + (k % 3) * 0.1, 0.45 + (k % 3) * 0.25, i + (k / 7) * 2 * PI);
      if (i % 2) for (let k = 0; k < 3; k++) w.kwiat(x + los(-13, 13), z + 13 + los(-3, 3), 2.6, [0xff6f9c, 0xffa03d, 0xb98cf5][k], 0xffe26b);
    });
    w.drobne(60, (x, z, i) => { for (let k = -1; k < 2; k++) w.daj("stozek", Z[i % 4], x + k * 1.5, Y + 2.5, z, [0.9, 6, 0.9], [0, 0, -k * 0.35]); });
    // tukan na gałęzi i motyle
    const g = w.grupa(-128, -112, 1.15, 0.6);
    dodaj(g, rura([[-34, 34, 0], [-6, 32, 0], [22, 35, 0]], 1.8), 0x8a5d42); dodaj(g, rura([[-26, 0, 0], [-25, 20, 0], [-24, 42, 0]], 2.6), 0x8a5d42);
    dodaj(g, kula(), 0x3d3a4a, 0, 42, 0).scale.set(5.6, 8, 5.4); dodaj(g, kula(), 0xfff6e0, 0.6, 45.5, 1.8).scale.set(4.2, 4.6, 4.2);
    dodaj(g, kula(), 0x3d3a4a, 0, 50.5, 0).scale.set(4.7, 4.5, 4.7); dodaj(g, kula(), 0xffa03d, 5, 49.6, 5.6).rotation.set(0, -0.8, -0.25); g.children.at(-1).scale.set(7, 2.5, 2);
    dodaj(g, kula(1.6), 0x7cd6f5, 1.4, 51.8, 3.9); dodaj(g, kula(0.9), 0x2b1a1c, 1.7, 52, 5); dodaj(g, kula(), 0x3d3a4a, -2.6, 32, -1.5).scale.set(2, 7, 1.4);
    for (const [x, y, z, k] of [[70, 44, -70, 0xff8fc0], [-30, 56, -90, 0xffc64a], [128, 34, 10, 0x8fb8ff]]) {
      const m = w.grupa(x, z, 1.2, 0.5); m.position.y = y; m.rotation.z = 0.3;
      dodaj(m, new T.CapsuleGeometry(0.6, 4, 4, 8), 0x5a3a33);
      for (const s of [-1, 1]) { dodaj(m, kula(), k, s * 3.2, 1.6, 0).scale.set(3, 3.2, 0.4); dodaj(m, kula(), k, s * 2.5, -2.2, 0).scale.set(2.2, 2.3, 0.4); dodaj(m, kula(), 0xffffff, s * 3.6, 1.8, 0.3).scale.set(1.1, 1.2, 0.3); }
    }
    w.chmury(0xffffff, 5); w.koniec();
  }, 0x2f9560],
  gory: ["Góry i jezioro", (scena) => {
    const w = swiat(scena), { los } = w;
    w.niebo("#79c4fb", "#e6f6ff"); w.mgla(0xd5ebf8, 500, 1500); w.ziemia(0x9bd883);
    // ośnieżone szczyty: jedna bryła, śnieg to kolor powyżej falistej linii
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 2 * PI + los(-0.08, 0.08), r = los(560, 660), R = los(125, 170), H = los(105, 165), f = los(0, 6);
      const g = new T.SphereGeometry(1, 56, 36, 0, 2 * PI, 0, PI / 2), p = g.attributes.position, kol = [], c = new T.Color();
      for (let j = 0; j < p.count; j++) {
        const an = Math.atan2(p.getZ(j), p.getX(j)), q = Math.acos(Math.min(1, p.getY(j))) / (PI / 2), rr = R * q * (1 + 0.13 * sin(an * 3 + f) + 0.07 * sin(an * 7 + f * 2)), y = H * (1 - q) ** 1.15 * (1 - 0.35 * Math.exp(-q * 14));
        p.setXYZ(j, cos(an) * rr, y, sin(an) * rr);
        c.set(y > H * (0.42 + 0.06 * sin(an * 9 + f)) ? 0xffffff : [0x8fa9c4, 0x9db4cc, 0x86a5b8][i % 3]).lerp(new T.Color(0x8fcf8a), T.MathUtils.smoothstep(q, 0.7, 0.95)); kol.push(c.r, c.g, c.b);
      }
      g.setAttribute("color", new T.Float32BufferAttribute(kol, 3)); g.computeVertexNormals();
      const o = dodaj(scena, g, mat(0xffffff, { vertexColors: true }), sin(a) * r, -8, cos(a) * r); o.castShadow = false;
    }
    const jez = (s) => obrys(biegunowo((a) => s + 13 * sin(2 * a + 1) + 8 * cos(3 * a), 2, 0.62)).map((q) => q.clone().add(new T.Vector2(20, -235)));
    w.plama(jez(100), 0xf0dfae, 0.15); w.plama(jez(94), 0x7fd6ee, 0.3, { roughness: 0.2 }); w.plama(jez(68), 0x5cc0e6, 0.45, { roughness: 0.2 });
    for (let i = 0; i < 16; i++) w.daj("kula", 0xd9f5fd, los(-90, 120), Y + 0.6, los(-265, -205), [los(6, 13), 0.3, 0.9]);
    w.krag(46, 305, 400, (x, z, i) => { if (z > -290 || abs(x - 20) > 90) w.iglaste(x, z, los(0.9, 1.4), w.zKolei([0x3f9468, 0x4aa172, 0x358560])); });
    w.krag(20, 275, 300, (x, z) => { if (z > -160) w.krzak(x, z, los(7, 11), w.zKolei([0x74c465, 0x5fb55a]), 0); });
    BLISKO.forEach(([x, z], i) => { // otoczaki i kwiaty
      for (const [d, e, s] of [[0, 0, 9], [10, 4, 5.5], [-8, 6, 4]]) w.daj("kula", [0xb8c4d0, 0xa9b7c6, 0xcbd3db][(i + s) % 3 | 0], x + d, Y + s * 0.3, z + e, [s * 1.15, s * 0.75, s]);
      if (i % 2 === 0) for (let k = 0; k < 4; k++) w.kwiat(x + los(-20, 20), z + 14 + los(-3, 3), 2, [0x8fa6ff, 0xffffff, 0xc9aef5][k % 3]);
    });
    w.drobne(50, (x, z, i) => z > -140 && w.kwiat(x, z, 1.4, [0xffffff, 0xc9aef5, 0xffe07a][i % 3]), 1.25, 2.4);
    w.chmury(0xffffff, 5); w.koniec();
  }, 0x8fa9c4],
  wieczor: ["Wieczorna łąka ze świetlikami", (scena) => {
    const w = swiat(scena), { los } = w, Z = [0x5fa88e, 0x6fb890, 0x54998a];
    w.niebo("#4a4f9c", "#8b74c4", "#ffb59c", "#ffd9a8"); w.mgla(0xc79bb8, 420, 1200); w.ziemia(0x93cc8e);
    w.krag(46, 300, 390, (x, z, i) => (i % 3 ? w.lisciaste(x, z, los(1, 1.45), w.zKolei(Z), 0x7a5a62) : w.iglaste(x, z, los(1.1, 1.5), 0x3f7378)));
    w.krag(24, 275, 310, (x, z) => w.krzak(x, z, los(8, 12), w.zKolei(Z), 0));
    w.wzgorza([0x6f9c94, 0x8dbda0, 0x74a29c]);
    BLISKO.forEach(([x, z], i) => (i % 2 ? w.krzak(x, z, 9, Z[i % 3], 0xffc0d8) : [0, 1, 2].forEach((k) => w.kwiat(x + (k - 1) * 11, z + (k % 2) * 6, 2.6, [0xe9d8ff, 0xffc9dd, 0xffffff][k]))));
    w.drobne(50, (x, z, i) => w.kwiat(x, z, 1.4, [0xffffff, 0xe0c9ff][i % 2]), 1.25, 2.4);
    const swieci = (k, o = 1) => new T.MeshBasicMaterial({ color: k, transparent: o < 1, opacity: o, fog: false, depthWrite: o === 1 });
    const m = dodaj(scena, kula(24), swieci(0xfff3c9), -170, 92, -430); m.castShadow = false;
    const pos = (s) => wiele(scena, new T.SphereGeometry(1, 12, 10), sw.map((p) => [0xffffff, p, s]), swieci(s > 1.5 ? 0xffe98a : 0xfffbd0, s > 1.5 ? 0.28 : 1)), sw = [];
    for (let i = 0; i < 60; i++) { const a = los(0, 2 * PI), r = los(105, 150); sw.push([sin(a) * r, los(2, 34), cos(a) * r * 0.8]); }
    const swietliki = [pos(1.1), pos(3.2)];
    scena.userData.ruch = (t) => swietliki.forEach((o) => { o.position.set(sin(t * 0.5) * 3, sin(t * 0.8) * 3, cos(t * 0.37) * 3); });
    const gw = []; for (let i = 0; i < 60; i++) { const a = los(0, 2 * PI); gw.push([0xffffff, [sin(a) * 640, los(150, 300), cos(a) * 640], los(1, 2)]); }
    wiele(scena, new T.SphereGeometry(1, 8, 6), gw, swieci(0xffffff)).castShadow = false;
    // sznur lampionów nad tylnym ogrodzeniem
    const l = w.grupa(0, -80), sz = []; for (let i = 0; i <= 40; i++) { const t = i / 40; sz.push([-130 + 260 * t, 55 - 9 * abs(sin(t * PI * 4)), 0]); }
    dodaj(l, rura(sz, 0.35, false, 200), 0x6a5570);
    for (let i = 0; i < 12; i++) { const [x, y, z] = sz[2 + Math.round(i * 3.27)]; dodaj(l, kula(3), swieci([0xffd98a, 0xffb3b0, 0xfff0c0][i % 3]), x, y - 3.4, z); }
    for (const x of [-130, 130]) dodaj(l, new T.CylinderGeometry(1.2, 1.5, 56, 14), 0x8a6a62, x, 27, 0);
    w.koniec();
    return { niebo: 2, slonce: 1.6, barwaNieba: 0xd6ccff, barwaZiemi: 0xffc9b0, barwaSlonca: 0xffc79a };
  }, 0x4a4f9c],
};
