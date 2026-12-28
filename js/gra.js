import * as T from "../vendor/three.min.js";
import { GATUNKI } from "./gatunki.js?v=7";
import { nowyMieszkaniec } from "./mieszkaniec.js?v=7";
import { zbudujKlatke, wys, POL, GLEB, POIDLO, KOPIEC, KUWETA, SLOIK } from "./klatka.js?v=7";
import { zbudujDrobinki } from "./drobinki.js?v=7";
import { DOMKI } from "./domki.js?v=7";
import { nowaOpieka } from "./opieka.js?v=7";
import { nowySklep } from "./sklep.js?v=7";

const $ = (s) => document.querySelector(s);
const canvas = $("#scena");
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
const scena = new T.Scene();
const kamera = new T.PerspectiveCamera(35, 1, 1, 2300);
scena.add(new T.HemisphereLight(0xffffff, 0xffe4d0, 2.3));
const slonce = new T.DirectionalLight(0xfff1dc, 1.7);
slonce.position.set(-35, 90, 70);
slonce.castShadow = true;
slonce.shadow.mapSize.set(2048, 2048);
slonce.shadow.radius = 5;
slonce.shadow.normalBias = 0.4;
Object.assign(slonce.shadow.camera, { left: -135, right: 135, top: 105, bottom: -105, far: 320 });
scena.add(slonce);
const klatka = zbudujKlatke(scena), { poidelko, miska, zaslony, toaleta, kratka } = klatka;
const drobinki = zbudujDrobinki(scena);

// ── Zwierzątko ──
const opieka = nowaOpieka();
let etap = 0;
try { etap = Math.min(2, Math.max(0, +localStorage.getItem("chomik-etap") || 0)); } catch {}
etap = Math.max(etap, opieka.etap); // nigdy nie maleje
const chciany = new URLSearchParams(location.search).get("zwierze"); // podgląd szkiców: ?zwierze=myszka
const gatunek = Object.hasOwn(GATUNKI, chciany ?? "") ? chciany : "chomik";
const pupil = nowyMieszkaniec({ scena, klatka, drobinki, gatunek, etap, opieka });
const swiat = { kamera: kamera.position, blisko: false, przodem: 0 }; // przodem: w zbliżeniu siedzi zwrócony w tę stronę, żeby dało się go obejrzeć dookoła
function ustawEtap(e) {
  if (e !== etap) pupil.ustawEtap(e);
  etap = e;
  $("#nazwa").textContent = GATUNKI[gatunek].nazwy[e];
  try { localStorage.setItem("chomik-etap", e); } catch {}
}
ustawEtap(etap);
function zachowanie(dt, t) {
  pupil.ruch(dt, t, swiat);
  drobinki.ruch(dt);
}

// ── Trociny wysypane za klatkę: górki na trawie, zgarnia się je palcem ──
const MIEJSCA_GOREK = [[-40, 74], [34, 76], [-4, 80], [72, 73]];
const trocinaMat = new T.MeshStandardMaterial({ color: 0xffd391, roughness: 1 }), kulkaGeo = new T.SphereGeometry(1, 12, 8);
const gorki = MIEJSCA_GOREK.map(([x, z]) => {
  const g = new T.Group();
  g.position.set(x, -5, z);
  const kopczyk = new T.Mesh(kulkaGeo, trocinaMat);
  kopczyk.scale.set(7, 4.2, 5.5);
  g.add(kopczyk);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = 3 + (i / 26) * 7, platek = new T.Mesh(kulkaGeo, trocinaMat);
    platek.position.set(Math.cos(a) * r, Math.max(0.3, 4 - r * 0.45), Math.sin(a) * r * 0.75);
    platek.scale.set(1.8, 0.35, 0.9);
    platek.rotation.set(Math.sin(i) * 0.4, a, Math.cos(i) * 0.4);
    g.add(platek);
  }
  g.visible = false;
  scena.add(g);
  return g;
});
function pokazGorki() {
  let brak = opieka.stan.gorki - gorki.filter((g) => g.visible).length;
  for (const g of gorki) {
    if (brak > 0 && !g.visible) { g.visible = true; brak--; }
    else if (brak < 0 && g.visible) { g.visible = false; brak++; }
  }
}
// zwraca true, gdy pod palcem była górka
function zgarnij(e) {
  celuj(e);
  const g = gorki.find((g) => g.visible && trafiony(g.position.x, -2, g.position.z, 12));
  if (!g) return false;
  g.visible = false;
  nagroda(opieka.zamiec(), g.position.x, 4, g.position.z);
  for (let i = 0; i < 18; i++) drobinki.sypnij(g.position.x + (Math.random() - 0.5) * 8, -1, g.position.z + (Math.random() - 0.5) * 6, { sila: 12, dno: -5 });
  return true;
}

