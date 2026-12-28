// Robi obrazki próby norki: serwer na 8794, potem `node proby/norka.cjs [folder] [gęstość]`
const { chromium } = require("playwright");
const folder = process.argv[2] || "/tmp", gestosc = +(process.argv[3] || 1);
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: gestosc });
  p.on("console", (m) => /GL Driver/.test(m.text()) || console.log(m.type(), m.text()));
  p.on("pageerror", (e) => console.log("BŁĄD", e.message));
  await p.goto("http://localhost:8794/");
  await p.waitForFunction(() => window.CH);
  await p.waitForTimeout(1500);
  await p.evaluate(async (gestosc) => {
    const T = await import("/vendor/three.min.js"), wersja = "?v=" + document.querySelector('script[type="module"]').src.split("v=")[1];
    const { glebokieTrociny, H, KOMORY } = await import("/proby/norka.js"), { zbudujZwierzatko } = await import("/js/zwierzatko.js" + wersja);
    const { GATUNKI } = await import("/js/gatunki.js" + wersja), { nadgryziony, material } = await import("/js/smakolyki.js" + wersja);
    const { BARWY_TROCIN } = await import("/js/klatka.js" + wersja);
    CH.renderer.setAnimationLoop(null);
    let scena = CH.pupil.zw.grupa;
    while (scena.parent) scena = scena.parent;
    // tło z trawą w dół o głębokość trocin, stare płytkie dno i jego cień znikają
    for (const o of scena.children) {
      if (o.isGroup && o.userData.niebo) o.position.y -= H - 2;
      if (o.isMesh && o.geometry.type === "ExtrudeGeometry") o.visible = false;
      if (o.isMesh && o.material.isMeshBasicMaterial && Math.abs(o.position.y + 4.9) < 0.2) o.position.y -= H - 2;
    }
    glebokieTrociny(scena, T, BARWY_TROCIN, (n) => new T.Mesh(nadgryziony(n, 0), material));
    CH.pupil.zw.grupa.visible = false;
    CH.gorki.forEach((g) => { g.scale.setScalar(0); }); // górki za klatką stałyby teraz w powietrzu
    const zw = zbudujZwierzatko(GATUNKI.chomik, 2);
    scena.add(zw.grupa);
    document.querySelectorAll("body > *:not(canvas)").forEach((e) => { if (!e.querySelector("canvas")) e.style.display = "none"; });
    CH.kam.clearViewOffset();
    CH.renderer.setPixelRatio(gestosc);
    CH.renderer.setSize(844, 390, false);
    window.ujecie = (chomik, oko, cel) => {
      const [x, y, z, obrot, poza] = chomik;
      for (let i = 0; i < 120; i++) zw.poza(poza, 1 / 30);
      zw.grupa.position.set(x, y, z);
      zw.grupa.rotation.set(0, obrot, 0);
      CH.kam.position.set(...oko);
      CH.kam.lookAt(...cel);
      CH.renderer.shadowMap.needsUpdate = true;
      CH.renderer.render(scena, CH.kam);
      return CH.renderer.domElement.toDataURL("image/jpeg", 0.93);
    };
  }, gestosc);
  const spi = [13, -31, 45, 0.55, { spi: 1, zwin: 1 }], kopie = [55, -23.5, 45, 1.2, { krok: 0.5, faza: 1.2, siega: 0.5 }];
  const ujecia = {
    calosc: [spi, [0, 66, 250], [0, -10, 0]],
    gniazdo: [spi, [6, -8, 138], [2, -17, 40]],
    kopanie: [kopie, [54, -6, 128], [52, -14, 40]],
  };
  for (const [n, u] of Object.entries(ujecia)) {
    const d = await p.evaluate((u) => ujecie(...u), u);
    require("fs").writeFileSync(`${folder}/norka-${n}.jpg`, Buffer.from(d.split(",")[1], "base64"));
  }
  await b.close();
})();
