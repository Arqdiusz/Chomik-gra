// Zabawki na chwilę: kiedy i gdzie się pojawiają, i jak długo czekają. Modele: js/dodatki/zabawki.js, czary: js/magia.js,
// a jak chomik się nimi bawi: `trasaTunelu()` w js/mieszkaniec.js.
import * as T from "../vendor/three.min.js";
import { tunel, TUNEL } from "./dodatki/zabawki.js?v=49";
import { nowaMagia } from "./magia.js?v=49";
import { wys, POL, GLEB, PRZESZKODY, KOPIEC } from "./klatka.js?v=49";

const CZEKA = 45; // po tylu sekundach bez zabawy znika sama
const los = (a, b) => a + Math.random() * (b - a);

export function noweZabawki(scena, { przyPufie, przyKoncu } = {}) {
  const magia = nowaMagia(scena), omijane = [];
  let model = null, jest = null, faza = "nie ma", czas = 0, widac = 1;

  // u: wzdłuż pnia, b: w bok; w jednostkach zwierzątka
  const punkt = (m, u, b = 0) => [m.x + (m.ox * u - m.oz * b) * m.k, m.z + (m.oz * u + m.ox * b) * m.k];
  const wolne = ([x, z], r) => Math.abs(x) < POL - r && Math.abs(z) < GLEB - r && PRZESZKODY.every(([a, b, R]) => Math.hypot(x - a, z - b) > R + r);
  // Miejsce na pień: sam pień z dala od rzeczy i kopca, przed wlotami miejsce dla chomika, z przodu miejsce na zeskok.
  function znajdzMiejsce(kto, k) {
    let naj = null;
    for (let i = 0; i < 900; i++) {
      const kat = los(-1, 1) * (i < 400 ? 0.55 : 1.57), m = { x: los(-1, 1) * (POL - 20), z: los(-1, 1) * (GLEB - 12), ox: Math.cos(kat), oz: Math.sin(kat), kat: -kat, k };
      if (![-1, -0.5, 0, 0.5, 1].every((u) => {
        const q = punkt(m, u * (TUNEL.pol - 6));
        return wolne(q, 13 * k) && Math.hypot(q[0] - KOPIEC.x, (q[1] - KOPIEC.z) * 1.15) > KOPIEC.r + 9 * k && Math.hypot(q[0] - kto.x, q[1] - kto.z) > 27 * k;
      })) continue;
      const wlot = (s) => wolne(punkt(m, s * (TUNEL.pol + 16)), 11 * k), zakret = (s) => wlot(s) && wolne(punkt(m, s * (TUNEL.pol + 27)), 6 * k);
      m.wloty = [wlot(-1), wlot(1)];
      m.zakrety = [zakret(-1), zakret(1)];
      m.zeskoki = [-1, 1].map((s) => wolne(punkt(m, s * 19, 29), 12 * k));
      if (!m.wloty.some(Boolean) || !m.zeskoki.some(Boolean)) continue;
      const ocena = m.wloty.filter(Boolean).length * 2 + m.zakrety.filter(Boolean).length * 2 + m.zeskoki.filter(Boolean).length - Math.abs(kat) - Math.abs(m.x) * 0.03 - Math.max(0, 6 - m.z) * 0.05;
      if (!naj || ocena > naj.ocena) naj = { ...m, ocena };
      if (i > 399 && naj.ocena > 6) break;
    }
    return naj;
  }
  const opis = () => ({ srodek: new T.Vector3(jest.x, jest.y + TUNEL.rw * jest.k, jest.z), os: new T.Vector3(jest.ox, 0, jest.oz), pol: TUNEL.pol * jest.k, k: jest.k, naZiemi: jest.y });
  function wielkosc(w) {
    model.visible = w > 0.01;
    model.scale.setScalar(Math.max(0.01, w) * jest.k);
    model.position.y = jest.y + (1 - Math.min(1, w)) * TUNEL.rw * jest.k;
  }

  return {
    magia, punkt: (u, b) => punkt(jest, u, b),
    get tunel() { return jest; },
    get faza() { return faza; }, get gotowa() { return faza === "czeka"; }, get zaprasza() { return faza === "czeka" || faza === "pojawia"; }, get wolna() { return faza === "nie ma"; },
    zajmij() { faza = "zabawa"; },
    // Oddaje false, gdy nie ma teraz miejsca.
    pojaw(kto, k) {
      if (faza !== "nie ma") return false;
      const m = znajdzMiejsce(kto, k);
      if (!m) return false;
      jest = m;
      jest.y = wys(m.x, m.z);
      if (!model) scena.add((model = tunel()));
      model.position.set(m.x, m.y, m.z);
      model.rotation.y = m.kat;
      for (const u of [-1, -0.5, 0, 0.5, 1]) { const o = [...punkt(m, u * (TUNEL.pol - 8)), 11 * k]; omijane.push(o); PRZESZKODY.push(o); }
      faza = "pojawia";
      wielkosc(0);
      magia.zacznij("pojaw", opis(), wielkosc, przyPufie, () => { faza = "czeka"; czas = CZEKA; });
      return true;
    },
    znikaj() {
      if (faza !== "czeka" && faza !== "zabawa") return;
      faza = "znika";
      magia.zacznij("znikaj", opis(), wielkosc, () => {
        przyPufie?.();
        for (const o of omijane.splice(0)) PRZESZKODY.splice(PRZESZKODY.indexOf(o), 1);
      }, () => { faza = "nie ma"; model.visible = false; przyKoncu?.(); });
    },
    // zBliska: kamera jest przy chomiku; kora robi się wtedy trochę przezroczysta, gdy on jest w środku
    ruch(dt, zBliska, wSrodku) {
      magia.ruch(dt);
      if (faza === "czeka" && (czas -= dt) < 0) this.znikaj();
      if (!model?.visible) return;
      const ku = zBliska && wSrodku ? 0.4 : 1;
      if (Math.abs(ku - widac) < 0.005) return;
      widac += (ku - widac) * Math.min(1, dt * 7);
      if (Math.abs(ku - widac) < 0.01) widac = ku;
      model.traverse((o) => {
        if (!o.isMesh) return;
        const szklane = widac < 1;
        if (o.material.transparent !== szklane) { o.material.transparent = szklane; o.material.needsUpdate = true; }
        o.material.opacity = widac;
      });
    },
  };
}
