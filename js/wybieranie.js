// Wybór zwierzątka: portret pod serduszkami rozwija portrety pozostałych. Mrugający wykrzyknik (pomysł autora) mówi, że któreś
// z czekających czegoś potrzebuje; po rozwinięciu widać które i czego. Stan i losowe zdarzenia są w opieka.js, sama zamiana w gra.js.
import { ZWIERZETA, ADOPCJA } from "./opieka.js?v=87";
import { adresIkony, ikona } from "./ikony.js?v=87";

export const ZWIERZAKI = {
  chomik: { nazwa: "Chomik", spi: "chomik śpi", wyspane: "Chomik się wyspał" },
  bialaMyszka: { nazwa: "Myszka", kogo: "myszkę", spi: "myszka śpi", wyspane: "Myszka się wyspała" },
  jez: { nazwa: "Jeż", kogo: "jeża", spi: "jeż śpi", wyspane: "Jeż się wyspał" },
};
const OBRAZEK = { woda: "woda", karma: "karma", kupki: "miotla", sypki: "wanienka", gorka: "miotla" }; // jak dymki w klatce
const POTRZEBA = { woda: "chce wody", karma: "chce jeść", kupki: "ma brudną kuwetę", sypki: "nie ma piasku w wanience", gorka: "ma rozsypane trociny" };
const ZWIJA_PO = 9000, OGLADA = 30000; // ms; gościa można oglądać dłużej

export function noweWybieranie({ opieka, graj, zamien, adoptuj, etapZ, przygotuj, naRozwin, naZwin }) {
  const guzik = document.getElementById("zwierzak"), lista = document.querySelector("#zwierzeta .portrety");
  let zegar = 0, wybrane = null; // wybrane: nieadoptowane jeszcze zwierzątko, przy którym stoi przycisk adopcji
  const twarz = () => { const i = ikona("gwiazdka"); i.className = "twarz"; return i; };
  const uwaga = () => { const b = document.createElement("b"); b.className = "uwaga"; b.textContent = "!"; b.hidden = true; return b; };
  const ustawTwarz = (el, kto) => {
    const adres = adresIkony(`portret-${kto}-${etapZ(kto)}`);
    if (el.getAttribute("src") !== adres) el.src = adres;
  };
  const glowny = { twarz: twarz(), uwaga: uwaga() };
  guzik.append(glowny.twarz, glowny.uwaga);
  const portrety = ZWIERZETA.map((kto) => {
    const p = { kto, b: document.createElement("button"), twarz: twarz(), uwaga: uwaga(), sprawa: ikona("woda"), cena: document.createElement("i") };
    p.b.className = kto;
    p.sprawa.className = "sprawa";
    p.cena.className = "cena";
    p.cena.append(ikona("serce"), String(ADOPCJA[kto] ?? ""));
    p.b.append(p.twarz, p.sprawa, p.uwaga, p.cena);
    p.b.onclick = () => {
      if (!opieka.adoptowane(kto)) { // najpierw tylko pokazuje, ile kosztuje, żeby serduszka nie znikały od przypadkowego dotknięcia
        graj("klik");
        wybrane = kto;
        licz();
        zamien(kto); // przychodzi w odwiedziny i widać je z bliska
        return odswiez();
      }
      graj("klik");
      zamien(kto);
      zwin();
    };
    lista.append(p.b);
    return p;
  });
  const dom = document.createElement("button"), napis = document.createElement("strong"), ile = document.createElement("span");
  dom.append(napis, ile);
  dom.onclick = () => {
    const kto = wybrane;
    if (!kto || opieka.stan.serca < ADOPCJA[kto]) return graj("nie");
    adoptuj(kto);
    zwin();
  };
  lista.append(dom);
  const licz = () => { clearTimeout(zegar); zegar = setTimeout(zwin, wybrane ? OGLADA : ZWIJA_PO); };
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
      const obce = !opieka.adoptowane(p.kto);
      p.b.classList.toggle("obce", obce);
      p.b.classList.toggle("wybrane", p.kto === wybrane);
      p.cena.hidden = !obce;
      p.uwaga.hidden = p.sprawa.hidden = !co;
      if (co) p.sprawa.src = adresIkony(OBRAZEK[co]);
      p.b.setAttribute("aria-label", ZWIERZAKI[p.kto].nazwa + (obce ? `, adopcja za ${ADOPCJA[p.kto]} serduszek` : co ? `, ${POTRZEBA[co]}` : ""));
    }
    dom.hidden = !wybrane;
    if (!wybrane) return;
    const brak = ADOPCJA[wybrane] - opieka.stan.serca;
    dom.className = "adoptuj" + (brak > 0 ? " brak" : "");
    napis.textContent = brak > 0 ? "Jeszcze" : "Adoptuj";
    ile.replaceChildren(ikona("serce"), String(brak > 0 ? brak : ADOPCJA[wybrane]));
    dom.setAttribute("aria-label", brak > 0 ? `Brakuje ${brak} serduszek` : `Adoptuj ${ZWIERZAKI[wybrane].kogo} za ${ADOPCJA[wybrane]} serduszek`);
  }
  function rozwin(tak) {
    clearTimeout(zegar);
    if (lista.hidden !== tak) return;
    wybrane = null;
    lista.hidden = !tak;
    guzik.setAttribute("aria-expanded", tak);
    if (tak) {
      licz();
      przygotuj(); // siatki wczytują się, zanim dziecko wybierze
      naRozwin();
    } else naZwin();
    odswiez();
  }
  function zwin() { rozwin(false); }
  guzik.onclick = () => { graj("klik"); rozwin(lista.hidden); };
  odswiez();
  return { odswiez, zwin, licz, prawyBrzeg: () => (lista.hidden ? 0 : lista.getBoundingClientRect().right) };
}
