// Portrety zwierzątek do wyboru (js/wybieranie.js), po jednym na każdą fazę wzrostu, oraz myśli o gniazdku i kupce liści.
// Uruchomić po zmianie wyglądu zwierzątka, przy włączonym serwerze: node ikony/portrety.cjs [adres]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const ADRES = process.argv[2] ?? "http://127.0.0.1:8794/";
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] }), pg = await b.newPage();
  await pg.goto(ADRES + "manifest.webmanifest");
  const w = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8").match(/gra\.js(\?v=\d+)/)[1];
  const obrazki = await pg.evaluate(async (w) => {
    const T = await import("/vendor/three.min.js"), { GATUNKI } = await import("/js/gatunki.js" + w), { zbudujZwierzatko } = await import("/js/zwierzatko.js" + w);
    const { otoczenie } = await import("/js/otoczenie.js" + w), { wczytajSiatke } = await import("/js/zapas.js" + w), { ZWIERZETA } = await import("/js/opieka.js" + w), { przebierz, KOPCE, PROFILE } = await import("/js/kopce.js" + w);
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), out = {}, R = 576;
    r.setSize(R, R);
    r.toneMapping = T.NeutralToneMapping;
    r.toneMappingExposure = 1.08;
    const swiat = otoczenie(r);
    const scena = () => {
      const s = new T.Scene(), sl = new T.DirectionalLight(0xffedd0, 2.4);
      sl.position.set(-45, 80, 80);
      s.add(sl, new T.HemisphereLight(0xf2f6ff, 0xffe4d0, 1.35));
      s.environment = swiat;
      s.environmentIntensity = 0.5;
      return s;
    };
    const zapisz = (nazwa, W, wytnij) => {
      const m = document.createElement("canvas"), z = document.createElement("canvas"), x = m.getContext("2d");
      m.width = m.height = W;
      z.width = z.height = R;
      z.getContext("2d").drawImage(r.domElement, 0, 0);
      x.imageSmoothingQuality = "high";
      {
        const px = z.getContext("2d").getImageData(0, 0, R, R).data;
        let [x0, y0, x1, y1] = [R, R, 0, 0];
        for (let i = 0; i < R * R; i++) if (px[i * 4 + 3] > 20) { const a = i % R, c = (i / R) | 0; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, c); y1 = Math.max(y1, c); }
        if (!wytnij) { // sama główka: od czubka uszu w dół
          const bok = R * 0.74;
          x.drawImage(z, R / 2 - bok / 2, y0 - bok * 0.1, bok, bok, 0, 0, W, W);
          return void (out[nazwa] = m.toDataURL("image/webp", 0.9));
        }
        m.height = Math.round((W * (y1 - y0)) / (x1 - x0));
        x.drawImage(z, x0, y0, x1 - x0, y1 - y0, 0, 0, W, m.height);
      }
      out[nazwa] = m.toDataURL("image/webp", 0.9);
    };
    for (const n of ZWIERZETA) for (const e of [0, 1, 2]) {
      const g = GATUNKI[n];
      await wczytajSiatke((g.etapy?.[e]?.bryla ?? g.bryla).plik);
      const s = scena(), z = zbudujZwierzatko(g, e), k = new T.PerspectiveCamera(16, 1, 1, 900);
      for (let i = 0; i < 40; i++) z.poza({ t: 1, siad: 0 }, 0.03);
      z.grupa.rotation.y = -0.32;
      s.add(z.grupa);
      s.updateMatrixWorld(true);
      const c = z.pyszczek.clone().applyAxisAngle(new T.Vector3(0, 1, 0), -0.32), h = z.skala; // główka na środku, trochę nad pyszczkiem
      k.position.set(c.x, c.y + 14 * h, c.z + 104 * h);
      k.lookAt(c.x, c.y - 1 * h, c.z);
      r.render(s, k);
      zapisz(`portret-${n}-${e}`, 192);
    }
    for (const n of ["gniazdko", "liscie"]) {
      const s = scena(), k = new T.PerspectiveCamera(20, 1, 1, 900), K = { x: 0, z: 0, ...KOPCE[n], rodzaj: n };
      const wys = (x, z) => { const d = Math.hypot(x, z * 1.15) / K.r; return d < 1 ? PROFILE[n](d) * K.h : 0; };
      const g = new T.PlaneGeometry(80, 80, 120, 120).rotateX(-Math.PI / 2), p = g.attributes.position, idx = [];
      for (let i = 0; i < p.count; i++) p.setY(i, wys(p.getX(i), p.getZ(i)));
      for (let i = 0; i < g.index.count; i += 3) if ([0, 1, 2].every((j) => p.getY(g.index.getX(i + j)) > 0.6)) idx.push(...[0, 1, 2].map((j) => g.index.getX(i + j)));
      g.setIndex(idx);
      g.computeVertexNormals();
      s.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: K.gora, roughness: 0.9 })));
      const q = przebierz(n, s);
      q.ulozNa(K, wys);
      q.ruch(0.01, wys);
      k.position.set(0, 90, 190);
      k.lookAt(0, 7, 0);
      r.render(s, k);
      zapisz(`mysl-${n}`, 160, true);
    }
    return out;
  }, w);
  for (const [n, d] of Object.entries(obrazki)) fs.writeFileSync(path.join(__dirname, "ui", `${n}.webp`), Buffer.from(d.split(",")[1], "base64"));
  await b.close();
})();
