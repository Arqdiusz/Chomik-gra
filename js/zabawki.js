// Zabawki na chwilę: kiedy i gdzie się pojawiają, jak długo czekają i jak się ruszają. Modele: js/dodatki/zabawki.js,
// czary: js/magia.js, a jak chomik się nimi bawi: `TRASY` w js/mieszkaniec.js.
import * as T from "../vendor/three.min.js";
import { ZABAWKI, WLOT, WAZKA, MOSTEK, ZJAZD, PILKA, luk, rynna } from "./dodatki/zabawki.js?v=91";
import { nowaMagia } from "./magia.js?v=91";
import { wys, POL, GLEB, PRZESZKODY, KOPIEC } from "./klatka.js?v=91";
import { KOPCE } from "./kopce.js?v=91";
import { znajdzDroge } from "./drogi.js?v=91";

let wybrana = false; // zabawkę wybrało dziecko, a nie pojawiła się sama
const CZEKA = 45; // po tylu sekundach bez zabawy znika sama
// ile miejsca od innych rzeczy i czy ma być wolne przejście z obu stron; ciaśniej dopiero wtedy, gdy inaczej się nie da
const LUZ = [[15, true], [11, true], [8, true], [15], [11], [8], [5, true], [5], [2]];
const los = (a, b) => a + Math.random() * (b - a);

