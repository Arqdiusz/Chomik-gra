// Robi obrazki próby zakopywania: serwer na 8794, potem `node proby/zakopywanie.cjs [folder] [gęstość]`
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
    const { glebokieTrociny, H } = await import("/proby/zakopywanie.js"), { zbudujZwierzatko } = await import("/js/zwierzatko.js" + wersja);
    const { GATUNKI } = await import("/js/gatunki.js" + wersja);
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
    const dno = glebokieTrociny(scena, T, BARWY_TROCIN);
    CH.pupil.zw.grupa.visible = false;
    CH.gorki.forEach((g) => { g.scale.setScalar(0); }); // górki za klatką stałyby teraz w powietrzu
    const zw = zbudujZwierzatko(GATUNKI.chomik, 2);
    scena.add(zw.grupa);
    document.querySelectorAll("body > *:not(canvas)").forEach((e) => { if (!e.querySelector("canvas")) e.style.display = "none"; });
    CH.kam.clearViewOffset();
    CH.renderer.setPixelRatio(gestosc);
    CH.renderer.setSize(844, 390, false);
    window.ujecie = (chomik, oko, cel, kopiec, widac) => {
      dno.ustaw({ widac });
      CH.klatka.przesunKopiec(...kopiec);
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
  const start = [-38, 30, 16, 22], koniec = [24, 34, 18, 22], pod = [22, -24, 44, 1.25, { krok: 1, faza: 1.2, siega: 0.35 }];
  const ujecia = {
    skok: [[-46, 17, 32, 1.35, { lot: 1 }], [-34, 34, 150], [-32, 4, 24], start, false],
    pod: [pod, [0, 58, 236], [0, -4, 0], koniec, true],
    kopie: [pod, [22, 8, 140], [18, -8, 40], koniec, true],
    wyskok: [[24, 6, 36, 0.15, { siad: 1, macha: 1, czapka: 1 }], [26, 34, 150], [24, 5, 24], koniec, false],
  };
  for (const [n, u] of Object.entries(ujecia)) {
    const d = await p.evaluate((u) => ujecie(...u), u);
    require("fs").writeFileSync(`${folder}/zakopywanie-${n}.jpg`, Buffer.from(d.split(",")[1], "base64"));
  }
  await b.close();
})();
