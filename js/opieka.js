// Opieka nad chomikiem: potrzeby, serduszka, zakupy i zapis. Bez grafiki, sam stan.
// Serduszka wpadają tylko wtedy, gdy coś naprawdę jest do zrobienia.
const KLUCZ = "chomik-opieka", GODZINA = 3600e3;
export const MAX_KUPEK = 3, MAX_GOREK = 4, GLASKI_DZIENNIE = 5, TROCINY_CO = 72 * GODZINA;
export const PROGI = [0, 30, 120]; // od tylu zarobionych serduszek chomik jest większy
const PELNE_NA = 4 * GODZINA; // po takim czasie miska i poidełko są puste
const CZAS_ZABAWY = 15 * 60; // po tylu sekundach zabawy chomik zasypia (życzenie autora: żeby dziecko nie grało cały czas)
export const SEN = 12 * 60e3; // tyle śpi (ms), a gra jest zablokowana
export const MALO = 1 / 3 + 0.001; // od tego poziomu (ostatnia kreseczka) chomik potrzebuje: wskaźnik czerwony
// Potrzeby chomika to co innego niż to, ile jest w misce i poidełku. Po tylu ms od najedzenia jest całkiem głodny i spragniony.
const GLOD_PO = 30 * 60e3, PRAGNIENIE_PO = 20 * 60e3;
export const NISKO = 0.4; // dosypanie i dolanie poniżej tego poziomu daje serduszka
export const NA_ZIARENKO = 0.02, MAX_ZAPASOW = 15; // ile karmy zabiera jedno ziarenko w policzkach i ile mieści kupka w domku
const CO_KUPKE = GODZINA / 6, CO_GORKE = GODZINA / 12, CO_PIASEK = GODZINA / 12, CO_OKRUSZKI = GODZINA / 12;

// ── Kilka zwierzątek: na raz w klatce jest jedno, a każde ma własny stan (poniżej); serduszka, wystrój, trociny i sen są wspólne. ──
export const ZWIERZETA = ["chomik", "bialaMyszka", "jez"]; // klucze z gatunki.js, w tej kolejności stoją portrety
export const ADOPCJA = { bialaMyszka: 40, jez: 80 }; // ile serduszek kosztuje adopcja (decyzja autora); chomik jest od początku
const wlasne = (teraz) => ({
  razem: 0, karma: 0.2, woda: 0.3, jedzenie: 0.3, picie: 0.3, kupki: 2, gorki: 2, piasek: 0, sypki: 1, spizarnia: [], spizarniaNr: 0, okruszki: [], okruszkiOd: 0,
  zapasKupek: 0, gorkaOd: teraz, piasekOd: 0, glaski: { dzien: "", ile: 0, od: 0 }, sprawa: null,
});
// Losowe zdarzenia u zwierzątek, które czekają (życzenie autora): co kilka minut zabawy któreś czegoś potrzebuje.
// Klucze są takie same jak dymki potrzeb w gra.js. Sprawa trwa, dopóki naprawdę jest coś do zrobienia; kar nie ma.
const SPRAWY = {
  woda: [(s) => s.woda < NISKO, (s) => (s.woda = 0.06)],
  karma: [(s) => s.karma < NISKO, (s) => (s.karma = 0.05)],
  kupki: [(s) => s.kupki >= 2, (s) => (s.kupki = MAX_KUPEK)],
  sypki: [(s) => s.sypki < 0.2, (s) => (s.sypki = 0)],
  gorka: [(s) => s.gorki > 0, (s) => (s.gorki = Math.max(s.gorki, 2))],
};
const CO_SPRAWE = [180, 300], NAJWIECEJ_SPRAW = 2; // sekundy zabawy między zdarzeniami i ile zwierzątek może czekać naraz
const zaIle = () => CO_SPRAWE[0] + Math.random() * (CO_SPRAWE[1] - CO_SPRAWE[0]);
const nowy = (teraz) => ({
  ...wlasne(teraz), serca: 0, zwierze: ZWIERZETA[0], zwierzeta: {}, adoptowane: [ZWIERZETA[0]], doSprawy: zaIle(),
  zmeczenie: 0, spiDo: 0, bezSnu: false, trocinyOd: teraz - TROCINY_CO + 24 * GODZINA,
  kupione: {}, wybrane: {}, czas: teraz,
});
const licz = (x, a, b, zamiast) => (Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : zamiast);

