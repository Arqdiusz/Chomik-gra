// Mieszkaniec klatki: co zwierzątko robi i dokąd idzie. Działa z każdym gatunkiem z gatunki.js.
import * as T from "../vendor/three.min.js";
import { GATUNKI } from "./gatunki.js?v=29";
import { zbudujZwierzatko } from "./zwierzatko.js?v=29";
import { nowySen } from "./sen.js?v=29";
import { wys, POL, GLEB, POIDLO, PRZESZKODY, KOPIEC, KUWETA, WANIENKA, KOLO, DOMEK } from "./klatka.js?v=29";

const los = (a, b) => a + Math.random() * (b - a);
const roznica = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const KESY = 3; // tyle chrupek zjada na raz, każdą przez 3 sekundy
const ZABAWY = ["kopiec", "kapie", "siusia", "biega", "spi", "smutny", "zaglada", "cieszy", "laskotki", "smakolyk", "czapka"]; // tego zbliżenie kamery nie przerywa
const CZEKA = { kuweta: "smutny", wanienka: "zaglada" }; // tak czeka, gdy nie da się wejść
// Kąpiel w piasku: od której sekundy co robi
const KAPIEL = { myje: 0.6, drapie: 4, drugaLapka: 5.9, kreci: 7.8, turla: 9.6, otrzepuje: 14, koniec: 15.2 };

