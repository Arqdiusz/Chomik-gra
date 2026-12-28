// Miękkie, jasne otoczenie do odbić: niebo u góry, ciepła ziemia na dole i dwa duże „okna” światła.
// Dzięki niemu gładkie rzeczy (wanna, miska, oczy) mają zabawkowy połysk. Liczone raz, na starcie.
import * as T from "../vendor/three.min.js";

export function otoczenie(renderer) {
  const s = new T.Scene(), geo = new T.SphereGeometry(10, 32, 24), p = geo.attributes.position, kol = [], c = new T.Color();
  const gora = new T.Color(0xcfe6ff), srodek = new T.Color(0xffffff), dol = new T.Color(0xf2cf9f);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 10;
    c.copy(srodek).lerp(y > 0 ? gora : dol, Math.min(1, Math.abs(y) * 1.6));
    kol.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
  s.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  for (const [x, y, z, r, moc] of [[-5, 6, 5, 2.2, 7], [6, 4, 3, 1.2, 4]]) {
    const o = new T.Mesh(new T.CircleGeometry(r, 32), new T.MeshBasicMaterial({ color: new T.Color(moc, moc, moc), side: T.DoubleSide }));
    o.position.set(x, y, z);
    o.lookAt(0, 0, 0);
    s.add(o);
  }
  const g = new T.PMREMGenerator(renderer), wynik = g.fromScene(s, 0.03).texture;
  g.dispose();
  s.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return wynik;
}