// ── Serduszka po pogłaskaniu ──
const serca = [], ksztalt = new T.Shape();
ksztalt.moveTo(0, -2.4);
ksztalt.bezierCurveTo(-4.2, 0.4, -2.4, 3.6, 0, 1.4);
ksztalt.bezierCurveTo(2.4, 3.6, 4.2, 0.4, 0, -2.4);
const serceGeo = new T.ExtrudeGeometry(ksztalt, { depth: 0.6, bevelSize: 0.5, bevelThickness: 0.5 });
const serceMat = [0xff6f91, 0xff9ab0, 0xffb3a0].map((color) => new T.MeshBasicMaterial({ color }));
function serce(x, y, z, skala, opoznienie = 0) {
  const g = new T.Mesh(serceGeo, serceMat[serca.length % 3]);
  g.position.set(x, y, z);
  g.userData.s = skala;
  g.scale.setScalar(0.01);
  scena.add(g);
  serca.push({ g, t: -opoznienie });
}
function serduszko(i) {
  const { zw, pozycja: p } = pupil;
  serce(p.x + (i - 1.5) * 6 * zw.skala, pupil.gruntY() + zw.wysokosc * (0.8 + Math.random() * 0.15), p.z + 5, (0.4 + Math.random() * 0.4) * zw.skala, i * 0.12);
}
// zdobyte serduszka: wylatują z miejsca, w którym coś zrobiono, a licznik podskakuje
function nagroda(ile, x, y, z) {
  if (!ile) return;
  for (let i = 0; i < Math.min(ile, 5); i++) serce(x + (i - (Math.min(ile, 5) - 1) / 2) * 5, y + 8, z, 1, i * 0.12);
  $("#serca").animate([{ scale: 1 }, { scale: 1.35 }, { scale: 1 }], 500);
  odswiez();
}
function odswiez() {
  const s = opieka.stan;
  $("#serca").textContent = `❤ ${s.serca}`;
  miska.ustawPoziom(s.karma);
  poidelko.ustawPoziom(s.woda);
  if (toaleta.ile !== s.kupki) toaleta.ustaw(s.kupki);
  pokazGorki();
  for (const [id, v] of [["#karma", s.karma], ["#woda", s.woda], ["#czysto", 1 - s.kupki / 9]]) {
    $(id).style.setProperty("--v", v);
    $(id).classList.toggle("malo", v < 0.4);
  }
  $("#trociny").hidden = !opieka.trocinyGotowe() || swiat.blisko;
  if (opieka.etap > etap) {
    ustawEtap(opieka.etap);
    for (let i = 0; i < 4; i++) serduszko(i);
  }
}

