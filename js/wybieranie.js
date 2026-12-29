// Wybór zwierzątka: portret pod serduszkami rozwija portrety pozostałych. Mrugający wykrzyknik (pomysł autora) mówi, że któreś
// z czekających czegoś potrzebuje; po rozwinięciu widać które i czego. Stan i losowe zdarzenia są w opieka.js, sama zamiana w gra.js.
import { ZWIERZETA } from "./opieka.js?v=80";
import { adresIkony, ikona } from "./ikony.js?v=80";

export const ZWIERZAKI = {
  chomik: { nazwa: "Chomik", spi: "chomik śpi", wyspane: "Chomik się wyspał" },
  bialaMyszka: { nazwa: "Myszka", spi: "myszka śpi", wyspane: "Myszka się wyspała" },
  jez: { nazwa: "Jeż", spi: "jeż śpi", wyspane: "Jeż się wyspał" },
};
const OBRAZEK = { woda: "woda", karma: "karma", kupki: "miotla", sypki: "wanienka", gorka: "miotla" }; // jak dymki w klatce
const POTRZEBA = { woda: "chce wody", karma: "chce jeść", kupki: "ma brudną kuwetę", sypki: "nie ma piasku w wanience", gorka: "ma rozsypane trociny" };
const ZWIJA_PO = 9000;

export function noweWybieranie({ opieka, graj, zamien, etapZ, przygotuj, naRozwin }) {
  const guzik = document.getElementById("zwierzak"), lista = document.querySelector("#zwierzeta .portrety");
  let zegar = 0;
  const twarz = () => { const i = ikona("gwiazdka"); i.className = "twarz"; return i; };
  const uwaga = () => { const b = document.createElement("b"); b.className = "uwaga"; b.textContent = "!"; b.hidden = true; return b; };
  const ustawTwarz = (el, kto) => {
    const adres = adresIkony(`portret-${kto}-${etapZ(kto)}`);
    if (el.getAttribute("src") !== adres) el.src = adres;
  };
  const glowny = { twarz: twarz(), uwaga: uwaga() };
  guzik.append(glowny.twarz, glowny.uwaga);
  const portrety = ZWIERZETA.map((kto) => {
    const p = { kto, b: document.createElement("button"), twarz: twarz(), uwaga: uwaga(), sprawa: ikona("woda") };
    p.b.className = kto;
    p.sprawa.className = "sprawa";
    p.b.append(p.twarz, p.sprawa, p.uwaga);
    p.b.onclick = () => {
      zwin();
      graj("klik");
      zamien(kto);
    };
    lista.append(p.b);
    return p;
  });
  function odswiez() {
    const tu = opieka.stan.zwierze, czekaja = opieka.czekaja();
    guzik.className = tu;
    ustawTwarz(glowny.twarz, tu);
    glowny.uwaga.hidden = !czekaja.length || !lista.hidden; // po rozwinięciu wykrzyknik stoi już przy właściwym zwierzątku
    guzik.setAttribute("aria-label", "Wybierz zwierzątko" + (czekaja.length ? ", ktoś potrzebuje pomocy" : ""));
    if (lista.hidden) return;
    for (const p of portrety) {
      const co = czekaja.includes(p.kto) ? opieka.sprawa(p.kto) : null;
      ustawTwarz(p.twarz, p.kto);
      p.b.hidden = p.kto === tu; // obecne jest już na głównym portrecie
      p.uwaga.hidden = p.sprawa.hidden = !co;
      if (co) p.sprawa.src = adresIkony(OBRAZEK[co]);
      p.b.setAttribute("aria-label", ZWIERZAKI[p.kto].nazwa + (co ? `, ${POTRZEBA[co]}` : ""));
    }
  }
  function rozwin(tak) {
    clearTimeout(zegar);
    if (lista.hidden !== tak) return;
    lista.hidden = !tak;
    guzik.setAttribute("aria-expanded", tak);
    if (tak) {
      zegar = setTimeout(zwin, ZWIJA_PO);
      przygotuj(); // siatki wczytują się, zanim dziecko wybierze
      naRozwin();
    }
    odswiez();
  }
  function zwin() { rozwin(false); }
  guzik.onclick = () => { graj("klik"); rozwin(lista.hidden); };
  odswiez();
  return { odswiez, zwin };
}
