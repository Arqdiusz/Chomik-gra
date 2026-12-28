import * as T from "../vendor/three.min.js";
import { zbudujChomika, ETAPY } from "./chomik.js?v=3";
import { zbudujKlatke, POL, GLEB, POIDLO, PRZESZKODY } from "./klatka.js?v=3";

const $ = (s) => document.querySelector(s);
const canvas = $("#scena");
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
const scena = new T.Scene();
const kamera = new T.PerspectiveCamera(35, 1, 1, 1400);
scena.add(new T.HemisphereLight(0xffffff, 0xffe4d0, 2.3));
const slonce = new T.DirectionalLight(0xfff1dc, 1.7);
slonce.position.set(-35, 90, 70);
slonce.castShadow = true;
slonce.shadow.mapSize.set(2048, 2048);
slonce.shadow.radius = 5;
slonce.shadow.normalBias = 0.4;
Object.assign(slonce.shadow.camera, { left: -90, right: 90, top: 70, bottom: -70, far: 250 });
scena.add(slonce);
const { poidelko, zaslony } = zbudujKlatke(scena);

// ── Chomik i jego zachowanie ──
let etap = 0;
try { etap = Math.min(2, Math.max(0, +localStorage.getItem("chomik-etap") || 0)); } catch {}
let przodem = 0; // w zbliżeniu chomik siedzi przodem w tę stronę, żeby dało się go obejrzeć dookoła
let chomik, stan = "siedzi", czas = 2, blisko = false, poCelu = null, radosc = 0;
const cel = new T.Vector2(), poza = { siad: 0, krok: 0, mycie: 0, wech: 0, pije: 0, faza: 0, radosc: 0, t: 0 };
function ustawEtap(e) {
  const stary = chomik?.grupa;
  chomik = zbudujChomika(e);
  if (stary) {
    chomik.grupa.position.copy(stary.position);
    chomik.grupa.rotation.copy(stary.rotation);
    scena.remove(stary);
    stary.traverse((o) => {
      if (!o.isMesh) return;
      if (!o.geometry.userData.wspolna) o.geometry.dispose();
      o.material.dispose();
    });
  } else chomik.grupa.position.set(0, 0, 8);
  scena.add(chomik.grupa);
  poidelko.ustawWysokosc(chomik.pyszczek.y); // rurka zawsze na wysokości pyszczka
  if (stan === "pije" || poCelu === "pije") idzPic();
  $("#nazwa").textContent = ETAPY[e];
  try { localStorage.setItem("chomik-etap", e); } catch {}
}

const nowyStan = (s, ile) => { stan = s; czas = ile; };
function idz(x, z, potem = null) {
  cel.set(x, z);
  poCelu = potem;
  nowyStan("idzie", 14);
}
const idzPic = () => idz(POIDLO.x + poidelko.wylot - chomik.pyszczek.z - 0.3, POIDLO.z, "pije");
function losujCel() {
  for (let i = 0; i < 30; i++) {
    const x = (Math.random() * 2 - 1) * (POL - 14), z = (Math.random() * 2 - 1) * (GLEB - 11);
    if (PRZESZKODY.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + 9)) return idz(x, z);
  }
  idz(0, 8);
}
function cosNowego() {
  const los = Math.random();
  if (stan !== "idzie" && los < 0.55) losujCel();
  else if (los < 0.68) idzPic();
  else if (los < 0.8) nowyStan("myje", 3);
  else if (los < 0.9) nowyStan("siedzi", 2 + Math.random() * 2);
  else nowyStan("wacha", 2 + Math.random() * 2);
}
const obrot = (ku, dt) => {
  const r = chomik.grupa.rotation, d = Math.atan2(Math.sin(ku - r.y), Math.cos(ku - r.y));
  r.y += d * Math.min(1, dt * 6);
  return Math.abs(d);
};
function zachowanie(dt, t) {
  const p = chomik.grupa.position, doKamery = Math.atan2(kamera.position.x - p.x, kamera.position.z - p.z);
  czas -= dt;
  if (czas <= 0) {
    if (blisko) nowyStan(stan === "siedzi" && Math.random() < 0.4 ? "myje" : "siedzi", 3);
    else cosNowego();
  }
  let krok = 0;
  if (stan === "idzie") {
    const dx = cel.x - p.x, dz = cel.y - p.z, d = Math.hypot(dx, dz);
    if (d < 0.6) {
      if (poCelu === "pije") nowyStan("pije", 5);
      else czas = 0;
      poCelu = null;
    } else {
      const skret = obrot(Math.atan2(dx, dz), dt), v = Math.min(d, (11 + etap * 3) * dt * (skret > 0.8 ? 0.3 : 1));
      p.x += (dx / d) * v;
      p.z += (dz / d) * v;
      krok = 1;
      poza.faza += dt * (13 - etap * 1.5);
      // omijanie domku, kołowrotka i miski
      for (const [a, b, r] of PRZESZKODY) {
        const ox = p.x - a, oz = p.z - b, od = Math.hypot(ox, oz) || 1, brak = r + 8 * chomik.skala - od;
        if (brak <= 0) continue;
        const strona = oz * dx - ox * dz >= 0 ? 1 : -1;
        p.x += (ox / od) * brak + (oz / od) * strona * v;
        p.z += (oz / od) * brak - (ox / od) * strona * v;
      }
      p.x = Math.max(-POL + 5, Math.min(POL - 5, p.x));
      p.z = Math.max(-GLEB + 5, Math.min(GLEB - 4, p.z));
    }
  } else if (stan === "pije") obrot(Math.PI / 2, dt);
  else if (stan !== "wacha") obrot(blisko ? przodem + 0.3 : doKamery + 0.45, dt);

  radosc = Math.max(0, radosc - dt);
  const ku = { siad: +["siedzi", "myje", "pije"].includes(stan), krok, mycie: +(stan === "myje"), wech: +(stan === "wacha"), pije: +(stan === "pije"), radosc: +(radosc > 0) };
  for (const k in ku) poza[k] += (ku[k] - poza[k]) * Math.min(1, dt * 7);
  chomik.poza({ ...poza, t, skret: stan === "siedzi" ? (blisko ? -0.22 : -0.3) : 0 });
  poidelko.ruch(dt, t, poza.pije > 0.8);
}
ustawEtap(etap);

