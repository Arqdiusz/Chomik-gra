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

const nowy = (teraz) => ({
  serca: 0, razem: 0, karma: 0.2, woda: 0.3, jedzenie: 0.3, picie: 0.3, kupki: 2, gorki: 2, piasek: 0, sypki: 1, spizarnia: [], spizarniaNr: 0, okruszki: [], okruszkiOd: 0,
  zmeczenie: 0, spiDo: 0, bezSnu: false, zapasKupek: 0, gorkaOd: teraz, piasekOd: 0, trocinyOd: teraz - TROCINY_CO + 24 * GODZINA,
  glaski: { dzien: "", ile: 0, od: 0 }, kupione: {}, wybrane: {}, czas: teraz,
});
const licz = (x, a, b, zamiast) => (Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : zamiast);

export function nowaOpieka(pamiec = globalThis.localStorage, zegar = Date.now) {
  let s = nowy(zegar());
  try { Object.assign(s, JSON.parse(pamiec.getItem(KLUCZ)) ?? {}); } catch {}
  s.kupki = licz(s.kupki, 0, MAX_KUPEK, 0); // dawniej kupek mogło być więcej
  s.okruszki = Array.isArray(s.okruszki) ? s.okruszki.filter((o) => Array.isArray(o) && o.every(Number.isFinite)).slice(0, 40) : [];
  s.jedzenie = licz(s.jedzenie, 0, 1, 1);
  s.picie = licz(s.picie, 0, 1, 1);
  s.sypki = licz(s.sypki, 0, 1, 1); // ile piasku jest w wanience
  // rodzaje ziarenek na kupce w domku; w v1.56–1.59 była to sama ich liczba
  s.spizarnia = Array.isArray(s.spizarnia) ? s.spizarnia.slice(0, MAX_ZAPASOW) : Array(Math.floor(licz(s.spizarnia, 0, MAX_ZAPASOW, 0))).fill(null);
  s.spizarniaNr = Math.floor(licz(s.spizarniaNr, 0, MAX_ZAPASOW - 1, 0));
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

  function dodaj(ile) {
    s.serca += ile;
    s.razem += ile;
    zapisz();
    return ile;
  }
  return {
    get stan() { return s; },
    get etap() { return s.razem >= PROGI[2] ? 2 : s.razem >= PROGI[1] ? 1 : 0; },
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
