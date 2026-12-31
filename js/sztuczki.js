// Sztuczki zwierzątek: krótkie zabawne występy, które robią same z siebie i po dotknięciu.
// Nowa sztuczka = nowy wpis w SZTUCZKI. ile: sekundy, kto: gatunki (bez wpisu wszystkie),
// tor: [w przód, w bok] ile miejsca potrzebuje (w jednostkach zwierzątka, bok w obie strony),
// bokiem: ustawia się bokiem do gracza, ruch(u, dt, ku, k): u = sekundy od początku, ku = docelowa poza (poza() w zwierzatko.js).
// k: { zw, p, poza, r, s: los -1 albo 1, kat: ku graczowi, od: kąt na początku, x, z: miejsce na początku, dol: wysokość trocin,
//      obroc(kąt, dt, szybko), raz(nazwa): true tylko za pierwszym razem, syp(ile, siła), powiedz(zdarzenie), unies(wysokość), przesun(przód, bok), krocz(dt, siła) }
import * as T from "../vendor/three.min.js";

const { smoothstep } = T.MathUtils, PI2 = Math.PI * 2;
const okno = (u, a, b, c, d) => smoothstep(u, a, b) * (1 - smoothstep(u, c, d)); // narasta między a i b, gaśnie między c i d
const luk = (w) => Math.sin(Math.PI * Math.min(1, Math.max(0, w)));