// ── Dotyk ──
const promien = new T.Raycaster(), punkt = new T.Vector2();
function przybliz(tak) {
  swiat.blisko = tak;
  if (tak) swiat.przodem = obrotKu;
  pionKu = tak ? PION_BLISKO : PION;
  pupil.zatrzymaj(tak ? 4 : 1.5);
  $("#wroc").hidden = !tak;
  $("#otworz-sklep").hidden = tak;
  odswiez();
}
const trafiony = (x, y, z, r) => promien.ray.intersectsSphere(new T.Sphere(new T.Vector3(x, y, z), r));
// przeciągnięcie obraca widok, krótkie dotknięcie to kliknięcie
let palec = null;
canvas.addEventListener("pointerdown", (e) => {
  if (palec) return;
  palec = { id: e.pointerId, x: e.clientX, y: e.clientY, ciagnie: false, zamiata: !swiat.blisko && zgarnij(e) };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (palec?.id !== e.pointerId) return;
  if (palec.zamiata) return void zgarnij(e); // przeciąganie po górkach zgarnia kolejne, bez obracania widoku
  const dx = e.clientX - palec.x, dy = e.clientY - palec.y;
  if (!palec.ciagnie && Math.hypot(dx, dy) < 10) return; // drżenie małej rączki to jeszcze nie obrót
  palec.ciagnie = true;
  palec.x = e.clientX;
  palec.y = e.clientY;
  obrotKu -= (dx / innerWidth) * Math.PI * 1.5;
  pionKu = Math.max(swiat.blisko ? 0.06 : 0.14, Math.min(1.15, pionKu + (dy / innerHeight) * 1.6));
});
canvas.addEventListener("pointerup", (e) => {
  if (palec?.id !== e.pointerId) return;
  const klik = !palec.ciagnie && !palec.zamiata;
  palec = null;
  if (klik) dotkniecie(e);
});
canvas.addEventListener("pointercancel", (e) => { if (palec?.id === e.pointerId) palec = null; });
function celuj(e) {
  punkt.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  promien.setFromCamera(punkt, kamera);
}
function dotkniecie(e) {
  celuj(e);
  const { zw, pozycja: p } = pupil, { blisko } = swiat;
  // gdy chomik siedzi w kopcu, kliknięcie w kopiec go zaczepia
  if (pupil.kop && trafiony(p.x, pupil.gruntY() + zw.wysokosc * 0.3, p.z, KOPIEC.r * 0.75)) {
    if (pupil.zaczepWKopcu() === "wyskok") for (let i = 0; i < 4; i++) serduszko(i);
    return;
  }
  // hojny obszar trafienia, żeby dziecko łatwo kliknęło także maluszka
  if (trafiony(p.x, pupil.gruntY() + zw.wysokosc * 0.45, p.z, Math.max(10, zw.wysokosc * 0.6))) {
    if (!blisko) return przybliz(true);
    pupil.poglaszcz();
    for (let i = 0; i < 4; i++) serduszko(i);
    nagroda(opieka.poglaszcz(), p.x, pupil.gruntY() + zw.wysokosc, p.z);
  } else if (blisko) return;
  else if (trafiony(POIDLO.x, poidelko.grupa.position.y + 11, POIDLO.z, 13)) {
    nagroda(opieka.dolej(), POIDLO.x - 8, 25, POIDLO.z);
    odswiez();
    pupil.idzPic();
  } else if (trafiony(miska.x, 4, miska.z, 12)) {
    nagroda(opieka.dosyp(), miska.x, 6, miska.z);
    odswiez();
    pupil.idzJesc();
  } else if (trafiony(SLOIK.x, SLOIK.y, SLOIK.z, 18)) pupil.idzDo("sloik");
  else if (trafiony(KUWETA.x, 2, KUWETA.z, 12)) {
    if (!toaleta.brudna) return pupil.idzDo("kuweta");
    toaleta.posprzataj();
    nagroda(opieka.posprzataj(), KUWETA.x, 4, KUWETA.z);
    for (let i = 0; i < 24; i++) drobinki.sypnij(KUWETA.x + (Math.random() - 0.5) * 20, 3, KUWETA.z + (Math.random() - 0.5) * 16, { piasek: true, sila: 10 });
  } else if (trafiony(KOPIEC.x, 3, KOPIEC.z, KOPIEC.r * 0.75)) pupil.idzDo("kopiec");
}
$("#wroc").onclick = () => przybliz(false);
$("#trociny").onclick = () => {
  nagroda(opieka.wymienTrociny(), 0, 20, 0);
  for (let i = 0; i < 140; i++) drobinki.sypnij((Math.random() - 0.5) * 170, 12 + Math.random() * 14, (Math.random() - 0.5) * 100, { sila: 10 });
};

// ── Sklepik ──
const kategorie = {
  domki: { nazwa: "Domki", ikona: "🏠", ceny: [60, 80, 100], warianty: DOMKI, ustaw: klatka.postawDomek && ((k) => { klatka.postawDomek(k); przygotujZaslony(); }) },
};
// rzeczy z dodatki.js (trociny, miski, kołowrotki…), gdy ten plik jest w grze
const CENY = { trociny: [15, 20, 25], miski: [15, 20, 25], kuwety: [30, 40, 50], wanienki: [30, 40, 50], kolowrotki: [30, 40, 50], tla: [60, 80, 100] };
const IKONY = { trociny: "🪵", miski: "🥣", kuwety: "🚽", wanienki: "🛁", kolowrotki: "🎡", tla: "🌄" };
function otworzSklep() {
  swiat.blisko || sklep.otworz();
}
const sklep = nowySklep({ kategorie, opieka, odswiez });
$("#otworz-sklep").onclick = otworzSklep;

