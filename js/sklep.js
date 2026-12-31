// Sklepik za serduszka jako tryb urządzania: nad rzeczami w klatce pojawiają się dymki,
// po dotknięciu widać warianty z cenami. Jeszcze niekupiony wariant można najpierw przymierzyć.
import { skala } from "./skala.js?v=91";
import * as T from "../vendor/three.min.js";
import { ikona, adresIkony } from "./ikony.js?v=91";
import { graj, drgnij } from "./dzwiek.js?v=91";

const $ = (s) => document.querySelector(s);
// ceny kolejnych wariantów (pierwszy jest darmowy), dalsze kosztują tyle co ostatni
const CENY = { trociny: [15, 20, 25], miski: [15, 20, 25], kuwety: [30, 40, 50], wanienki: [30, 40, 50], kolowrotki: [30, 40, 50], domki: [60, 80, 100], tla: [60, 80, 100], umaszczenia: [30, 40, 50] };
const CENY_ZABAWEK = [30, 40];
const IKONY = { domki: "domek", trociny: "trociny", miski: "miska", kolowrotki: "kolowrotek", kuwety: "kuweta", wanienki: "wanienka", tla: "tlo" };
const DYMKI = { domki: [-68, 36, -34], miski: [-6, 17, 43], kolowrotki: [62, 42, -41], kuwety: [-74, 12, 34], wanienki: [60, 20, 28] };