export const SZTUCZKI = {
  // siada przodem i macha łapką: „cześć!”
  papa: { ile: 2.7, ruch(u, dt, ku, k) {
    k.obroc(k.kat, dt, 9);
    ku.siad = 1;
    ku.papa = k.s * okno(u, 0.3, 0.6, 2.1, 2.5);
    ku.skret = k.s * 0.15 * Math.abs(ku.papa);
    ku.radosc = +(u > 1.1);
    if (u > 0.45 && k.raz("pisk")) k.powiedz("pisk");
  } },
  // tańczy w słupku: buja się na boki w rytm melodyjki, w środku robi obrót
  taniec: { ile: 5, ruch(u, dt, ku, k) {
    const TAKT = 0.42, takt = u / TAKT, gra = okno(u, 0.2, 0.5, 4.3, 4.7), obrot = smoothstep(u, 2.1, 2.95);
    if (k.raz("muzyka")) k.powiedz("muzyka");
    if (u < 2) k.obroc(k.kat, dt, 9);
    else k.r.y = k.kat + PI2 * k.s * obrot;
    ku.siad = 1;
    ku.macha = gra * 0.75;
    ku.wygiecie = Math.sin(takt * Math.PI) * 0.34 * gra;
    ku.skret = -Math.sin(takt * Math.PI) * 0.4 * gra;
    ku.radosc = +(Math.floor(takt / 4) % 2 === 1 || u > 4.2);
    if (gra > 0.5 && Math.floor(takt) !== Math.floor((u - dt) / TAKT)) k.zw.ugnij(0.75);
    k.unies(1.6 * luk((u - 2.1) / 0.85));
  } },
  // zasłania oczka łapkami i nagle: „a kuku!”
  akuku: { ile: 4.4, ruch(u, dt, ku, k) {
    k.obroc(k.kat, dt, 9);
    ku.siad = 1;
    ku.zaslania = Math.max(okno(u, 0.3, 0.6, 1.35, 1.5), okno(u, 2, 2.25, 3.1, 3.22));
    const widac = +(u > 3.15);
    ku.macha = widac * (1 - smoothstep(u, 3.9, 4.2));
    ku.radosc = +(u > 3.3);
    ku.czujny = +(u > 1.45 && u < 1.95) + widac * 0.6;
    if (u > 1.42 && k.raz("zerk")) { k.zw.ugnij(0.6); k.powiedz("hop"); }
    if (u > 3.15 && k.raz("kuku")) { k.zw.ugnij(1.5); k.powiedz("kuku"); }
  } },
  // kręci go w nosku, zbiera się, zbiera... i „apsik!”, aż odskakuje do tyłu
  apsik: { ile: 3.5, tor: [6, 0], bokiem: 0.75, ruch(u, dt, ku, k) {
    k.obroc(k.kat + k.s * 0.75, dt, u < 0.6 ? 9 : 0);
    const zbiera = Math.max(okno(u, 0.45, 0.7, 0.85, 0.95), okno(u, 1.05, 1.5, 1.62, 1.68)), leci = smoothstep(u, 1.66, 2);
    ku.krzywi = okno(u, 0.1, 0.3, 1.6, 1.7);
    ku.ziewa = zbiera * 0.42;
    ku.ciag = 0;
    ku.kuli = okno(u, 1.62, 1.68, 1.8, 1.9);
    ku.otrzep = +(u > 2.05 && u < 2.5);
    ku.siad = +(u > 2.55);
    ku.czujny = +(u > 2.6);
    k.przesun(-5 * leci, 0);
    k.unies(4.5 * luk((u - 1.68) / 0.32));
    if (u > 1.66 && k.raz("apsik")) { k.zw.ugnij(1.6); k.powiedz("apsik"); k.syp(14, 13); }
  } },
  // z radości skacze jak piłeczka, w powietrzu wierzgając na boki
  hopki: { ile: 2.8, ruch(u, dt, ku, k) {
    const n = Math.min(3, Math.floor(u / 0.78)), w = (u - n * 0.78 - 0.16) / 0.5, lot = n < 3 && w > 0 && w < 1;
    k.obroc(k.kat + k.s * 0.5 + (n < 3 ? (n % 2 ? -1 : 1) * 0.75 * smoothstep(w, 0, 0.8) : 0), dt, 11);
    ku.kuli = +(n < 3 && w <= 0);
    ku.lot = lot ? Math.cos(w * Math.PI) * 0.65 : 0;
    ku.wygiecie = lot ? (n % 2 ? -1 : 1) * 0.6 * luk(w) : 0;
    ku.radosc = 1;
    ku.siad = +(n === 3);
    k.unies(lot ? (8 + n * 2.5) * luk(w) : 0);
    if (w > 0 && n < 3 && k.raz("skok" + n)) { k.powiedz("hop"); k.syp(6, 9); }
    if (w >= 1 && k.raz("lad" + n)) { k.zw.ugnij(1.3); k.syp(5, 7); }
  } },
  // fikołek przez główkę, po którym siada zdziwiony, a nad główką krążą gwiazdki
  fikolek: { ile: 4.2, tor: [22, 0], bokiem: Math.PI / 2, ruch(u, dt, ku, k) {
    const leci = smoothstep(u, 0.75, 1.7), zwija = okno(u, 0.5, 0.8, 1.55, 1.85);
    if (u < 0.75) k.obroc(k.kat + k.s * Math.PI / 2, dt, 11);
    else if (u > 2) k.obroc(k.kat, dt, 5);
    k.poza.fikol = ku.fikol = u > 1.72 ? 0 : PI2 * leci;
    k.poza.kulka = ku.kulka = zwija;
    ku.kuli = +(u > 0.3 && u < 0.75);
    ku.siad = +(u > 1.6);
    ku.zawrot = okno(u, 1.95, 2.2, 3.3, 3.8);
    ku.radosc = +(u > 3.6);
    if (u < 2) k.przesun(16 * leci, 0);
    if (u > 0.75 && k.raz("hop")) { k.powiedz("hop"); k.syp(8, 10); }
    if (u > 1.72 && k.raz("bec")) { k.zw.ugnij(1.5); k.powiedz("bec"); k.syp(10, 10); }
  } },
  // kładzie się i turla jak wałek w jedną stronę i z powrotem
  turla: { ile: 3.9, tor: [0, 24], ruch(u, dt, ku, k) {
    const tam = smoothstep(u, 0.35, 1.65), wraca = smoothstep(u, 1.95, 3.25), lezy = okno(u, 0.2, 0.5, 3.1, 3.4);
    if (u < 0.35) k.obroc(k.kat, dt, 12);
    k.poza.przechyl = ku.przechyl = u > 3.3 ? 0 : PI2 * k.s * (tam - wraca);
    k.przesun(0, -k.s * 17 * (tam - wraca));
    ku.zwin = lezy * 0.5;
    ku.macha = lezy * 0.8;
    ku.radosc = 1;
    ku.siad = +(u > 3.4);
    if (lezy > 0.6 && Math.random() < dt * 26) k.syp(1, 8);
    if (u > 0.4 && k.raz("tam")) k.powiedz("szur");
    if (u > 2 && k.raz("zpowrotem")) k.powiedz("szur");
  } },
  // nadyma policzki jak balonik, aż „pyk!”
  balonik: { ile: 4, kto: ["chomik"], ruch(u, dt, ku, k) {
    const dmucha = 0.45 * smoothstep(u, 0.4, 0.75) + 0.45 * smoothstep(u, 1, 1.35) + 0.6 * smoothstep(u, 1.6, 2.1), pelny = u < 2.55;
    k.obroc(k.kat + 0.2 * k.s, dt, 9);
    ku.siad = 1;
    ku.worek = pelny ? dmucha + Math.sin(u * 26) * 0.05 * smoothstep(u, 2, 2.2) : 0;
    ku.czujny = okno(u, 0.3, 0.6, 2.5, 2.6);
    [0.4, 1, 1.6].forEach((a, i) => { if (u > a && k.raz("dmuch" + i)) k.powiedz("dmuch"); });
    if (!pelny) {
      if (k.raz("pyk")) { k.poza.worek = 0.15; k.zw.ugnij(1.7); k.powiedz("pyk"); }
      ku.otrzep = +(u < 2.8);
      ku.radosc = +(u > 3);
    }
    k.unies(5 * luk((u - 2.55) / 0.35));
  } },
  // baletnica: wyciąga się na tylnych łapkach i wiruje, ogonek za nią
  piruet: { ile: 4.3, kto: ["bialaMyszka"], ruch(u, dt, ku, k) {
    const wir = smoothstep(u, 0.7, 2.7), gra = okno(u, 0.3, 0.7, 2.7, 3);
    if (u < 0.7) k.obroc(k.kat, dt, 10);
    else k.r.y = k.kat + PI2 * 3 * k.s * wir;
    ku.siad = 1;
    ku.czujny = ku.macha = gra;
    ku.zawrot = okno(u, 2.8, 3, 3.3, 3.7) * 0.8;
    ku.radosc = +(u > 0.6 && u < 2.8 || u > 3.6);
    k.unies(2.2 * gra);
    if (u > 0.6 && k.raz("gra")) k.powiedz("piruet");
    if (gra > 0.6 && Math.random() < dt * 14) k.syp(1, 7);
  } },
  // zwija się w kulkę i toczy po klatce jak piłeczka, tam i z powrotem
  kula: { ile: 5.2, kto: ["jez"], tor: [34, 0], bokiem: Math.PI / 2, ruch(u, dt, ku, k) {
    const R = 8.2, tam = smoothstep(u, 0.95, 2.35), wraca = smoothstep(u, 2.6, 4), kulka = u > 0.6 && u < 4.45, d = 26 * (tam - wraca);
    if (u < 0.35) k.obroc(k.kat + k.s * Math.PI / 2, dt, 14);
    else if (u > 4.6) k.obroc(k.kat, dt, 7);
    ku.kuli = +(u < 0.35 || (u > 4.1 && u < 4.2));
    k.poza.klebek = ku.klebek = kulka ? Math.min(1, 0.6 + (u - 0.6) * 2) : 0;
    k.poza.fikol = ku.fikol = kulka ? d / R : 0;
    if (u < 4.5) k.przesun(d, 0);
    k.unies(6 * luk((u - 0.35) / 0.5) + 6 * luk((u - 4.2) / 0.5) + 1.2 * luk((u - 2.35) / 0.25));
    ku.siad = +(u > 4.6);
    ku.radosc = +(u > 4.6);
    if (u > 0.6 && k.raz("puf1")) k.powiedz("puf1");
    if (u > 4.45 && k.raz("puf2")) { k.powiedz("puf2"); k.zw.ugnij(1); }
    if (u > 1 && k.raz("toczy")) k.powiedz("szur");
    if (kulka && u > 1 && u < 4 && Math.random() < dt * 24) k.syp(1, 8);
  } },
};
