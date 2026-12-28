import * as T from "../vendor/three.min.js";
import { zbudujChomika, ETAPY } from "./chomik.js?v=1";

const $ = (s) => document.querySelector(s);
const canvas = $("#scena");
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
const scena = new T.Scene();
scena.background = new T.Color(0xfbe7b8);
const kamera = new T.PerspectiveCamera(35, 1, 1, 800);
scena.add(new T.HemisphereLight(0xffffff, 0xc99a66, 2));
const slonce = new T.DirectionalLight(0xffffff, 1.6);
slonce.position.set(30, 80, 50);
slonce.castShadow = true;
slonce.shadow.mapSize.set(1024, 1024);
Object.assign(slonce.shadow.camera, { left: -80, right: 80, top: 60, bottom: -60 });
scena.add(slonce);

// ── Klatka ──
const POL = 62, GLEB = 34; // połowa szerokości i głębokości
function klocek(w, h, d, kolor, x, y, z, rodzic = scena) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: kolor }));
  m.position.set(x, y, z);
  m.receiveShadow = true;
  rodzic.add(m);
  return m;
}
klocek(POL * 2 + 4, 4, GLEB * 2 + 4, 0xe9bd78, 0, -2, 0); // trociny
for (let i = 0; i < 260; i++)
  klocek(2, 0.6, 1, [0xf6d79c, 0xd9a760, 0xfbe3b0][i % 3], (Math.random() - 0.5) * POL * 2, 0.2, (Math.random() - 0.5) * GLEB * 2).rotation.y = Math.random() * 3;
const walec = (r, h, kolor, x, y, z, rodzic = scena) => {
  const m = new T.Mesh(new T.CylinderGeometry(r, r * 0.9, h, 32), new T.MeshLambertMaterial({ color: kolor }));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  rodzic.add(m);
  return m;
};
// niebieska kuweta i pręty (z przodu otwarte, żeby było widać)
klocek(POL * 2 + 8, 8, 2, 0x3b84d0, 0, 2, -GLEB - 3);
klocek(POL * 2 + 8, 3, 2, 0x3b84d0, 0, -1, GLEB + 3);
for (const s of [-1, 1]) klocek(2, 8, GLEB * 2 + 8, 0x2f6fb8, s * (POL + 3), 2, 0);
for (let x = -POL - 3; x <= POL + 3; x += 8) klocek(0.8, 36, 0.8, 0xc9ced6, x, 24, -GLEB - 3);
for (let z = -GLEB - 3; z <= GLEB; z += 8) for (const s of [-1, 1]) klocek(0.8, 36, 0.8, 0xc9ced6, s * (POL + 3), 24, z);
klocek(POL * 2 + 7, 1.4, 1.4, 0xaab1bd, 0, 42, -GLEB - 3);
for (const s of [-1, 1]) klocek(1.4, 1.4, GLEB * 2 + 6, 0xaab1bd, s * (POL + 3), 42, 0);
// domek
walec(13, 15, 0xfff0d4, -44, 7.5, -22);
const dach = new T.Mesh(new T.ConeGeometry(18, 13, 4), new T.MeshLambertMaterial({ color: 0xe4554a }));
dach.position.set(-44, 21.5, -22);
dach.rotation.y = Math.PI / 4;
scena.add(dach);
const drzwi = new T.Mesh(new T.CircleGeometry(5, 24), new T.MeshBasicMaterial({ color: 0x6a4a2b }));
drzwi.position.set(-44, 5, -9);
scena.add(drzwi);
// kołowrotek
const kolo = new T.Group();
kolo.position.set(42, 18, -24);
for (const z of [-4, 4]) kolo.add(new T.Mesh(new T.TorusGeometry(14, 1.2, 12, 48), new T.MeshLambertMaterial({ color: 0x4f9be0 })).translateZ(z));
for (let i = 0; i < 20; i++) {
  const a = (i / 20) * Math.PI * 2;
  walec(0.7, 8, 0x8cc8f4, Math.cos(a) * 14, Math.sin(a) * 14, 0, kolo).rotation.x = Math.PI / 2;
}
for (let i = 0; i < 2; i++) klocek(28, 1, 1, 0x2f6fb8, 0, 0, -4, kolo).rotation.z = (i * Math.PI) / 2;
walec(2.4, 3, 0xffcf3f, 0, 0, -4, kolo).rotation.x = Math.PI / 2;
scena.add(kolo);
klocek(3, 18, 2, 0xa8783c, 42, 9, -30);
// miska z ziarnami
walec(9, 4, 0xe4554a, 36, 2, 18);
const ziarno = new T.SphereGeometry(1, 10, 8);
for (let i = 0; i < 40; i++) {
  const z = new T.Mesh(ziarno, new T.MeshLambertMaterial({ color: [0xe9c46a, 0x8a5a2b, 0xd99a4e][i % 3] })), r = Math.sqrt(i / 40) * 7, a = i * 2.4;
  z.scale.set(1.3, 0.8, 0.9);
  z.position.set(36 + Math.cos(a) * r, 4.3, 18 + Math.sin(a) * r);
  z.rotation.y = a;
  scena.add(z);
}

// ── Chomik i jego zachowanie ──
let etap = 0;
try { etap = Math.min(2, Math.max(0, +localStorage.getItem("chomik-etap") || 0)); } catch {}
let chomik, stan = "stoi", czas = 1, cel = new T.Vector2(), blisko = false;
function ustawEtap(e) {
  const stary = chomik?.grupa;
  chomik = zbudujChomika(e);
  if (stary) {
    chomik.grupa.position.copy(stary.position);
    chomik.grupa.rotation.copy(stary.rotation);
    scena.remove(stary);
    stary.traverse((o) => o.geometry && o.geometry.type !== "SphereGeometry" && o.geometry.dispose());
  }
  scena.add(chomik.grupa);
  $("#nazwa").textContent = ETAPY[e];
  try { localStorage.setItem("chomik-etap", e); } catch {}
}
ustawEtap(etap);

