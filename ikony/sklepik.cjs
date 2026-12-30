// Obrazki rzeczy w sklepiku, robione z modeli w grze (js/dodatki.js, KATALOG).
// Uruchomić po zmianie modelu albo dodaniu wariantu, przy włączonym serwerze: node ikony/sklepik.cjs [adres]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const ADRES = process.argv[2] ?? "http://127.0.0.1:8794/";
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] }), pg = await b.newPage();
  await pg.goto(ADRES);
  await pg.waitForFunction("window.CH"); // gra musi wystartować: trociny i tła dostają `widok` dopiero w klatce
  const w = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8").match(/gra\.js(\?v=\d+)/)[1];
  const obrazki = await pg.evaluate(async (w) => {
    const T = await import("/vendor/three.min.js"), { KATALOG } = await import("/js/dodatki.js" + w);
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), out = {};
    r.setSize(152, 120, false);
    for (const [kat, { warianty }] of Object.entries(KATALOG)) for (const [k, v] of Object.entries(warianty)) {
      if (v.widok) {
        const { s, kam, po } = v.widok();
        r.render(s, kam);
        out[`${kat}-${k}`] = r.domElement.toDataURL("image/webp", 0.92);
        po?.();
        continue;
      }
      if (!v.zbuduj) continue;
      const s = new T.Scene(), kam = new T.PerspectiveCamera(30, 152 / 120, 1, 2000), model = v.zbuduj();
      s.add(new T.HemisphereLight(0xffffff, 0xffe4d0, 2.3), model);
      const slonce = new T.DirectionalLight(0xfff1dc, 1.7);
      slonce.position.set(-35, 90, 70);
      s.add(slonce);
      const kula = new T.Box3().setFromObject(model).getBoundingSphere(new T.Sphere());
      kam.position.set(0.45, 0.5, 1).normalize().multiplyScalar(kula.radius * 3.4).add(kula.center);
      kam.lookAt(kula.center);
      r.render(s, kam);
      out[`${kat}-${k}`] = r.domElement.toDataURL("image/webp", 0.92);
    }
    return out;
  }, w);
  for (const [n, d] of Object.entries(obrazki)) fs.writeFileSync(path.join(__dirname, "ui", `sklep-${n}.webp`), Buffer.from(d.split(",")[1], "base64"));
  console.log(Object.keys(obrazki).length, "obrazków");
  await b.close();
})();
