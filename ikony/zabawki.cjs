// Obrazki zabawek do wyboru pod gwiazdką, robione z modeli w grze (js/dodatki/zabawki.js).
// Piłeczka, która leży w klatce na stałe, dostaje obrazek do chmurki (mysl-pilka).
// Uruchomić po zmianie modelu, przy włączonym serwerze: node ikony/zabawki.cjs [adres]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const ADRES = process.argv[2] ?? "http://127.0.0.1:8794/";
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] }), pg = await b.newPage();
  await pg.goto(ADRES + "manifest.webmanifest");
  const obrazki = await pg.evaluate(async () => {
    const T = await import("/vendor/three.min.js"), w = Date.now(), { ZABAWKI, pilka } = await import("/js/dodatki/zabawki.js?ikony" + w), { otoczenie } = await import("/js/otoczenie.js?ikony" + w);
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), out = {};
    r.setSize(576, 576);
    r.toneMapping = T.NeutralToneMapping;
    r.toneMappingExposure = 1.12;
    for (const [n, Z] of Object.entries({ ...ZABAWKI, pilka: { zbuduj: pilka } })) {
      const s = new T.Scene(), k = new T.PerspectiveCamera(22, 1, 1, 900), g = Z.zbuduj(), sl = new T.DirectionalLight(0xffedd0, 2.7);
      sl.position.set(-60, 90, 70);
      s.add(g, sl, new T.HemisphereLight(0xe9f2ff, 0xffdfc4, 1.25));
      s.environment = otoczenie(r);
      s.environmentIntensity = 0.5;
      g.userData.ustaw?.({ kat: n === "hustawka" ? 0.3 : n === "rownowaznia" ? 0.24 : 0, ugiecie: 0 });
      g.rotation.y = n === "tunel" ? 0.55 : n === "hustawka" ? 0.6 : 0.45;
      s.updateMatrixWorld(true);
      const pud = new T.Box3().setFromObject(g, true), c = pud.getCenter(new T.Vector3()), R = pud.getSize(new T.Vector3());
      const d = Math.max(R.x, R.y, R.z * 0.8) * 3.6;
      k.position.set(c.x, c.y + d * 0.36, c.z + d * 0.93);
      k.lookAt(c);
      r.render(s, k);
      // przycięcie do samej zabawki, żeby w okrągłym przycisku była jak największa
      const z = document.createElement("canvas"), zx = z.getContext("2d");
      z.width = z.height = 576;
      zx.drawImage(r.domElement, 0, 0);
      const px = zx.getImageData(0, 0, 576, 576).data;
      let [x0, y0, x1, y1] = [576, 576, 0, 0];
      for (let i = 0; i < 576 * 576; i++) if (px[i * 4 + 3] > 20) { const x = i % 576, y = (i / 576) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const bok = Math.max(x1 - x0, y1 - y0), sk = (n === "hustawka" ? 172 : 184) / bok;
      const m = document.createElement("canvas");
      m.width = m.height = 192;
      m.getContext("2d").imageSmoothingQuality = "high";
      m.getContext("2d").drawImage(z, x0, y0, x1 - x0, y1 - y0, 96 - ((x1 - x0) * sk) / 2, 96 - ((y1 - y0) * sk) / 2, (x1 - x0) * sk, (y1 - y0) * sk);
      out[n] = m.toDataURL("image/webp", 0.92);
    }
    return out;
  });
  for (const [n, d] of Object.entries(obrazki)) fs.writeFileSync(path.join(__dirname, "ui", n === "pilka" ? "mysl-pilka.webp" : `zabawka-${n}.webp`), Buffer.from(d.split(",")[1], "base64"));
  await b.close();
})();