const obrot = (ku, dt) => {
  const r = chomik.grupa.rotation;
  r.y += Math.atan2(Math.sin(ku - r.y), Math.cos(ku - r.y)) * Math.min(1, dt * 7);
};
function zachowanie(dt, t) {
  const p = chomik.grupa.position;
  czas -= dt;
  if (blisko) stan = "patrzy";
  else if (czas <= 0) {
    if (stan !== "idzie" && Math.random() < 0.75) {
      stan = "idzie";
      cel.set((Math.random() - 0.5) * 2 * (POL - 14), -6 + Math.random() * (GLEB - 6));
      czas = 12;
    } else {
      stan = Math.random() < 0.5 ? "patrzy" : "wacha";
      czas = 1.5 + Math.random() * 2.5;
    }
  }
  let krok = 0;
  if (stan === "idzie") {
    const dx = cel.x - p.x, dz = cel.y - p.z, d = Math.hypot(dx, dz);
    if (d < 1) czas = 0;
    else {
      const v = Math.min(d, (10 + etap * 3) * dt);
      p.x += (dx / d) * v;
      p.z += (dz / d) * v;
      obrot(Math.atan2(dx, dz), dt);
      krok = 1;
    }
  } else if (stan === "patrzy") obrot(Math.atan2(kamera.position.x - p.x, kamera.position.z - p.z), dt);
  chomik.nogi.forEach((n, i) => (n.position.y = 1.4 + krok * Math.max(0, Math.sin(t * 16 + (i === 0 || i === 3 ? 0 : Math.PI))) * 1.6));
  chomik.tulow.position.y = krok ? Math.abs(Math.sin(t * 16)) * 0.8 : 0;
  chomik.tulow.rotation.x = stan === "wacha" && !blisko ? Math.max(0, Math.sin(t * 9)) * 0.1 : 0;
  chomik.tulow.scale.y = 1 + (krok ? 0 : Math.sin(t * 3) * 0.015);
}

// ── Serduszka po pogłaskaniu ──
const serca = [];
const ksztalt = new T.Shape();
ksztalt.moveTo(0, -2.4);
ksztalt.bezierCurveTo(-4.2, 0.4, -2.4, 3.6, 0, 1.4);
ksztalt.bezierCurveTo(2.4, 3.6, 4.2, 0.4, 0, -2.4);
const serceGeo = new T.ExtrudeGeometry(ksztalt, { depth: 0.6, bevelSize: 0.5, bevelThickness: 0.5 });
const serceMat = new T.MeshBasicMaterial({ color: 0xf0506e });
function serduszko() {
  const g = new T.Mesh(serceGeo, serceMat);
  g.position.copy(chomik.grupa.position).add(new T.Vector3((Math.random() - 0.5) * 14, chomik.wysokosc, 4));
  g.scale.setScalar(0.5 + Math.random() * 0.4);
  scena.add(g);
  serca.push({ g, t: 0 });
}

// ── Dotyk ──
const promien = new T.Raycaster(), punkt = new T.Vector2();
function przybliz(tak) {
  blisko = tak;
  czas = tak ? 0 : 1.5;
  $("#wroc").hidden = !tak;
}
canvas.addEventListener("pointerdown", (e) => {
  punkt.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  promien.setFromCamera(punkt, kamera);
  const p = chomik.grupa.position;
  // hojny obszar trafienia, żeby dało się kliknąć także maluszka
  const kula = new T.Sphere(new T.Vector3(p.x, chomik.wysokosc / 2, p.z), chomik.wysokosc * 0.8);
  if (!promien.ray.intersectsSphere(kula)) return;
  if (blisko) for (let i = 0; i < 4; i++) serduszko();
  else przybliz(true);
});
$("#wroc").onclick = () => przybliz(false);
$("#rosnij").onclick = () => ustawEtap((etap = (etap + 1) % 3));

// ── Kamera i pętla ──
const patrz = new T.Vector3(0, 8, 0), celKamery = new T.Vector3(), celPatrzenia = new T.Vector3();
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
    const p = chomik.grupa.position, d = (chomik.wysokosc * 0.85) / pol;
    celPatrzenia.set(p.x, chomik.wysokosc * 0.5, p.z);
    celKamery.set(p.x, chomik.wysokosc * 0.5 + d * 0.22, p.z + d);
  } else {
    // cała klatka ma się mieścić na każdym poziomym ekranie
    const d = Math.max((POL + 8) / (pol * kamera.aspect), 40 / pol) + GLEB * 0.5;
    celPatrzenia.set(0, 9, 0);
    celKamery.set(0, 9 + d * 0.48, d * 0.88);
  }
}
ujecie();
kamera.position.copy(celKamery);
let ostatni = 0;
renderer.setAnimationLoop((ms) => {
  const dt = Math.min(0.05, (ms - ostatni) / 1000 || 0), t = ms / 1000;
  ostatni = ms;
  zachowanie(dt, t);
  ujecie();
  const k = 1 - Math.exp(-dt * 4);
  kamera.position.lerp(celKamery, k);
  patrz.lerp(celPatrzenia, k);
  kamera.lookAt(patrz);
  for (let i = serca.length - 1; i >= 0; i--) {
    const s = serca[i];
    s.t += dt;
    s.g.position.y += dt * 9;
    if (s.t > 1.4) { scena.remove(s.g); serca.splice(i, 1); }
  }
  renderer.render(scena, kamera);
});