const gorka = () => KOPCE[KOPIEC.rodzaj]; // wielkość kopca, gniazdka albo kupki liści
export function noweZabawki(scena, { przyPufie, przyKoncu, przyDzwonku, przesunKopiec, wersja = () => undefined } = {}) {
  const magia = nowaMagia(scena), omijane = [], modele = {};
  let model = null, jest = null, faza = "nie ma", czas = 0, widac = 1, ostatnia = null, policzone = false;
  // ruch części: kat i vkat (huśtawka, równoważnia), ugiecie (mostek); ciezar: gdzie na zabawce stoi chomik (null = nikogo)
  const stan = { kat: 0, vkat: 0, ugiecie: 0, vug: 0, ciezar: null, strona: 1, rozbuja: false, hamuje: false, balans: false, rozsyp: 0, vx: 0, vz: 0, hop: 0, vhop: 0 }; // rozsyp: 1 = kopiec rozsypany po zjeździe; vx, vz: toczenie piłeczki, hop: podskok
  let kopiec = null, rozsypany = 0, mniejszy = 0; // kopiec: gdzie ma stać, dopóki jest zjeżdżalnia; mniejszy: 1 = zmalał do wielkości `zjazd`

  // u: wzdłuż zabawki, b: w bok; w jednostkach zwierzątka
  const punkt = (m, u, b = 0) => [m.x + (m.ox * u - m.oz * b) * m.k, m.z + (m.oz * u + m.ox * b) * m.k];
  const wolne = ([x, z], r) => Math.abs(x) < POL - r && Math.abs(z) < GLEB - r && PRZESZKODY.every(([a, b, R]) => Math.hypot(x - a, z - b) > R + r);
  const kola = ({ pol, szer }) => { const d = Math.max(0, pol + 3 - szer), n = Math.max(1, Math.ceil(d / 6)); return d < 2 ? [0] : Array.from({ length: n * 2 + 1 }, (_, i) => ((i - n) / n) * d); };
  // Czy chomik dojdzie do wlotu po stronie s, gdy zabawka już tu stanie?
  const dojdzie = (m, kto, s) => { const Z = ZABAWKI[m.rodzaj]; return !!znajdzDroge(kto.x, kto.z, ...punkt(m, s * (Z.pol + WLOT)), 10 * m.k, kola(Z).map((u) => [...punkt(m, u), Z.szer * m.k])); };
  // Losowe miejsce z dala od rzeczy, kopca i chomika; przed zabawką i za nią musi być miejsce dla chomika.
  function znajdzMiejsce(rodzaj, kto, k, sama) {
    const Z = ZABAWKI[rodzaj], srodki = kola(Z);
    for (const [luz, obie] of sama ? LUZ.slice(0, -1) : LUZ) for (let i = 0; i < (luz === 2 ? 4000 : 500); i++) {
      // tunel, mostek i deska raczej bokiem do dziecka, huśtawka bardziej przodem, żeby nogi nie zasłaniały chomika
      const kat = rodzaj === "hustawka" ? los(0.7, 1.25) * (Math.random() < 0.5 ? -1 : 1) : los(-1, 1) * (i < 350 ? 0.75 : 1.57), m = { rodzaj, x: los(-1, 1) * (POL - 18), z: los(-1, 1) * (GLEB - 12), ox: Math.cos(kat), oz: Math.sin(kat), kat: -kat, k };
      const r = Z.szer * k;
      if (!srodki.every((u) => {
        const q = punkt(m, u);
        return Math.abs(q[0]) < POL - r - 3 && Math.abs(q[1]) < GLEB - r - 3 && wolne(q, r + luz) && Math.hypot(q[0] - KOPIEC.x, (q[1] - KOPIEC.z) * 1.15) > KOPIEC.r + r + luz * 0.6 && Math.hypot(q[0] - kto.x, q[1] - kto.z) > r + 15 * k;
      })) continue;
      const wlot = (s) => wolne(punkt(m, s * (Z.pol + WLOT)), 11 * k);
      m.wloty = [wlot(-1), wlot(1)];
      if (!(obie ? m.wloty.every(Boolean) : m.wloty.some(Boolean))) continue;
      m.zakrety = [-1, 1].map((s, i) => m.wloty[i] && wolne(punkt(m, s * (Z.pol + 27)), 6 * k));
      m.zeskoki = [-1, 1].map((s) => wolne(punkt(m, s * 19, 29), 12 * k));
      if (rodzaj === "tunel" && !m.zeskoki.some(Boolean)) continue;
      m.wloty = m.wloty.map((w, i) => w && dojdzie(m, kto, i * 2 - 1));
      if (!m.wloty.some(Boolean)) continue;
      m.luz = luz;
      return m;
    }
    return null;
  }
  // Zjeżdżalnia kończy się nad kopcem: szuka dla nich obojga miejsca jak najbliżej tego, w którym kopiec już jest.
  function miejsceZjezdzalni(kto, k) {
    const Z = ZABAWKI.zjezdzalnia, srodki = kola(Z), r = Z.szer * k, rk = gorka().r * k * 0.72;
    let naj = null;
    for (const [luz, wejscie, skos] of [[8, 12, 0.65], [4, 12, 0.65], [1, 12, 0.9], [2, 10, 1.2], [0, 10, 1.57]]) { // coraz ciaśniej, ale dojście do schodków jest zawsze
      for (let i = 0; i < (luz ? 1500 : 5000); i++) {
        const tu = i < 200, x = tu ? KOPIEC.x : los(-1, 1) * (POL - rk), z = tu ? KOPIEC.z : los(-1, 1) * (GLEB - rk), daleko = Math.hypot(x - KOPIEC.x, z - KOPIEC.z);
        if (naj && daleko >= naj.daleko) continue;
        if (!wolne([x, z], rk)) continue;
        const kat = los(-skos, skos) + (Math.random() < 0.5 ? Math.PI : 0), ox = Math.cos(kat), oz = Math.sin(kat);
        const m = { rodzaj: "zjezdzalnia", x: x - ox * ZJAZD.kopiec * k, z: z - oz * ZJAZD.kopiec * k, ox, oz, kat: -kat, k, luz, daleko, kopiec: { x, z }, wloty: [true, false], zakrety: [], zeskoki: [] };
        if (srodki.every((u) => { const q = punkt(m, u); return wolne(q, r + luz) && Math.hypot(q[0] - kto.x, q[1] - kto.z) > r + 12 * k; }) && wolne(punkt(m, -Z.pol - WLOT), wejscie * k) && wolne(punkt(m, -Z.pol - 26), (wejscie - 4) * k) && dojdzie(m, kto, -1)) naj = m; // przed schodkami ma być luźno
      }
      if (naj) return naj;
    }
    return null;
  }
  const naMiejscu = () => !kopiec || Math.hypot(KOPIEC.x - kopiec.x, KOPIEC.z - kopiec.z) < 0.5;
  // Kopiec podjeżdża pod zjeżdżalnię, rozsypuje się po zjeździe, a gdy ona znika, usypuje się z powrotem.
  function ruszKopiec(dt) {
    const dx = kopiec.x - KOPIEC.x, dz = kopiec.z - KOPIEC.z, d = Math.hypot(dx, dz), krok = Math.min(d, (14 + d * 1.6) * dt), ku = faza === "znika" ? 0 : stan.rozsyp;
    const G = gorka(), Z = G.zjazd ?? G, kuM = faza === "znika" ? 0 : 1;
    if (d === 0 && Math.abs(ku - rozsypany) < 0.002 && Math.abs(kuM - mniejszy) < 0.002) return;
    mniejszy += (kuM - mniejszy) * Math.min(1, dt * 5);
    rozsypany += (ku - rozsypany) * Math.min(1, dt * (ku ? 9 : 3));
    const w = d ? krok / d : 0, k = jest.k, jedzie = Math.min(1, d / 12);
    przesunKopiec(KOPIEC.x + dx * w, KOPIEC.z + dz * w, KOPIEC.h + ((G.h + (Z.h - G.h) * mniejszy) * k * (1 - 0.5 * rozsypany) * (1 - 0.35 * jedzie) - KOPIEC.h) * Math.min(1, dt * 14), (G.r + (Z.r - G.r) * mniejszy) * k * (1 + 0.14 * rozsypany));
  }
  const zwolnijMiejsce = () => { for (const o of omijane.splice(0)) PRZESZKODY.splice(PRZESZKODY.indexOf(o), 1); };
  const opis = () => { const Z = ZABAWKI[jest.rodzaj]; return { srodek: new T.Vector3(jest.x, jest.y + Z.srodek * jest.k, jest.z), os: new T.Vector3(jest.ox, 0, jest.oz), pol: Z.pol * jest.k, wys: Z.wys * jest.k, k: jest.k, naZiemi: jest.y }; };
  function wielkosc(w) {
    model.visible = w > 0.01;
    model.scale.setScalar(Math.max(0.01, w) * jest.k);
    model.position.y = jest.y + (1 - Math.min(1, w)) * ZABAWKI[jest.rodzaj].srodek * jest.k;
  }
  const FIZYKA = {
    // wahadło: chomik się rozbujuje, a na koniec hamuje
    hustawka(dt) {
      const W = 2.35, jak = Math.hypot(stan.kat, stan.vkat / W);
      stan.vkat += (-W * W * Math.sin(stan.kat) - (stan.hamuje ? 1.5 : 0.22) * stan.vkat + (stan.rozbuja && jak < 0.46 ? 0.85 * Math.sign(stan.vkat || 1) : 0)) * dt;
      stan.kat += stan.vkat * dt;
    },
    // deska leci na stronę, po której stoi chomik, i odbija się lekko od ziemi
    rownowaznia(dt, t) {
      const c = stan.ciezar ?? stan.strona * 9;
      stan.vkat += (stan.balans ? -26 * (stan.kat - 0.085 * Math.sin(t * 3.1)) - 3 * stan.vkat : -0.42 * Math.max(-12, Math.min(12, c)) - 0.8 * stan.vkat) * dt;
      stan.kat += stan.vkat * dt;
      if (Math.abs(stan.kat) > WAZKA.kat) {
        stan.kat = WAZKA.kat * Math.sign(stan.kat);
        stan.vkat *= Math.abs(stan.vkat) > 0.25 ? -0.32 : 0;
      }
    },
    mostek(dt) {
      const ku = stan.ciezar === null ? 0 : 0.13 * Math.max(0, 1 - (stan.ciezar / MOSTEK.pol) ** 2);
      stan.vug += ((ku - stan.ugiecie) * 120 - stan.vug * 6) * dt;
      stan.ugiecie = Math.max(-0.12, Math.min(0.3, stan.ugiecie + stan.vug * dt));
    },
  };
  // ── Piłeczka: toczy się, odbija od rzeczy i ścianek, a dzwonek w środku brzęczy ──
  const OSP = new T.Vector3(), OBROT = new T.Quaternion();
  let cisza = 0;
  const zajete = (x, z, r) => { // [kierunek od przeszkody, jak głęboko]: to, w co piłka wbiła się najbardziej
    let naj = null;
    const sprawdz = (nx, nz, brak) => { if (brak > (naj?.[2] ?? 0)) naj = [nx, nz, brak]; };
    sprawdz(-Math.sign(x), 0, Math.abs(x) - POL + r);
    sprawdz(0, -Math.sign(z), Math.abs(z) - GLEB + r);
    for (const [a, b, R] of [...PRZESZKODY, [KOPIEC.x, KOPIEC.z, KOPIEC.r * 0.86]]) { const d = Math.hypot(x - a, z - b) || 1; sprawdz((x - a) / d, (z - b) / d, R + r - d); }
    return naj;
  };
  let naZiemi = 1; // jak długo piłka już się toczy: zaraz po wylądowaniu nie podskakuje znowu
  FIZYKA.pilka = (dt) => {
    if (faza !== "zabawa") return;
    const r = PILKA.r * jest.k, v0 = Math.hypot(stan.vx, stan.vz), hamuj = stan.hop > 0 ? 1 : Math.max(0, 1 - dt * (0.75 + 5 / Math.max(1, v0)));
    stan.vx *= hamuj;
    stan.vz *= hamuj;
    jest.x += stan.vx * dt;
    jest.z += stan.vz * dt;
    const w = zajete(jest.x, jest.z, r + 0.5);
    if (w) { // odbija się w bok i lekko do góry; wypychana jest płynnie, bez przeskoku
      const [nx, nz, brak] = w, n = stan.vx * nx + stan.vz * nz, ile = Math.min(brak, Math.max(30, v0 * 1.5) * dt);
      jest.x += nx * ile;
      jest.z += nz * ile;
      if (n < 0) {
        stan.vx -= 1.55 * n * nx;
        stan.vz -= 1.55 * n * nz;
        if (n < -12) { if (stan.hop === 0 && naZiemi > 0.35) stan.vhop = Math.min(32, -n * 0.5); przyDzwonku?.(); } // jeden podskok, autor go lubi
      }
    }
    jest.x = Math.max(-POL + r, Math.min(POL - r, jest.x));
    jest.z = Math.max(-GLEB + r, Math.min(GLEB - r, jest.z));
    naZiemi += dt;
    if (stan.hop > 0 || stan.vhop > 0) {
      naZiemi = 0;
      stan.vhop -= 150 * dt;
      stan.hop += stan.vhop * dt;
      if (stan.hop <= 0) { stan.hop = 0; stan.vhop = 0; } // sianko nie sprężynuje: po podskoku już się tylko toczy
    }
    const v = Math.hypot(stan.vx, stan.vz);
    if ((cisza -= dt) < 0 && v > 14) { cisza = 0.3 + 9 / v; przyDzwonku?.(true); }
    jest.y = wys(jest.x, jest.z);
    model.position.set(jest.x, jest.y + stan.hop, jest.z);
    if (v > 0.01) model.userData.kula.quaternion.premultiply(OBROT.setFromAxisAngle(OSP.set(stan.vz / v, 0, -stan.vx / v), (v * dt) / r));
  };
  let zegar = 0;
  function rusz(dt) {
    zegar += dt;
    if (faza === "wystawa") return model.userData.ustaw?.(stan);
    for (let i = 0; i < 2; i++) FIZYKA[jest.rodzaj]?.(dt / 2, zegar);
    model.userData.ustaw?.(stan);
  }

  // Model w wybranym (albo podanym) wzorze; każdy buduje się raz.
  function wez(rodzaj, w = wersja(rodzaj)) {
    const klucz = `${rodzaj}:${w ?? ""}`;
    if (!modele[klucz]) scena.add((modele[klucz] = ZABAWKI[rodzaj].zbuduj(w)));
    if (model && model !== modele[klucz]) model.visible = false;
    return (model = modele[klucz]);
  }
  function zajmijMiejsce(m) {
    for (const u of kola(ZABAWKI[m.rodzaj])) { const o = [...punkt(m, u), ZABAWKI[m.rodzaj].szer * m.k, true]; omijane.push(o); // `true`: nie przyciemnia trocin, bo zaraz zniknie
      PRZESZKODY.push(o); }
  }
  // ── Wystawa w sklepiku: zabawka stoi z przodu klatki, żeby było widać przymierzany wzór ──
  let chce = null; // [rodzaj, wzór, chomik, skala]: czeka, aż zniknie to, co właśnie stoi
  function miejsceNaWystawe(rodzaj, k, kto) {
    const Z = ZABAWKI[rodzaj], srodki = kola(Z), r = Z.szer * k, kat = rodzaj === "hustawka" ? 0.95 : rodzaj === "tunel" ? -0.4 : -0.3;
    const m = { rodzaj, x: 0, z: 16, ox: Math.cos(kat), oz: -Math.sin(kat), kat, k };
    let naj = 1e9, dobre = null;
    for (const luz of [6, 2, -3]) {
      for (let x = -70; x <= 70; x += 5) for (let z = -20; z <= 36; z += 4) {
        const t = { ...m, x, z }, d = Math.hypot(x, (z - 18) * 1.6);
        if (d < naj && srodki.every((u) => { const q = punkt(t, u); return wolne(q, r + luz) && Math.hypot(q[0] - KOPIEC.x, q[1] - KOPIEC.z) > KOPIEC.r * 0.8 + r + luz && Math.hypot(q[0] - kto.x, q[1] - kto.z) > r + 8 * k; })) { naj = d; dobre = t; }
      }
      if (dobre) return dobre;
    }
    return m;
  }
  function wystaw() {
    const [rodzaj, w, kto, k] = chce;
    chce = null;
    jest = miejsceNaWystawe(rodzaj, k, kto);
    jest.y = wys(jest.x, jest.z);
    Object.assign(stan, { kat: rodzaj === "hustawka" ? 0.12 : rodzaj === "rownowaznia" ? WAZKA.kat : 0, vkat: 0, ugiecie: 0, vug: 0, ciezar: null, rozbuja: false, balans: false, rozsyp: 0, vx: 0, vz: 0, hop: 0, vhop: 0 });
    wez(rodzaj, w);
    model.position.set(jest.x, jest.y, jest.z);
    model.rotation.y = jest.kat;
    kopiec = null;
    zajmijMiejsce(jest);
    faza = "wystawa";
    wielkosc(1);
    model.visible = true;
    model.userData.ustaw?.(stan);
    przyPufie?.();
  }
  function schowaj() {
    chce = null;
    if (faza !== "wystawa") return;
    zwolnijMiejsce();
    faza = "nie ma";
    model.visible = false;
  }

  return {
    // pokazuje `rodzaj` we wzorze `w`; zabawka, którą chomik właśnie się bawi, najpierw dokończy
    pokaz(rodzaj, w, kto, k) {
      if (!rodzaj) return schowaj();
      if (faza === "wystawa" && jest.rodzaj === rodzaj) { // tylko podmiana wzoru, w tym samym miejscu
        wez(rodzaj, w);
        model.position.set(jest.x, jest.y, jest.z);
        model.rotation.y = jest.kat;
        wielkosc(1);
        model.visible = true;
        return model.userData.ustaw?.(stan);
      }
      schowaj();
      chce = [rodzaj, w, kto, k];
    },
    get naWystawie() { return faza === "wystawa" ? { x: jest.x, y: jest.y, z: jest.z, Z: ZABAWKI[jest.rodzaj], k: jest.k } : null; },
    magia, stan, punkt: (u, b) => punkt(jest, u, b),
    get miejsce() { return jest; }, get Z() { return ZABAWKI[jest.rodzaj]; },
    get faza() { return faza; }, get wybrana() { return wybrana; }, get gotowa() { return faza === "czeka" && naMiejscu(); }, get kopiec() { return kopiec; }, get zaprasza() { return faza === "czeka" || faza === "pojawia"; }, get wolna() { return faza === "nie ma"; },
    zajmij() {
      faza = "zabawa";
      if (jest.rodzaj === "pilka") zwolnijMiejsce(); // potoczy się, więc nie ma już czego omijać
    },
    // Popycha piłeczkę mniej więcej w stronę `kat` (od chomika), tam gdzie ma najwięcej miejsca. Spod ścianki ucieka mu bokiem,
    // a zupełnie zagrodzona przelatuje mu raz nad główką.
    kopnij(kat, sila, hop = 0) {
      const r = PILKA.r * jest.k, droga = (a) => { let d = 0; while (d < 80 && !zajete(jest.x + Math.sin(a) * (d + 4), jest.z + Math.cos(a) * (d + 4), r)) d += 4; return d; };
      let naj = -1e9, gdzie = kat, wolno = 0;
      for (const [ile, min] of [[5, 24], [9, 24], [9, 10]]) {
        for (let i = -ile; i <= ile; i++) {
          const w = droga(kat + i * 0.26), o = Math.min(w, 60) + los(0, 20) - Math.abs(i) * 4;
          if (w >= min && o > naj) { naj = o; gdzie = kat + i * 0.26; wolno = w; }
        }
        if (wolno) break;
      }
      if (!wolno) {
        const inne = Array.from({ length: 16 }, (_, i) => i * 0.3927), dl = inne.map((a) => droga(a) + los(0, 20));
        gdzie = inne[dl.indexOf(Math.max(...dl))];
        hop = 80 * Math.sqrt(jest.k);
        sila = 48;
      }
      if (wolno && wolno < 24) sila = Math.min(sila, 45); // ciasno: lekko
      stan.vx = Math.sin(gdzie) * sila;
      stan.vz = Math.cos(gdzie) * sila;
      if (stan.hop === 0 && (naZiemi > 0.35 || !wolno)) stan.vhop = hop; // w powietrzu nie dostaje drugiego kopa do góry
      przyDzwonku?.();
    },
    wolneDlaPilki: (x, z, r) => !zajete(x, z, r),
    // wysokość wierzchu mostka albo deski w punkcie u; null: tam jest już ziemia
    wierzch(u) {
      if (jest.rodzaj === "zjezdzalnia") return u < -ZJAZD.pol ? null : jest.y + (u > ZJAZD.podest[1] ? rynna(u) : Math.min(ZJAZD.h, 3.5 + 1.07 * (u + ZJAZD.pol - 2))) * jest.k;
      if (jest.rodzaj === "mostek") return Math.abs(u) > MOSTEK.pol ? null : jest.y + (luk(u) + MOSTEK.gora) * (1 - stan.ugiecie) * jest.k;
      return Math.abs(u) > WAZKA.pol * Math.cos(stan.kat) ? null : jest.y + (WAZKA.os + u * Math.tan(stan.kat) + WAZKA.gora / Math.cos(stan.kat)) * jest.k;
    },
    // przelicza ruch zabawki tuż przed ustawieniem chomika, żeby się nie rozjeżdżali
    licz(dt) { rusz(dt); policzone = true; },
    // Bez nazwy: losowa, inna niż ostatnio. Oddaje false, gdy nie ma teraz miejsca.
    pojaw(kto, k, rodzaj) {
      if (faza !== "nie ma") return false;
      wybrana = !!rodzaj;
      const sama = !rodzaj; // nikt nie prosił, więc w ciasnocie lepiej poczekać
      rodzaj ??= ((l) => l[Math.floor(Math.random() * l.length)])(Object.keys(ZABAWKI).filter((n) => n !== ostatnia));
      const m = rodzaj === "zjezdzalnia" ? miejsceZjezdzalni(kto, k) : znajdzMiejsce(rodzaj, kto, k, sama);
      if (!m) return false;
      ostatnia = rodzaj;
      jest = m;
      jest.y = wys(m.x, m.z);
      wez(rodzaj);
      model.position.set(m.x, m.y, m.z);
      model.rotation.y = m.kat;
      Object.assign(stan, { kat: 0, vkat: 0, ugiecie: 0, vug: 0, ciezar: null, strona: 1, rozbuja: false, hamuje: false, balans: false, rozsyp: 0, vx: 0, vz: 0, hop: 0, vhop: 0 });
      kopiec = m.kopiec ?? null;
      rozsypany = mniejszy = 0;
      zajmijMiejsce(m);
      faza = "pojawia";
      wielkosc(0);
      magia.zacznij("pojaw", opis(), wielkosc, przyPufie, () => { faza = "czeka"; czas = CZEKA; });
      return true;
    },
    znikaj() {
      if (faza !== "czeka" && faza !== "zabawa") return;
      faza = "znika";
      stan.ciezar = null;
      stan.vx = stan.vz = stan.hop = stan.vhop = 0;
      stan.rozbuja = stan.balans = false;
      magia.zacznij("znikaj", opis(), wielkosc, () => {
        przyPufie?.();
        zwolnijMiejsce();
      }, () => { if (kopiec && (rozsypany || mniejszy)) przesunKopiec(KOPIEC.x, KOPIEC.z, gorka().h * jest.k, gorka().r * jest.k); kopiec = null; faza = "nie ma"; model.visible = false; przyKoncu?.(); });
    },
    // zajety: chomik kończy co innego, więc zabawka na niego czeka; zBliska: kamera jest przy chomiku; kora robi się wtedy trochę przezroczysta, gdy on jest w środku
    ruch(dt, zBliska, wSrodku, zajety, wKopcu) {
      magia.ruch(dt);
      if (chce && faza === "czeka") this.znikaj();
      if (chce && faza === "nie ma") wystaw();
      if (faza !== "nie ma" && !policzone) rusz(dt);
      policzone = false;
      if (kopiec && !wKopcu) ruszKopiec(dt); // gdy chomik w nim siedzi, sam tam podjeżdża
      if (faza === "czeka" && !zajety && (czas -= dt) < 0) this.znikaj();
      if (jest?.rodzaj !== "tunel" || !model.visible) return;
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
