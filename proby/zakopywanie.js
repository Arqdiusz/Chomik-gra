// PRÓBA, nie w grze: głębsze trociny, pod którymi chomik się przekopuje (rozwinięcie kopca).
// Na co dzień przód dna jest zwykły; gdy chomik nurkuje, robi się przezroczysty (`ustaw({ widac })`).
// Trociny same się za nim zasypują, nie zostaje żadna nora. Obrazek robi proby/zakopywanie.cjs.
export const H = 28; // głębokość trocin
const X = 100, Z = 60, R = 16; // obrys klatki, jak w js/klatka.js
export const POD = { x: 24, y: -15.5 }; // gdzie chomik teraz kopie

// jak głęboko trociny są rozsunięte w tym miejscu ścianki: luz wokół chomika i zasypujący się ślad za nim
export function wglab(x, y) {
  const d = Math.hypot((x - POD.x) / 19.5, (y - POD.y) / 10), luz = d < 1 ? 26 * (1 - d ** 2.4) ** 0.6 : 0;
  const t = (POD.x - x) / 62, yS = POD.y + 13 * Math.max(0, t) ** 2.2, e = Math.abs(y - yS) / (10 - 4 * t);
  const slad = t > 0 && t < 1 && e < 1 ? 7 * (1 - t) * (1 - e * e) * (0.75 + 0.25 * Math.sin(x * 0.55)) : 0;
  return Math.max(luz, slad);
}

