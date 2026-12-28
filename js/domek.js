// Drewniany domek z bali. Ziemia to y = 0, wejście patrzy w +z.
import * as T from "../vendor/three.min.js";

const mat = (color, inne = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8, ...inne });
const kula = (r) => new T.SphereGeometry(r, 32, 20);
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
// Wejście: miękka rama w kształcie łuku od z0 do z1 i ciemne wnętrze.
function wejscie(rodzic, kolor, z0, z1, w = 7, h = 5.4, grubosc = 1.7) {
  const s = luk(w + grubosc, h);
  s.holes.push(luk(w, h, T.Path));
  dodaj(rodzic, new T.ExtrudeGeometry(s, { depth: z1 - z0, bevelSize: 0.5, bevelThickness: 0.6, bevelSegments: 5, curveSegments: 72 }), kolor, 0, 0, z0);
  dodaj(rodzic, new T.ShapeGeometry(luk(w + 0.3, h), 28), new T.MeshBasicMaterial({ color: CIEMNO }), 0, 0, z1 - 0.9);
}

export function zbudujDomek() {
  const d = new T.Group(), DREWNO = [0xf0bd7c, 0xe8ae69, 0xf5c88d], W = 15, G = 12;
  // ściany z okrągłych bali o jaśniejszych końcach
  const bale = [], konce = [];
  const bal = (dl, k, x, y, z, bok) => {
    bale.push([DREWNO[k % 3], [x, y, z], [bok ? Math.PI / 2 : 0, 0, bok ? 0 : Math.PI / 2], [1, dl / 30, 1]]);
    for (const s of [-1, 1]) konce.push([0xffe3b3, [x + (bok ? 0 : s * (dl / 2 + 1.3)), y, z + (bok ? s * (dl / 2 + 1.3) : 0)], [0, 0, 0], bok ? [1.25, 1.25, 0.63] : [0.63, 1.25, 1.25]]);
  };
  for (let i = 0; i < 6; i++) {
    const y = 1.7 + i * 3;
    for (const s of [-1, 1]) {
      bal(W * 2 + 3, i, 0, y, s * G, false);
      bal(G * 2 + 3, i + 1, s * W, y + 0.3, 0, true);
    }
  }
  wiele(d, new T.CapsuleGeometry(1.75, 30, 8, 18), bale);
  wiele(d, kula(1), konce);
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