// ── Serduszka po pogłaskaniu ──
const serca = [], ksztalt = new T.Shape();
ksztalt.moveTo(0, -2.4);
ksztalt.bezierCurveTo(-4.2, 0.4, -2.4, 3.6, 0, 1.4);
ksztalt.bezierCurveTo(2.4, 3.6, 4.2, 0.4, 0, -2.4);
const serceGeo = new T.ExtrudeGeometry(ksztalt, { depth: 0.6, bevelSize: 0.5, bevelThickness: 0.5 });
const serceMat = [0xff6f91, 0xff9ab0, 0xffb3a0].map((color) => new T.MeshBasicMaterial({ color }));
function serduszko(i) {
  const g = new T.Mesh(serceGeo, serceMat[i % 3]);
  g.position.copy(chomik.grupa.position).add(new T.Vector3((i - 1.5) * 6 * chomik.skala, chomik.wysokosc * (0.8 + Math.random() * 0.15), 5));
  g.userData.s = (0.4 + Math.random() * 0.4) * chomik.skala;
  g.scale.setScalar(0.01);
  scena.add(g);
  serca.push({ g, t: -i * 0.12 });
}

// ── Dotyk ──
const promien = new T.Raycaster(), punkt = new T.Vector2();
function przybliz(tak) {
  blisko = tak;
  if (tak) przodem = obrotKu;
  pionKu = tak ? PION_BLISKO : PION;
  poCelu = null;
  nowyStan("siedzi", tak ? 4 : 1.5);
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
  pionKu = Math.max(blisko ? 0.06 : 0.14, Math.min(1.15, pionKu + (dy / innerHeight) * 1.6));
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
  const p = chomik.grupa.position;
  // hojny obszar trafienia, żeby dziecko łatwo kliknęło także maluszka
  if (trafiony(p.x, chomik.wysokosc * 0.45, p.z, Math.max(9, chomik.wysokosc * 0.6))) {
    if (!blisko) return przybliz(true);
    radosc = 1.6;
    nowyStan("siedzi", 3);
    for (let i = 0; i < 4; i++) serduszko(i);
  } else if (!blisko && trafiony(POIDLO.x, poidelko.grupa.position.y + 11, POIDLO.z, 13)) {
    poidelko.dolej();
    idzPic();
  }
}
$("#wroc").onclick = () => przybliz(false);
$("#rosnij").onclick = () => ustawEtap((etap = (etap + 1) % 3));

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
  if (blisko) {
    const p = chomik.grupa.position, h = chomik.wysokosc;
    celPatrzenia.set(p.x, h * 0.5, p.z);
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
  const p = chomik.grupa.position;
  odcinek.start.copy(kamera.position);
  odcinek.end.set(p.x, chomik.wysokosc * 0.5, p.z);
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
  for (let i = serca.length - 1; i >= 0; i--) {
    const s = serca[i];
    s.t += dt;
    s.g.position.y += dt * 6 * chomik.skala;
    s.g.scale.setScalar(Math.max(0.01, s.g.userData.s * Math.min(1, s.t * 5, (1.6 - s.t) * 4)));
    if (s.t > 1.6) { scena.remove(s.g); serca.splice(i, 1); }
  }
  renderer.render(scena, kamera);
});

// do testów
window.CH = { obroc: (o, p = pionKu) => { obrotKu = o; pionKu = p; }, get kamera() { return { obrot: obrotKu, pion: pionKu, blisko }; }, przybliz, idzPic, nowyStan, zachowanie, get czas() { return czas; }, ustawEtap: (e) => ustawEtap((etap = e)), get stan() { return stan; }, get chomik() { return chomik; } };
