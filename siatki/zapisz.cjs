// Liczy siatki zwierzątek z jednej bryły i zapisuje je obok (*.gz). Uruchomić po każdej zmianie kształtu lub kolorów:
//   python3 -m http.server 8794   (w głównym folderze gry)
//   node siatki/zapisz.cjs
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), { gzipSync } = require("zlib");
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto("http://localhost:8794/README.md");
  const wersja = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8").match(/gra\.js(\?v=\d+)/)[1];
  const lista = await p.evaluate(async (w) => {
    const { GATUNKI } = await import(`/js/gatunki.js${w}`), { zbudujBryle, kluczBryly } = await import(`/js/bryla.js${w}`), { pakuj } = await import(`/js/zapas.js${w}`);
    const wynik = [];
    for (const g of Object.values(GATUNKI)) for (const e of [0, 1, 2]) {
      const opis = g.etapy?.[e]?.bryla ?? g.bryla;
      if (!opis?.plik) continue;
      const bajty = pakuj(zbudujBryle(opis).geo, kluczBryly(opis));
      let s = "";
      for (let i = 0; i < bajty.length; i += 8192) s += String.fromCharCode(...bajty.subarray(i, i + 8192));
      wynik.push([opis.plik, btoa(s)]);
    }
    return wynik;
  }, wersja);
  for (const [nazwa, dane] of lista) {
    const gz = gzipSync(Buffer.from(dane, "base64"), { level: 9 });
    fs.writeFileSync(path.join(__dirname, `${nazwa}.gz`), gz);
    console.log(nazwa, Math.round(gz.length / 1024), "kB");
  }
  await b.close();
})();