export function nowySklep({ katalog, dodatki, opieka, kamera, odswiez, wystawa }) {
  const dymki = $("#dymki"), stale = $("#stale"), wybor = $("#wybor"), guzik = $("#otworz-sklep");
  const miniatury = new Map(), przyciski = {};
  let wlaczony = false, ktora = null, podglad = null;

  const el = (tag, tekst, klasa) => {
    const e = document.createElement(tag);
    if (tekst) e.textContent = tekst;
    if (klasa) e.className = klasa;
    return e;
  };
  const klucze = (kat) => Object.keys(katalog[kat].warianty);
  const zapisany = (kat) => {
    const k = opieka.wybrane(kat, klucze(kat)[0]);
    return Object.hasOwn(katalog[kat].warianty, k) ? k : klucze(kat)[0];
  };
  const ceny = (kat) => (katalog[kat].zabawka ? CENY_ZABAWEK : CENY[kat]);
  const cenaZa = (kat, i) => (i ? ceny(kat)[Math.min(i, ceny(kat).length) - 1] : 0);
  // zabawek nie ma na stałe w klatce: pokazuje się tylko ta, którą właśnie się ogląda
  const ustaw = (kat, k) => {
    if (katalog[kat].zabawka) { if (kat === ktora) wystawa(katalog[kat].zabawka, k); }
    else dodatki.ustawDodatek(kat, k);
    odswiez();
  };

  // Pasek wyboru: ✕ i strzałki stoją w miejscu, przewija się tylko lista rzeczy (palcem albo strzałką).
  const zamknij = el("button", "", "zamknij obraz"), lista = el("div", "", "lista");
  zamknij.append(ikona("zamknij"));
  zamknij.setAttribute("aria-label", "Zamknij");
  zamknij.onclick = () => { graj("klik"); otworz(katalog[ktora]?.zabawka ? "zabawki" : null); }; // z wzorów zabawki wraca się do listy zabawek
  const [wstecz, dalej] = [-1, 1].map((str) => {
    const b = el("button", "", "strzalka " + (str < 0 ? "wstecz" : "dalej"));
    b.setAttribute("aria-label", str < 0 ? "Poprzednie" : "Następne");
    b.onclick = () => { graj("klik"); lista.scrollBy({ left: str * lista.clientWidth * 0.75, behavior: "smooth" }); };
    return b;
  });
  // duży zielony przycisk potwierdza zakup: pojawia się, gdy przymierzamy coś niekupionego
  const kup = el("button", "", "kup"), kupNapis = el("strong");
  kup.append(ikona("gotowe"), kupNapis);
  wybor.append(zamknij, wstecz, lista, dalej, kup);
  // strzałki są tylko wtedy, gdy wszystko się nie mieści; na końcu listy jedna blednie
  function strzalki() {
    const reszta = lista.scrollWidth - lista.clientWidth;
    wstecz.hidden = dalej.hidden = reszta < 4;
    wstecz.disabled = lista.scrollLeft < 4;
    dalej.disabled = lista.scrollLeft > reszta - 4;
  }
  lista.addEventListener("scroll", strzalki, { passive: true });
  addEventListener("resize", () => { if (ktora) strzalki(); });

  const zabawkowe = Object.keys(katalog).filter((kat) => katalog[kat].zabawka);
  for (const kat of [...Object.keys(katalog).filter((kat) => !katalog[kat].zabawka), "zabawki"]) {
    const b = el("button");
    if (kat === "zabawki") b.append(ikona("zabawki"));
    else if (IKONY[kat]) b.append(ikona(IKONY[kat]));
    else { // bez ikony: na guziku jest obrazek tego, co teraz wybrane
      const img = el("img", "", "portret");
      img.alt = "";
      b.append(img);
    }
    b.setAttribute("aria-label", katalog[kat]?.nazwa ?? "Zabawki");
    b.onclick = () => { graj("klik"); otworz(ktora === kat || (kat === "zabawki" && katalog[ktora]?.zabawka) ? null : kat); };
    (DYMKI[kat] ? dymki : stale).append(b);
    przyciski[kat] = b;
  }

  // Obrazki rzeczy są gotowe w ikony/ui/ (zabawki: ikony/zabawki.cjs, reszta: ikony/sklepik.cjs): rysowane z modeli
  // przy otwieraniu zatrzymywały sklepik na parę sekund. Na miejscu rysują się już tylko umaszczenia.
  function zdjecia(kat) {
    if (kat === "zabawki") return zabawkowe.forEach(zdjecia);
    const zab = katalog[kat].zabawka;
    const brak = Object.entries(katalog[kat].warianty).filter(([k]) => !miniatury.has(kat + k));
    let r = null;
    brak.forEach(([k, w]) => {
      if (zab) miniatury.set(kat + k, adresIkony(klucze(kat)[0] === k ? `zabawka-${zab}` : `zabawka-${zab}-${k}`));
      else if (kat !== "umaszczenia" && (w.zbuduj || w.widok)) miniatury.set(kat + k, adresIkony(`sklep-${kat}-${k}`));
      else if (w.widok) {
        if (!r) {
          r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
          r.setSize(152, 120, false);
        }
        const { s, kam, po } = w.widok();
        r.render(s, kam);
        miniatury.set(kat + k, r.domElement.toDataURL());
        po?.();
      }
    });
    r?.dispose();
    r?.forceContextLoss();
  }
  // po otwarciu sklepiku obrazki ściągają się zawczasu
  const wczytaneZawczasu = [];
  function zawczasu() {
    if (wczytaneZawczasu.length) return;
    for (const kat in katalog) {
      if (kat === "umaszczenia") continue;
      zdjecia(kat);
      for (const k of klucze(kat)) if (miniatury.has(kat + k)) wczytaneZawczasu.push(Object.assign(new Image(), { src: miniatury.get(kat + k) }));
    }
  }
  function portrety() {
    for (const kat in przyciski) if (kat !== "zabawki" && !IKONY[kat]) {
      zdjecia(kat);
      przyciski[kat].firstElementChild.src = miniatury.get(kat + zapisany(kat));
    }
  }
  // przymierzona, a niekupiona rzecz wraca na półkę
  function odloz() {
    if (podglad) ustaw(ktora, zapisany(ktora));
    podglad = null;
    if (katalog[ktora]?.zabawka) wystawa(null);
  }
  // pierwszy poziom zabawek: która zabawka, z obrazkiem wybranego wzoru
  function rysujZabawki() {
    kup.hidden = true;
    lista.replaceChildren(...zabawkowe.map((kat) => {
      const b = el("button"), img = el("img"), w = Object.keys(katalog[kat].warianty);
      img.src = miniatury.get(kat + zapisany(kat));
      img.alt = "";
      b.append(img, el("span", katalog[kat].nazwa.replace(" z dzwonkiem", "")), el("strong", `${w.filter((k) => opieka.ma(kat, k, w[0])).length}/${w.length}`));
      b.onclick = () => { graj("klik"); otworz(kat); };
      return b;
    }));
    strzalki();
  }
  function rysuj() {
    for (const kat in przyciski) przyciski[kat].classList.toggle("teraz", kat === ktora || (kat === "zabawki" && !!katalog[ktora]?.zabawka));
    wybor.hidden = !ktora;
    dymki.hidden = !wlaczony || ktora === "zabawki" || !!katalog[ktora]?.zabawka; // nie zasłaniają oglądanej zabawki
    if (!ktora) return;
    zdjecia(ktora);
    if (ktora === "zabawki") return rysujZabawki();
    const wybrany = zapisany(ktora);
    pokazKup();
    lista.replaceChildren(...klucze(ktora).map((k, i) => {
      const w = katalog[ktora].warianty[k], mam = opieka.ma(ktora, k, klucze(ktora)[0]), cena = cenaZa(ktora, i);
      const b = el("button", "", [k === wybrany && "wybrana", k === podglad && "podglad", !mam && opieka.stan.serca < cena && "zadroga"].filter(Boolean).join(" "));
      if (miniatury.has(ktora + k)) {
        const img = el("img");
        img.src = miniatury.get(ktora + k);
        img.alt = "";
        b.append(img);
      } else {
        const plama = el("div", "", "plama");
        plama.style.background = "#" + (w.kolor ?? 0xffe3ae).toString(16).padStart(6, "0");
        b.append(plama);
      }
      b.append(el("span", w.nazwa), el("strong", k === wybrany ? "✓" : mam ? "Wybierz" : `❤ ${cena}`));
      if (!mam) { // pasek: ile już uzbierane
        const pasek = el("i", "", "uzbierane");
        pasek.style.setProperty("--v", Math.min(1, opieka.stan.serca / cena));
        b.append(pasek);
      }
      b.dataset.klucz = k;
      // niekupione: dotknięcie przymierza, a kupuje dopiero duży przycisk
      b.onclick = () => {
        if (mam) {
          podglad = null;
          opieka.wybierz(ktora, k);
          graj("klik");
        } else {
          podglad = k;
          graj("klik");
        }
        ustaw(ktora, k);
        rysuj();
        portrety();
      };
      return b;
    }));
    const teraz = lista.querySelector(".podglad") ?? lista.querySelector(".wybrana");
    teraz?.scrollIntoView({ block: "nearest", inline: "nearest" });
    strzalki();
  }
  // przycisk zakupu: zielony, gdy stać; inaczej szary z tym, ile brakuje
  function pokazKup() {
    const i = klucze(ktora).indexOf(podglad);
    kup.hidden = i < 0 || opieka.ma(ktora, podglad, klucze(ktora)[0]);
    if (kup.hidden) return;
    const cena = cenaZa(ktora, i), brak = cena - opieka.stan.serca;
    kup.classList.toggle("brak", brak > 0);
    kupNapis.textContent = brak > 0 ? `Jeszcze ❤ ${brak}` : `Kup ❤ ${cena}`;
    kup.setAttribute("aria-label", kupNapis.textContent);
  }
  kup.onclick = () => {
    const i = klucze(ktora).indexOf(podglad);
    if (i < 0) return;
    if (opieka.kup(ktora, podglad, cenaZa(ktora, i))) {
      graj("zakup");
      drgnij(60);
      const co = podglad;
      podglad = null;
      ustaw(ktora, co);
      rysuj();
      portrety();
    } else {
      graj("nie");
      kup.animate([{ translate: "-6px" }, { translate: "6px" }, { translate: "0" }], 250);
    }
  };
  function otworz(kat) {
    odloz();
    const nowa = kat !== ktora;
    ktora = kat;
    if (katalog[kat]?.zabawka) wystawa(katalog[kat].zabawka, zapisany(kat));
    rysuj();
    portrety();
    if (nowa && kat) { lista.scrollLeft = 0; lista.querySelector(".wybrana")?.scrollIntoView({ block: "nearest", inline: "nearest" }); strzalki(); }
  }
  function przelacz() {
    otworz(null);
    wlaczony = !wlaczony;
    if (wlaczony) zawczasu();
    else wystawa(null);
    dymki.hidden = stale.hidden = !wlaczony;
    document.body.classList.toggle("urzadzanie", wlaczony);
    guzik.firstElementChild.src = adresIkony(wlaczony ? "zamknij" : "koszyk");
    guzik.setAttribute("aria-label", wlaczony ? "Wyjdź ze sklepiku" : "Sklepik");
    guzik.classList.toggle("teraz", wlaczony);
  }
  const p = new T.Vector3();
  return {
    get wlaczony() { return wlaczony; },
    get kategoria() { return ktora; },
    get wysokoscPaska() { return ktora ? wybor.getBoundingClientRect().height : 0; }, // tyle dołu ekranu zajmuje wybór rzeczy
    przelacz,
    // co klatkę: dymki trzymają się swoich rzeczy
    ruch() {
      if (!wlaczony) return;
      for (const [kat, poz] of Object.entries(DYMKI)) {
        p.set(...poz).project(kamera);
        const s = skala(), m = 30 * s;
        const x = Math.max(m, Math.min(innerWidth - m, ((p.x + 1) / 2) * innerWidth)), y = Math.max(m, Math.min(innerHeight - m, ((1 - p.y) / 2) * innerHeight));
        // `translate`, nie `transform`: inaczej zmniejszenie wciśniętego przycisku (`scale`) odsuwa go spod palca
        przyciski[kat].style.translate = `${x / s - 30}px ${y / s - 30}px`;
      }
    },
    // przy starcie ustawia to, co dziecko wybrało ostatnio
    przywroc() {
      const adres = new URLSearchParams(location.search);
      for (const kat in katalog) if (!adres.has(kat) && !katalog[kat].zabawka) ustaw(kat, zapisany(kat));
    },
  };
}
