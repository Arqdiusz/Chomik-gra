import * as T from "../vendor/three.min.js";
import { GATUNKI } from "./gatunki.js?v=8";
import { nowyMieszkaniec } from "./mieszkaniec.js?v=8";
import { zbudujKlatke, wys, POL, GLEB, POIDLO, KOPIEC, KUWETA, WANIENKA } from "./klatka.js?v=8";
import { zbudujDrobinki } from "./drobinki.js?v=8";
import { zbudujMenu } from "./menu.js?v=8";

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
const klatka = zbudujKlatke(scena), { poidelko, zaslony, toaleta, kratka } = klatka;
const drobinki = zbudujDrobinki(scena);
zbudujMenu(klatka.dodatki);

// ── Zwierzątko ──
let etap = 0;
try { etap = Math.min(2, Math.max(0, +localStorage.getItem("chomik-etap") || 0)); } catch {}
const chciany = new URLSearchParams(location.search).get("zwierze"); // podgląd szkiców: ?zwierze=myszka
const gatunek = Object.hasOwn(GATUNKI, chciany ?? "") ? chciany : "chomik";
const pupil = nowyMieszkaniec({ scena, klatka, drobinki, gatunek, etap });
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

// ── Serduszka po pogłaskaniu ──
const serca = [], ksztalt = new T.Shape();
ksztalt.moveTo(0, -2.4);
ksztalt.bezierCurveTo(-4.2, 0.4, -2.4, 3.6, 0, 1.4);
ksztalt.bezierCurveTo(2.4, 3.6, 4.2, 0.4, 0, -2.4);
const serceGeo = new T.ExtrudeGeometry(ksztalt, { depth: 0.6, bevelSize: 0.5, bevelThickness: 0.5 });
const serceMat = [0xff6f91, 0xff9ab0, 0xffb3a0].map((color) => new T.MeshBasicMaterial({ color }));
function serduszko(i) {
  const g = new T.Mesh(serceGeo, serceMat[i % 3]);
  const { zw, pozycja: p } = pupil;
  g.position.set(p.x + (i - 1.5) * 6 * zw.skala, pupil.gruntY() + zw.wysokosc * (0.8 + Math.random() * 0.15), p.z + 5);
  g.userData.s = (0.4 + Math.random() * 0.4) * zw.skala;
  g.scale.setScalar(0.01);
  scena.add(g);
  serca.push({ g, t: -i * 0.12 });
}

// ── Dotyk ──
const promien = new T.Raycaster(), punkt = new T.Vector2();
function przybliz(tak) {
  swiat.blisko = tak;
  if (tak) swiat.przodem = obrotKu;
  pionKu = tak ? PION_BLISKO : PION;
  pupil.zatrzymaj(tak ? 4 : 1.5);
  $("#wroc").hidden = !tak;
}
const trafiony = (x, y, z, r) => promien.ray.intersectsSphere(new T.Sphere(new T.Vector3(x, y, z), r));
// przeciągnięcie obraca widok, krótkie dotknięcie to kliknięcie
let palec = null;
canvas.addEventListener("pointerdown", (e) => {
  if (palec) return;
  palec = { id: e.pointerId, x: e.clientX, y: e.clientY, ciagnie: false };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (palec?.id !== e.pointerId) return;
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
  const klik = !palec.ciagnie;
  palec = null;
  if (klik) dotkniecie(e);
});
canvas.addEventListener("pointercancel", (e) => { if (palec?.id === e.pointerId) palec = null; });
function dotkniecie(e) {
  punkt.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  promien.setFromCamera(punkt, kamera);
  const { zw, pozycja: p } = pupil, { blisko } = swiat;
  // hojny obszar trafienia, żeby dziecko łatwo kliknęło także maluszka
  if (trafiony(p.x, pupil.gruntY() + zw.wysokosc * 0.45, p.z, Math.max(10, zw.wysokosc * 0.6))) {
    if (!blisko) return przybliz(true);
    pupil.poglaszcz();
    for (let i = 0; i < 4; i++) serduszko(i);
  } else if (blisko) return;
  else if (trafiony(POIDLO.x, poidelko.grupa.position.y + 11, POIDLO.z, 13)) {
    poidelko.dolej();
    pupil.idzPic();
  } else if (trafiony(WANIENKA.x, 8, WANIENKA.z, 16)) pupil.idzDo("wanienka");
  else if (trafiony(KUWETA.x, 2, KUWETA.z, 12)) {
    if (!toaleta.brudna) return pupil.idzDo("kuweta");
    toaleta.posprzataj();
    for (let i = 0; i < 24; i++) drobinki.sypnij(KUWETA.x + (Math.random() - 0.5) * 20, 3, KUWETA.z + (Math.random() - 0.5) * 16, { piasek: true, sila: 10 });
  } else if (trafiony(KOPIEC.x, 3, KOPIEC.z, KOPIEC.r * 0.75)) pupil.idzDo("kopiec");
}
$("#wroc").onclick = () => przybliz(false);
$("#rosnij").onclick = () => ustawEtap((etap + 1) % 3);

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
for (const z of zaslony) {
  z.widac = 1;
  z.materialy = new Set();
  z.grupa.traverse((o) => o.isMesh && z.materialy.add(o.material));
}
function odslon(dt) {
  const p = pupil.pozycja;
  odcinek.start.copy(kamera.position);
  odcinek.end.set(p.x, pupil.gruntY() + pupil.zw.wysokosc * 0.5, p.z);
  for (const z of zaslony) {
    odcinek.closestPointToPoint(z.srodek, true, najblizej);
    const blokuje = najblizej.distanceTo(z.srodek) < z.r && najblizej.distanceTo(odcinek.end) > 1;
    // daszek kuwety znika też wtedy, gdy oglądamy chomika schowanego pod nim
    const ku = blokuje || (z.daszek && swiat.blisko && odcinek.end.distanceTo(z.srodek) < z.r) ? 0.18 : 1;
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
let ostatni = 0;
renderer.setAnimationLoop((ms) => {
  const dt = Math.min(0.05, (ms - ostatni) / 1000 || 0), t = ms / 1000;
  ostatni = ms;
  zachowanie(dt, t);
  ustawKamere(dt);
  odslon(dt);
  ruchKratki(dt);
  klatka.dodatki.ruch(dt, t, kamera.position, swiat.blisko);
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
window.CH = { renderer, pupil, klatka, KOPIEC, toaleta, przybliz, zachowanie, ustawEtap, obroc: (o, p = pionKu) => { obrotKu = o; pionKu = p; }, get kamera() { return { obrot: obrotKu, pion: pionKu, blisko: swiat.blisko }; } };
