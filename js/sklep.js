// Sklepik za serduszka. Kategorie przychodzą z zewnątrz:
// { klucz: { nazwa, ikona, ceny: [...], warianty: { k: { nazwa, zbuduj?, miniatura?, kolor? } }, ustaw(k) } }
// Pierwszy wariant to obecny wygląd i jest darmowy.
import * as T from "../vendor/three.min.js";

export function nowySklep({ kategorie, opieka, odswiez, onZamknij }) {
  const okno = document.querySelector("#sklep"), zakladki = okno.querySelector("nav"), polka = okno.querySelector("#polka");
  const miniatury = new Map();
  let ktora = Object.keys(kategorie)[0];

  const el = (tag, tekst, klasa) => {
    const e = document.createElement(tag);
    if (tekst) e.textContent = tekst;
    if (klasa) e.className = klasa;
    return e;
  };
  const cenaZa = (kat, i) => kategorie[kat].ceny[Math.min(i - 1, kategorie[kat].ceny.length - 1)];

  // obrazek rzeczy rysowany z jej modelu, żeby dziecko nie musiało czytać
  function zdjecia(kat) {
    const brak = Object.entries(kategorie[kat].warianty).filter(([k, w]) => w.zbuduj && !miniatury.has(kat + k));
    if (!brak.length) return;
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(220, 180, false);
    for (const [k, w] of brak) {
      const s = new T.Scene(), kam = new T.PerspectiveCamera(30, 220 / 180, 1, 2000), model = w.zbuduj();
      s.add(new T.HemisphereLight(0xffffff, 0xffe4d0, 2.3), model);
      const slonce = new T.DirectionalLight(0xfff1dc, 1.7);
      slonce.position.set(-35, 90, 70);
      s.add(slonce);
      const kula = new T.Box3().setFromObject(model).getBoundingSphere(new T.Sphere());
      kam.position.set(0.45, 0.4, 1).normalize().multiplyScalar(kula.radius * 3.5).add(kula.center);
      kam.lookAt(kula.center);
      r.render(s, kam);
      miniatury.set(kat + k, r.domElement.toDataURL());
      model.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    }
    r.dispose();
    r.forceContextLoss();
  }

  function rysuj() {
    zdjecia(ktora);
    okno.querySelector("#portfel").textContent = `❤ ${opieka.stan.serca}`;
    zakladki.replaceChildren(...Object.entries(kategorie).map(([k, c]) => {
      const b = el("button", `${c.ikona} ${c.nazwa}`, k === ktora ? "teraz" : "");
      b.onclick = () => { ktora = k; rysuj(); };
      return b;
    }));
    const kat = kategorie[ktora], klucze = Object.keys(kat.warianty), wybrane = opieka.wybrane(ktora, klucze[0]);
    polka.replaceChildren(...klucze.map((k, i) => {
      const w = kat.warianty[k], mam = opieka.ma(ktora, k, klucze[0]), cena = i ? cenaZa(ktora, i) : 0;
      const b = el("button", "", "rzecz" + (k === wybrane ? " wybrana" : "") + (!mam && opieka.stan.serca < cena ? " zadroga" : ""));
      const src = miniatury.get(ktora + k) ?? w.miniatura;
      if (src) {
        const img = el("img");
        img.src = src;
        img.alt = "";
        b.append(img);
      } else {
        const plama = el("div", kat.ikona, "plama");
        if (w.kolor != null) plama.style.background = "#" + w.kolor.toString(16).padStart(6, "0");
        b.append(plama);
      }
      b.append(el("span", w.nazwa), el("strong", k === wybrane ? "✓ Wybrane" : mam ? "Wybierz" : `❤ ${cena}`));
      b.onclick = () => {
        if (mam) opieka.wybierz(ktora, k);
        else if (!opieka.kup(ktora, k, cena)) return void b.animate([{ translate: "-6px" }, { translate: "6px" }, { translate: "0" }], 250);
        kat.ustaw(k);
        odswiez();
        rysuj();
      };
      return b;
    }));
  }
  const zamknij = () => { okno.hidden = true; onZamknij?.(); };
  okno.querySelector("#zamknij-sklep").onclick = zamknij;
  return {
    otworz() { okno.hidden = false; rysuj(); },
    zamknij,
    // przy starcie ustawia to, co dziecko wybrało ostatnio
    przywroc() {
      for (const [k, c] of Object.entries(kategorie)) {
        const pierwszy = Object.keys(c.warianty)[0], w = opieka.wybrane(k, pierwszy);
        if (w !== pierwszy && Object.hasOwn(c.warianty, w)) c.ustaw(w);
      }
    },
  };
}