// ── Kamera i pętla ──
// Kamera krąży wokół punktu „patrz”: obrot w poziomie, pion w górę, dal to odległość.
const PION = 0.3, PION_BLISKO = 0.15;
let obrotKu = 0, pionKu = PION, dalKu = 0, obrotK = 0, pion = PION, dal = 0;
const patrz = new T.Vector3(), celPatrzenia = new T.Vector3();
function rozmiar() {
  renderer.setSize(innerWidth, innerHeight, false);
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
}
addEventListener("resize", rozmiar);
rozmiar();
function ujecie() {
  const pol = Math.tan((kamera.fov * Math.PI) / 360);
  if (swiat.blisko) {
    const p = pupil.pozycja, h = pupil.zw.wysokosc;
    celPatrzenia.set(p.x, pupil.gruntY() + h * 0.5, p.z);
    dalKu = (h * 0.72) / pol;
  } else {
    // cała klatka ma się mieścić na każdym poziomym ekranie
    celPatrzenia.set(0, 9, 0);
    dalKu = Math.max((POL + 9) / (pol * kamera.aspect), 36 / pol) + GLEB;
  }
}
function ustawKamere(dt) {
  ujecie();
  const k = 1 - Math.exp(-dt * 4), kObrot = 1 - Math.exp(-dt * 14); // obrót nadąża za palcem
  patrz.lerp(celPatrzenia, k);
  dal += (dalKu - dal) * k;
  obrotK += (obrotKu - obrotK) * kObrot;
  pion += (pionKu - pion) * (palec?.ciagnie ? kObrot : k);
  kamera.position.set(Math.sin(obrotK) * Math.cos(pion), Math.sin(pion), Math.cos(obrotK) * Math.cos(pion)).multiplyScalar(dal).add(patrz);
  // nie wjeżdżamy kamerą pod trociny ani w kopiec
  const { x, y, z } = kamera.position;
  if (Math.abs(x) < POL && Math.abs(z) < GLEB) kamera.position.y = Math.max(y, wys(x, z) + 2.5);
  kamera.lookAt(patrz);
}
// domek i kołowrotek robią się przezroczyste, gdy zasłaniają chomika
const odcinek = new T.Line3(), najblizej = new T.Vector3();
function przygotujZaslony() {
  for (const z of zaslony) {
    z.widac = 1;
    z.materialy = new Set();
    z.grupa.traverse((o) => o.isMesh && z.materialy.add(o.material));
  }
}
przygotujZaslony();
function odslon(dt) {
  const p = pupil.pozycja;
  odcinek.start.copy(kamera.position);
  odcinek.end.set(p.x, pupil.gruntY() + pupil.zw.wysokosc * 0.5, p.z);
  for (const z of zaslony) {
    odcinek.closestPointToPoint(z.srodek, true, najblizej);
    const ku = najblizej.distanceTo(z.srodek) < z.r && najblizej.distanceTo(odcinek.end) > 1 ? 0.18 : 1;
    if (Math.abs(ku - z.widac) < 0.005) continue;
    z.widac += (ku - z.widac) * Math.min(1, dt * 8);
    if (Math.abs(ku - z.widac) < 0.005) z.widac = ku;
    for (const m of z.materialy) {
      const szklane = z.widac < 1;
      if (m.transparent !== szklane) { m.transparent = szklane; m.needsUpdate = true; }
      m.opacity = z.widac;
      m.depthWrite = !szklane;
    }
  }
}
// kratka od naszej strony znika przy obracaniu i w zbliżeniu
let odObrotu = 1;
function ruchKratki(dt) {
  const obraca = palec?.ciagnie || Math.abs(obrotKu - obrotK) > 0.02;
  odObrotu = obraca ? 0 : odObrotu + dt;
  kratka.ruch(dt, obrotK, swiat.blisko || odObrotu < 0.4);
}
ujecie();
patrz.copy(celPatrzenia);
dal = dalKu;
ustawKamere(0);
import("./dodatki.js?v=7").then(({ KATALOG, ustawDodatek }) => {
  for (const [k, c] of Object.entries(KATALOG)) kategorie[k] = { ikona: IKONY[k] ?? "🎁", ceny: CENY[k] ?? [20], ...c, ustaw: (w) => { ustawDodatek(k, w); przygotujZaslony(); } };
}).catch(() => {}).finally(() => sklep.przywroc());
odswiez();
setInterval(() => { opieka.czas(); opieka.zapisz(); odswiez(); }, 5000);
addEventListener("pagehide", () => opieka.zapisz());
let ostatni = 0;
renderer.setAnimationLoop((ms) => {
  const dt = Math.min(0.05, (ms - ostatni) / 1000 || 0), t = ms / 1000;
  ostatni = ms;
  zachowanie(dt, t);
  ustawKamere(dt);
  odslon(dt);
  ruchKratki(dt);
  for (let i = serca.length - 1; i >= 0; i--) {
    const s = serca[i];
    s.t += dt;
    s.g.position.y += dt * 6 * pupil.zw.skala;
    s.g.scale.setScalar(Math.max(0.01, s.g.userData.s * Math.min(1, s.t * 5, (1.6 - s.t) * 4)));
    if (s.t > 1.6) { scena.remove(s.g); serca.splice(i, 1); }
  }
  renderer.render(scena, kamera);
});

// do testów
window.CH = { opieka, odswiez, sklep, gorki, pupil, klatka, KOPIEC, toaleta, przybliz, zachowanie, ustawEtap, obroc: (o, p = pionKu) => { obrotKu = o; pionKu = p; }, get kamera() { return { obrot: obrotKu, pion: pionKu, blisko: swiat.blisko }; } };
