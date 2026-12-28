// Zabawki, które na chwilę pojawiają się w klatce: modele i magiczny pył. Na razie nie są wpięte w grę.
import * as T from "../../vendor/three.min.js";
import { dodaj, mat } from "./pomoc.js?v=46";
import { adresIkony } from "../ikony.js?v=46";

const KORA = 0x9a6a45, CIEMNA = 0x86583a, JASNE = 0xf3d09a, SROD = 0xc08a5a, LISC = 0x86bf5a;

// ── Tunel z pnia: oś wzdłuż x, otwór na górze w połowie długości, wycięty w samej bryle ──
export const TUNEL = { L: 62, rw: 9.6, rz: 12, cy: 9.6, otwor: 8.4, pochyl: 0.22 };
export function tunel() {
  const { L, rw, rz, cy, otwor, pochyl } = TUNEL, g = new T.Group();
  // punkt na walcu: u wzdłuż osi, a kąt od góry (dodatni w stronę patrzącego)
  const P = (u, a, r) => new T.Vector3(u, cy + Math.cos(a) * r, Math.sin(a) * r);
  // ściana z otworem: wierzchołki wpadające w otwór przesuwamy na jego brzeg, więc krawędź jest gładka
  function sciana(r, kolor, strona) {
    const NU = 200, NA = 180, pos = [], idx = [], wOtworze = [];
    for (let j = 0; j <= NA; j++) for (let i = 0; i <= NU; i++) {
      let u = (i / NU - 0.5) * L, a = pochyl - Math.PI + (j / NA) * Math.PI * 2;
      let luk = (a - pochyl) * r;
      const d = Math.hypot(u, luk);
      wOtworze.push(d < otwor);
      if (d < otwor) { const k = otwor / (d || 1e-3); u *= k; luk *= k; a = pochyl + luk / r; }
      pos.push(...P(u, a, r).toArray());
    }
    for (let j = 0; j < NA; j++) for (let i = 0; i < NU; i++) {
      const k = j * (NU + 1) + i, q = [k, k + NU + 1, k + 1, k + NU + 2];
      for (const t of [[q[0], q[1], q[2]], [q[2], q[1], q[3]]]) if (!t.every((w) => wOtworze[w])) idx.push(...t);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    dodaj(g, geo, mat(kolor, { side: strona, roughness: 0.9 }));
  }
  sciana(rz, KORA, T.DoubleSide);
  sciana(rw, SROD, T.DoubleSide);
  // brzeg otworu: ścianka między korą a środkiem i miękki wałek
  const brzeg = (r, t) => P(Math.cos(t) * otwor, pochyl + (Math.sin(t) * otwor) / r, r);
  const pos = [], idx = [], N = 96;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2;
    pos.push(...brzeg(rz, t).toArray(), ...brzeg(rw, t).toArray());
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  }
  const scianka = new T.BufferGeometry();
  scianka.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  scianka.setIndex(idx);
  scianka.computeVertexNormals();
  dodaj(g, scianka, mat(JASNE, { side: T.DoubleSide }));
  const wkolo = new T.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => brzeg(rz, (i / 48) * Math.PI * 2)), true);
  dodaj(g, new T.TubeGeometry(wkolo, 96, 0.7, 14, true), JASNE);
  // końce: jasne drewno ze słojami i wałek kory
  for (const s of [-1, 1]) {
    dodaj(g, new T.RingGeometry(rw, rz, 64).rotateY((s * Math.PI) / 2), mat(JASNE, { side: T.DoubleSide }), (s * L) / 2, cy, 0);
    dodaj(g, new T.TorusGeometry((rw + rz) / 2, 0.14, 8, 72).rotateY(Math.PI / 2), 0xd9a066, s * (L / 2 + 0.05), cy, 0);
    dodaj(g, new T.TorusGeometry(rz - 0.25, 0.6, 12, 72).rotateY(Math.PI / 2), KORA, (s * L) / 2, cy, 0);
  }
  // listwy kory, z dala od otworu
  for (let i = 0; i < 16; i++) {
    const a = -1.7 + i * 0.41, dl = 7 + ((i * 7) % 11), u = ((i * 17) % 38) - 19;
    const x = Math.abs(a - pochyl) < 1.3 ? (i % 2 ? 1 : -1) * (19 + (i % 3) * 3) : u;
    dodaj(g, new T.CapsuleGeometry(0.55, Math.abs(x) > 18 ? 7 : dl, 6, 12).rotateZ(Math.PI / 2), CIEMNA).position.copy(P(x, a, rz));
  }
  const sek = dodaj(g, new T.CylinderGeometry(1.8, 2.5, 4.5, 28), KORA, -20, cy + rz + 1.2, 0);
  sek.rotation.z = 0.3;
  dodaj(g, new T.CylinderGeometry(1.65, 1.65, 0.4, 28), JASNE, -20.7, cy + rz + 3.4, 0).rotation.z = 0.3;
  for (const [x, z, ry] of [[-16.5, 1.5, -0.4], [-23, -1, 2.6]]) {
    const l = dodaj(g, new T.SphereGeometry(2.2, 20, 12).scale(1.5, 0.22, 0.85), LISC, x, cy + rz + 1, z);
    l.rotation.set(0.2, ry, 0.25);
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

// ── Magiczny pył: gwiazdki, iskierki i kolorowe drobinki wirują wokół zabawki ──
const BARWY = [0xffd84d, 0xff8fc4, 0xb99bff, 0x7fe3ff, 0xfff3b0];
function kropka() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "#fff"); gr.addColorStop(0.35, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gr;
  x.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
export function magicznyPyl(scena, ILE = 150) {
  const ladowarka = new T.TextureLoader();
  const obrazek = (n) => { const t = ladowarka.load(adresIkony(n)); t.colorSpace = T.SRGBColorSpace; return t; };
  const tekstury = [obrazek("gwiazdka"), obrazek("iskierka"), kropka()];
  let z = 7;
  const los = (a, b) => a + ((z = (z * 16807) % 2147483647) / 2147483647) * (b - a);
  const lista = Array.from({ length: ILE }, (_, i) => {
    const rodzaj = i % 6 === 0 ? 0 : i % 3 === 0 ? 1 : 2;
    const o = new T.Sprite(new T.SpriteMaterial({ map: tekstury[rodzaj], color: rodzaj === 2 ? BARWY[i % BARWY.length] : 0xffffff, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    o.visible = false;
    scena.add(o);
    return { o, u: los(-1, 1), a: los(0, 6.3), r: los(0.8, 1.5), s: rodzaj === 2 ? los(1.4, 3.6) : los(3.5, 7), po: los(0, 0.45), v: los(0.6, 1.4) };
  });
  const gladko = T.MathUtils.smoothstep;
  // u: 0..1 przebieg czaru; wyjscie: pył rozlatuje się ku górze (znikanie) zamiast zbiegać do zabawki (pojawianie)
  return function czar(u, srodek, pol, wyjscie = false) {
    for (const p of lista) {
      const w = (u - p.po * 0.6) / 0.73;
      p.o.visible = w > 0 && w < 1;
      if (!p.o.visible) continue;
      const kat = p.a + w * 5.5 * p.v;
      const r = 15 * p.r * (wyjscie ? 0.7 + w * 1.3 : 2.3 - 1.5 * gladko(w, 0, 0.6) + gladko(w, 0.65, 1) * 1.2);
      p.o.position.set(
        srodek.x + p.u * pol * (wyjscie ? 1 + w * 0.5 : 1.35 - 0.35 * w),
        srodek.y + Math.sin(kat) * r * 0.75 + (wyjscie ? w * w * 26 * p.v : w * 4),
        srodek.z + Math.cos(kat) * r,
      );
      p.o.scale.setScalar(Math.max(0.01, p.s * Math.sin(Math.PI * w) ** 0.5 * (0.8 + 0.2 * Math.sin(w * 30 + p.a))));
      p.o.material.opacity = Math.min(1, Math.sin(Math.PI * w) * 2);
    }
  };
}
// wyskakuje z lekkim przerośnięciem
export const wyskocz = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2);
