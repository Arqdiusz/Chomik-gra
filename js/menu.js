// Tymczasowe menu do przymierzania dodatków. Docelowo zastąpi je sklepik za serduszka.
import { KATALOG } from "./dodatki.js?v=5";

export function zbudujMenu({ wybrane, ustawDodatek }) {
  const el = (znacznik, klasa, tekst = "") => Object.assign(document.createElement(znacznik), { className: klasa, textContent: tekst });
  const otworz = document.querySelector("#dodatki"), panel = document.querySelector("#menu");
  const zakladki = el("div", "rzad"), opcje = el("div", "rzad opcje");
  panel.append(zakladki, opcje);
  let teraz = Object.keys(KATALOG)[0];
  function pokaz() {
    zakladki.replaceChildren(...Object.entries(KATALOG).map(([k, { nazwa }]) => {
      const b = el("button", k === teraz ? "wybrany" : "", nazwa);
      b.onclick = () => { teraz = k; pokaz(); opcje.scrollLeft = 0; };
      return b;
    }));
    const przewiniete = opcje.scrollLeft;
    opcje.replaceChildren(...Object.entries(KATALOG[teraz].warianty).map(([k, { nazwa }]) => {
      const b = el("button", wybrane[teraz] === k ? "wybrany" : "", nazwa);
      b.onclick = () => { ustawDodatek(teraz, k); pokaz(); };
      return b;
    }));
    opcje.scrollLeft = przewiniete;
  }
  otworz.onclick = () => {
    panel.hidden = !panel.hidden;
    otworz.textContent = panel.hidden ? "Dodatki (test)" : "Gotowe";
    document.body.classList.toggle("menu", !panel.hidden);
    if (!panel.hidden) pokaz();
  };
}
