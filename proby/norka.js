// PRÓBA, nie w grze: głębokie trociny za przezroczystą ścianką i norka z chomikiem w środku.
// Dokłada się do działającej gry: `glebokieTrociny(scena, T, barwy, smakolyk)`; obrazek robi proby/norka.cjs.
export const H = 36; // głębokość trocin
const X = 100, Z = 60, R = 16; // obrys klatki, jak w js/klatka.js

// norka: korytarze [x, y, promień] i komory [x, y, promień x, promień y, głębokość]
const KORYTARZE = [[[-46, 1, 8.5], [-41, -8, 8.5], [-30, -15, 8.2], [-14, -18.5, 8.5], [2, -19, 9]], [[26, -18, 8.5], [42, -15, 8], [60, -14, 9.5]], [[-30, -15, 7], [-45, -23, 6.5], [-56, -25, 7]]];
export const KOMORY = { gniazdo: [12, -19.5, 21, 13, 27], spizarnia: [-61, -24, 12, 8, 15], kopanie: [62, -14, 11, 10, 20] };

const odcinek = (x, y, [ax, ay, ar], [bx, by, br]) => {
  const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t) / (ar + (br - ar) * t);
};
// jak głęboko w trociny sięga norka w tym miejscu ścianki (0 = nie ma jej)
export function wglab(x, y) {
  let g = 0;
  const zmiesc = (d, D) => { if (d < 1) g = Math.max(g, D * Math.sqrt(1 - d ** 2.6)); };
  for (const k of KORYTARZE) for (let i = 1; i < k.length; i++) zmiesc(odcinek(x, y, k[i - 1], k[i]), 15);
  for (const [cx, cy, rx, ry, D] of Object.values(KOMORY)) zmiesc(Math.hypot((x - cx) / rx, (y - cy) / ry), D);
  return g;
}

export function glebokieTrociny(scena, T, BARWY, smakolyk) {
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
  siatka(420, 16, (u, v) => { const p = boki[Math.round(u * 420)]; return [p.x * 0.99, 0.6 - (H + 0.6) * v, p.y * 0.985]; });

  // płatki trocin widoczne przez ściankę
  const wzor = new T.SphereGeometry(1, 7, 4), N = 5200, platki = new T.InstancedMesh(wzor, new T.MeshStandardMaterial({ roughness: 0.9 }), N), o = new T.Object3D();
  for (let i = 0; i < N; i++) {
    const naBoku = i > 4300;
    let x = los(-W, W), y = los(-H + 0.5, 0.5), g = wglab(x, y), z = Z - 1 - g;
    if (naBoku) { const p = boki[Math.floor(los(0, 420))]; x = p.x * 0.992; z = p.y * 0.988; g = 0; }
    o.position.set(x, y, z);
    o.rotation.set(los(-0.5, 0.5), naBoku ? Math.atan2(x, z) : los(-0.5, 0.5), los(0, 6.3));
    if (g > 1) { // na ściankach norki płatek leży wzdłuż jej krzywizny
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

  // miękkie posłanie w gnieździe
  const [gx, gy] = KOMORY.gniazdo, puch = new T.InstancedMesh(wzor, new T.MeshStandardMaterial({ roughness: 0.9 }), 420);
  for (let i = 0; i < 420; i++) {
    const a = los(0, 6.3), r = Math.sqrt(Math.random()), px = gx + Math.cos(a) * r * 16, pz = Z - 12 + Math.sin(a) * r * 9;
    o.position.set(px, gy - 10.6 + 3.4 * r ** 4 + los(-0.5, 0.7), pz);
    o.rotation.set(los(-1, 1), los(0, 6), los(-0.6, 0.6));
    o.scale.set(los(1.2, 2.4), 0.3, los(0.5, 1));
    o.updateMatrix();
    puch.setMatrixAt(i, o.matrix);
    puch.setColorAt(i, c.set(BARWY.platki[i % 2]).lerp(new T.Color(0xffffff), 0.35));
  }
  puch.receiveShadow = true;
  grupa.add(puch);

  // wejście do norki na powierzchni: ciemny otwór z wałkiem wykopanych trocin
  const otwor = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x7a4f2c }));
  otwor.scale.set(9, 1, 7);
  otwor.position.set(-46, 2.6, Z - 15);
  grupa.add(otwor);
  const walek = new T.InstancedMesh(wzor, new T.MeshStandardMaterial({ roughness: 0.9 }), 420);
  for (let i = 0; i < 420; i++) {
    const a = los(0, 6.3), r = los(0.92, 1.45);
    o.position.set(-46 + Math.cos(a) * r * 9, 1.6 + 2.6 * Math.sin(((r - 0.92) / 0.53) * Math.PI) + los(0, 0.5), Z - 15 + Math.sin(a) * r * 7);
    o.rotation.set(los(-0.7, 0.7), los(0, 6), los(-0.7, 0.7));
    o.scale.set(los(1, 2.1), 0.3, los(0.5, 0.95));
    o.updateMatrix();
    walek.setMatrixAt(i, o.matrix);
    walek.setColorAt(i, c.set(BARWY.platki[i % BARWY.platki.length]));
  }
  walek.castShadow = walek.receiveShadow = true;
  grupa.add(walek);

  // spiżarnia: odłożone przysmaki
  const [sx, sy] = KOMORY.spizarnia;
  ["orzeszek", "slonecznik", "marchew", "kukurydza", "groszek", "slonecznik", "laskowy", "dynia", "groszek"].forEach((n, i) => {
    const s = smakolyk(n);
    s.position.set(sx - 7 + (i % 5) * 3.4 + (i > 4 ? 1.6 : 0), sy - 5 + (i > 4 ? 2.7 : 0), Z - 5.5 - (i % 2) * 1.6);
    s.scale.setScalar(1.2);
    s.rotation.set(los(-0.4, 0.4), los(-0.6, 0.6), los(-1, 1));
    s.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; });
    grupa.add(s);
  });

  // szybka, odblaski i rama w kolorze klatki
  const szklo = new T.Mesh(new T.PlaneGeometry(2 * W, H), new T.MeshStandardMaterial({ color: 0xd9f4ff, transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false }));
  szklo.position.set(0, -H / 2, Z + 0.6);
  grupa.add(szklo);
  for (const [x, s] of [[-70, 5], [-61, 2], [74, 4]]) {
    const p = new T.Shape([[0, 0], [s, 0], [s + 13, H - 5], [13, H - 5]].map((q) => new T.Vector2(...q)));
    const m = new T.Mesh(new T.ShapeGeometry(p), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }));
    m.position.set(x - 8, -H + 2.5, Z + 0.8);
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
  // ciepłe światełko, żeby w norce było przytulnie, a nie ciemno
  for (const [x, y, z, moc] of [[gx, gy + 3, Z + 2, 300], [sx, sy + 3, Z + 2, 130], [62, -13, Z + 2, 170]]) {
    const l = new T.PointLight(0xffd9a0, moc, 60, 1.7);
    l.position.set(x, y, z);
    grupa.add(l);
  }
  return grupa;
}
