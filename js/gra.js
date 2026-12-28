import * as T from "../vendor/three.min.js";
import { GATUNKI } from "./gatunki.js?v=25";
import { nowyMieszkaniec } from "./mieszkaniec.js?v=25";
import { zbudujKlatke, wys, POL, GLEB, POIDLO, KOPIEC, KUWETA, WANIENKA, KOLO, DOMEK, PRZESZKODY } from "./klatka.js?v=25";
import { zbudujDrobinki } from "./drobinki.js?v=25";
import { KATALOG } from "./dodatki.js?v=25";
import { nowaOpieka } from "./opieka.js?v=25";
import { nowySklep } from "./sklep.js?v=25";
import { otoczenie } from "./otoczenie.js?v=25";
import { graj, drgnij, przyciskGlosu } from "./dzwiek.js?v=25";
import { noweEfekty, ZIARNA } from "./efekty.js?v=25";
import { pelnyEkran } from "./ekran.js?v=25";
import { nowePodpowiedzi } from "./podpowiedzi.js?v=25";
import { TROCINY } from "./dodatki/trociny.js?v=25";
import { kopczyk, kupkaPiasku } from "./dodatki/pomoc.js?v=25";

const $ = (s) => document.querySelector(s);
const canvas = $("#scena");
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
let ostrosc = Math.min(devicePixelRatio, 2);
renderer.setPixelRatio(ostrosc);
renderer.shadowMap.enabled = true;
renderer.toneMapping = T.NeutralToneMapping; // jasne miejsca łagodnie gasną zamiast się wypalać
renderer.toneMappingExposure = 1.02;
const scena = new T.Scene();
const kamera = new T.PerspectiveCamera(35, 1, 1, 2300);
// Ciepłe słońce z boku daje kształt i cienie, niebo i ziemia rozjaśniają cienie, a otoczenie odbija się w gładkich rzeczach.
scena.add(new T.HemisphereLight(0xe9f2ff, 0xffdfc4, 1.08));
const slonce = new T.DirectionalLight(0xffedd0, 2.7);
slonce.position.set(-62, 92, 58);
scena.environment = otoczenie(renderer);
scena.environmentIntensity = 0.46;
slonce.castShadow = true;
slonce.shadow.mapSize.set(2048, 2048);
slonce.shadow.radius = 5;
slonce.shadow.normalBias = 0.4;
Object.assign(slonce.shadow.camera, { left: -135, right: 135, top: 105, bottom: -105, far: 320 });
scena.add(slonce);
const klatka = zbudujKlatke(scena), { poidelko, miska, zaslony, toaleta, kratka } = klatka;
const drobinki = zbudujDrobinki(scena);
klatka.cienPrzyRzeczach();

// ── Zwierzątko ──
const opieka = nowaOpieka();
let etap = 0;
try { etap = Math.min(2, Math.max(0, +localStorage.getItem("chomik-etap") || 0)); } catch {}
etap = Math.max(etap, opieka.etap); // nigdy nie maleje
const chciany = new URLSearchParams(location.search).get("zwierze"); // podgląd szkiców: ?zwierze=myszka
const gatunek = Object.hasOwn(GATUNKI, chciany ?? "") ? chciany : "chomik";
const pupil = nowyMieszkaniec({ scena, klatka, drobinki, gatunek, etap, opieka });
const swiat = { kamera: kamera.position, blisko: false, przodem: 0, wlos: 1 }; // przodem: w zbliżeniu siedzi zwrócony w tę stronę, żeby dało się go obejrzeć dookoła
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
  pokazPiasek(dt);
}

