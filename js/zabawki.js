// Zabawki na chwilę: kiedy i gdzie się pojawiają, jak długo czekają i jak się ruszają. Modele: js/dodatki/zabawki.js,
// czary: js/magia.js, a jak chomik się nimi bawi: `TRASY` w js/mieszkaniec.js.
import * as T from "../vendor/three.min.js";
import { ZABAWKI, WLOT, WAZKA, MOSTEK, ZJAZD, luk, rynna } from "./dodatki/zabawki.js?v=61";
import { nowaMagia } from "./magia.js?v=61";
import { wys, POL, GLEB, PRZESZKODY, KOPIEC } from "./klatka.js?v=61";

const CZEKA = 45; // po tylu sekundach bez zabawy znika sama
// ile miejsca od innych rzeczy i czy ma być wolne przejście z obu stron; ciaśniej dopiero wtedy, gdy inaczej się nie da
const LUZ = [[15, true], [11, true], [8, true], [15], [11], [8], [5, true], [5], [2]];
const los = (a, b) => a + Math.random() * (b - a);

export function noweZabawki(scena, { przyPufie, przyKoncu, przesunKopiec } = {}) {
  const magia = nowaMagia(scena), omijane = [], modele = {};
  let model = null, jest = null, faza = "nie ma", czas = 0, widac = 1, ostatnia = null, policzone = false;
  // ruch części: kat i vkat (huśtawka, równoważnia), ugiecie (mostek); ciezar: gdzie na zabawce stoi chomik (null = nikogo)
  const stan = { kat: 0, vkat: 0, ugiecie: 0, vug: 0, ciezar: null, strona: 1, rozbuja: false, hamuje: false, balans: false, rozsyp: 0 }; // rozsyp: 1 = kopiec rozsypany po zjeździe
  let kopiec = null, rozsypany = 0; // kopiec: gdzie ma stać, dopóki jest zjeżdżalnia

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
  // Zjeżdżalnia kończy się nad kopcem: szuka dla nich obojga miejsca jak najbliżej tego, w którym kopiec już jest.
  function miejsceZjezdzalni(kto, k) {
    const Z = ZABAWKI.zjezdzalnia, srodki = kola(Z), r = Z.szer * k, rk = 31 * k * 0.72;
    let naj = null;
    for (const luz of [8, 4, 1]) {
      for (let i = 0; i < 1500; i++) {
        const tu = i < 200, x = tu ? KOPIEC.x : los(-1, 1) * (POL - rk), z = tu ? KOPIEC.z : los(-1, 1) * (GLEB - rk), daleko = Math.hypot(x - KOPIEC.x, z - KOPIEC.z);
        if (naj && daleko >= naj.daleko) continue;
        if (!wolne([x, z], rk)) continue;
        const kat = los(-0.65, 0.65) + (Math.random() < 0.5 ? Math.PI : 0), ox = Math.cos(kat), oz = Math.sin(kat);
        const m = { rodzaj: "zjezdzalnia", x: x - ox * ZJAZD.kopiec * k, z: z - oz * ZJAZD.kopiec * k, ox, oz, kat: -kat, k, luz, daleko, kopiec: { x, z }, wloty: [true, false], zakrety: [], zeskoki: [] };
        if (srodki.every((u) => { const q = punkt(m, u); return wolne(q, r + luz) && Math.hypot(q[0] - kto.x, q[1] - kto.z) > r + 12 * k; }) && wolne(punkt(m, -Z.pol - WLOT), 10 * k)) naj = m;
      }
      if (naj) return naj;
    }
    return null;
  }
  const naMiejscu = () => !kopiec || Math.hypot(KOPIEC.x - kopiec.x, KOPIEC.z - kopiec.z) < 0.5;
  // Kopiec podjeżdża pod zjeżdżalnię, rozsypuje się po zjeździe, a gdy ona znika, usypuje się z powrotem.
  function ruszKopiec(dt) {
    const dx = kopiec.x - KOPIEC.x, dz = kopiec.z - KOPIEC.z, d = Math.hypot(dx, dz), krok = Math.min(d, (14 + d * 1.6) * dt), ku = faza === "znika" ? 0 : stan.rozsyp;
    if (d === 0 && Math.abs(ku - rozsypany) < 0.002) return;
    rozsypany += (ku - rozsypany) * Math.min(1, dt * (ku ? 9 : 3));
    const w = d ? krok / d : 0, k = jest.k, jedzie = Math.min(1, d / 12);
    przesunKopiec(KOPIEC.x + dx * w, KOPIEC.z + dz * w, KOPIEC.h + (20 * k * (1 - 0.5 * rozsypany) * (1 - 0.35 * jedzie) - KOPIEC.h) * Math.min(1, dt * 14), 31 * k * (1 + 0.14 * rozsypany));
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
  let zegar = 0;
  function rusz(dt) {
    zegar += dt;
    for (let i = 0; i < 2; i++) FIZYKA[jest.rodzaj]?.(dt / 2, zegar);
    model.userData.ustaw?.(stan);
  }

  return {
    magia, stan, punkt: (u, b) => punkt(jest, u, b),
    get miejsce() { return jest; }, get Z() { return ZABAWKI[jest.rodzaj]; },
    get faza() { return faza; }, get gotowa() { return faza === "czeka" && naMiejscu(); }, get kopiec() { return kopiec; }, get zaprasza() { return faza === "czeka" || faza === "pojawia"; }, get wolna() { return faza === "nie ma"; },
    zajmij() { faza = "zabawa"; },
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
      const sama = !rodzaj; // nikt nie prosił, więc w ciasnocie lepiej poczekać
      rodzaj ??= ((l) => l[Math.floor(Math.random() * l.length)])(Object.keys(ZABAWKI).filter((n) => n !== ostatnia));
      const m = rodzaj === "zjezdzalnia" ? miejsceZjezdzalni(kto, k) : znajdzMiejsce(rodzaj, kto, k, sama);
      if (!m) return false;
      ostatnia = rodzaj;
      jest = m;
      jest.y = wys(m.x, m.z);
      if (!modele[rodzaj]) scena.add((modele[rodzaj] = ZABAWKI[rodzaj].zbuduj()));
      model = modele[rodzaj];
      model.position.set(m.x, m.y, m.z);
      model.rotation.y = m.kat;
      Object.assign(stan, { kat: 0, vkat: 0, ugiecie: 0, vug: 0, ciezar: null, strona: 1, rozbuja: false, hamuje: false, balans: false, rozsyp: 0 });
      kopiec = m.kopiec ?? null;
      rozsypany = 0;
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
      stan.rozbuja = stan.balans = false;
      magia.zacznij("znikaj", opis(), wielkosc, () => {
        przyPufie?.();
        zwolnijMiejsce();
      }, () => { if (kopiec && rozsypany) przesunKopiec(KOPIEC.x, KOPIEC.z, 20 * jest.k, 31 * jest.k); kopiec = null; faza = "nie ma"; model.visible = false; przyKoncu?.(); });
    },
    // zajety: chomik kończy co innego, więc zabawka na niego czeka; zBliska: kamera jest przy chomiku; kora robi się wtedy trochę przezroczysta, gdy on jest w środku
    ruch(dt, zBliska, wSrodku, zajety, wKopcu) {
      magia.ruch(dt);
      if (faza !== "nie ma" && !policzone) rusz(dt);
      policzone = false;
      if (kopiec && !wKopcu) ruszKopiec(dt); // gdy chomik w nim siedzi, sam tam podjeżdża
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
