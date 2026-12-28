// Chomik-zwierzątko: tułów, głowa z pyszczkiem, łapki, ogonek. Przód to +z, ziemia to y = 0.
// Tułów i głowa to jedna gładka skóra naciągnięta na kilka zlanych ze sobą owali (bryla).
import * as T from "../vendor/three.min.js";

export const ETAPY = ["Maluszek", "Podrostek", "Dorosły chomik"];
const FUTRO = [0xffcf9e, 0xffb765, 0xf9a54a], GRZBIET = [0xf9bf88, 0xf09c48, 0xe0832f],
  KREM = 0xfffaf0, ROZ = 0xffa3b5, OKO = 0x2b1a1c;
const { smoothstep, lerp } = T.MathUtils;

const zlej = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const owalSdf = (p, [cx, cy, cz], [a, b, c]) => {
  const x = p.x - cx, y = p.y - cy, z = p.z - cz;
  const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
  return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(a, b, c);
};
const ksztalt = (owale, k) => (p) => owale.reduce((d, [s, r]) => (d === null ? owalSdf(p, s, r) : zlej(d, owalSdf(p, s, r), k)), null);

// punkt na skórze w kierunku `kier` od środka
function naSkorze(sdf, srodek, kier, wysun = 0) {
  const d = kier.clone().normalize(), p = new T.Vector3();
  let a = 0, b = 30;
  for (let i = 0; i < 20; i++) {
    const m = (a + b) / 2;
    if (sdf(p.copy(d).multiplyScalar(m).add(srodek)) < 0) a = m; else b = m;
  }
  return p.copy(d).multiplyScalar(a + wysun).add(srodek);
}
function bryla(sdf, srodek, kolor, material) {
  const g = new T.SphereGeometry(1, 96, 72), pos = g.attributes.position, nor = g.attributes.normal, col = [];
  const d = new T.Vector3(), n = new T.Vector3(), q = new T.Vector3(), c = new T.Color(), e = 0.05;
  for (let i = 0; i < pos.count; i++) {
    const p = naSkorze(sdf, srodek, d.fromBufferAttribute(pos, i));
    ["x", "y", "z"].forEach((o) => {
      q.copy(p)[o] += e;
      n[o] = sdf(q);
      q[o] -= 2 * e;
      n[o] -= sdf(q);
    });
    n.normalize();
    pos.setXYZ(i, p.x, p.y, p.z);
    nor.setXYZ(i, n.x, n.y, n.z);
    kolor(p, c);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  const m = new T.Mesh(g, material);
  m.castShadow = true;
  return m;
}

const kula = new T.SphereGeometry(1, 24, 18);
kula.userData.wspolna = true;
function owal(rodzic, m, [sx, sy, sz], [x, y, z]) {
  const o = new T.Mesh(kula, m);
  o.scale.set(sx, sy, sz);
  o.position.set(x, y, z);
  o.castShadow = true;
  rodzic.add(o);
  return o;
}
const v3 = (x, y, z) => new T.Vector3(x, y, z);

export function zbudujChomika(etap) {
  const skala = [0.52, 0.72, 0.92][etap], duzaGlowa = [1.32, 1.14, 1.02][etap];
  const futroMat = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.9, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new T.Color(0xffe2bd) });
  const gladkie = new T.MeshPhysicalMaterial({ color: GRZBIET[etap], roughness: 0.9, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new T.Color(0xffe2bd) });
  const roz = new T.MeshStandardMaterial({ color: ROZ, roughness: 0.6 });
  const futro = new T.Color(FUTRO[etap]), grzbiet = new T.Color(GRZBIET[etap]), krem = new T.Color(KREM);

  const grupa = new T.Group(), cialo = new T.Group(), tulow = new T.Group(), glowa = new T.Group();
  grupa.scale.setScalar(skala);
  grupa.add(cialo);
  cialo.add(tulow);
  tulow.add(glowa);

  // ── Tułów: zadek z udami, brzuszek, pierś ──
  const cialoSdf = ksztalt([
    [[0, 0.4, 0], [6.6, 6.2, 6.8]],
    [[0, 0, 7], [5.7, 5.3, 6.4]],
    [[-4.7, -1.8, 0.6], [2.9, 3.8, 4.4]],
    [[4.7, -1.8, 0.6], [2.9, 3.8, 4.4]],
  ], 3);
  tulow.add(bryla(cialoSdf, v3(0, 0, 3), (p, c) => {
    c.copy(futro).lerp(grzbiet, smoothstep(p.y, 2.5, 6) * 0.9);
    c.lerp(krem, smoothstep(-p.y + p.z * 0.12 - Math.abs(p.x) * 0.25, 0.9, 2));
  }, futroMat));
  const ogonek = owal(tulow, roz, [0.75, 0.75, 1.5], [0, -0.6, -7.2]);
  ogonek.rotation.x = 0.4;

  // ── Głowa ──
  glowa.scale.setScalar(duzaGlowa);
  const S = v3(0, 0, 0);
  const glowaSdf = ksztalt([
    [[0, 0.3, 0], [5.6, 5.1, 5.4]],
    [[-3.3, -1.9, 1.5], [3.1, 2.7, 3.2]],
    [[3.3, -1.9, 1.5], [3.1, 2.7, 3.2]],
    [[0, -1.2, 4.6], [2.5, 2, 2.6]],
  ], 2.4);
  glowa.add(bryla(glowaSdf, S, (p, c) => {
    c.copy(futro).lerp(grzbiet, smoothstep(p.y - p.z * 0.35, 1.5, 4.5) * 0.8);
    const policzki = smoothstep(-p.y + Math.max(0, p.z) * 0.22 - 0.1, 0.4, 1.3);
    const strzalka = smoothstep(1.35 - p.y * 0.2 - Math.abs(p.x), 0, 0.45) * smoothstep(p.z, 0, 2);
    c.lerp(krem, Math.max(policzki, strzalka * [0, 0.6, 1][etap]));
  }, futroMat));

  const okoMat = new T.MeshStandardMaterial({ color: OKO, roughness: 0.12 }), blik = new T.MeshBasicMaterial({ color: 0xffffff });
  const rumieniec = new T.MeshStandardMaterial({ color: 0xff9aae, transparent: true, opacity: 0.6, roughness: 1 });
  const wasMat = new T.MeshBasicMaterial({ color: 0xb98a68 });
  const oczy = [], uszy = [];
  for (const s of [-1, 1]) {
    // oko patrzy w bok i do przodu, jak u gryzonia
    const oko = new T.Group();
    oko.position.copy(naSkorze(glowaSdf, S, v3(s * 0.62, 0.2, 0.86), -0.2));
    oko.rotation.set(-0.22, s * 0.62, 0, "YXZ");
    owal(oko, okoMat, [1.25, 1.4, 0.8], [0, 0, 0]);
    owal(oko, blik, [0.42, 0.45, 0.2], [-0.35, 0.55, 0.66]);
    owal(oko, blik, [0.17, 0.17, 0.1], [0.4, -0.45, 0.68]);
    const luk = new T.Mesh(new T.TorusGeometry(0.95, 0.2, 10, 20, Math.PI), okoMat); // wesołe, zamknięte oko
    luk.position.copy(oko.position).add(v3(s * 0.25, -0.2, 0.55));
    luk.rotation.copy(oko.rotation);
    glowa.add(oko, luk);
    oczy.push([oko, luk]);

    const ucho = new T.Group();
    ucho.position.copy(naSkorze(glowaSdf, S, v3(s * 0.72, 0.9, -0.25), -0.6));
    ucho.rotation.set(-0.1, s * 0.35, -s * 0.5);
    owal(ucho, gladkie, [1.9, 2.1, 0.6], [0, 1.5, 0]);
    owal(ucho, roz, [1.25, 1.45, 0.35], [0, 1.45, 0.38]);
    glowa.add(ucho);
    uszy.push(ucho);

    const r = owal(glowa, rumieniec, [1.05, 0.7, 0.25], naSkorze(glowaSdf, S, v3(s * 0.85, -0.22, 0.75), -0.05).toArray());
    r.rotation.y = s * 0.85;

    for (const [kat, dl] of [[0.28, 4.4], [0.02, 4.8], [-0.25, 4.2]]) {
      const was = new T.Mesh(new T.CylinderGeometry(0.02, 0.055, dl, 5).translate(0, dl / 2, 0), wasMat);
      was.position.copy(naSkorze(glowaSdf, S, v3(s * 0.32, -0.24 + kat * 0.2, 1), -0.1));
      was.rotation.set(0.15, 0, -s * (Math.PI / 2 - kat));
      glowa.add(was);
    }
    const usmiech = new T.Mesh(new T.TorusGeometry(0.5, 0.1, 8, 14, Math.PI), okoMat);
    usmiech.position.copy(naSkorze(glowaSdf, S, v3(s * 0.075, -0.3, 1), 0));
    usmiech.rotation.set(0.25, s * 0.2, Math.PI);
    glowa.add(usmiech);
  }
  const nos = owal(glowa, roz, [0.75, 0.52, 0.5], naSkorze(glowaSdf, S, v3(0, -0.1, 1), 0).toArray());
  const jezyk = owal(glowa, new T.MeshStandardMaterial({ color: 0xff7f98 }), [0.45, 0.2, 0.9], naSkorze(glowaSdf, S, v3(0, -0.36, 1), 0.1).toArray());

  // ── Łapki ──
  const paluszki = (g, y, z, r, szer) => [-1, 0, 1].forEach((i) => owal(g, roz, [r, r * 0.8, r * 1.2], [i * szer, y, z - Math.abs(i) * 0.2]));
  const przednie = [], tylne = [];
  for (const s of [-1, 1]) {
    const l = new T.Group();
    l.position.set(s * 3, -2.6, 9.2);
    const ramie = new T.Mesh(new T.CapsuleGeometry(1.25, 1.2, 6, 16), new T.MeshStandardMaterial({ color: etap ? KREM : FUTRO[0], roughness: 0.9 }));
    ramie.position.y = -0.7;
    ramie.castShadow = true;
    l.add(ramie);
    owal(l, roz, [1, 0.7, 1.2], [0, -2.3, 0.4]);
    paluszki(l, -2.4, 1.4, 0.38, 0.6);
    tulow.add(l);
    przednie.push(l);

    const n = new T.Group();
    n.position.set(s * 4.6, 0.75, -3.6);
    n.rotation.y = s * 0.2;
    owal(n, roz, [1.35, 0.8, 2.8], [0, 0, 0.6]);
    paluszki(n, -0.1, 3.2, 0.5, 0.8);
    cialo.add(n);
    tylne.push(n);
  }

  // Poza: siad 0 = na czterech łapach, 1 = słupek; krok 0..1 = siła chodu; mycie 0..1
  function poza({ siad = 0, krok = 0, faza = 0, t = 0, mycie = 0, wech = 0, skret = 0, pije = 0, radosc = 0, tarza = 0 }) {
    // tarzanie: obrót na plecki wokół środka tułowia i wiercenie się
    const fik = tarza * (Math.PI + Math.sin(t * 6) * 0.55), SR = 5.6;
    cialo.rotation.z = fik;
    cialo.position.set(Math.sin(fik) * SR, (1 - Math.cos(fik)) * SR, 0);
    const kat = -1.0 * siad, oddech = Math.sin(t * 3) * 0.012;
    tulow.position.set(0, 5.6 + siad * 0.7 + krok * Math.abs(Math.sin(faza)) * 0.5, -5);
    tulow.rotation.set(kat + Math.sin(faza * 2) * 0.02 * krok, 0, Math.sin(faza) * 0.05 * krok);
    tulow.scale.set(1 + oddech, 1 + oddech, 1);
    glowa.position.set(0, lerp(2.6, 1.6, siad), lerp(12.2, 11.6, siad));
    glowa.rotation.set(-kat * 0.95 + wech * (0.3 + Math.sin(t * 11) * 0.07) + mycie * (0.16 + Math.sin(t * 9) * 0.1) + pije * Math.sin(t * 12) * 0.05,
      skret, mycie * Math.sin(t * 4.5) * 0.16 + radosc * Math.sin(t * 8) * 0.12);
    przednie.forEach((l, i) => {
      const s = i ? 1 : -1, f = Math.sin(faza + (i ? Math.PI : 0));
      l.position.set(s * lerp(3, 2.7, siad), lerp(-2.6, -3.7, siad) - mycie * 0.8, lerp(9.2, 7.2, siad) + mycie * 1.6);
      l.rotation.set(f * 0.55 * krok - siad * 0.25 - mycie * (1.15 + Math.sin(t * 9 + i) * 0.3), 0, -s * siad * 0.35);
      tylne[i].position.y = 0.75 + Math.max(0, -f) * 0.9 * krok;
      tylne[i].position.z = -3.6 + siad * 1.6 - Math.cos(faza + (i ? Math.PI : 0)) * 1.3 * krok;
      uszy[i].rotation.x = -0.1 + Math.max(0, Math.sin(t * 1.3 + i * 0.4) - 0.96) * 8 * Math.sin(t * 40) * 0.3;
    });
    const mruga = t % 3.7 < 0.13 ? 0.1 : 1;
    const wesole = Math.max(radosc, mycie, tarza) > 0.5;
    oczy.forEach(([oko, luk]) => {
      oko.visible = !wesole;
      luk.visible = wesole;
      oko.scale.y = mruga;
    });
    nos.scale.x = 0.75 + Math.sin(t * 14) * 0.05;
    jezyk.visible = pije > 0.5;
    jezyk.scale.z = 0.7 + Math.sin(t * 12) * 0.4;
  }
  // gdzie jest pyszczek, gdy chomik siedzi (do ustawienia rurki poidełka)
  poza({ siad: 1 });
  grupa.updateMatrixWorld(true);
  const pyszczek = jezyk.getWorldPosition(v3(0, 0, 0));
  return { grupa, poza, pyszczek, skala, wysokosc: 25 * skala };
}