export function nowaOpieka(pamiec = globalThis.localStorage, zegar = Date.now) {
  let s = nowy(zegar());
  try { Object.assign(s, JSON.parse(pamiec.getItem(KLUCZ)) ?? {}); } catch {}
  // stan jednego zwierzątka po wczytaniu z pamięci
  function popraw(s) {
    s.kupki = licz(s.kupki, 0, MAX_KUPEK, 0); // dawniej kupek mogło być więcej
    s.okruszki = Array.isArray(s.okruszki) ? s.okruszki.filter((o) => Array.isArray(o) && o.every(Number.isFinite)).slice(0, 40) : [];
    s.jedzenie = licz(s.jedzenie, 0, 1, 1);
    s.picie = licz(s.picie, 0, 1, 1);
    s.sypki = licz(s.sypki, 0, 1, 1); // ile piasku jest w wanience
    // rodzaje ziarenek na kupce w domku; w v1.56–1.59 była to sama ich liczba
    s.spizarnia = Array.isArray(s.spizarnia) ? s.spizarnia.slice(0, MAX_ZAPASOW) : Array(Math.floor(licz(s.spizarnia, 0, MAX_ZAPASOW, 0))).fill(null);
    s.spizarniaNr = Math.floor(licz(s.spizarniaNr, 0, MAX_ZAPASOW - 1, 0));
    for (const k of ["razem", "karma", "woda", "gorki", "zapasKupek"]) s[k] = licz(s[k], 0, 1e9, 0);
  }
  popraw(s);
  s.adoptowane = ZWIERZETA.filter((k) => k === ZWIERZETA[0] || (Array.isArray(s.adoptowane) && s.adoptowane.includes(k)));
  if (!s.adoptowane.includes(s.zwierze)) s.zwierze = ZWIERZETA[0];
  if (!s.zwierzeta || typeof s.zwierzeta !== "object") s.zwierzeta = {};
  s.doSprawy = licz(s.doSprawy, 0, CO_SPRAWE[1], zaIle());
  s.zmeczenie = licz(s.zmeczenie, 0, 1, 0);
  s.spiDo = licz(s.spiDo, 0, zegar() + SEN, 0); // przestawiony zegar nie przedłuży snu
  const zapisz = () => { try { pamiec.setItem(KLUCZ, JSON.stringify(s)); } catch {} };

  // Upływ czasu, także przy zamkniętej grze. Nic złego się nie dzieje, a serduszka nie przepadają.
  let resztaKupek = 0, resztaGorek = 0;
  function czas() {
    const teraz = zegar(), dt = licz(teraz - s.czas, 0, 1e12, 0);
    s.czas = teraz;
    if (dt > 45e3 && !s.spiDo) s.zmeczenie = Math.max(0, s.zmeczenie - dt / SEN); // bez gry też odpoczywa
    s.karma = licz(s.karma - dt / PELNE_NA, 0, 1, 0);
    s.woda = licz(s.woda - dt / PELNE_NA, 0, 1, 0);
    s.jedzenie = licz(s.jedzenie - dt / GLOD_PO, 0, 1, 0);
    s.picie = licz(s.picie - dt / PRAGNIENIE_PO, 0, 1, 0);
    s.zapasKupek = licz(s.zapasKupek + dt / CO_KUPKE, 0, 3, 0);
    if (dt > GODZINA / 2) { // dłuższa nieobecność: trochę się nabrudziło
      resztaKupek += dt / GODZINA;
      resztaGorek += dt / (2 * GODZINA);
      s.kupki = Math.min(MAX_KUPEK, s.kupki + Math.floor(resztaKupek));
      s.gorki = Math.min(MAX_GOREK, s.gorki + Math.floor(resztaGorek));
      resztaKupek %= 1;
      resztaGorek %= 1;
    }
  }
  czas();

  // stan dowolnego zwierzątka: obecne ma go wprost w `s`, pozostałe w `s.zwierzeta` (tam czas stoi)
  const stanu = (kto) => {
    if (kto === s.zwierze) return s;
    if (!s.zwierzeta[kto]) s.zwierzeta[kto] = wlasne(zegar());
    return s.zwierzeta[kto];
  };
  // czego potrzebuje (klucz z SPRAWY) albo null; załatwiona sprawa znika
  function sprawa(kto) {
    const z = stanu(kto);
    if (z.sprawa && !SPRAWY[z.sprawa]?.[0](z)) z.sprawa = null;
    return z.sprawa ?? null;
  }
  const inne = () => s.adoptowane.filter((k) => k !== s.zwierze);
  const etapZ = (razem) => (razem >= PROGI[2] ? 2 : razem >= PROGI[1] ? 1 : 0);

  function dodaj(ile) {
    s.serca += ile;
    s.razem += ile;
    zapisz();
    return ile;
  }
  return {
    get stan() { return s; },
    get etap() { return etapZ(s.razem); },
    // ── Wybór zwierzątka ──
    sprawa,
    etapu: (kto) => etapZ(stanu(kto).razem),
    czekaja: () => inne().filter(sprawa),
    adoptowane: (kto) => s.adoptowane.includes(kto),
    adoptuj(kto) {
      if (!ADOPCJA[kto] || s.adoptowane.includes(kto) || s.serca < ADOPCJA[kto]) return false;
      s.serca -= ADOPCJA[kto];
      s.adoptowane.push(kto);
      zapisz();
      return true;
    },
    staceNaAdopcje: () => ZWIERZETA.some((k) => !s.adoptowane.includes(k) && s.serca >= ADOPCJA[k]),
    zamien(kto) {
      if (kto === s.zwierze || !s.adoptowane.includes(kto)) return false;
      czas();
      const stary = {}, nowe = Object.assign(wlasne(zegar()), stanu(kto));
      for (const k of Object.keys(nowe)) stary[k] = s[k];
      s.zwierzeta[s.zwierze] = stary;
      delete s.zwierzeta[kto];
      Object.assign(s, nowe, { zwierze: kto });
      popraw(s);
      zapisz();
      return true;
    },
    // Wołane tylko podczas zabawy. Oddaje zwierzątko, któremu właśnie czegoś zabrakło.
    odliczajSprawy(dt) {
      if ((s.doSprawy -= dt) > 0) return null;
      s.doSprawy = zaIle();
      if (this.czekaja().length >= NAJWIECEJ_SPRAW) return null;
      const wolne = inne().filter((k) => !sprawa(k)), kto = wolne[Math.floor(Math.random() * wolne.length)];
      if (!kto) return null;
      const co = Object.keys(SPRAWY), z = stanu(kto);
      z.sprawa = co[Math.floor(Math.random() * co.length)];
      if (!SPRAWY[z.sprawa][0](z)) SPRAWY[z.sprawa][1](z);
      zapisz();
      return kto;
    },
    czas, zapisz,
    // ── Czynności; każda zwraca liczbę zdobytych serduszek ──
    dosyp() { const bylo = s.karma; s.karma = 1; return dodaj(bylo < NISKO ? 2 : 0); },
    dolej() { const bylo = s.woda; s.woda = 1; return dodaj(bylo < NISKO ? 2 : 0); },
    posprzataj() { const ile = s.kupki; s.kupki = 0; return dodaj(ile); },
    zamiec() { if (!s.gorki) return 0; s.gorki--; return dodaj(1); },
    zamiecPiasek() { if (!s.piasek) return 0; s.piasek = 0; s.piasekOd = zegar(); return dodaj(1); },
    zgubOkruszek(wpis) { const i = s.okruszki.indexOf(wpis); if (i >= 0) s.okruszki.splice(i, 1); },
    // serduszko za czysto wokół miski, nie częściej niż co kilka minut; sprzątać można zawsze
    okruszkiZaSerce: () => zegar() - s.okruszkiOd >= CO_OKRUSZKI,
    zamiecOkruszki() {
      if (!this.okruszkiZaSerce()) return dodaj(0);
      s.okruszkiOd = zegar();
      return dodaj(1);
    },
    poglaszcz() {
      const teraz = zegar(), dzien = new Date(teraz).toDateString(), g = s.glaski;
      if (g.dzien !== dzien) Object.assign(g, { dzien, ile: 0, od: 0 });
      if (g.ile >= GLASKI_DZIENNIE || teraz - g.od < 60e3) return 0;
      g.ile++;
      g.od = teraz;
      return dodaj(1);
    },
    trocinyGotowe: () => zegar() - s.trocinyOd >= TROCINY_CO,
    wymienTrociny() {
      if (!this.trocinyGotowe()) return 0;
      s.trocinyOd = zegar();
      return dodaj(10);
    },
    dosypPiasek() { const bylo = s.sypki; s.sypki = 1; return dodaj(bylo < NISKO ? 1 : 0); },
    kuwetaPelna: () => s.kupki >= MAX_KUPEK,
    maloPiasku: () => s.sypki < 0.2,
    // ── Potrzeby chomika: zaspokaja je tylko, gdy dziecko go zawoła (sam z siebie zjada i wypija bez tego) ──
    glodny: () => s.jedzenie <= MALO,
    spragniony: () => s.picie <= MALO,
    najedz() { s.jedzenie = 1; zapisz(); },
    napij() { s.picie = 1; zapisz(); },
    // ── To, co robi sam chomik ──
    zjadl(ile = 0.12) { s.karma = Math.max(0, s.karma - ile); zapisz(); },
    ziarenek: () => Math.floor(s.karma / NA_ZIARENKO + 1e-6), // tyle może jeszcze wziąć w policzki
    schowal(ziarenko) { // gdy kupka jest pełna, nowe ziarenko zastępuje najstarsze
      if (s.spizarnia.length < MAX_ZAPASOW) s.spizarnia.push(ziarenko);
      else { s.spizarnia[s.spizarniaNr] = ziarenko; s.spizarniaNr = (s.spizarniaNr + 1) % MAX_ZAPASOW; }
      zapisz();
    },
    wypil(ile) { s.woda = Math.max(0, s.woda - ile); },
    zalatwil() { // zwraca liczbę nowych kupek (czasem tylko siusiu)
      const ile = s.zapasKupek >= 1 && s.kupki < MAX_KUPEK ? 1 : 0; // jedna na jedne odwiedziny
      s.zapasKupek -= ile;
      s.kupki += ile;
      zapisz();
      return ile;
    },
    kopal() { // wysypał trociny za klatkę?
      if (s.gorki >= MAX_GOREK || zegar() - s.gorkaOd < CO_GORKE) return false;
      s.gorkaOd = zegar();
      s.gorki++;
      zapisz();
      return true;
    },
    wykapal() { // po kąpieli przed wanienką zostaje kupka piasku, nie częściej niż co kilka minut
      s.sypki = Math.max(0, s.sypki - 0.34); // po trzech kąpielach trzeba dosypać
      zapisz();
      if (s.piasek || zegar() - s.piasekOd < CO_PIASEK) return false;
      s.piasek = 1;
      zapisz();
      return true;
    },
    // ── Zmęczenie i sen ──
    mecz(sekundy) { if (!s.spiDo && !s.bezSnu) s.zmeczenie = Math.min(1, s.zmeczenie + sekundy / CZAS_ZABAWY); },
    // furtka twórcy: przełącza „bez snu” na tym urządzeniu i od razu budzi, nie ruszając potrzeb
    przelaczSen() {
      Object.assign(s, { bezSnu: !s.bezSnu, spiDo: 0, zmeczenie: 0 });
      zapisz();
      return s.bezSnu;
    },
    zasnij() { s.spiDo = zegar() + SEN; s.zmeczenie = 1; zapisz(); },
    snu: () => Math.max(0, s.spiDo - zegar()), // ile ms snu zostało
    // po śnie wszystko czeka na opiekę, więc łatwo zebrać serduszka
    obudz() {
      Object.assign(s, { spiDo: 0, zmeczenie: 0, karma: 0, woda: 0, jedzenie: 0, picie: 0, kupki: MAX_KUPEK, gorki: MAX_GOREK - 1, sypki: 0, piasek: 1 });
      zapisz();
    },
    // ── Sklepik ──
    ma(kat, klucz, pierwszy) { return klucz === pierwszy || !!s.kupione[kat]?.includes(klucz); },
    wybrane(kat, pierwszy) { return s.wybrane[kat] ?? pierwszy; },
    kup(kat, klucz, cena) {
      if (s.serca < cena || s.kupione[kat]?.includes(klucz)) return false;
      s.serca -= cena;
      (s.kupione[kat] ??= []).push(klucz);
      s.wybrane[kat] = klucz;
      zapisz();
      return true;
    },
    wybierz(kat, klucz) { s.wybrane[kat] = klucz; zapisz(); },
  };
}