export function nowyMieszkaniec({ scena, klatka, drobinki, gatunek = "chomik", etap = 0, opieka }) {
  const { poidelko, miska, toaleta, przesunKopiec, kolowrotek } = klatka, sen = nowySen(scena);
  let ostatniChlap = null;
  let zw, stan = "siedzi", czas = 2, poCelu = null, radosc = 0, blisko = false;
  let miejsce = null, skok = null; // gdzie teraz jest (kuweta, wanienka, kopiec) i ewentualny skok
  let v = 0, faza = 0, doPrzerwy = 2, przerwa = 0, najblizej = 0, bezPostepu = 0; // chód: prędkość, faza łapek, krótkie przystanki
  let kop = null, gl = 0, vGl = 0; // zabawa w kopcu i głębokość zakopania
  let katPrzed = 0, zakret = 0;
  const cel = new T.Vector2(), D = new T.Vector2(), p = new T.Vector3(0, 0, 8), bokS = new T.Vector3();
  const poza = { siad: 0, krok: 0, mycie: 0, wech: 0, pije: 0, radosc: 0, kuli: 0, macha: 0, otrzep: 0, lot: 0, przechyl: 0, wygiecie: 0, skret: 0, drapie: 0, zwin: 0, spi: 0, siega: 0, je: 0, kes: 0, policzki: 0, czujny: 0, ped: 0, smutek: 0, czapka: 0, galop: 0, ciag: 0, ziewa: 0, boczek: 0, wisi: 0 };
  let chwyt = null; // brzeg, którego trzyma się przy wspinaniu
  let stanBoku = null; // które futerko myje i od jak dawna
  let zastyga = false, zryw = 1, postawa = null; // przystanek: nieruchomieje albo węszy; tempo bieżącego zrywu; postawa w słupku

  // Miejsca, do których się wskakuje: droga (kolejne punkty skoku) i zabawa na miejscu.
  const MIEJSCA = {
    kuweta: {
      stan: "siusia", ile: 4, przed: () => przed(KUWETA), get podloga() { return KUWETA.podloga; },
      droga: () => [KUWETA.kryje ? { ...srodek(KUWETA, 18.5 / zw.skala - 7), kat: KUWETA.obrot, tylem: true, postoj: 0.7 } : { ...srodek(KUWETA, 3), brzeg: 5 }],
      powrot: () => (KUWETA.kryje ? { gora: 0 } : { brzeg: 5 }),
    },
    wanienka: {
      stan: "kapie", ile: KAPIEL.koniec, przed: () => przed(WANIENKA), get podloga() { return WANIENKA.podloga; },
      droga: () => [{ ...srodek(WANIENKA, 3), brzeg: WANIENKA.h }],
      powrot: () => ({ brzeg: WANIENKA.h }),
    },
    // do miski podchodzi na siedząco, żeby główka była nad karmą, a nie w ściance
    miska: {
      stan: "je", ile: KESY * 3, przed: () => [miska.x, miska.z - przeszkoda(miska)[2] - 20 * zw.skala],
      droga: () => { const z = miska.z - Math.max(11 + 8 * zw.skala, 8 + zw.pyszczek.z); return [{ x: miska.x, y: wys(miska.x, z), z, kat: 0, siad: 1, ile: 0.9 }]; },
      powrot: () => ({ gora: 0, kat: 0, tylem: true, ile: 0.9, wstaje: 0.8 }), // wstaje dopiero za miską,
    },
    // do domku wchodzi tyłem i zasypia z główką na progu
    domek: {
      stan: "spi", ile: 15, przed: () => przed(DOMEK), get podloga() { return DOMEK.podloga; },
      droga: () => {
        const d = DOMEK.prog - 8.5 * zw.skala;
        return [{ x: DOMEK.x + DOMEK.wejscie[0] * d, y: DOMEK.podloga, z: DOMEK.z + DOMEK.wejscie[1] * d, kat: DOMEK.obrot, tylem: true, postoj: 0.7, ile: 2 }];
      },
      powrot: () => ({ gora: 0, ile: 1.6 }),
    },
    kolowrotek: {
      stan: "biega", ile: 11, przed: () => przed(KOLO), get podloga() { return KOLO.bieg.y; },
      droga: () => [{ x: KOLO.bieg.x, y: KOLO.bieg.y, z: KOLO.bieg.z, gora: 6, przezRant: true }],
      powrot: () => ({ gora: 9, przezRant: true }),
    },
    kopiec: {
      stan: "kopiec", ile: 999, przed: () => {
        const a = Math.atan2(p.x - KOPIEC.x, p.z - KOPIEC.z);
        return [KOPIEC.x + Math.sin(a) * KOPIEC.r * 0.95, KOPIEC.z + Math.cos(a) * KOPIEC.r * 0.95];
      },
      droga: () => [{ x: KOPIEC.x, y: wys(KOPIEC.x, KOPIEC.z) - 6 * zw.skala, z: KOPIEC.z, gora: 9 + 7 * zw.skala }],
    },
  };
  const przeszkoda = (m) => PRZESZKODY.find(([x, z]) => x === m.x && z === m.z);
  function przed(m) { // punkt przed miejscem, od strony wejścia albo środka klatki
    const d = Math.hypot(m.x, m.z), r = m.r + 20 * zw.skala, [kx, kz] = m.wejscie ?? [-m.x / d, -m.z / d];
    // przy przedniej kratce musi zostać miejsce na całe ciało, więc punkt odsuwa się wtedy w bok
    const z = Math.min(GLEB + 1 - 19 * zw.skala, m.z + kz * r), dz = z - m.z;
    return [m.x + Math.sign(kx) * Math.sqrt(r * r - dz * dz), z];
  }

  // środek naczynia; `przod` przesuwa zwierzątko do przodu (w jego jednostkach), bo siedząc ma środek ciężaru z tyłu
  function srodek(m, przod, kat = m.obrot) {
    const [sx, sz] = m.srodek ?? [0, 0], c = Math.cos(m.obrot), s = Math.sin(m.obrot), d = przod * zw.skala;
    return { x: m.x + sx * c + sz * s + Math.sin(kat) * d, y: m.podloga, z: m.z - sx * s + sz * c + Math.cos(kat) * d };
  }

  function ustawEtap(e, g = gatunek) {
    gatunek = g;
    const stary = zw?.grupa;
    zw?.usun();
    zw = zbudujZwierzatko(GATUNKI[g], e);
    zw.grupa.rotation.order = "YXZ";
    if (stary) zw.grupa.rotation.copy(stary.rotation);
    // kopiec rośnie razem ze zwierzątkiem; większy odsuwa się od ścian i przedmiotów
    const q = { x: KOPIEC.x, z: KOPIEC.z };
    trzymajKopiec(q);
    if (miejsce === MIEJSCA.kopiec && !skok) Object.assign(p, q);
    przesunKopiec(q.x, q.z, wysKopca(), rKopca());
    scena.add(zw.grupa);
    poidelko.ustawWysokosc(zw.pyszczek.y + wys(POL - 16, POIDLO.z)); // rurka zawsze na wysokości pyszczka
    if (stan === "pije" || poCelu === "pije") idzPic();
    if (poCelu === "miska") idzJesc();
  }

  // ── Kopiec ──
  const rKopca = () => 31 * zw.skala, wysKopca = () => 20 * zw.skala;
  function trzymajKopiec(q) {
    const r = rKopca() * 0.75;
    for (let i = 0; i < 4; i++) {
      wypchnij(q, r);
      q.x = Math.max(-POL + r, Math.min(POL - r, q.x));
      q.z = Math.max(-GLEB + r, Math.min(GLEB - r, q.z));
    }
  }

  // ── Zmiany zajęć ──
  function nowyStan(s, ile) {
    if (skok && s !== "skacze") return void (skok.potem = () => nowyStan(s, ile)); // skok zawsze kończy się lądowaniem
    stan = s;
    czas = ile;
  }
  function idz(x, z, potem = null) {
    if (skok) return void (skok.potem = () => idz(x, z, potem));
    if (miejsce) return wyskocz(() => idz(x, z, potem));
    cel.set(x, z);
    poCelu = potem;
    przerwa = 0;
    doPrzerwy = los(1.2, 3.5);
    najblizej = 1e9;
    nowyStan("idzie", 28);
  }
  function skocz(droga, nowe, potem) {
    skok = { droga, i: 0, t: -(droga[0].postoj ?? 0.2), z0: p.clone(), nowe, potem }; // t < 0: przysiad przed wybiciem
    nowyStan("skacze", 99);
  }
  const wolne = (x, z, r) => Math.abs(x) < POL - r && Math.abs(z) < GLEB - r && PRZESZKODY.every(([a, b, R]) => Math.hypot(x - a, z - b) > R + r);
  function wyskocz(potem, bezOtrzepywania = false) {
    let [x, z] = miejsce === MIEJSCA.kopiec ? [0, 0] : miejsce.przed();
    if (miejsce === MIEJSCA.kopiec) {
      // na wolne miejsce obok kopca
      const a0 = los(0, 6.28), r = KOPIEC.r + 5;
      for (let i = 0; i < 16; i++) {
        const a = a0 + i * 2.4;
        [x, z] = [KOPIEC.x + Math.sin(a) * r, KOPIEC.z + Math.cos(a) * r];
        if (wolne(x, z, 9 * zw.skala)) break;
      }
      p.y = Math.max(p.y, wys(p.x, p.z) - 14 * zw.skala);
      syp(16, 15);
    }
    const zKopca = miejsce === MIEJSCA.kopiec, zMiski = miejsce === MIEJSCA.miska;
    kop = null;
    skocz([{ x, y: wys(x, z), z, gora: 9, ...miejsce.powrot?.() }], null, () => {
      const dalej = potem;
      if (bezOtrzepywania || blisko || zMiski || !zKopca && Math.random() < 0.3) return dalej();
      nowyStan("otrzep", 0.9); // otrzepuje się z trocin i piasku
      poOtrzepaniu = dalej;
    });
  }
  let poOtrzepaniu = null;
  function idzDo(nazwa) {
    const m = MIEJSCA[nazwa];
    if (skok?.nowe === m || stan === CZEKA[nazwa]) return;
    if (miejsce === m) return stan === m.stan ? undefined : zacznij(m);
    idz(...m.przed(), nazwa);
  }
  function zacznij(m) {
    if (m === MIEJSCA.kopiec) {
      kop = { faza: "jedzie", t: 0, razy: 2 + Math.floor(Math.random() * 3), cel: null, v: 0 };
      gl = wys(p.x, p.z) - p.y;
      vGl = 0;
    }
    nowyStan(m.stan, m.ile);
  }
  const idzPic = () => idz(POIDLO.x + poidelko.wylot - zw.pyszczek.z - 0.3, POIDLO.z, "pije");
  // siada przed miską, pyszczkiem nad brzegiem
  const idzJesc = () => idzDo("miska");
  function losujCel() {
    for (let i = 0; i < 40; i++) {
      const x = los(-1, 1) * (POL - 14), z = los(-1, 1) * (GLEB - 11);
      if (Math.hypot(x - p.x, z - p.z) > 25 && wolne(x, z, 9 + 8 * zw.skala)) return idz(x, z);
    }
    idz(0, 8);
  }
  function cosNowego() {
    const l = Math.random();
    if (miejsce) losujCel(); // najpierw wyskakuje
    else if (stan !== "idzie" && l < 0.26) losujCel();
    else if (l < 0.36) idzDo("kopiec");
    else if (l < 0.46) idzDo("wanienka");
    else if (l < 0.56) idzDo("kolowrotek");
    else if (l < 0.63) idzDo("domek");
    else if (l < 0.71) idzDo("kuweta");
    else if (l < 0.76) idzPic();
    else if (l < 0.82 && opieka.stan.karma > 0) idzJesc();
    else if (l < 0.87) nowyStan("myje", los(3.5, 8));
    else if (l < 0.89) zacznijStan("ziewa");
    else if (l < 0.94) nowyStan("siedzi", los(2, 5));
    else nowyStan("wacha", los(1.5, 3));
  }

  // ── Ruch ──
  const obroc = (ku, dt, szybko = 6) => {
    const r = zw.grupa.rotation, d = roznica(ku, r.y);
    r.y += d * Math.min(1, dt * szybko);
    return Math.abs(d);
  };
  // kierunek do celu, który płynnie opływa duże przedmioty
  function omijaj(x, z, cx, cz, zapas) {
    const d = Math.hypot(cx - x, cz - z) || 1;
    D.set((cx - x) / d, (cz - z) / d);
    for (const [a, b, r] of PRZESZKODY) {
      const ox = x - a, oz = z - b, od = Math.hypot(ox, oz) || 1, R = r + zapas;
      const doSrodka = -(D.x * ox + D.y * oz) / od; // > 0: idzie w stronę przedmiotu
      if (od > R + 6 || doSrodka <= 0 || Math.hypot(cx - x, cz - z) < od - r) continue;
      const strona = oz * D.x - ox * D.y >= 0 ? 1 : -1, w = Math.min(1, (R + 6 - od) / 6);
      D.x += ((oz / od) * strona + (ox / od) * 0.25 - D.x) * w;
      D.y += ((-ox / od) * strona + (oz / od) * 0.25 - D.y) * w;
    }
    D.normalize();
    return d;
  }
  function wypchnij(q, zapas) {
    for (const [a, b, r] of PRZESZKODY) {
      const ox = q.x - a, oz = q.z - b, od = Math.hypot(ox, oz) || 1, brak = r + zapas - od;
      if (brak > 0) { q.x += (ox / od) * brak; q.z += (oz / od) * brak; }
    }
  }
  // odsuwa całe ciało: biodra i wysuniętą do przodu głowę, także od kratki
  const q = new T.Vector3();
  function odsunCialo() {
    const s = zw.skala, kat = zw.grupa.rotation.y;
    for (const [zO, rO] of zw.obrys) {
      const przod = zO * s, promien = rO * s;
      const dx = Math.sin(kat) * przod, dz = Math.cos(kat) * przod;
      q.set(p.x + dx, 0, p.z + dz);
      wypchnij(q, promien);
      q.x = Math.max(-POL - 2 + promien, Math.min(POL + 2 - promien, q.x));
      q.z = Math.max(-GLEB - 2 + promien, Math.min(GLEB + 2 - promien, q.z));
      p.x = q.x - dx;
      p.z = q.z - dz;
    }
  }
  const syp = (ile, sila) => { for (let i = 0; i < ile; i++) drobinki.sypnij(p.x + los(-3, 3), wys(p.x, p.z) + 1, p.z + los(-3, 3), { sila }); };

  function wKopcu(dt, t, doKamery) {
    const s = zw.skala, k = kop;
    k.t += dt;
    let glKu = 28 * s, vKu = 0;
    if (k.faza === "jedzie") {
      if (!k.cel) {
        for (let i = 0; i < 40 && !k.cel; i++) {
          const m = rKopca() * 0.85, x = los(-1, 1) * (POL - m), z = los(-1, 1) * (GLEB - m), d = Math.hypot(x - p.x, z - p.z);
          if (d > 26 && d < 75 && wolne(x, z, m)) k.cel = [x, z];
        }
        k.cel ??= [0, 0];
        k.kat = null;
      }
      const d = omijaj(p.x, p.z, ...k.cel, rKopca() * 0.85);
      if (k.szybko) vKu = Math.min(55, d * 5); // „a kuku”: przemyka w inne miejsce
      else if (k.t > 0.5) vKu = Math.min(17, d * 2.5);
      k.v += (vKu - k.v) * Math.min(1, dt * (k.szybko ? 8 : 3));
      // porusza się zrywami, jak ktoś, kto się przekopuje
      const w = k.v * (0.75 + 0.45 * Math.sin(t * 7)) * dt;
      // skręca łukiem
      k.kat = k.kat === null ? Math.atan2(D.x, D.y) : k.kat + roznica(Math.atan2(D.x, D.y), k.kat) * Math.min(1, dt * 3.5);
      p.x += Math.sin(k.kat) * w;
      p.z += Math.cos(k.kat) * w;
      trzymajKopiec(p);
      if (Math.random() < dt * k.v * 1.5) drobinki.sypnij(p.x - Math.sin(k.kat) * rKopca() * 0.45 + los(-5, 5), wys(p.x, p.z) * 0.7, p.z - Math.cos(k.kat) * rKopca() * 0.45 + los(-5, 5), { kierunek: k.kat + Math.PI, rozrzut: 0.9, sila: 9 });
      if (d < 3 || k.t > 7) {
        if (k.szybko) radosc = 1.6;
        Object.assign(k, { faza: "glowka", t: 0, ile: k.szybko ? 3 : los(1.6, 2.8), v: 0, szybko: false });
      }
      obroc(doKamery, dt);
    } else {
      glKu = 13 * s;
      if (k.t - dt === 0) syp(12, 13);
      obroc(blisko ? przodem + 0.2 : doKamery, dt);
      if (k.t > k.ile) {
        if (!blisko && --k.razy <= 0) return losujCel(); // koniec zabawy, wyskakuje
        opieka.kopal(); // przy kopaniu część trocin ląduje za klatką
        Object.assign(k, { faza: "jedzie", t: 0, cel: null });
      }
    }
    // główka wyskakuje na sprężynce
    for (let i = 0; i < 2; i++) {
      vGl += ((glKu - gl) * 130 - vGl * 14) * (dt / 2);
      gl += vGl * (dt / 2);
    }
    const h = wysKopca() + (k.faza === "jedzie" ? Math.sin(t * 14) * 0.5 * Math.min(1, k.v / 8) : -1);
    przesunKopiec(p.x, p.z, KOPIEC.h + (h - KOPIEC.h) * Math.min(1, dt * 6));
    p.y = wys(p.x, p.z) - gl;
  }

  // ── Wchodzenie przez brzeg ──
  // Najwyższe miejsce między punktami a i c: brzeg naczynia, a w kołowrotku przednia obręcz.
  const odwrotnie = new T.Quaternion(), promienW = new T.Raycaster(), wDolR = new T.Vector3(0, -1, 0);
  function znajdzBrzeg(a, c) {
    const dl = Math.hypot(c.x - a.x, c.z - a.z) || 1, kx = (c.x - a.x) / dl, kz = (c.z - a.z) / dl;
    if (c.przezRant) {
      const z = KOLO.bieg.z + 5 * KOLO.skala; // obręcz jest o tyle przed bieżnią
      return { d: dl * Math.min(0.95, Math.max(0.05, (z - a.z) / (c.z - a.z))), y: KOLO.bieg.y + 1.2, dl, kx, kz };
    }
    const w = klatka.dodatki.naczynia, naj = { d: dl / 2, y: Math.max(a.y, c.y) + 2 };
    let y = -1;
    for (let d = 0; d <= dl; d += 0.6) {
      promienW.set(q.set(a.x + kx * d, 60, a.z + kz * d), wDolR);
      const t = promienW.intersectObjects(w, true).find((h) => !h.object.isSprite);
      if (t && t.point.y > y) { y = t.point.y; naj.d = d; naj.y = y; }
    }
    return { ...naj, dl, kx, kz };
  }
  // Staje słupka przy brzegu, chwyta go łapkami, podciąga się, przewiesza na brzuszku i schodzi główką w dół.
  function wspinaj(s, c, a, u, ku) {
    const { smoothstep, lerp } = T.MathUtils, k = zw.skala, B = s.brzeg, wyz = (B.y - a.y) / k, wDol = (B.y - c.y) / k;
    const duzy = smoothstep(wyz, 3, 12), stromo = smoothstep(wDol, 2, 11), przy = Math.max(0, B.d - (7 + 3.8 * duzy) * k);
    // [chwila, droga, wysokość, pochylenie, siad, wisi, chwyt]
    const K = [
      [0, 0, a.y, 0, 0, 0, 0],
      [0.16, przy, a.y, 0, duzy, 0, 1],
      [0.3, przy + 0.6 * k, Math.max(a.y, B.y - 13.8 * k), 0, duzy, 0.25 * duzy, 1],
      [0.52, B.d - 3 * k, Math.max(a.y, B.y - 2.6 * k), -0.35 * duzy, 0.1 * duzy, duzy, 1],
      [0.68, B.d + 2.5 * k, B.y - 1.6 * k, 0.4 * stromo, 0, 0.8 * duzy, 0.5],
      [0.85, Math.min(B.dl, B.d + 8.5 * k), s.nowe ? Math.max(c.y, B.y - 5.5 * k) : c.y + 2 * k * stromo, 0.6 * stromo, 0, 0.4 * stromo, 0],
      [1, B.dl, c.y, 0, +!!s.nowe && !c.przezRant ? 0.8 : 0, 0, 0],
    ];
    const i = Math.max(0, Math.min(K.length - 2, K.findIndex((x) => x[0] > u) - 1)), n = u >= 1 ? K.length - 2 : i;
    const w = (u - K[n][0]) / (K[n + 1][0] - K[n][0]), g = lerp(w, smoothstep(w, 0, 1), 0.7);
    const [, d, y, kat, siad, wisi, ile] = K[n].map((v, j) => lerp(v, K[n + 1][j], g));
    const szedl = Math.hypot(p.x - a.x, p.z - a.z);
    p.set(a.x + B.kx * d, y, a.z + B.kz * d);
    zw.grupa.rotation.x = kat;
    if (u < 0.16 || u > 0.85) { ku.krok = 0.55; faza += zw.krokZaDroge(Math.max(0, d - szedl), 0, poza.krok); }
    ku.siad = siad;
    ku.wisi = wisi;
    ku.skret = u > 0.17 && u < 0.32 ? Math.sin((u - 0.17) * 42) * 0.25 * duzy : 0; // zagląda przez brzeg
    chwyt = { x: a.x + B.kx * B.d, y: B.y, z: a.z + B.kz * B.d, ile };
  }
  // miejsce chwytu w układzie zwierzątka
  function chwytLokalnie() {
    if (!chwyt?.ile) return null;
    q.set(chwyt.x, chwyt.y, chwyt.z).sub(p).applyQuaternion(odwrotnie.copy(zw.grupa.quaternion).invert()).divideScalar(zw.skala);
    return { x: q.x, y: q.y, z: q.z, ile: chwyt.ile, kat: -zw.grupa.rotation.x };
  }

  // ── Kąpiel w piasku: myje łebek, drapie się pod paszkami, kręci się w kółko, tarza na pleckach i otrzepuje ──
  let turlanie = null; // { kat, strona }
  function kapiel(dt, ku, kat) {
    const k = KAPIEL, u = k.koniec - czas, { smoothstep } = T.MathUtils, r = zw.grupa.rotation;
    // garść piasku na lewo i prawo; część przelatuje nad brzegiem
    const chlap = (ile, sila) => {
      if (Math.random() > dt * ile) return;
      const bok = r.y + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2;
      ostatniChlap = { kat: bok }; // dla obrazka kłębu piasku
      drobinki.sypnij(p.x + Math.sin(bok) * 4 * zw.skala, WANIENKA.podloga + 1.5, p.z + Math.cos(bok) * 4 * zw.skala, { piasek: true, kierunek: bok, rozrzut: 0.6, sila, duze: 1.3 });
    };
    ku.siad = 1;
    let lezy = 0;
    if (u < k.kreci) {
      turlanie = null;
      obroc(kat + 0.35, dt, 5);
      ku.mycie = +(u > k.myje && u < k.drapie - 0.3);
      if (u > k.drapie && u < k.kreci - 0.3) ku.drapie = u < k.drugaLapka ? 1 : -1;
      if (ku.drapie) chlap(16, 11);
    } else if (u < k.turla) {
      // kręci się w kółko i kończy bokiem do nas, wzdłuż wanienki
      turlanie ??= { od: r.y, o: Math.PI * 2 + roznica(WANIENKA.obrot + Math.PI / 2 * (Math.sin(kat - WANIENKA.obrot) < 0 ? -1 : 1), r.y) };
      r.y = turlanie.od + turlanie.o * smoothstep(u, k.kreci, k.turla - 0.1);
      faza += dt * 13;
      ku.krok = 0.6;
      ku.siad = 0.75;
      ku.radosc = 1;
      chlap(70, 18);
    } else if (u < k.otrzepuje) {
      // przewraca się na plecki, wierci się, a potem przetacza dalej na łapki
      const w = (u - k.turla) / (k.otrzepuje - k.turla), naPlecki = smoothstep(w, 0, 0.2), dalej = smoothstep(w, 0.8, 1);
      lezy = Math.min(1, w * 8) * (1 - smoothstep(w, 0.85, 1));
      poza.przechyl = ku.przechyl = Math.PI * (naPlecki + dalej) + Math.sin((w - 0.2) * 32) * 0.5 * smoothstep(w, 0.18, 0.28) * (1 - smoothstep(w, 0.72, 0.8));
      ku.siad = 0;
      ku.macha = ku.zwin = lezy;
      ku.radosc = 1;
      chlap(100, 21);
    } else {
      poza.przechyl = 0;
      ku.otrzep = +(u < k.koniec - 0.25);
      chlap(100 * ku.otrzep, 19);
    }
    // siedząc ma środek ciężaru z tyłu, a leżąc pośrodku
    const c = srodek(WANIENKA, 3 - 6 * lezy, r.y);
    p.x += (c.x - p.x) * Math.min(1, dt * 14);
    p.z += (c.z - p.z) * Math.min(1, dt * 14);
    p.y = WANIENKA.podloga;
  }

  // ── Bieg w kołowrotku: rozpędza się, biegnie, na chwilę zwalnia i znów pędzi ──
  function wKolowrotku(dt, ku) {
    const { smoothstep } = T.MathUtils, u = MIEJSCA.kolowrotek.ile - czas, ile = MIEJSCA.kolowrotek.ile;
    const tempo = smoothstep(u, 0.5, 2.2) * (1 - smoothstep(u, ile - 1.6, ile - 0.3)) * (1 - 0.65 * smoothstep(u, 5, 5.7) * (1 - smoothstep(u, 6.2, 7)));
    const vB = zw.predkosc * 1.75 * tempo, r = zw.grupa.rotation, { bieg, promien, pochyl } = KOLO;
    obroc(Math.PI / 2, dt, 8);
    kolowrotek.napedzaj(vB);
    ku.galop = smoothstep(tempo, 0.45, 0.8);
    faza += zw.krokZaDroge(vB * dt, poza.galop, poza.krok);
    // im szybciej biegnie, tym wyżej wspina się po bieżni
    const wspina = pochyl ? 0 : 0.2 * tempo + Math.sin(u * 3.1) * 0.05 * tempo, luz = 3.5 * zw.skala;
    p.x = bieg.x + Math.sin(wspina) * promien - Math.cos(wspina) * luz;
    p.y = bieg.y + (1 - Math.cos(wspina)) * promien - Math.sin(wspina) * luz;
    p.z = bieg.z;
    r.x += (-wspina - r.x) * Math.min(1, dt * 9);
    r.z += (pochyl - r.z) * Math.min(1, dt * 9);
    ku.krok = tempo;
    ku.zwin = (pochyl ? -0.35 : -0.45) * zw.skala * (1 - ku.galop * 0.5); // grzbiet wygina się tak jak bieżnia
    ku.radosc = +(tempo > 0.8);
    ku.wech = +(tempo < 0.4);
  }

  // ── Zabawy z graczem i czekanie: co robi w każdym z tych stanów ──
  const { smoothstep } = T.MathUtils;
  const trwa = () => STANY[stan] - czas;
  const STANY = { smutny: 16, zaglada: 16, cieszy: 1.9, laskotki: 2.8, smakolyk: 3.8, czapka: 2.6, ziewa: 3.4 };
  let czekaNa = null, ostatniaNiespodzianka = null;
  const zacznijStan = (s) => { poCelu = null; nowyStan(s, STANY[s]); };
  function czekaj(dt, ku, doKamery, m, jeszcze) {
    if (!jeszcze) { // już można: cieszy się i od razu wskakuje
      czekaNa = m === KUWETA ? "kuweta" : "wanienka";
      radosc = 1.9;
      zw.ugnij(1);
      return zacznijStan("cieszy");
    }
    const u = trwa(), kuRzeczy = Math.atan2(m.x - p.x, m.z - p.z), patrzy = u % 3.6 < 1.7;
    obroc(patrzy ? kuRzeczy : doKamery, dt, 5);
    ku.siad = 1;
    ku.smutek = m === KUWETA ? 1 : 0.45;
    ku.wech = +patrzy;
    // krzywi się i kręci główką
    if (m === KUWETA && u > 0.5 && u < 1.8) ku.skret = Math.sin(u * 14) * 0.55;
    return null;
  }
  const DODATKOWE = {
    // przeciąga się z łapkami daleko z przodu i szeroko ziewa
    ziewa: (dt, ku, kat) => {
      const u = trwa();
      obroc(kat + 0.7, dt, 4);
      ku.ciag = smoothstep(u, 0.2, 0.9) * (1 - smoothstep(u, 2.3, 2.9));
      ku.ziewa = smoothstep(u, 0.7, 1.2) * (1 - smoothstep(u, 2.0, 2.4));
    },
    smutny: (dt, ku, kat) => czekaj(dt, ku, kat, KUWETA, opieka.kuwetaPelna()),
    zaglada: (dt, ku, kat) => czekaj(dt, ku, kat, WANIENKA, opieka.maloPiasku()),
    cieszy: (dt, ku, kat) => {
      obroc(kat, dt, 8);
      ku.radosc = 1;
      ku.siad = 1;
      ku.macha = +(Math.sin(trwa() * 9) > 0);
    },
    // przewraca się na plecki i fika łapkami, a potem przetacza się dalej na łapki
    laskotki: (dt, ku) => {
      const u = trwa(), lezy = smoothstep(u, 0, 0.45) * (1 - smoothstep(u, 2.25, 2.7));
      poza.przechyl = ku.przechyl = u > 2.7 ? 0 : Math.PI * (smoothstep(u, 0, 0.45) + smoothstep(u, 2.25, 2.7)) + Math.sin(u * 17) * 0.45 * lezy;
      ku.macha = ku.zwin = lezy;
      ku.radosc = 1;
    },
    // staje słupka, bierze w łapki i chrupie
    smakolyk: (dt, ku, kat, t) => {
      obroc(kat, dt, 8);
      const u = trwa();
      ku.siad = 1;
      ku.wech = +(u < 0.7);
      ku.je = +(u > 0.6 && u < 3.5);
      poza.kes = ku.kes = u < 0.6 ? 0 : 1 - smoothstep(u, 1.2, 3.4);
      ku.policzki = smoothstep(u, 1, 3) * (0.85 + 0.15 * Math.sin(t * 21));
    },
    czapka: (dt, ku, kat) => {
      obroc(kat, dt, 8);
      ku.siad = 1;
      ku.czapka = 1;
      ku.radosc = +(trwa() < 1.4);
      ku.skret = Math.sin(trwa() * 3) * 0.3;
    },
    glaskany: (dt, ku, kat, t) => {
      obroc(kat + 0.25, dt, 4);
      ku.siad = 1;
      ku.radosc = 1; // mruży oczy
      ku.skret = Math.sin(t * 2.2) * 0.3;
    },
  };
  const zajety = () => !!skok || !!miejsce || stan === "spi";

  let przodem = 0;
  // swiat: { kamera: Vector3, blisko, przodem } – skąd patrzymy i czy trwa zbliżenie
  function ruch(dt, t, swiat) {
    blisko = swiat.blisko;
    przodem = swiat.przodem;
    const doKamery = Math.atan2(swiat.kamera.x - p.x, swiat.kamera.z - p.z), r = zw.grupa.rotation;
    czas -= dt;
    if (czas <= 0) {
      if (stan === "siusia") toaleta.zalatw(opieka.zalatwil());
      if (stan === "kapie") opieka.wykapal();
      if (stan === "je") opieka.zjadl();
      if (stan === "cieszy" && czekaNa) {
        const c = MIEJSCA[czekaNa];
        czekaNa = null;
        skocz(c.droga(), c, () => zacznij(c));
      } else if (stan === "czapka") nowyStan("otrzep", 0.9);
      else if (stan === "otrzep" && poOtrzepaniu) {
        const f = poOtrzepaniu;
        poOtrzepaniu = null;
        f();
      } else if (blisko && stan === "spi") nowyStan("spi", 6); // podglądany śpi dalej
      else if (blisko) {
        const l = Math.random();
        if (stan !== "siedzi" || l > 0.55) nowyStan("siedzi", 3.5);
        else if (l < 0.12 && !miejsce) zacznijStan("ziewa");
        else nowyStan("myje", los(3.5, 8));
      }
      else cosNowego();
    }
    const ku = {
      siad: +["siedzi", "myje", "pije", "je"].includes(stan), krok: 0, mycie: +(stan === "myje"), wech: +(stan === "wacha"), pije: +(stan === "pije"),
      radosc: +(radosc > 0), kuli: 0, macha: 0, otrzep: +(stan === "otrzep"), lot: 0, przechyl: 0, wygiecie: 0, skret: 0, drapie: 0, zwin: 0, spi: +(stan === "spi"), siega: 0, je: 0, kes: 0, policzki: 0, czujny: 0, ped: 0, smutek: 0, czapka: 0, galop: 0, ciag: 0, ziewa: 0, boczek: 0, wisi: 0,
    };
    chwyt = null;
    let ukryte = false;
    // przerwane fikołki wracają na łapki najkrótszą drogą
    if (stan !== "kapie" && stan !== "laskotki" && poza.przechyl > Math.PI) poza.przechyl -= Math.PI * 2;

    if (stan === "idzie") {
      const d = omijaj(p.x, p.z, cel.x, cel.y, 12 * zw.skala);
      if (d < (poCelu === "kopiec" || poCelu === "kolowrotek" ? 7 : 0.8)) { // tam może wskoczyć z daleka
        const co = poCelu, m = MIEJSCA[co];
        poCelu = null;
        if ((co === "kuweta" && opieka.kuwetaPelna()) || (co === "wanienka" && opieka.maloPiasku())) zacznijStan(CZEKA[co]);
        else if (m) skocz(m.droga(), m, () => zacznij(m));
        else if (co === "pije") nowyStan("pije", 5);
        else czas = 0;
      } else {
        // biegnie zrywami: nagle staje jak wryty i nasłuchuje albo węszy, potem znów rusza pędem
        if (przerwa > 0) przerwa -= dt;
        else if ((doPrzerwy -= dt) < 0 && d > 12) {
          zastyga = Math.random() < 0.55;
          przerwa = zastyga ? los(0.6, 1.7) : los(0.45, 1.1);
          doPrzerwy = los(0.7, 2.6);
          zryw = Math.random() < 0.4 ? los(0.55, 0.8) : los(1.05, 1.5); // raz drepcze, raz pędzi
        }
        const stoi = przerwa > 0;
        // gdyby coś zagrodziło drogę, po chwili wymyśla sobie co innego
        if (d < najblizej - 0.5) { najblizej = d; bezPostepu = 0; }
        else if (!stoi && (bezPostepu += dt) > 5) { poCelu = null; czas = 0; bezPostepu = 0; }
        const skret = stoi ? 0 : obroc(Math.atan2(D.x, D.y), dt, 7);
        const vKu = stoi ? 0 : Math.min(zw.predkosc * zryw, 5 + d * 2) * Math.max(0.12, Math.cos(Math.min(1.5, skret)));
        const vByla = v;
        v += (vKu - v) * Math.min(1, dt * (stoi ? 17 : 9));
        ku.ped = Math.max(-1, Math.min(1, (v - vByla) / Math.max(dt, 0.001) / (zw.predkosc * 5)));
        // idzie tam, gdzie patrzy; tuż przed celem prosto na cel
        const prosto = Math.max(0, 1 - d / 7), kx = Math.sin(r.y) * (1 - prosto) + D.x * prosto, kz = Math.cos(r.y) * (1 - prosto) + D.y * prosto;
        const droga = Math.min(d, v * dt);
        p.x += kx * droga;
        p.z += kz * droga;
        ku.galop = zw.wspina ? (zryw > 1 && v > zw.predkosc * 0.5 ? 1 : 0) : T.MathUtils.smoothstep(v / zw.predkosc, 0.8, 1.15); // dopiero gdy pędzi
        faza += zw.krokZaDroge(droga, poza.galop, poza.krok);
        ku.krok = Math.min(1, v / (zw.predkosc * 0.6));
        ku.wech = +(stoi && !zastyga);
        ku.czujny = +(stoi && zastyga);
      }
    } else v = 0;

    if (stan !== "biega" && !skok?.brzeg) { r.x -= r.x * Math.min(1, dt * 9); r.z -= r.z * Math.min(1, dt * 9); }
    if (stan === "skacze") {
      const s = skok, c = s.droga[s.i], a = s.z0;
      obroc(c.kat ?? Math.atan2(c.x - a.x, c.z - a.z), dt, 12); // kat: np. pod daszek wchodzi tyłem
      const przezBrzeg = zw.wspina && (c.brzeg !== undefined || c.przezRant);
      if (przezBrzeg && !s.brzeg) {
        s.brzeg = znajdzBrzeg(a, c);
        s.ile = 1.5 + 1.3 * T.MathUtils.smoothstep((s.brzeg.y - a.y) / zw.skala, 4, 15);
      }
      s.ile ??= c.ile ? c.ile : c.brzeg !== undefined ? 0.85 : !c.gora ? 1.5 : 0.36 + Math.hypot(c.x - a.x, c.z - a.z) * 0.007;
      s.t += dt / (s.t < 0 ? 1 : s.ile);
      if (s.t < 0) { ku.kuli = +!przezBrzeg; ku.siad = +(!!c.siad || !!c.wstaje); }
      else {
        const u = Math.min(1, s.t);
        if (przezBrzeg) wspinaj(s, c, a, u, ku);
        else if (c.brzeg !== undefined) {
          // nad brzegiem: najpierw w górę, potem na drugą stronę i w dół
          const { smoothstep } = T.MathUtils, w = smoothstep(u, 0.14, 0.74), szczyt = c.brzeg + 2.5, wGore = smoothstep(u, 0, 0.34), wDol = smoothstep(u, 0.72, 1);
          p.set(a.x + (c.x - a.x) * w, wDol > 0 ? szczyt + (c.y - szczyt) * wDol : a.y + (szczyt - a.y) * wGore, a.z + (c.z - a.z) * w);
          ku.lot = 0.55 * (smoothstep(u, 0, 0.12) - smoothstep(u, 0.22, 0.4)) - 0.35 * smoothstep(u, 0.75, 0.95);
          ku.siad = s.nowe ? smoothstep(u, 0.42, 0.62) : 1 - smoothstep(u, 0.34, 0.54);
        } else if (!c.gora) {
          // przez wycięte wejście albo do miski, po ziemi
          p.set(a.x + (c.x - a.x) * u, a.y + (c.y - a.y) * u, a.z + (c.z - a.z) * u);
          faza += zw.krokZaDroge(Math.hypot(c.x - a.x, c.z - a.z) * dt / s.ile) * (c.tylem ? -1 : 1);
          ku.krok = 0.7;
          ku.siad = c.siad ?? +(u < (c.wstaje ?? 0));
        } else {
          p.set(a.x + (c.x - a.x) * u, a.y + (c.y - a.y) * u + 4 * u * (1 - u) * c.gora, a.z + (c.z - a.z) * u);
          ku.lot = Math.max(-1, Math.min(1, (c.y - a.y) / 25 + (1 - 2 * u) * 0.9));
        }
        if (u === 1) {
          zw.ugnij(przezBrzeg ? 0.4 : 1);
          if (++s.i < s.droga.length) Object.assign(s, { t: -(c.postoj ?? 0.2), z0: p.clone(), ile: undefined, brzeg: undefined });
          else {
            miejsce = s.nowe;
            skok = null;
            if (miejsce === MIEJSCA.kopiec) syp(26, 17);
            else if (c.gora !== 0 && !c.siad) for (let i = 0; i < 12; i++) drobinki.sypnij(p.x, p.y + 0.5, p.z, { piasek: miejsce?.podloga !== undefined, sila: 7, dno: miejsce?.podloga });
            s.potem();
          }
        }
      }
    } else if (stan === "kopiec") {
      wKopcu(dt, t, doKamery);
      ku.siad = 1;
      if (kop) {
        ku.wech = +(kop.faza === "glowka" && kop.t > 0.5 && kop.t < 1.2);
        ku.skret = kop.faza === "glowka" ? Math.sin(kop.t * 2.6) * 0.5 : 0;
        ukryte = gl > 26 * zw.skala;
      }
    } else if (stan === "biega") wKolowrotku(dt, ku);
    else if (stan === "spi") obroc(DOMEK.obrot, dt);
    else if (stan === "kapie") {
      kapiel(dt, ku, blisko ? przodem : doKamery);
    } else if (stan === "siusia") {
      const kat = KUWETA.kryje ? KUWETA.obrot : Math.atan2(-KUWETA.x, -KUWETA.z) + 0.25;
      obroc(kat, dt);
      ku.siad = KUWETA.kryje ? 0 : 1;
    } else if (stan === "pije") {
      obroc(Math.PI / 2, dt);
      opieka.wypil(dt * 0.012);
    } else if (stan === "je") {
      obroc(0, dt);
      // sięga do miski, siada z chrupką w łapkach i skubie ją do końca; policzki robią się coraz pełniejsze
      const u = KESY * 3 - czas, f = u % 3, { smoothstep } = T.MathUtils;
      ku.siega = +(f < 0.55);
      ku.je = +(f > 0.45 && f < 2.85);
      poza.kes = ku.kes = f < 0.5 ? 0 : 1 - smoothstep(f, 0.95, 2.75);
      ku.policzki = Math.min(1, (u + 1) / (KESY * 3)) * (0.85 + 0.15 * Math.sin(t * 21));
      if (f > 1 && f < 2.7 && Math.random() < dt * 7) drobinki.sypnij(p.x + Math.sin(r.y) * 9 * zw.skala, p.y + 12 * zw.skala, p.z + Math.cos(r.y) * 9 * zw.skala, { sila: 3.5, duze: 0.45 });
    }
    else if (stan === "otrzep") {
      if (Math.random() < dt * 40) drobinki.sypnij(p.x + los(-2, 2), p.y + 8 * zw.skala, p.z + los(-2, 2), { sila: 8 });
    } else if (DODATKOWE[stan]) DODATKOWE[stan](dt, ku, blisko ? przodem + 0.2 : doKamery, t);
    else if (stan === "siedzi" || stan === "myje") obroc((blisko ? przodem + 0.3 : doKamery + 0.45) - poza.boczek * 1.05, dt, 5); // myjąc boczek odwraca się tak, żeby było widać buzię

    // w kuwecie i wanience obraca się wokół własnego środka, żeby nie zahaczać o ścianki
    const naczynie = miejsce === MIEJSCA.wanienka ? WANIENKA : miejsce === MIEJSCA.kuweta && !KUWETA.kryje ? KUWETA : null;
    if (naczynie && stan !== "skacze" && stan !== "kapie") {
      const c = srodek(naczynie, 3, r.y);
      p.x = c.x;
      p.z = c.z;
      ku.siad = 1;
    }
    if (!miejsce && !["skacze", "kopiec", "pije"].includes(stan)) odsunCialo();
    if (!["skacze", "kopiec", "kapie", "biega"].includes(stan)) p.y = miejsce ? miejsce.podloga ?? wys(p.x, p.z) : wys(p.x, p.z);
    // mycie: najpierw buzia, potem futerko na boku
    if (stan === "myje") {
      if (stanBoku === null) stanBoku = { u: 0, s: Math.random() < 0.5 ? -1 : 1 };
      stanBoku.u += dt;
      if (stanBoku.u > 3 && czas > 0.4) { ku.boczek = stanBoku.s; ku.mycie = 0; }
    } else stanBoku = null;
    zakret += (roznica(r.y, katPrzed) / Math.max(dt, 0.001) - zakret) * Math.min(1, dt * 10);
    katPrzed = r.y;
    radosc = Math.max(0, radosc - dt);
    if (stan === "siedzi") {
      ku.skret = blisko ? -0.22 : -0.3;
      // co kilka sekund wyciąga się w słupku i nasłuchuje albo węszy w powietrzu
      if (!postawa || (postawa.za -= dt) < 0) postawa = postawa?.co ? { co: null, za: los(1.5, 5) } : { co: Math.random() < 0.6 ? "czujny" : "wech", za: los(0.7, 1.8) };
      if (postawa.co && !radosc) ku[postawa.co] = 1;
    } else postawa = { co: null, za: los(0.8, 2.5) };
    for (const k in ku) poza[k] += (ku[k] - poza[k]) * Math.min(1, dt * (["lot", "kuli", "ped", "czujny"].includes(k) ? 18 : k === "krok" ? 11 : k === "boczek" ? 4.5 : 7));
    // zerka na gracza, z bliska częściej
    const gracz = { bok: roznica(doKamery, r.y) - poza.skret, gora: Math.atan2(swiat.kamera.y - p.y - 15 * zw.skala, Math.hypot(swiat.kamera.x - p.x, swiat.kamera.z - p.z)), chec: blisko ? 0.55 : 0.25 };
    zw.grupa.position.copy(p);
    zw.poza({ ...poza, faza, zakret, t, gracz, chwyt: chwytLokalnie() }, dt);
    zw.grupa.visible = !ukryte;
    zw.puszek(swiat.wlos - swiat.wlos * T.MathUtils.smoothstep(swiat.kamera.distanceTo(p) / zw.skala, 130, 300)); // włoski tylko z bliska
    sen(dt, t, poza.spi > 0.8, p.x + Math.sin(r.y) * 14 * zw.skala, p.y + 11 * zw.skala, p.z + Math.cos(r.y) * 14 * zw.skala, zw.skala);
    poidelko.ruch(dt, t, poza.pije > 0.8);
  }
  ustawEtap(etap);

  return {
    ruch, ustawEtap, idzDo, idzPic, idzJesc, nowyStan, losujCel,
    pozycja: p,
    get chlap() { return ostatniChlap; },
    get cel() { return [cel.x, cel.y, poCelu]; },
    get stan() { return stan; }, get czas() { return czas; }, get zw() { return zw; }, get kop() { return kop; },
    get chrupie() { return (stan === "je" || stan === "smakolyk") && poza.kes > 0.05 && poza.kes < 0.98; },
    get miejsce() { return Object.keys(MIEJSCA).find((k) => MIEJSCA[k] === miejsce) ?? null; },
    // poziom, na którym zwierzątko widać (także gdy jest zakopane)
    gruntY: () => (stan === "kopiec" ? wys(p.x, p.z) - 9 * zw.skala : p.y),
    // kamera przybliża lub oddala: chodzenie się kończy, zabawa trwa dalej
    zatrzymaj(ile) {
      poCelu = null;
      if (skok) { if (!skok.nowe) nowyStan("siedzi", 2); }
      else if (!ZABAWY.includes(stan)) nowyStan("siedzi", ile);
    },
    // Kliknięcie w kopiec: najpierw wystawia główkę, a gdy już wystaje, za każdym razem jest inna niespodzianka:
    // wyskok z trocinami na głowie, „a kuku” w innym miejscu albo wynurzenie ze znalezionym nasionkiem.
    // Oddaje nazwę tego, co się stało, albo null, gdy zwierzątka nie ma w kopcu.
    zaczepWKopcu(co) {
      if (!kop || skok) return null;
      if (kop.faza !== "glowka") {
        if (kop.szybko) return null;
        Object.assign(kop, { faza: "glowka", t: 0.01, ile: 4, v: 0 });
        return "glowka";
      }
      const inne = ["wyskok", "kuku", "nasionko"].filter((n) => n !== ostatniaNiespodzianka);
      co ??= inne[Math.floor(Math.random() * inne.length)];
      ostatniaNiespodzianka = co;
      radosc = 1.6;
      if (co === "kuku") {
        Object.assign(kop, { faza: "jedzie", t: 0, cel: null, szybko: true });
        kop.razy = Math.max(kop.razy, 2);
      } else wyskocz(() => zacznijStan(co === "wyskok" ? "czapka" : "smakolyk"), true);
      return co;
    },
    laskotki() {
      radosc = 1.6;
      if (skok || stan === "laskotki" || ZABAWY.includes(stan)) return false; // zabawy nie przerywa
      if (miejsce) wyskocz(() => zacznijStan("laskotki"), true);
      else zacznijStan("laskotki");
      return true;
    },
    smakolyk() {
      if (skok || stan === "spi" || stan === "smakolyk") return false;
      if (miejsce) wyskocz(() => zacznijStan("smakolyk"), true);
      else zacznijStan("smakolyk");
      return true;
    },
    glaszczPalcem() {
      if (zajety()) { radosc = 0.6; return; } // w zabawie tylko się uśmiecha
      if (stan !== "glaskany") { poCelu = null; zw.ugnij(0.5); }
      nowyStan("glaskany", 0.8);
    },
    poglaszcz() {
      radosc = 1.6;
      if (skok || stan === "spi") return; // głaskany przez sen tylko się uśmiecha
      zw.ugnij(0.7);
      nowyStan("siedzi", 3);
    },
  };
}