// ── Trociny wysypane za klatkę: górki na trawie, zgarnia się je palcem ──
const MIEJSCA_GOREK = [[-40, 74], [34, 76], [-4, 80], [72, 73]];
const gorki = MIEJSCA_GOREK.map(([x, z], i) => {
  const g = kopczyk(TROCINY.naturalne[1], i);
  g.position.set(x, -5, z);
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
// ── Kupka piasku przed wanienką: zostaje po kąpieli, zmiata się ją tak samo ──
const kupka = kupkaPiasku(), omijana = [0, 0, 6.5]; // chomik ją omija, dopóki leży
kupka.visible = false;
scena.add(kupka);
function pokazPiasek(dt) {
  const jest = !!opieka.stan.piasek;
  if (jest !== kupka.visible) {
    kupka.visible = jest;
    kupka.scale.setScalar(0.01);
    if (jest) PRZESZKODY.push(omijana);
    else PRZESZKODY.splice(PRZESZKODY.indexOf(omijana), 1);
  }
  if (!jest) return;
  const d = WANIENKA.r + 8, x = WANIENKA.x - d * 0.62, z = Math.min(GLEB - 8.5, WANIENKA.z + d * 0.78); // inna wanienka, inna odległość
  [omijana[0], omijana[1]] = [x, z];
  kupka.position.set(x, wys(x, z), z);
  kupka.scale.setScalar(kupka.scale.x + (1.25 - kupka.scale.x) * Math.min(1, dt * 5));
}
function zmiecPiasek() {
  const { x, y, z } = kupka.position;
  graj("zamiatanie");
  drgnij();
  pomoce.zrobione("piasek");
  klab(x, y + 3, z);
  nagroda(opieka.zamiecPiasek(), x, y + 3, z);
  for (let i = 0; i < 22; i++) drobinki.sypnij(x + (Math.random() - 0.5) * 7, y + 1, z + (Math.random() - 0.5) * 6, { piasek: true, sila: 11 });
}
// zwraca true, gdy pod palcem była górka albo kupka piasku
function zgarnij(e) {
  celuj(e);
  const g = gorki.find((g) => g.visible && trafiony(g.position.x, -2, g.position.z, 12));
  if (!g) {
    if (!opieka.stan.piasek || !trafiony(kupka.position.x, kupka.position.y + 1.5, kupka.position.z, 8)) return false;
    zmiecPiasek();
    return true;
  }
  g.visible = false;
  graj("zamiatanie");
  drgnij();
  pomoce.zrobione("gorka");
  klab(g.position.x, 2, g.position.z);
  nagroda(opieka.zamiec(), g.position.x, 4, g.position.z);
  for (let i = 0; i < 18; i++) drobinki.sypnij(g.position.x + (Math.random() - 0.5) * 8, -1, g.position.z + (Math.random() - 0.5) * 6, { sila: 12, dno: -5 });
  return true;
}

// ── Efekty: obrazki unoszące się nad tym, co się właśnie dzieje ──
const efekty = noweEfekty(scena);
const rnd = (a, b) => a + Math.random() * (b - a);
function serduszko(i) {
  const { zw, pozycja: p } = pupil, k = zw.skala;
  const y = pupil.gruntY() + zw.wysokosc * rnd(0.55, 0.75);
  efekty.pusc(i === 1 ? "skrzydlate" : "serduszko", p.x + (i - 1.5) * 9 * k, y, p.z + 8, { s: (i === 1 ? 7 : rnd(3.5, 5)) * k, vy: rnd(3, 5) * k, po: i * 0.12, kolysz: k });
}
function iskry(x, y, z, ile = 4, s = 4, co = "iskierka") {
  for (let i = 0; i < ile; i++) efekty.pusc(co, x + rnd(-7, 7), y + rnd(-2, 5), z + rnd(-3, 5), { s: s * rnd(0.6, 1.2), vy: rnd(3, 9), ile: rnd(0.8, 1.3), po: i * 0.07, obrot: 1.5 });
}
function klab(x, y, z, s = 9) {
  for (let i = 0; i < 3; i++) efekty.pusc("piasek", x + (i - 1) * s * 0.55, y + rnd(0, 2), z + rnd(0, 4), { s: s * rnd(0.6, 1), vx: (i - 1) * 6, vy: rnd(2, 5), ile: 0.9, po: i * 0.06, kolysz: 0, rosnie: 0.5 });
}
// zdobyte serduszka: wylatują z miejsca, w którym coś zrobiono, a licznik podskakuje
function nagroda(ile, x, y, z) {
  if (!ile) return;
  graj("serce");
  drgnij(30);
  const n = Math.min(ile, 5);
  for (let i = 0; i < n; i++) efekty.pusc("serduszko", x + (i - (n - 1) / 2) * 5, y + 8, z, { s: 7, vy: 9, po: i * 0.12 });
  iskry(x, y + 10, z, 3);
  if (ile >= 5) iskry(x, y + 12, z, 4, 6, "gwiazdka");
  $("#serca").animate([{ scale: 1 }, { scale: 1.35 }, { scale: 1 }], 500);
  odswiez();
}
// losowy smakołyk z karmy wyskakuje z miski
function ziarno(vx, po = 0) {
  efekty.pusc(ZIARNA[Math.floor(Math.random() * ZIARNA.length)], miska.x + vx, 8, miska.z + 4, { s: 4.8, vx, vy: rnd(14, 19), g: 30, ile: 1.1, po, kolysz: 0, obrot: 5 });
}
// kąpiel kłębi piaskiem i kończy się pianką, przy jedzeniu wyskakują nasionka
let stanPrzed = "", nastepnyEfekt = 0, ostatniChlap = null;
function efektyZachowan(t) {
  const { zw, pozycja: p } = pupil, k = zw.skala, stan = pupil.stan;
  // kłąb leci tam, gdzie chomik właśnie chlapnął piaskiem
  const ch = pupil.chlap;
  if (stan === "kapie" && ch && ch !== ostatniChlap && t > nastepnyEfekt) {
    nastepnyEfekt = t + 0.45;
    ostatniChlap = ch;
    const dx = Math.sin(ch.kat), dz = Math.cos(ch.kat);
    efekty.pusc("piasek", p.x + dx * 11 * k, WANIENKA.podloga + rnd(8, 12), p.z + dz * 11 * k + 3, { s: rnd(6, 9) * k, vx: dx * 9, vz: dz * 9, vy: 4, ile: 0.8, kolysz: 0, rosnie: 0.5 });
  }
  if (stan === "je" && t > nastepnyEfekt) {
    nastepnyEfekt = t + 1.4;
    ziarno(rnd(-6, 6));
  }
  if (stanPrzed === "kapie" && stan !== "kapie") {
    efekty.pusc("babelki", p.x, pupil.gruntY() + zw.wysokosc * 0.8, p.z + 6, { s: 10 * k, vy: 5, ile: 1.6 });
    iskry(p.x, pupil.gruntY() + zw.wysokosc * 0.7, p.z + 6, 5, 5 * k);
  }
  stanPrzed = stan;
}
function odswiez() {
  const s = opieka.stan;
  $("#ile").textContent = s.serca;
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
    graj("wzrost");
    ustawEtap(opieka.etap);
    for (let i = 0; i < 4; i++) serduszko(i);
    const { zw, pozycja: p } = pupil;
    efekty.pusc("korona", p.x, pupil.gruntY() + zw.wysokosc * 0.9, p.z + 16, { s: 8 * zw.skala, vy: 0.4, ile: 3, kolysz: 0.4 });
    iskry(p.x, pupil.gruntY() + zw.wysokosc * 0.6, p.z + 10, 8, 4, "gwiazdka");
  }
}

// ── Dotyk ──
const promien = new T.Raycaster(), punkt = new T.Vector2();
function przybliz(tak) {
  swiat.blisko = tak;
  document.body.classList.toggle("blisko", tak); // imię widać tylko z bliska
  zoomBlisko = 1;
  if (tak) swiat.przodem = obrotKu;
  pionKu = tak ? PION_BLISKO : PION;
  pupil.zatrzymaj(tak ? 4 : 1.5);
  graj(tak ? "pisk" : "klik");
  if (tak) pomoce.zrobione("chomik");
  $("#wroc").hidden = !tak;
  $("#otworz-sklep").hidden = tak;
  odswiez();
}
const trafiony = (x, y, z, r) => promien.ray.intersectsSphere(new T.Sphere(new T.Vector3(x, y, z), r));
// przeciągnięcie obraca widok, krótkie dotknięcie to kliknięcie, dwa palce (albo kółko myszy) przybliżają
let palec = null, szczypta = null;
const palce = new Map();
const rozstaw = () => {
  const [a, b] = [...palce.values()];
  return { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
};
canvas.addEventListener("pointerdown", (e) => {
  palce.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.setPointerCapture(e.pointerId);
  if (palce.size === 2) { // drugi palec: koniec obracania i klikania
    palec = null;
    szczypta = rozstaw();
  }
  if (palec || palce.size > 1) return;
  palec = { id: e.pointerId, x: e.clientX, y: e.clientY, ciagnie: false, zamiata: !swiat.blisko && !sklep.wlaczony && zgarnij(e) };
});
canvas.addEventListener("pointermove", (e) => {
  if (!palce.has(e.pointerId)) return;
  palce.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (szczypta && palce.size >= 2) {
    const nowa = rozstaw();
    przyblizaj(nowa.d / szczypta.d, nowa.x, nowa.y);
    przesun(szczypta, nowa);
    szczypta = nowa;
    return;
  }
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
function pusc(e) {
  palce.delete(e.pointerId);
  if (palce.size < 2) szczypta = null;
}
canvas.addEventListener("pointerup", (e) => {
  pusc(e);
  if (palec?.id !== e.pointerId) return;
  const klik = !palec.ciagnie && !palec.zamiata;
  palec = null;
  if (klik) dotkniecie(e);
});
canvas.addEventListener("pointercancel", (e) => { pusc(e); if (palec?.id === e.pointerId) palec = null; });
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  przyblizaj(Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.0022), e.clientX, e.clientY);
}, { passive: false });
addEventListener("gesturestart", (e) => e.preventDefault()); // Safari nie powiększa samej strony
// miejsce w klatce pod punktem ekranu (na wysokości trocin)
const dno = new T.Plane(new T.Vector3(0, 1, 0), -5);
function wKlatce(x, y) {
  celuj({ clientX: x, clientY: y });
  return promien.ray.intersectPlane(dno, new T.Vector3());
}
// przesunięcie kadru jest możliwe tylko po przybliżeniu, żeby klatka nie uciekła z ekranu
function ogranicz() {
  const luz = Math.max(0, 1 - zoom);
  przesuniecie.x = Math.max(-POL * luz * 1.5, Math.min(POL * luz * 1.5, przesuniecie.x));
  przesuniecie.z = Math.max(-GLEB * luz * 1.5, Math.min(GLEB * luz * 1.5, przesuniecie.z));
}
// ile > 1 przybliża; w widoku klatki przybliża ku miejscu pod palcami
function przyblizaj(ile, x, y) {
  if (swiat.blisko) return void (zoomBlisko = Math.max(0.6, Math.min(2.2, zoomBlisko / ile)));
  const nowy = Math.max(0.42, Math.min(1.35, zoom / ile)), pod = wKlatce(x, y);
  if (pod && nowy < zoom) {
    const udzial = 1 - nowy / zoom;
    przesuniecie.x += (pod.x - przesuniecie.x) * udzial;
    przesuniecie.z += (pod.z - przesuniecie.z) * udzial;
  }
  zoom = nowy;
  ogranicz();
}
function przesun(skad, dokad) {
  if (swiat.blisko) return;
  const a = wKlatce(skad.x, skad.y), b = wKlatce(dokad.x, dokad.y);
  if (!a || !b) return;
  przesuniecie.x += a.x - b.x;
  przesuniecie.z += a.z - b.z;
  ogranicz();
}
function celuj(e) {
  punkt.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  promien.setFromCamera(punkt, kamera);
}
function poglaszcz() {
  const { zw, pozycja: p } = pupil;
  pupil.poglaszcz();
  graj("pisk");
  drgnij(30);
  pomoce.zrobione("glaskanie");
  for (let i = 0; i < 4; i++) serduszko(i);
  nagroda(opieka.poglaszcz(), p.x, pupil.gruntY() + zw.wysokosc, p.z);
}
// czynności przy rzeczach: po dotknięciu samej rzeczy albo jej dymka
function dolej() {
  graj("woda");
  pomoce.zrobione("woda");
  nagroda(opieka.dolej(), POIDLO.x - 8, 25, POIDLO.z);
  odswiez();
  pupil.idzPic();
}
function dosyp() {
  graj("karma");
  for (let i = 0; i < 6; i++) ziarno(rnd(-8, 8), i * 0.06); // dosypywane smakołyki
  pomoce.zrobione("karma");
  nagroda(opieka.dosyp(), miska.x, 6, miska.z);
  odswiez();
  pupil.idzJesc();
}
function kuweta() {
  if (!toaleta.brudna) {
    graj("klik");
    return pupil.idzDo("kuweta");
  }
  graj("sprzatanie");
  pomoce.zrobione("kupki");
  toaleta.posprzataj();
  klab(KUWETA.x, 6, KUWETA.z);
  nagroda(opieka.posprzataj(), KUWETA.x, 4, KUWETA.z);
  for (let i = 0; i < 24; i++) drobinki.sypnij(KUWETA.x + (Math.random() - 0.5) * 20, 3, KUWETA.z + (Math.random() - 0.5) * 16, { piasek: true, sila: 10 });
}
function zawolaj(gdzie) {
  graj("klik");
  pupil.idzDo(gdzie);
}
function dotkniecie(e) {
  if (sklep.wlaczony) return; // przy urządzaniu klatki dotknięcia nie karmią ani nie wołają
  celuj(e);
  const { zw, pozycja: p } = pupil, { blisko } = swiat;
  // gdy chomik siedzi w kopcu, kliknięcie w kopiec go zaczepia
  if (pupil.kop && trafiony(p.x, pupil.gruntY() + zw.wysokosc * 0.3, p.z, KOPIEC.r * 0.75)) {
    graj("pisk");
    if (pupil.zaczepWKopcu() === "wyskok") for (let i = 0; i < 4; i++) serduszko(i);
    return;
  }
  // hojny obszar trafienia, żeby dziecko łatwo kliknęło także maluszka
  if (trafiony(p.x, pupil.gruntY() + zw.wysokosc * 0.45, p.z, Math.max(10, zw.wysokosc * 0.6))) {
    if (!blisko) return przybliz(true);
    poglaszcz();
  } else if (blisko) return;
  else if (trafiony(POIDLO.x, poidelko.grupa.position.y + 11, POIDLO.z, 13)) dolej();
  else if (trafiony(miska.x, 4, miska.z, 12)) dosyp();
  else if (trafiony(WANIENKA.x, 8, WANIENKA.z, 16)) zawolaj("wanienka");
  else if (trafiony(KUWETA.x, 2, KUWETA.z, 12)) kuweta();
  else if (trafiony(KOPIEC.x, 3, KOPIEC.z, KOPIEC.r * 0.75)) zawolaj("kopiec");
  else if (trafiony(KOLO.x, 21, KOLO.z, 18)) zawolaj("kolowrotek");
  else if (trafiony(DOMEK.x, 13, DOMEK.z, 17)) zawolaj("domek");
}
$("#wroc").onclick = () => przybliz(false);
$("#trociny").onclick = () => {
  graj("trociny");
  nagroda(opieka.wymienTrociny(), 0, 20, 0);
  for (let i = 0; i < 140; i++) drobinki.sypnij((Math.random() - 0.5) * 170, 12 + Math.random() * 14, (Math.random() - 0.5) * 100, { sila: 10 });
};

// ── Sklepik: tryb urządzania ──
const sklep = nowySklep({
  katalog: KATALOG, dodatki: klatka.dodatki, opieka, kamera,
  odswiez: () => { przygotujZaslony(); klatka.cienPrzyRzeczach(); odswiez(); },
});
$("#otworz-sklep").onclick = () => {
  graj("klik");
  pomoce.zrobione("sklep");
  sklep.przelacz();
};
przyciskGlosu($("#glos"));
pelnyEkran();

// ── Podpowiedzi: dymki potrzeb i rączka ──
const brudno = 3; // od tylu kupek kuweta woła o sprzątanie
const pierwszaGorka = () => gorki.find((g) => g.visible);
const uChomika = (ile) => () => [pupil.pozycja.x, pupil.gruntY() + pupil.zw.wysokosc * ile, pupil.pozycja.z];
const pomoce = nowePodpowiedzi({
  kamera,
  cele: [
    { id: "karma", nazwa: "Dosyp karmy", dymek: "karma", gdy: () => opieka.stan.karma < 0.4, miejsce: () => [miska.x, 13, miska.z], zrob: dosyp },
    { id: "woda", nazwa: "Dolej wody", dymek: "woda", gdy: () => opieka.stan.woda < 0.4, miejsce: () => [POIDLO.x - 3, poidelko.grupa.position.y + 24, POIDLO.z], zrob: dolej },
    { id: "kupki", nazwa: "Posprzątaj kuwetę", dymek: "miotla", gdy: () => opieka.stan.kupki >= brudno, miejsce: () => [KUWETA.x, 14, KUWETA.z], zrob: kuweta },
    { id: "gorka", nazwa: "Zamieć trociny", dymek: "miotla", gdy: () => !!pierwszaGorka(), miejsce: () => { const { x, z } = pierwszaGorka().position; return [x, 8, z]; }, zrob: () => {
      const g = pierwszaGorka();
      if (!g) return;
      g.visible = false;
      graj("zamiatanie");
      pomoce.zrobione("gorka");
      klab(g.position.x, 2, g.position.z);
  nagroda(opieka.zamiec(), g.position.x, 4, g.position.z);
    } },
    { id: "piasek", nazwa: "Zamieć piasek", dymek: "miotla", gdy: () => !!opieka.stan.piasek && kupka.visible, miejsce: () => [kupka.position.x, kupka.position.y + 8, kupka.position.z], zrob: zmiecPiasek },
    { id: "sklep", gdy: () => opieka.stan.serca >= 15 && !Object.keys(opieka.stan.kupione).length, miejsce: () => $("#otworz-sklep") },
    { id: "chomik", gdy: () => true, miejsce: uChomika(0.5) },
    { id: "glaskanie", tryb: "blisko", gdy: () => true, miejsce: uChomika(0.4) },
  ],
});
// kółka potrzeb pokazują rączką, gdzie się to robi
for (const [guzik, cel] of [["#karma", "karma"], ["#woda", "woda"], ["#czysto", "kupki"]]) {
  $(guzik).onclick = () => {
    if (swiat.blisko) przybliz(false);
    graj("klik");
    pomoce.wskaz(cel);
  };
}

// ── Kamera i pętla ──
// Kamera krąży wokół punktu „patrz”: obrot w poziomie, pion w górę, dal to odległość.
const PION = 0.3, PION_BLISKO = 0.15;
let obrotKu = 0, pionKu = PION, dalKu = 0, obrotK = 0, pion = PION, dal = 0;
let zoom = 1, zoomBlisko = 1; // mnożniki odległości: poniżej 1 to bliżej
const przesuniecie = new T.Vector3();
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
    dalKu = ((h * 0.36 + 7.4) / pol) * zoomBlisko; // maluszek także z bliska jest mniejszy niż dorosły
  } else {
    // cała klatka ma się mieścić na każdym poziomym ekranie
    celPatrzenia.set(przesuniecie.x, 9, przesuniecie.z);
    // przy oddaleniu kamera nie wjeżdża w drzewa
    dalKu = Math.min(320, (Math.max((POL + 9) / (pol * kamera.aspect), 36 / pol) + GLEB) * zoom);
  }
}
function ustawKamere(dt) {
  ujecie();
  const k = 1 - Math.exp(-dt * 4), kObrot = 1 - Math.exp(-dt * 14); // obrót nadąża za palcem
  patrz.lerp(celPatrzenia, k);
  dal += (dalKu - dal) * k;
  obrotK += (obrotKu - obrotK) * kObrot;
  // w zbliżeniu na wanienkę patrzymy bardziej z góry, bo brzeg zasłaniałby małego chomika
  const pionTu = swiat.blisko && pupil.miejsce === "wanienka" ? Math.max(pionKu, 0.55) : pionKu;
  pion += (pionTu - pion) * (palec?.ciagnie ? kObrot : k);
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
    const blokuje = z.miejsce !== pupil.miejsce && najblizej.distanceTo(z.srodek) < z.r && najblizej.distanceTo(odcinek.end) > 1;
    const ku = blokuje ? 0.18 : 1;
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
sklep.przywroc();
odswiez();
setInterval(() => { opieka.czas(); opieka.zapisz(); odswiez(); }, 5000);
addEventListener("pagehide", () => opieka.zapisz());
// Gdy telefon nie nadąża (poniżej ok. 38 klatek na sekundę), obraz robi się stopniowo oszczędniejszy: najpierw cienie, potem ostrość.
let klatek = 0, czasKlatek = 0;
function pilnujPlynnosci(ms) {
  if (ms > 250) return; // powrót z innej karty
  czasKlatek += ms;
  if (++klatek < 90) return;
  const wolno = czasKlatek / klatek > 26;
  klatek = czasKlatek = 0;
  if (!wolno || document.hidden) return;
  if (slonce.shadow.mapSize.x > 1024) {
    slonce.shadow.mapSize.set(1024, 1024);
    slonce.shadow.map?.dispose();
    slonce.shadow.map = null;
    swiat.wlos = 0.5; // połowa warstw futerka
  } else if (ostrosc > 1) {
    ostrosc = Math.max(1, ostrosc - 0.25);
    renderer.setPixelRatio(ostrosc);
    rozmiar();
  }
}
let ostatni = 0, nastepnyKes = 0;
renderer.setAnimationLoop((ms) => {
  const dt = Math.min(0.05, (ms - ostatni) / 1000 || 0), t = ms / 1000;
  pilnujPlynnosci(ms - ostatni);
  ostatni = ms;
  zachowanie(dt, t);
  ustawKamere(dt);
  odslon(dt);
  kratka.ruch(dt, kamera.position);
  klatka.dodatki.ruch(dt, t, kamera.position, swiat.blisko);
  efektyZachowan(t);
  efekty.ruch(dt, kamera);
  renderer.render(scena, kamera);
  sklep.ruch();
  pomoce.ruch(sklep.wlaczony ? "sklep" : swiat.blisko ? "blisko" : "klatka");
  // chrupanie i łykanie słychać, gdy chomik je albo pije
  if ((pupil.chrupie || pupil.stan === "pije") && t > nastepnyKes) {
    graj(pupil.stan === "je" ? "chrup" : "lyk");
    nastepnyKes = t + (pupil.stan === "je" ? 0.24 : 0.36);
  }
});

// do testów
// krok bez rysowania i samo rysowanie: testy przewijają nimi czas
const krok = (dt, t) => { zachowanie(dt, t); ustawKamere(dt); kratka.ruch(dt, kamera.position); efektyZachowan(t); efekty.ruch(dt, kamera); };
const rysuj = () => { odslon(0.2); renderer.render(scena, kamera); sklep.ruch(); pomoce.ruch(sklep.wlaczony ? "sklep" : swiat.blisko ? "blisko" : "klatka"); };
window.CH = { krok, rysuj, renderer, opieka, odswiez, sklep, gorki, pupil, klatka, KOPIEC, toaleta, przybliz, zachowanie, ustawEtap, obroc: (o, p = pionKu) => { obrotKu = o; pionKu = p; }, get kamera() { return { obrot: obrotKu, pion: pionKu, blisko: swiat.blisko, zoom, zoomBlisko, dal }; } };