export function glebokieTrociny(scena, T, BARWY) {
  const los = (a, b) => a + Math.random() * (b - a), ciemny = new T.Color(BARWY.ciemny), jasny = new T.Color(BARWY.jasny), c = new T.Color();
  const grupa = new T.Group();
  scena.add(grupa);
  const barwa = (x, y, glebia) => {
    const s = 0.5 + 0.25 * Math.sin(x * 0.35 + y * 1.1) + 0.2 * Math.sin(y * 0.8 - x * 0.12) + los(-0.2, 0.2);
    return c.copy(ciemny).lerp(jasny, Math.min(1, Math.max(0, s))).multiplyScalar((1 - 0.16 * Math.min(1, -y / H)) * (1 - 0.62 * Math.min(1, glebia / 20)));
  };
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide });
  const siatka = (n, m, punkt, bez = () => false) => {
    const poz = [], kol = [], ind = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const [x, y, z, glebia = 0] = punkt(i / n, j / m);
      poz.push(x, y, z);
      barwa(x + z, y, glebia).toArray(kol, kol.length);
      if (i < n && j < m && !bez(i, j)) {
        const a = j * (n + 1) + i;
        ind.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(poz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    const o = new T.Mesh(g, material);
    o.receiveShadow = o.castShadow = true;
    grupa.add(o);
  };
  const W = X - R, obrys = new T.Shape();
  obrys.moveTo(W, Z); obrys.absarc(W, Z - R, R, Math.PI / 2, 0, true); obrys.lineTo(X, -Z + R); obrys.absarc(W, -Z + R, R, 0, -Math.PI / 2, true);
  obrys.lineTo(-W, -Z); obrys.absarc(-W, -Z + R, R, -Math.PI / 2, -Math.PI, true); obrys.lineTo(-X, Z - R); obrys.absarc(-W, Z - R, R, Math.PI, Math.PI / 2, true);
  const boki = obrys.getSpacedPoints(420);
  // przód z wydrążoną norką i boki wokół
  siatka(300, 66, (u, v) => {
    const x = -W + 2 * W * u, y = 0.6 - (H + 0.6) * v, g = wglab(x, y);
    return [x, y, Z - 1 - g, g];
  });
  const sciana = new T.MeshStandardMaterial({ color: 0xffe9c4, roughness: 0.8, side: T.DoubleSide });
  const scianka = (pkt, z) => {
    const poz = [], ind = [];
    pkt.forEach((p, i) => { poz.push(p.x, 0.6, p.y + z, p.x, -H, p.y + z); if (i) ind.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(poz, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    const m = new T.Mesh(g, sciana);
    m.receiveShadow = m.castShadow = true;
    grupa.add(m);
    return m;
  };
  scianka(boki, 0);
  const przod = scianka([new T.Vector2(-W, Z), new T.Vector2(W, Z)], 0.4);

  // płatki trocin widoczne przez ściankę
  const wzor = new T.SphereGeometry(1, 7, 4), N = 4300, platki = new T.InstancedMesh(wzor, new T.MeshStandardMaterial({ roughness: 0.9 }), N), o = new T.Object3D();
  for (let i = 0; i < N; i++) {
    const x = los(-W, W), y = los(-H + 0.5, 0.5), g = wglab(x, y), z = Z - 1 - g;
    o.position.set(x, y, z);
    o.rotation.set(los(-0.5, 0.5), los(-0.5, 0.5), los(0, 6.3));
    if (g > 1) { // na ściankach luzu płatek leży wzdłuż jej krzywizny
      const nx = wglab(x + 0.4, y) - wglab(x - 0.4, y), ny = wglab(x, y + 0.4) - wglab(x, y - 0.4);
      o.lookAt(x + nx * 1.2, y + ny * 1.2, z + 0.8);
      o.rotateZ(los(0, 6.3));
    }
    o.scale.set(los(1, 2.1), los(0.5, 0.95), 0.28);
    o.updateMatrix();
    platki.setMatrixAt(i, o.matrix);
    platki.setColorAt(i, c.set(BARWY.platki[i % BARWY.platki.length]).multiplyScalar(1 - 0.58 * Math.min(1, g / 20)));
  }
  platki.receiveShadow = true;
  grupa.add(platki);

  // płatki odrzucane łapkami do tyłu i sypiące się z góry
  const lecace = new T.InstancedMesh(wzor, new T.MeshStandardMaterial({ roughness: 0.9 }), 330);
  for (let i = 0; i < 330; i++) {
    const tyl = i < 130, q = Math.random(), a = los(0, 6.3);
    const x = tyl ? POD.x - 9 - q * 26 : POD.x + Math.cos(a) * 19, y = tyl ? POD.y - 7 + 13 * Math.sin(q * 2.6) * los(0.2, 1) : POD.y + Math.sin(a) * 10.5;
    if (i < 230) o.position.set(x + los(-1, 1), Math.max(-H + 1.5, y), Z - (tyl ? los(2, 15) : los(2, 8)));
    else o.position.set(POD.x + los(-19, 17), POD.y - 8.5 + 5 * Math.random() ** 2, Z - los(1.5, 8)); // przysypane łapki
    o.rotation.set(los(0, 6), los(0, 6), los(0, 6));
    o.scale.set(los(1, 1.9), los(0.5, 0.9), 0.28);
    o.updateMatrix();
    lecace.setMatrixAt(i, o.matrix);
    lecace.setColorAt(i, c.set(BARWY.platki[i % BARWY.platki.length]));
  }
  lecace.castShadow = lecace.receiveShadow = true;
  grupa.add(lecace);

  const odblaski = [];
  // szybka, odblaski i rama w kolorze klatki
  const szklo = new T.Mesh(new T.PlaneGeometry(2 * W, H), new T.MeshStandardMaterial({ color: 0xd9f4ff, transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false }));
  szklo.position.set(0, -H / 2, Z + 0.6);
  grupa.add(szklo);
  for (const [x, s] of [[-70, 5], [-61, 2], [70, 4]]) {
    const p = new T.Shape([[0, 0], [s, 0], [s + 13, H - 5], [13, H - 5]].map((q) => new T.Vector2(...q)));
    const m = new T.Mesh(new T.ShapeGeometry(p), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }));
    m.position.set(x - 8, -H + 2.5, Z + 0.8);
    odblaski.push(m);
    grupa.add(m);
  }
  const rama = new T.MeshStandardMaterial({ color: 0x6fd3cf, roughness: 0.8 }), dol = new T.CatmullRomCurve3(obrys.getSpacedPoints(256).concat(new T.Vector2(-W + 0.5, Z)).slice(0, -1).map((p) => new T.Vector3(p.x, 0, p.y)).concat(Array.from({ length: 40 }, (_, i) => new T.Vector3(-W + (2 * W * (i + 1)) / 41, 0, Z))), true);
  const listwa = new T.Mesh(new T.TubeGeometry(dol, 260, 3, 14, true), rama);
  listwa.position.y = -H;
  listwa.castShadow = true;
  grupa.add(listwa);
  for (const x of [-W, W]) {
    const s = new T.Mesh(new T.CapsuleGeometry(1.6, H, 6, 14), rama);
    s.position.set(x, -H / 2, Z);
    grupa.add(s);
  }
  const lampka = new T.PointLight(0xffd9a0, 260, 60, 1.7); // żeby pod spodem było ciepło, a nie ciemno
  lampka.position.set(POD.x, POD.y + 2, Z + 4);
  grupa.add(lampka);
  return { ustaw: ({ widac }) => { przod.visible = !widac; for (const m of odblaski) m.visible = widac; lampka.visible = lecace.visible = widac; } };
}
