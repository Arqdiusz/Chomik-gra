// Zmęczenie i sen (życzenie autora): po dłuższej zabawie chomik zasypia w domku, a gra odpoczywa.
// Ten plik prowadzi ekran snu i pobudki; czasy i zapis są w opieka.js.
import { ZWIERZAKI } from "./wybieranie.js?v=86";
import { SEN } from "./opieka.js?v=86";

const CISZA_PO = 90e3; // tyle po ostatnim dotknięciu czas zabawy przestaje się liczyć

export function noweSpanie({ opieka, naSen, naPobudke, graj }) {
  const ekran = document.getElementById("spanie"), ile = ekran.querySelector(".ile"), droga = ekran.querySelector(".droga");
  const tytul = ekran.querySelector(".tytul"), napis = ekran.querySelector("p"), wstaje = ekran.querySelector("button");
  let faza = null, dotyk = performance.now(), czekam = 0, napisano = null; // faza: null (gra), "zmierzch", "sen", "rano"
  addEventListener("pointerdown", () => (dotyk = performance.now()), { capture: true });

  const kto = () => ZWIERZAKI[opieka.stan.zwierze];
  function pokaz(nowa) {
    faza = nowa;
    ekran.hidden = false;
    ekran.className = nowa;
    document.body.classList.add("spi");
    tytul.textContent = nowa === "rano" ? "Dzień dobry!" : `Ciii… ${kto().spi}`;
    napis.textContent = nowa === "rano" ? `${kto().wyspane} i na Ciebie czeka` : "Teraz czas na sen, nie na zabawę";
    wstaje.hidden = nowa !== "rano";
    napisano = null;
  }
  function spij() {
    if (!opieka.stan.spiDo) opieka.zasnij();
    pokaz("zmierzch"); // najpierw robi się ciemno, a chomik przenosi się do domku poza widokiem
    czekam = 0.9;
  }
  function licznik() {
    const zostalo = faza === "rano" ? 0 : opieka.snu(), min = Math.ceil(zostalo / 60e3);
    droga.style.setProperty("--v", 1 - zostalo / SEN);
    if (min !== napisano) ile.textContent = (napisano = min) ? `Pobudka za ${min} min` : "";
  }
  function koniec() {
    faza = null;
    ekran.hidden = true;
    document.body.classList.remove("spi");
    dotyk = performance.now();
    naPobudke();
  }
  wstaje.onclick = koniec;
  // Furtka dla twórcy gry, żeby mógł testować dalej: 5 szybkich stuknięć w słońce na ekranie snu budzi chomika
  // i wyłącza sen; 5 stuknięć w kółko z księżycem włącza go z powrotem (tylko włącza, żeby dziecko go tędy nie wyłączyło).
  // Nic po drodze nie widać.
  const meter = document.getElementById("sen"), dymek = document.getElementById("tworca");
  let zniknie = 0;
  const znacznik = () => meter.classList.toggle("tworca", !!opieka.stan.bezSnu);
  znacznik();
  function przelacz() {
    const bez = opieka.przelaczSen();
    if (faza) koniec();
    znacznik();
    graj("budzik");
    dymek.textContent = bez ? "Tryb twórcy: bez snu" : "Sen znów włączony";
    dymek.hidden = false;
    clearTimeout(zniknie);
    zniknie = setTimeout(() => (dymek.hidden = true), 3000);
  }
  function piecRazy(el, gdy) {
    let ile = 0, ostatnie = 0;
    el.addEventListener("click", () => {
      const teraz = performance.now();
      ile = teraz - ostatnie < 800 ? ile + 1 : 1; // „szybko”: między stuknięciami mniej niż 0,8 s
      ostatnie = teraz;
      if (ile < 5 || !gdy()) return;
      ile = 0;
      przelacz();
    });
  }
  piecRazy(ekran.querySelector(".droga em"), () => faza === "sen");
  piecRazy(meter, () => opieka.stan.bezSnu);

  return {
    get faza() { return faza; },
    get bawiSie() { return !faza && performance.now() - dotyk < CISZA_PO; }, // ktoś właśnie gra
    get widok() { return faza === "rano" || faza === "sen" || (faza === "zmierzch" && czekam <= 0); }, // kamera przy domku
    ruch(dt) {
      if (!faza) {
        if (opieka.stan.spiDo) return opieka.snu() ? spij() : (opieka.obudz(), naSen(), pokaz("rano"), graj("budzik"));
        if (performance.now() - dotyk < CISZA_PO) opieka.mecz(dt);
        if (opieka.stan.zmeczenie >= 1) spij();
        return;
      }
      if (faza === "zmierzch" && czekam > 0 && (czekam -= dt) <= 0) {
        naSen();
        ekran.className = faza = "sen";
        graj("kolysanka");
      }
      if (faza === "sen" && !opieka.snu()) {
        opieka.obudz();
        pokaz("rano");
        graj("budzik");
      }
      licznik();
    },
  };
}
