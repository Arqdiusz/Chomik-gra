// Obrazki do scenki „obróć telefon”: klatki chomika, łąka i zrzut gry na ekranik.
// Uruchom po zmianie wyglądu chomika, przy włączonym serwerze: NODE_PATH=... node ikony/obroc/zrob.cjs (potrzebny ffmpeg).
const { chromium } = require("playwright"), fs = require("fs"), { execFileSync } = require("child_process");
const zapisz = (nazwa, dane, jakosc, inne = []) => {
  const tmp = `/tmp/${nazwa}.png`;
  fs.writeFileSync(tmp, Buffer.from(dane.split(",")[1], "base64"));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", tmp, ...inne, "-quality", jakosc, `${__dirname}/${nazwa}.webp`]);
};
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto("http://localhost:8794/");
  await p.waitForFunction(() => window.CH);
  const r = await p.evaluate(async () => {
    const R = CH.renderer, T = await import("/vendor/three.min.js"), v = document.querySelector("script[type=module]").src.split("?")[1], m = (n) => import(`/js/${n}.js?${v}`);
    R.setAnimationLoop(null);
    let scena;
    const rys = R.render.bind(R);
    R.render = (s, k) => { scena = s; rys(s, k); };
    CH.pupil.nowyStan("siedzi", 9);
    for (let i = 0; i < 60; i++) CH.krok(1 / 30, i / 30);
    CH.rysuj();
    const gra = R.domElement.toDataURL();
    // sama łąka: bez klatki i chomika
    const kam = new T.PerspectiveCamera(50, 9 / 16, 1, 4000), tlo = scena.children.find((o) => o.userData.niebo), schowane = scena.children.filter((o) => o !== tlo && !o.isLight && o.visible);
    schowane.forEach((o) => (o.visible = false));
    R.setPixelRatio(1);
    R.setSize(900, 1600, false);
    kam.position.set(0, 62, 150);
    kam.lookAt(0, 58, -100);
    R.render(scena, kam);
    const laka = R.domElement.toDataURL("image/png");
    // chomik na przezroczystym tle
    const { zbudujZwierzatko } = await m("zwierzatko"), { GATUNKI } = await m("gatunki"), { otoczenie } = await m("otoczenie");
    const K = 300, c = document.createElement("canvas"), g = c.getContext("2d"), s = new T.Scene(), d = new T.DirectionalLight(0xffedd0, 2.7), z = zbudujZwierzatko(GATUNKI.chomik, 1), k = z.skala;
    c.width = K * 8; c.height = K * 3;
    d.position.set(-30, 92, 88);
    s.add(d, new T.HemisphereLight(0xe9f2ff, 0xffdfc4, 1.08), z.grupa);
    s.environment = otoczenie(R);
    s.environmentIntensity = 0.46;
    const cel = new T.WebGLRenderTarget(K * 2, K * 2, { samples: 4, colorSpace: T.SRGBColorSpace });
    cel.dispose();
    const R2 = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    R2.setSize(K * 2, K * 2, false);
    R2.toneMapping = R.toneMapping;
    R2.toneMappingExposure = R.toneMappingExposure;
    s.environment = otoczenie(R2);
    const kc = new T.PerspectiveCamera(17, 1, 1, 900), PI2 = Math.PI * 2;
    const rzad = (nr, kat, wys, poza) => {
      for (let i = 0; i < 40; i++) z.poza(poza(i % 8 / 8), 0.03);
      for (let i = 0; i < 8; i++) {
        for (let q = 0; q < 3; q++) z.poza(poza(i / 8), 0.03);
        kc.position.set(Math.sin(kat) * 116 * k, 17 * k, (2 + Math.cos(kat) * 116) * k);
        kc.lookAt(0, wys * k, 2 * k);
        R2.render(s, kc);
        g.imageSmoothingQuality = "high";
        g.drawImage(R2.domElement, i * K, nr * K, K, K);
      }
    };
    rzad(0, -1.15, 12, (u) => ({ t: u, krok: 1, faza: u * PI2 }));
    const S = Math.sin;
    rzad(1, -1.25, 12, (u) => ({ t: u, wspin: {
      kat: 0.72 + S(u * PI2) * 0.05, zgiecie: 0.1,
      przod: [-1, 1].map((q) => ({ x: q * 2.6, y: 13.6 + S(u * PI2 + q) * 0.25, z: 10.6, kat: -1.2, ile: 1 })),
      tyl: [-1, 1].map((q) => { const f = u * PI2 + (q > 0 ? Math.PI : 0); return { x: q * 3.4, y: 0.75 + Math.max(0, S(f)) * 1.4, z: -3.6 + Math.cos(f) * 0.9, kat: 0.1, ile: 1 }; }),
    } }));
    rzad(2, 0.12, 12, (u) => ({ t: u * PI2 / 8, siad: 1, macha: 0.75 + 0.25 * S(u * PI2), radosc: 1 }));
    return { gra, laka, chomik: c.toDataURL() };
  });
  zapisz("laka", r.laka, "80", ["-vf", "scale=720:-1"]);
  zapisz("chomik", r.chomik, "82");
  const u = await p.addStyleTag({ content: "canvas{visibility:visible}" });
  zapisz("gra", r.gra, "82", ["-vf", "scale=520:-1"]);
  await b.close();
})();
