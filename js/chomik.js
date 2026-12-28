// Gładki, zabawkowy chomik z prostych brył. Przód to +z, łapki stoją na y = 0.
import * as T from "../vendor/three.min.js";

const FUR = 0xf2a04a, DARK = 0xc9752f, CREAM = 0xfff3dc, PINK = 0xf59bab, BLK = 0x2a1d18, SEED = 0x55453a, BABY = 0xf8c9a4;
export const ETAPY = ["Maluszek", "Podrostek", "Dorosły chomik"];

const mat = (kolor, inne = {}) => new T.MeshStandardMaterial({ color: kolor, roughness: 0.75, ...inne });
const kula = new T.SphereGeometry(1, 32, 24);
function owal(rodzic, m, sx, sy, sz, x, y, z) {
  const o = new T.Mesh(kula, m);
  o.scale.set(sx, sy, sz);
  o.position.set(x, y, z);
  o.castShadow = true;
  rodzic.add(o);
  return o;
}

// Sierść malowana na jednej bryle: brzuszek, policzki i strzałka na czole.
function cialo(etap, rx, ry, rz) {
  const g = new T.SphereGeometry(1, 96, 72), p = g.attributes.position, kolory = [];
  const futro = new T.Color(etap ? FUR : BABY), krem = new T.Color(etap ? CREAM : 0xffe2c8), c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const plama = (cx, cy, a, b) => 1 - Math.hypot((x - cx) / a, (y - cy) / b); // > 0 w środku
    let w = -1;
    if (z > 0) {
      w = plama(0, -0.55, 0.62, 0.55); // brzuszek
      if (etap === 2) w = Math.max(w, plama(-0.48, -0.08, 0.45, 0.34), plama(0.48, -0.08, 0.45, 0.34), plama(0, 0.3, 0.13, 0.65));
      else if (etap === 1) w = Math.max(w, plama(0, -0.1, 0.5, 0.3));
    }
    c.copy(futro).lerp(krem, T.MathUtils.smoothstep(w, -0.04, 0.06));
    kolory.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(kolory, 3));
  const m = new T.Mesh(g, mat(0xffffff, { vertexColors: true }));
  m.scale.set(rx, ry, rz);
  m.castShadow = true;
  return m;
}

export function zbudujChomika(etap) {
  const [rx, ry, rz] = [[5.6, 5.2, 5], [7, 7.2, 6.2], [9.6, 8.8, 7.8]][etap];
  const cy = ry + 1, grupa = new T.Group(), tulow = new T.Group();
  grupa.add(tulow);
  const b = cialo(etap, rx, ry, rz);
  b.position.y = cy;
  tulow.add(b);

  // punkt na przedniej powierzchni ciała (u, v w skali -1..1)
  const naPrzodzie = (u, v, wysun = 0) => [u * rx, cy + v * ry, Math.sqrt(Math.max(0, 1 - u * u - v * v)) * rz + wysun];
  const futro = mat(etap ? DARK : BABY), roz = mat(PINK), oko = mat(BLK, { roughness: 0.15 }),
    blik = new T.MeshBasicMaterial({ color: 0xffffff });

  for (const s of [-1, 1]) {
    const ur = [2, 2.6, 3][etap];
    const ucho = new T.Group();
    ucho.position.set(s * rx * 0.62, cy + ry * 0.78, 0);
    ucho.rotation.z = -s * 0.45;
    owal(ucho, futro, ur, ur * 1.1, ur * 0.45, 0, ur * 0.3, 0);
    owal(ucho, roz, ur * 0.62, ur * 0.72, ur * 0.2, 0, ur * 0.3, ur * 0.38);
    tulow.add(ucho);

    const o = [1.15, 1.35, 1.55][etap];
    const [x, y, z] = naPrzodzie(s * 0.4, 0.2, -o * 0.25);
    owal(tulow, oko, o, o * 1.15, o * 0.7, x, y, z);
    owal(tulow, blik, o * 0.32, o * 0.32, o * 0.2, x - o * 0.3, y + o * 0.45, z + o * 0.66);
    owal(tulow, blik, o * 0.14, o * 0.14, o * 0.1, x + o * 0.35, y - o * 0.3, z + o * 0.66);

    // rumieńce i przednie łapki
    owal(tulow, mat(PINK, { transparent: true, opacity: 0.55 }), rx * 0.13, ry * 0.08, 0.5, ...naPrzodzie(s * 0.66, -0.06, -0.15));
    owal(tulow, roz, rx * 0.13, rx * 0.12, rx * 0.14, ...naPrzodzie(s * 0.2, -0.42, 0.4));
  }
  // nos i pyszczek
  owal(tulow, roz, rx * 0.09, rx * 0.065, rx * 0.07, ...naPrzodzie(0, 0.04, 0.2));
  for (const s of [-1, 1]) {
    const luk = new T.Mesh(new T.TorusGeometry(rx * 0.075, rx * 0.018, 8, 16, Math.PI), mat(BLK));
    luk.position.set(...naPrzodzie(s * 0.074, -0.075, 0.12));
    luk.rotation.z = Math.PI;
    tulow.add(luk);
  }
  owal(tulow, mat(PINK), 1.2, 1.2, 1.6, 0, cy - ry * 0.45, -rz); // ogonek
  if (etap === 2) owal(tulow, mat(SEED), 1.2, 2.2, 0.8, ...naPrzodzie(0, -0.44, 1)); // pestka

  const nogi = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]])
    nogi.push(owal(grupa, roz, rx * 0.2, 1.4, rx * 0.3, sx * rx * 0.48, 1.4, sz * rz * 0.6));
  return { grupa, tulow, nogi, wysokosc: cy + ry + 2 };
}
