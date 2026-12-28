// Zabawki na chwilę: kiedy i gdzie się pojawiają, jak długo czekają i jak się ruszają. Modele: js/dodatki/zabawki.js,
// czary: js/magia.js, a jak chomik się nimi bawi: `TRASY` w js/mieszkaniec.js.
import * as T from "../vendor/three.min.js";
import { ZABAWKI, WLOT, WAZKA, MOSTEK, PILKA, luk } from "./dodatki/zabawki.js?v=54";
import { nowaMagia } from "./magia.js?v=54";
import { wys, POL, GLEB, PRZESZKODY, KOPIEC } from "./klatka.js?v=54";

const CZEKA = 45; // po tylu sekundach bez zabawy znika sama
// ile miejsca od innych rzeczy i czy ma być wolne przejście z obu stron; ciaśniej dopiero wtedy, gdy inaczej się nie da
const LUZ = [[15, true], [11, true], [8, true], [15], [11], [8], [5, true], [5], [2]];
const los = (a, b) => a + Math.random() * (b - a);

export function noweZabawki(scena, { przyPufie, przyKoncu, przyDzwonku } = {}) {
  const magia = nowaMagia(scena), omijane = [], modele = {};
  let model = null, jest = null, faza = "nie ma", czas = 0, widac = 1, ostatnia = null, policzone = false;
  // ruch części: kat i vkat (huśtawka, równoważnia), ugiecie (mostek); ciezar: gdzie na zabawce stoi chomik (null = nikogo)
  const stan = { kat: 0, vkat: 0, ugiecie: 0, vug: 0, ciezar: null, strona: 1, rozbuja: false, hamuje: false, balans: false, vx: 0, vz: 0, hop: 0, vhop: 0 }; // vx, vz: toczenie piłeczki, hop: podskok

  // u: wzdłuż zabawki, b: w bok; w jednostkach zwierzątka
  const punkt = (m, u, b = 0) => [m.x + (m.ox * u - m.oz * b) * m.k, m.z + (m.oz * u + m.ox * b) * m.k];
  const wolne = ([x, z], r) => Math.abs(x) < POL - r && Math.abs(z) < GLEB - r && PRZESZKODY.every(([a, b, R]) => Math.hypot(x - a, z - b) > R + r);
  const kola = ({ pol, szer }) => { const d = Math.max(0, pol + 3 - szer), n = Math.max(1, Math.ceil(d / 6)); return d < 2 ? [0] : Array.from({ length: n * 2 + 1 }, (_, i) => ((i - n) / n) * d); };
  // Losowe miejsce z dala od rzeczy, kopca i chomika; przed zabawką i za nią musi być miejsce dla chomika.
  function znajdzMiejsce(rodzaj, kto, k, sama) {
    const Z = ZABAWKI[rodzaj], srodki = kola(Z);
    for (const [luz, obie] of sama ? LUZ.slice(0, -1) : LUZ) for (let i = 0; i < 500; i++) {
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
      m.luz = luz;
      return m;
    }
    return null;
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
  const zajete = (x, z, r) => { // [kierunek od przeszkody, jak głęboko], jeśli piłka na coś wpadła
    if (Math.abs(x) > POL - r) return [-Math.sign(x), 0, Math.abs(x) - POL + r];
    if (Math.abs(z) > GLEB - r) return [0, -Math.sign(z), Math.abs(z) - GLEB + r];
    for (const [a, b, R] of [...PRZESZKODY, [KOPIEC.x, KOPIEC.z, KOPIEC.r * 0.86]]) {
      const d = Math.hypot(x - a, z - b) || 1;
      if (d < R + r) return [(x - a) / d, (z - b) / d, R + r - d];
    }
    return null;
  };
  FIZYKA.pilka = (dt) => {
    if (faza !== "zabawa") return;
    const r = PILKA.r * jest.k, v = Math.hypot(stan.vx, stan.vz), hamuj = Math.max(0, 1 - dt * (0.75 + 5 / Math.max(1, v)));
    stan.vx *= hamuj;
    stan.vz *= hamuj;
    jest.x += stan.vx * dt;
    jest.z += stan.vz * dt;
    const w = zajete(jest.x, jest.z, r + 0.5);
    if (w) {
      const [nx, nz, brak] = w, n = stan.vx * nx + stan.vz * nz;
      jest.x += nx * brak;
      jest.z += nz * brak;
      if (n < 0) {
        stan.vx -= 1.7 * n * nx;
        stan.vz -= 1.7 * n * nz;
        if (n < -12) { stan.vhop = Math.min(28, -n * 0.45); przyDzwonku?.(); }
      }
    }
    stan.vhop -= 150 * dt;
    stan.hop += stan.vhop * dt;
    if (stan.hop < 0) { stan.hop = 0; stan.vhop = stan.vhop < -14 ? stan.vhop * -0.42 : 0; }
    if ((cisza -= dt) < 0 && v > 14) { cisza = 0.3 + 9 / v; przyDzwonku?.(true); }
    jest.y = wys(jest.x, jest.z);
    model.position.set(jest.x, jest.y + stan.hop, jest.z);
    if (v > 0.01) model.userData.kula.quaternion.premultiply(OBROT.setFromAxisAngle(OSP.set(stan.vz / v, 0, -stan.vx / v), (v * dt) / r));
  };
  let zegar = 0;
  function rusz(dt) {
    zegar += dt;
    for (let i = 0; i < 2; i++) FIZYKA[jest.rodzaj]?.(dt / 2, zegar);
    model.userData.ustaw?.(stan);
  }

  return {
    magia, stan, punkt: (u, b) => punkt(jest, u, b),
    get miejsce() { return jest; }, get Z() { return ZABAWKI[jest.rodzaj]; },
    get faza() { return faza; }, get gotowa() { return faza === "czeka"; }, get zaprasza() { return faza === "czeka" || faza === "pojawia"; }, get wolna() { return faza === "nie ma"; },
    zajmij() {
      faza = "zabawa";
      if (jest.rodzaj === "pilka") zwolnijMiejsce(); // potoczy się, więc nie ma już czego omijać
    },
    // Popycha piłeczkę mniej więcej w stronę `kat`, tam gdzie ma najwięcej miejsca.
    kopnij(kat, sila, hop = 0) {
      const r = PILKA.r * jest.k, droga = (a) => { let d = 0; while (d < 80 && !zajete(jest.x + Math.sin(a) * (d + 4), jest.z + Math.cos(a) * (d + 4), r)) d += 4; return d; };
      let naj = -1e9, gdzie = kat, wolno = 0;
      for (let i = -5; i <= 5; i++) {
        const w = droga(kat + i * 0.26), o = w + los(0, 30) - Math.abs(i) * 4;
        wolno = Math.max(wolno, w);
        if (o > naj) { naj = o; gdzie = kat + i * 0.26; }
      }
      if (wolno < 28) { // w kącie: przeskakuje mu nad główką i ucieka tam, gdzie jest luźno
        const inne = Array.from({ length: 16 }, (_, i) => i * 0.3927), dl = inne.map((a) => droga(a) + los(0, 20));
        gdzie = inne[dl.indexOf(Math.max(...dl))];
        hop = 95 * Math.sqrt(jest.k);
        sila = Math.max(sila, 70);
      }
      stan.vx = Math.sin(gdzie) * sila;
      stan.vz = Math.cos(gdzie) * sila;
      stan.vhop = hop;
      przyDzwonku?.();
    },
    wolneDlaPilki: (x, z, r) => !zajete(x, z, r),
    // wysokość wierzchu mostka albo deski w punkcie u; null: tam jest już ziemia
    wierzch(u) {
      if (jest.rodzaj === "mostek") return Math.abs(u) > MOSTEK.pol ? null : jest.y + (luk(u) + MOSTEK.gora) * (1 - stan.ugiecie) * jest.k;
      return Math.abs(u) > WAZKA.pol * Math.cos(stan.kat) ? null : jest.y + (WAZKA.os + u * Math.tan(stan.kat) + WAZKA.gora / Math.cos(stan.kat)) * jest.k;
    },
    // przelicza ruch zabawki tuż przed ustawieniem chomika, żeby się nie rozjeżdżali
    licz(dt) { rusz(dt); policzone = true; },
    // Bez nazwy: losowa, inna niż ostatnio. Oddaje false, gdy nie ma teraz miejsca.
    pojaw(kto, k, rodzaj) {
      if (faza !== "nie ma") return false;
      const sama = !rodzaj; // nikt nie prosił, więc w ciasnocie lepiej poczekać
      rodzaj ??= ((l) => l[Math.floor(Math.random() * l.length)])(Object.keys(ZABAWKI).filter((n) => n !== ostatnia));
      const m = znajdzMiejsce(rodzaj, kto, k, sama);
      if (!m) return false;
      ostatnia = rodzaj;
      jest = m;
      jest.y = wys(m.x, m.z);
      if (!modele[rodzaj]) scena.add((modele[rodzaj] = ZABAWKI[rodzaj].zbuduj()));
      model = modele[rodzaj];
      model.position.set(m.x, m.y, m.z);
      model.rotation.y = m.kat;
      Object.assign(stan, { kat: 0, vkat: 0, ugiecie: 0, vug: 0, ciezar: null, strona: 1, rozbuja: false, hamuje: false, balans: false, vx: 0, vz: 0, hop: 0, vhop: 0 });
      for (const u of kola(ZABAWKI[rodzaj])) { const o = [...punkt(m, u), ZABAWKI[rodzaj].szer * k]; omijane.push(o); PRZESZKODY.push(o); }
      faza = "pojawia";
      wielkosc(0);
      magia.zacznij("pojaw", opis(), wielkosc, przyPufie, () => { faza = "czeka"; czas = CZEKA; });
      return true;
    },
    znikaj() {
      if (faza !== "czeka" && faza !== "zabawa") return;
      faza = "znika";
      stan.ciezar = null;
      stan.vx = stan.vz = 0;
      stan.rozbuja = stan.balans = false;
      magia.zacznij("znikaj", opis(), wielkosc, () => {
        przyPufie?.();
        zwolnijMiejsce();
      }, () => { faza = "nie ma"; model.visible = false; przyKoncu?.(); });
    },
    // zajety: chomik kończy co innego, więc zabawka na niego czeka; zBliska: kamera jest przy chomiku; kora robi się wtedy trochę przezroczysta, gdy on jest w środku
    ruch(dt, zBliska, wSrodku, zajety) {
      magia.ruch(dt);
      if (faza !== "nie ma" && !policzone) rusz(dt);
      policzone = false;
      if (faza === "czeka" && !zajety && (czas -= dt) < 0) this.znikaj();
      if (!modele.tunel?.visible) return;
      const ku = zBliska && wSrodku ? 0.4 : 1;
      if (Math.abs(ku - widac) < 0.005) return;
      widac += (ku - widac) * Math.min(1, dt * 7);
      if (Math.abs(ku - widac) < 0.01) widac = ku;
      modele.tunel.traverse((o) => {
        if (!o.isMesh) return;
        const szklane = widac < 1;
        if (o.material.transparent !== szklane) { o.material.transparent = szklane; o.material.needsUpdate = true; }
        o.material.opacity = widac;
      });
    },
  };
}
