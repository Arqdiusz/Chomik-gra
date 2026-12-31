// Podpowiedzi bez czytania: dymki nad rzeczami, które czegoś potrzebują, i rączka pokazująca, co dotknąć.
// Rączka pojawia się tylko przy czynności, której dziecko jeszcze nie zrobiło (albo na prośbę, `wskaz`).
import { skala } from "./skala.js?v=91";
import * as T from "../vendor/three.min.js";
import { ikona } from "./ikony.js?v=91";

const KLUCZ = "chomik-poznane";

// cele: { id, dymek?: ikona, dwa?: rączka stuka dwa razy, gdy(): czy warto teraz, miejsce(): [x, y, z] albo element, zrob? }
export function nowePodpowiedzi({ kamera, cele }) {
  let poznane = {}, wskazany = null, dokad = 0, przerwa = 0;
  try { poznane = JSON.parse(localStorage.getItem(KLUCZ)) ?? {}; } catch {}
  const raczka = document.createElement("div"), v = new T.Vector3();
  raczka.id = "raczka";
  raczka.innerHTML = "<span></span>";
  raczka.firstChild.append(ikona("raczka"));
  raczka.hidden = true;
  document.body.append(raczka);
  for (const c of cele) {
    if (!c.dymek) continue;
    c.guzik = document.createElement("button");
    c.guzik.className = "dymek " + c.dymek;
    c.guzik.append(ikona(c.dymek));
    c.guzik.setAttribute("aria-label", c.nazwa);
    c.guzik.hidden = true;
    c.guzik.onclick = c.zrob;
    document.body.append(c.guzik);
  }
  function naEkranie(m, przyKrawedzi) {
    if (m instanceof Element) {
      const r = m.getBoundingClientRect();
      return r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null;
    }
    v.set(...m).project(kamera);
    if (v.z > 1 || (!przyKrawedzi && (Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05))) return null;
    return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
  }
  const ogranicz = (x, a, b) => Math.max(a, Math.min(b, x));

  return {
    zrobione(id) {
      if (wskazany === id) wskazany = null;
      przerwa = performance.now() + 2500; // chwila spokoju przed następnym dymkiem
      if (poznane[id]) return;
      poznane[id] = 1;
      try { localStorage.setItem(KLUCZ, JSON.stringify(poznane)); } catch {}
    },
    wskaz(id) {
      wskazany = id;
      dokad = performance.now() + 4000;
    },
    // co klatkę; `tryb`: "klatka", "blisko" albo "sklep"
    ruch(tryb, przyKrawedzi) {
      const teraz = performance.now();
      if (wskazany && teraz > dokad) wskazany = null;
      // zawsze najwyżej jeden dymek: wskazany kółkiem albo najpilniejszy
      const pilny = cele.find((c) => c.guzik && c.id === wskazany && c.gdy()) ?? (teraz > przerwa ? cele.find((c) => c.guzik && c.gdy()) : null);
      let palec = null, dwa = false;
      for (const c of cele) {
        const tu = (c.tryb ?? "klatka") === tryb, warto = tu && c.gdy();
        const chce = tu && (wskazany ? wskazany === c.id : warto && !poznane[c.id] && (c.guzik ? c === pilny : !pilny && teraz > przerwa));
        let poz = warto || (chce && !palec) ? naEkranie(c.miejsce(), przyKrawedzi && c.guzik) : null;
        if (c.guzik) {
          c.guzik.hidden = !(c === pilny && warto && poz);
          if (!c.guzik.hidden) {
            const s = skala(), m = 34 * s;
            poz = [ogranicz(poz[0], m, innerWidth - m), ogranicz(poz[1], m, innerHeight - m)]; // rączka wskazuje sam dymek, także przy krawędzi
            // `translate`, nie `transform`: inaczej `scale` przy wciśnięciu i wyskakiwaniu przesuwa dymek gdzie indziej
            c.guzik.style.translate = `${poz[0] / s - 30}px ${poz[1] / s - 30}px`;
          }
        }
        if (chce && !palec && poz) { palec = poz; dwa = !!c.dwa; }
      }
      raczka.hidden = !palec;
      raczka.classList.toggle("dwa", dwa); // stuka dwa razy pod rząd
      if (palec) {
        // przy dolnej krawędzi rączka wskazuje z góry
        const s = skala(), zGory = palec[1] > innerHeight - 90 * s;
        raczka.classList.toggle("zgory", zGory);
        raczka.style.transform = `translate(${palec[0] / s - 11}px, ${palec[1] / s + (zGory ? -60 : 4)}px)`;
      }
    },
  };
}
