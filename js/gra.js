import * as T from "../vendor/three.min.js";
import { GATUNKI, UMASZCZENIA, malowanie } from "./gatunki.js?v=91";
import { zbudujZwierzatko } from "./zwierzatko.js?v=91";
import { nowyMieszkaniec } from "./mieszkaniec.js?v=91";
import { zbudujKlatke, wys, POL, GLEB, POIDLO, KOPIEC, KUWETA, WANIENKA, KOLO, DOMEK, PRZESZKODY } from "./klatka.js?v=91";
import { zbudujDrobinki } from "./drobinki.js?v=91";
import { KATALOG } from "./dodatki.js?v=91";
import { nowaOpieka, NISKO, MALO, ZWIERZETA } from "./opieka.js?v=91";
import { nowySklep } from "./sklep.js?v=91";
import { wczytajSiatke } from "./zapas.js?v=91";
import { otoczenie } from "./otoczenie.js?v=91";
import { graj, drgnij, przyciskGlosu } from "./dzwiek.js?v=91";
import { noweEfekty } from "./efekty.js?v=91";
import { noweMysli } from "./mysli.js?v=91";
import { nowaSpizarnia } from "./spizarnia.js?v=91";
import { SMAKOLYKI } from "./smakolyki.js?v=91";
import { noweOkruszki } from "./okruszki.js?v=91";
import { noweZabawki } from "./zabawki.js?v=91";
import { ZABAWKI } from "./dodatki/zabawki.js?v=91";
import { adresIkony } from "./ikony.js?v=91";
import { ikona } from "./ikony.js?v=91";
import { skala } from "./skala.js?v=91";
import { ZWIERZAKI, noweWybieranie } from "./wybieranie.js?v=91";
import { nowaMagia } from "./magia.js?v=91";
import { nowaWymiana } from "./wymiana.js?v=91";
import { noweSpanie } from "./spanie.js?v=91";
import { pelnyEkran } from "./ekran.js?v=91";
import { nowePodpowiedzi } from "./podpowiedzi.js?v=91";
import { TROCINY } from "./dodatki/trociny.js?v=91";
import { kopczyk, kupkaPiasku } from "./dodatki/pomoc.js?v=91";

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
const chciany = new URLSearchParams(location.search).get("zwierze"); // ?zwierze=jez wybiera adoptowane zwierzątko, a inne (także szkice) tylko pokazuje
opieka.zamien(chciany);
const szkic = Object.hasOwn(GATUNKI, chciany ?? "") && opieka.stan.zwierze !== chciany;
let gatunek = szkic ? chciany : opieka.stan.zwierze;
const kluczEtapu = (g) => (g === "chomik" || szkic ? "chomik-etap" : `chomik-etap-${g}`);
function etapZ(g) { // każde zwierzątko rośnie osobno i nigdy nie maleje
  let e = 0;
  try { e = Math.min(2, Math.max(0, +localStorage.getItem(kluczEtapu(g)) || 0)); } catch {}
  return Math.max(e, opieka.etapu(szkic ? opieka.stan.zwierze : g));
}
let etap = etapZ(gatunek);
const plikSiatki = (e, g = gatunek) => (GATUNKI[g].etapy?.[e]?.bryla ?? GATUNKI[g].bryla)?.plik;
await wczytajSiatke(plikSiatki(etap));
const okruszki = noweOkruszki(scena, opieka, miska);
const zabawki = noweZabawki(scena, { przyPufie: () => { graj("puf"); drgnij(30); }, przyDzwonku: (cicho) => graj(cicho ? "dzyn" : "dzwonek"), przesunKopiec: klatka.przesunKopiec, wersja: (r) => wzorZabawki(r), przyKoncu: () => { doZabawki = rnd(110, 190); odswiez(); } });
let doZabawki = 60; // za tyle sekund chomik może sam dostać zabawkę
const pupil = nowyMieszkaniec({ zabawki, scena, klatka, drobinki, okruszki, gatunek, etap, opieka });
const swiat = { kamera: kamera.position, blisko: false, przodem: 0, wlos: 1 }; // przodem: w zbliżeniu siedzi zwrócony w tę stronę, żeby dało się go obejrzeć dookoła
function ustawEtap(e) {
  if (e !== etap) pupil.ustawEtap(e);
  etap = e;
  $("#nazwa").textContent = GATUNKI[gatunek].nazwy[e];
  try { localStorage.setItem(kluczEtapu(gatunek), e); } catch {}
}
ustawEtap(etap);
// ── Zamiana zwierzątka: iskierki, „puf!” i w tym samym miejscu siedzi inne ──
const magia = nowaMagia(scena), wymiana = nowaWymiana(scena, { magia, trociny: klatka.trociny });
let podgladSmrodku = new URLSearchParams(location.search).has("smrodek"); // podgląd: ?smrodek udaje stare trociny (serduszek za to nie ma)
const stareTrociny = () => !wymiana.trwa && (podgladSmrodku || opieka.trocinyGotowe());
// Nieadoptowane zwierzątko przychodzi tylko w odwiedziny (życzenie autora: widać z bliska, jak wygląda, zanim się je kupi):
// opieka zostaje przy dotychczasowym, a gość siedzi do oglądania, aż dziecko go adoptuje albo zwinie portrety.
let zamiana = null, wybieranie = null, sprzatnijZabawke = false; // zamiana: { kto, t, po: już jest nowe }
let widac = gatunek, chce = gatunek, gosc = false; // kto jest w klatce, kto ma w niej być i czy to tylko odwiedziny
let dopieroAdoptowane = null; // po adopcji wraca od razu zwykły widok (życzenie autora)
let pokazowka = 0, poPokazowce = null; // ile sekund jeszcze oglądamy z bliska wybrane zwierzątko i co potem wskaże rączka
async function zamien(kto) {
  if (spanie.faza || sklep.wlaczony || szkic) return;
  chce = kto;
  if (zamiana || kto === widac) return; // po skończonej zamianie zacznie się następna
  zamiana = { kto, t: 0, po: false, czeka: true };
  const ta = zamiana;
  await wczytajSiatke(plikSiatki(etapZ(kto), kto)); // zwykle już jest: siatki wczytują się po rozwinięciu portretów
  if (zamiana !== ta) return;
  zamiana.czeka = false;
  if (swiat.blisko) przybliz(false);
  mysli.ukryj();
  graj("czar");
  const { zw, pozycja: p } = pupil, srodek = new T.Vector3();
  zamiana.gdzie = () => srodek.set(p.x, pupil.gruntY() + pupil.zw.wysokosc * 0.42, p.z);
  magia.zacznij("znikaj", { srodek: zamiana.gdzie(), os: new T.Vector3(1, 0, 0), pol: 10 * zw.skala, wys: 11 * zw.skala, k: zw.skala, naZiemi: wys(p.x, p.z) }, () => {}, podmien, () => {});
}
// jeż zwija się w kulkę i rozwija w małym obłoczku (życzenie autora)
pupil.naPuf = pupil.puf = (kulka) => {
  const { zw, pozycja: p } = pupil, k = zw.skala, kat = zw.grupa.rotation.y, przod = kulka ? 1 : 6; // rozwinięty jest dłuższy, więc obłoczek zasłania też pyszczek
  magia.puf({ srodek: new T.Vector3(p.x + Math.sin(kat) * przod * k, p.y + 8 * k, p.z + Math.cos(kat) * przod * k), os: new T.Vector3(1, 0, 0), pol: 9 * k, wys: 9 * k, k: 0.75 * k });
  graj("puf");
  if (kulka) drgnij(30);
};
// sztuczki (js/sztuczki.js) mówią, co się właśnie dzieje, a tu dostają dźwięk i obrazki
pupil.naZdarzenie = (co) => {
  const { zw, pozycja: p } = pupil, k = zw.skala, y = pupil.gruntY() + zw.wysokosc, kat = zw.grupa.rotation.y;
  if (co === "puf1" || co === "puf2") return pupil.puf(co === "puf1");
  graj(co);
  if (co === "kuku" || co === "bec" || co === "pyk" || co === "apsik") drgnij(25);
  if (co === "kuku") iskry(p.x, y, p.z, 5, 5 * k);
  if (co === "pyk") iskry(p.x, y * 0.8, p.z + 6, 6, 5 * k, "gwiazdka");
  if (co === "apsik") efekty.pusc("piasek", p.x + Math.sin(kat) * 13 * k, y * 0.55, p.z + Math.cos(kat) * 13 * k, { s: 9 * k, vx: Math.sin(kat) * 20, vz: Math.cos(kat) * 20, vy: 1, ile: 0.7, kolysz: 0, rosnie: 0.8 });
};
function podmien() {
  if (!zamiana || zamiana.po) return;
  const { kto } = zamiana, sprawa = opieka.sprawa(kto);
  zamiana.po = true;
  zamiana.t = 0;
  sypanie = 0;
  worek.visible = false;
  for (const co in zawolany) zawolany[co] = 0;
  for (const co in cisza) delete cisza[co];
  pupil.zamien(kto, etapZ(kto), () => {
    gosc = !opieka.adoptowane(kto);
    widac = kto;
    if (!opieka.zamien(kto)) return; // gość albo powrót po odwiedzinach
    gatunek = kto;
    etap = etapZ(kto);
    pokazowka = kto === dopieroAdoptowane ? 0 : 3.2;
    dopieroAdoptowane = null;
  });
  if (!gosc) ustawEtap(etap);
  okruszki.odNowa();
  worekPrzed = 0;
  piasekWidac = opieka.stan.sypki;
  sprzatnijZabawke = zabawki.faza !== "nie ma"; // zabawka jest na miarę poprzedniego
  graj("puf");
  drgnij(30);
  odswiez();
  poPokazowce = pokazowka > 0 ? sprawa : null;
  if (gosc) return;
  for (let e = etap + 1; e < 3; e++) wczytajSiatke(plikSiatki(e));
}
function ruchZamiany(dt) {
  magia.ruch(dt);
  if (sprzatnijZabawke) {
    zabawki.znikaj();
    if (zabawki.faza === "nie ma") { sprzatnijZabawke = false; pupil.ulozKopiec(); }
  }
  if (!zamiana || zamiana.czeka) return;
  zamiana.gdzie();
  const t = (zamiana.t += dt), g = pupil.zw.grupa.scale, { smoothstep } = T.MathUtils;
  // stare maleje tuż przed „puf!”, nowe wyskakuje z obłoczka i lekko sprężynuje
  g.setScalar(pupil.zw.skala * (zamiana.po ? Math.max(0.01, smoothstep(t, 0.05, 0.35) * (1 + 0.16 * Math.sin(Math.min(1, t / 0.7) * Math.PI))) : 1 - 0.75 * smoothstep(t, 0.7, 0.95)));
  if (!zamiana.po || t < 0.75) return;
  g.setScalar(pupil.zw.skala);
  zamiana = null;
  graj("pisk");
  serduszko(1);
  if (chce !== widac) zamien(chce);
}
// Adoptowany gość zostaje: dostaje własny stan klatki, bez drugiego „puf!”.
function zostaje(kto) {
  chce = kto;
  if (!gosc || widac !== kto) { dopieroAdoptowane = kto; return void zamien(kto); } // jeszcze się wczytuje
  gosc = false;
  opieka.zamien(kto);
  gatunek = kto;
  ustawEtap(etap = etapZ(kto));
  okruszki.odNowa();
  piasekWidac = opieka.stan.sypki;
  pokazowka = 0;
  for (let i = 0; i < 4; i++) serduszko(i);
  const { zw, pozycja: p } = pupil;
  iskry(p.x, pupil.gruntY() + zw.wysokosc * 0.7, p.z + 6, 6, 4 * zw.skala, "gwiazdka");
  odswiez();
}
function koniecPokazowki() {
  pokazowka = 0;
  if (poPokazowce) pomoce.wskaz(poPokazowce); // rączka pokazuje, w czym pomóc
  poPokazowce = null;
}
let spanie = null, nastepneZiewanie = 0; // powstaje niżej, razem z resztą interfejsu
function zachowanie(dt, t) {
  spanie?.ruch(dt);
  if (pokazowka > 0 && (pokazowka -= dt) <= 0) koniecPokazowki();
  const pozuje = sklep?.kategoria === "umaszczenia" || gosc || pokazowka > 0;
  if (pozuje !== !!swiat.pozuje) {
    swiat.pozuje = pozuje;
    document.body.classList.toggle("pozuje", pozuje);
    if (pozuje) { swiat.przodem = 0; pupil.pozuj(); }
  }
  if (spanie?.faza) zabawki.znikaj();
  else if (opieka.stan.zmeczenie > 0.85 && t > nastepneZiewanie) { // widać, że robi się śpiący
    nastepneZiewanie = t + rnd(20, 30);
    pupil.ziewnij();
  }
  document.body.classList.toggle("oglada", !szkic && (gosc || pokazowka > 0 || !opieka.adoptowane(chce))); // nic nie zasłania oglądanego zwierzątka
  if (pozuje && !["siedzi", "myje", "ziewa", "laskotki", "klebek", "ogonek", "sztuczka"].includes(pupil.stan)) pupil.pozuj(); // nigdzie nie odchodzi, póki go oglądamy
  const czuc = stareTrociny() && !sklep?.wlaczony && !spanie?.faza;
  swiat.smrodek = czuc && !pozuje;
  pupil.ruch(dt, t, swiat);
  ruchZamiany(dt);
  wymiana.ruch(dt, stareTrociny(), !czuc || pozuje ? 0 : swiat.blisko ? 0.45 : 1);
  if (!szkic && !gosc && spanie?.bawiSie && !sklep?.wlaczony) {
    const kto = opieka.odliczajSprawy(dt);
    if (kto) { graj("dzyn"); wybieranie.odswiez(kto); }
  }
  pilnujPotrzeb();
  zabawki.ruch(dt, swiat.blisko, pupil.wPniu, pupil.zajety, pupil.wKopcu);
  if ((doZabawki -= dt) < 0 && !zamiana && !gosc && !sprzatnijZabawke && !spanie?.faza && !swiat.blisko && !sklep?.wlaczony && pupil.nudziSie) wyczaruj();
  drobinki.ruch(dt);
  okruszki.ruch(dt);
  pokazPiasek(dt);
  sypPiasek(dt);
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
  porzadki("wanienka");
  graj("zamiatanie");
  drgnij();
  pomoce.zrobione("piasek");
  klab(x, y + 3, z);
  nagroda(opieka.zamiecPiasek(), x, y + 3, z);
  for (let i = 0; i < 22; i++) drobinki.sypnij(x + (Math.random() - 0.5) * 7, y + 1, z + (Math.random() - 0.5) * 6, { piasek: true, sila: 11 });
}
// ── Okruszki przy misce: palec zmiata te, po których przejedzie; za posprzątane do czysta jest serduszko ──
const DO_ZAMIECENIA = 8; // od tylu okruszków miotełka woła
let miecie = 0;
function zmiecOkruszki(x, z, r) {
  const [sx, sz] = okruszki.srodek(), wszystkie = okruszki.ile, n = okruszki.zamiec(x, z, r);
  if (!n) return false;
  porzadki("miska");
  if (performance.now() > miecie) { graj("zamiatanie"); miecie = performance.now() + 260; }
  drgnij();
  if (okruszki.ile > 3 || wszystkie < 4) return true;
  okruszki.zamiec(sx, sz); // ostatnie dwa, trzy znikają same, żeby nie trzeba było celować
  pomoce.zrobione("okruszki");
  iskry(sx, 9, sz, 4);
  nagroda(opieka.zamiecOkruszki(), sx, 7, sz);
  opieka.zapisz();
  return true;
}
// zwraca true, gdy pod palcem była górka, kupka piasku albo okruszki
function zgarnij(e) {
  if (okruszki.ile && (palec?.zamiata || (!naChomiku(e) && !trafiony(miska.x, 4, miska.z, 6.5)))) {
    const m = wKlatce(e.clientX, e.clientY);
    if (m && zmiecOkruszki(m.x, m.z, 6)) return true;
  }
  celuj(e);
  const g = gorki.find((g) => g.visible && trafiony(g.position.x, -2, g.position.z, 12));
  if (!g) {
    if (!opieka.stan.piasek || !trafiony(kupka.position.x, kupka.position.y + 1.5, kupka.position.z, 10)) return false;
    zmiecPiasek();
    return true;
  }
  g.visible = false;
  porzadki();
  graj("zamiatanie");
  drgnij();
  pomoce.zrobione("gorka");
  klab(g.position.x, 2, g.position.z);
  nagroda(opieka.zamiec(), g.position.x, 4, g.position.z);
  for (let i = 0; i < 18; i++) drobinki.sypnij(g.position.x + (Math.random() - 0.5) * 8, -1, g.position.z + (Math.random() - 0.5) * 6, { sila: 12, dno: -5 });
  return true;
}

// ── Dosypywanie piasku do wanienki: woreczek przechyla się i sypie ──
const worek = new T.Group();
{
  const plotno = new T.MeshStandardMaterial({ color: 0xf1d3a0, roughness: 0.9 });
  const czesc = (geo, m, y) => { const o = new T.Mesh(geo, m); o.position.y = y; o.castShadow = true; worek.add(o); };
  czesc(new T.LatheGeometry([[0, -5], [3.6, -4.7], [4.6, -2], [4.2, 1.6], [2.2, 4], [1.6, 4.6], [2.7, 6.4], [2.2, 6.6]].map((q) => new T.Vector2(...q)), 32), plotno, 0);
  czesc(new T.TorusGeometry(1.8, 0.45, 10, 28).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0xff7f9c, roughness: 0.6 }), 4.5);
  czesc(new T.SphereGeometry(2.2, 20, 14).scale(1, 0.35, 1), new T.MeshStandardMaterial({ color: 0xf5ead6, roughness: 1 }), 6);
}
worek.visible = false;
scena.add(worek);
let sypanie = 0, piasekWidac = opieka.stan.sypki;
function sypPiasek(dt) {
  if (sypanie <= 0) piasekWidac += (opieka.stan.sypki - piasekWidac) * Math.min(1, dt * 3);
  else {
    sypanie -= dt;
    const u = 2.2 - sypanie, { smoothstep } = T.MathUtils, y = WANIENKA.podloga + WANIENKA.h + 9;
    worek.visible = sypanie > 0;
    worek.position.set(WANIENKA.x + 8, y, WANIENKA.z + 2);
    worek.rotation.z = 2.15 * (smoothstep(u, 0, 0.45) - smoothstep(u, 1.75, 2.2));
    worek.scale.setScalar(Math.max(0.01, smoothstep(u, 0, 0.2) * (1 - smoothstep(u, 1.95, 2.2))));
    if (u > 0.4 && u < 1.8) {
      piasekWidac = Math.min(opieka.stan.sypki, piasekWidac + dt * 0.8);
      const x = worek.position.x - Math.sin(worek.rotation.z) * 6.5, yy = y + Math.cos(worek.rotation.z) * 6.5;
      for (let i = 0; i < 2; i++) drobinki.sypnij(x + (Math.random() - 0.5) * 1.5, yy, worek.position.z + (Math.random() - 0.5) * 1.5, { piasek: true, kierunek: -Math.PI / 2, rozrzut: 0.4, sila: 4, duze: 1.8, dno: WANIENKA.podloga });
    }
  }
  klatka.dodatki.ustawPiasek(piasekWidac);
}
function dosypPiasek() {
  graj("trociny");
  drgnij();
  pomoce.zrobione("sypki");
  sypanie = 2.2;
  nagroda(opieka.dosypPiasek(), WANIENKA.x, 12, WANIENKA.z);
  odswiez();
  porzadki("wanienka");
}
// stuknięcie: po piasek do sypania albo wołanie chomika
function uWanienki() {
  if (sypanie <= 0 && opieka.stan.sypki < 0.95 && pupil.miejsce !== "wanienka") dosypPiasek();
  else zawolaj("wanienka");
}

// ── Efekty: obrazki unoszące się nad tym, co się właśnie dzieje ──
const efekty = noweEfekty(scena), mysli = noweMysli(scena), spizarnia = nowaSpizarnia(scena, opieka);
// Sprzątanie i dosypywanie to nie wołanie (życzenie autora): jeszcze długo po nich dotknięcia rzeczy nie przywołują chomika,
// on sam nie nabiera na nią od razu ochoty (`co`), a zabawka się nie pojawia.
const cisza = {}; // do kiedy (ms) dotknięcie danej rzeczy nie woła; `cisza.reszta` dotyczy wszystkich
function porzadki(co) {
  const teraz = performance.now();
  cisza.reszta = teraz + 1500;
  if (co) {
    cisza[co] = teraz + 8000;
    if (co === "miska") cisza.zapas = teraz + 3000; // po dosypaniu szybko można już wołać po ziarenka
    pupil.ochota[co] = 0;
  }
  doZabawki = Math.max(doZabawki, 30);
}
let mruknal = 0;
// prośba do chomika: od razu podskakuje i popiskuje, a chmurka pokazuje, dokąd zaraz pójdzie
function popros(co) {
  if (performance.now() < Math.max(cisza.reszta ?? 0, cisza[co] ?? 0)) return;
  const odp = pupil.popros(co);
  if (!odp) return mysli.ukryj();
  mysli.pokaz(odp.idzie ?? odp.zaraz ?? odp.woli); // chmurka: dokąd zaraz pójdzie
  if (odp.woli !== undefined) return graj("nie");
  if (performance.now() - mruknal < 700) return; // przy szybkim stukaniu nie popiskuje bez końca
  mruknal = performance.now();
  graj("pisk");
}
function ruchMysli(dt) {
  const { zw, pozycja: p } = pupil;
  const y = pupil.gruntY() + zw.wysokosc * (pupil.stan === "kopiec" ? 0.75 : 1);
  if (!swiat.blisko) return mysli.ruch(dt, p.x, y, p.z, 17);
  // z bliska chmurka jest obok uszka, bo nad główką dorosłego brakuje już miejsca na ekranie
  const k = zw.skala, bok = kamera.matrixWorld.elements;
  mysli.ruch(dt, p.x + bok[0] * 10 * k, y - 6 * k, p.z + bok[2] * 10 * k, 9 * k);
}
// ── Zabawka na chwilę: z przycisku z gwiazdką albo co kilka minut sama ──
function wyczaruj(rodzaj) {
  if (zamiana || gosc || sprzatnijZabawke || wymiana.trwa) return false;
  doZabawki = 25; // gdyby teraz nie było miejsca, spróbuje później
  if (!zabawki.pojaw(pupil.pozycja, pupil.zw.skala, rodzaj)) return false;
  mysli.ukryj();
  graj("czar");
  odswiez();
  pupil.zobaczZabawke();
  return true;
}
const rnd = (a, b) => a + Math.random() * (b - a);
// jedno serduszko: za każdym razem inna wielkość, przechył i tor lotu
function lecSerce(x, y, z, k, po) {
  efekty.pusc("serduszko", x + rnd(-3, 3) * k, y + rnd(-2, 3) * k, z, {
    s: rnd(2.8, 6.8) * k, po, vx: rnd(-8, 8) * k, vz: rnd(-3, 3) * k, vy: rnd(4, 12) * k, g: rnd(-1, 3) * k,
    ile: rnd(1.2, 2), kolysz: rnd(0.2, 2.6) * k, kat: rnd(-0.6, 0.6), bujaj: rnd(0.1, 0.4),
  });
}
function serduszko(i) {
  const { zw, pozycja: p } = pupil, k = zw.skala;
  lecSerce(p.x + (i - 1.5) * 8 * k, pupil.gruntY() + zw.wysokosc * rnd(0.65, 0.85), p.z + 8, k, i * 0.12 + rnd(0, 0.08));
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
  for (let i = 0; i < n + 2; i++) lecSerce(x + (i - (n + 1) / 2) * 4, y + 8, z, 1, i * 0.1);
  iskry(x, y + 10, z, 3);
  if (ile >= 5) iskry(x, y + 12, z, 4, 6, "gwiazdka");
  $("#serca").animate([{ scale: 1 }, { scale: 1.35 }, { scale: 1 }], 500);
  odswiez();
}
// dosypywany smakołyk wpada z góry do miski
function ziarno(po) {
  efekty.pusc(SMAKOLYKI[Math.floor(Math.random() * SMAKOLYKI.length)], miska.x + rnd(-4, 4), 28, miska.z + rnd(-3, 3), { s: 3, vy: -4, g: 60, ile: 0.75, po, kolysz: 0, obrot: 4 });
}
// kąpiel kłębi piaskiem i kończy się pianką
let worekPrzed = 0, wozilo = false, stanPrzed = "", nastepnyEfekt = 0, ostatniChlap = null;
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
  if (stanPrzed === "kapie" && stan !== "kapie") {
    efekty.pusc("babelki", p.x, pupil.gruntY() + zw.wysokosc * 0.8, p.z + 6, { s: 10 * k, vy: 5, ile: 1.6 });
    iskry(p.x, pupil.gruntY() + zw.wysokosc * 0.7, p.z + 6, 5, 5 * k);
  }
  // czeka, bo nie może wejść: od razu widać, co dziecko ma zrobić
  if (stan !== stanPrzed) {
    if (stan === "smutny") { graj("nie"); pomoce.wskaz("kupki"); }
    if (stan === "zaglada") { graj("nie"); pomoce.wskaz("sypki"); }
    if (stan === "cieszy") { graj("pisk"); iskry(p.x, pupil.gruntY() + zw.wysokosc, p.z, 5, 4 * k); }
    if (stan === "laskotki") for (let i = 0; i < 3; i++) serduszko(i);
  }
  // chomikowanie: ziarenko wskakuje do policzka, a w domku ląduje na kupce
  if (pupil.worek !== worekPrzed) {
    const przybylo = pupil.worek > worekPrzed;
    graj(przybylo ? "hop" : "stuk");
    worekPrzed = pupil.worek;
    if (przybylo) odswiez();
    else if (!worekPrzed) iskry(DOMEK.x + DOMEK.wejscie[0] * 17, 12, DOMEK.z + DOMEK.wejscie[1] * 17, 5);
  }
  // koło go porwało: piśnięcie, a potem gwiazdki krążą mu nad główką
  if (pupil.wozi && !wozilo) graj("pisk");
  wozilo = pupil.wozi;
  if (pupil.zawrot > 0.5 && t > nastepnyEfekt) {
    nastepnyEfekt = t + 0.32;
    const kat = pupil.zw.grupa.rotation.y, a = t * 4.6;
    efekty.pusc("gwiazdka", p.x + (Math.sin(kat) * 7 + Math.cos(a) * 7) * k, p.y + 27 * k, p.z + (Math.cos(kat) * 7 + Math.sin(a) * 7) * k, { s: 6 * k, vx: -Math.sin(a) * 12 * k, vz: Math.cos(a) * 12 * k, vy: 1, ile: 0.9, kolysz: 0, obrot: 2 });
  }
  stanPrzed = stan;
}
// Wskaźniki (życzenie autora): trzy kreseczki na pastelowym torze. Ubywa ich; na ostatniej
// robią się czerwone, puste miejsca szarzeją (widać, ile jest pełna wartość), a ikonka mruga. Na zerze zostaje czerwona kropka.
const LUK = "M30.920 3.720A32.3 32.3 0 0 1 45.600 63.050"; // układ wybrany przez autora: łuk wokół środka ikonki, trzy równe kreseczki
for (const svg of document.querySelectorAll("#potrzeby svg")) {
  svg.innerHTML = ["tor", "stan", "przerwa"].map((k) => `<path class="${k}" pathLength="100" d="${LUK}"/>`).join("");
}
function pokazWskaznik(id, v) {
  const guzik = $(`#${id}`);
  guzik.classList.toggle("malo", v <= MALO);
  let dl = v * 100;
  for (const b of [31.65, 65.82]) if (dl > b - 1.5 && dl < b + 4.5) dl = b - 1.5; // zaokrąglony koniec nie wystaje za przerwę
  guzik.querySelector(".stan").style.strokeDasharray = `${v < 0.02 ? 0.1 : dl} 200`; // na zerze zostaje kropka
}
function odswiez() {
  const s = opieka.stan;
  $("#ile").textContent = s.serca;
  miska.ustawPoziom(s.karma);
  poidelko.ustawPoziom(s.woda);
  if (toaleta.ile !== s.kupki) toaleta.ustaw(s.kupki);
  pokazGorki();
  wybieranie?.odswiez();
  pokazWskaznik("karma", s.jedzenie);
  pokazWskaznik("woda", s.picie);
  pokazWskaznik("czysto", 1 - s.kupki / 3);
  pokazWskaznik("sen", 1 - s.zmeczenie);
  $("#magia").hidden = !zabawki.wolna || swiat.blisko;
  if ($("#magia").hidden) wybor(false);
  $("#trociny").hidden = !stareTrociny() || !!zabawki.kopiec || swiat.blisko; // zjeżdżalnia opiera się o kopiec, więc najpierw ona znika
  if (!gosc && opieka.etap > etap) {
    graj("wzrost");
    ustawEtap(opieka.etap);
    for (let i = 0; i < 4; i++) serduszko(i);
    const { zw, pozycja: p } = pupil;
    efekty.pusc("korona", p.x, pupil.gruntY() + zw.wysokosc * 0.9, p.z + 16, { s: 8 * zw.skala, vy: 0.4, ile: 3, kolysz: 0.4 });
    iskry(p.x, pupil.gruntY() + zw.wysokosc * 0.6, p.z + 10, 8, 4, "gwiazdka");
  }
}

// ── Dotyk ──
let sklep = null; // powstaje niżej, a kamera pyta o niego już wcześniej
const promien = new T.Raycaster(), punkt = new T.Vector2();
function przybliz(tak) {
  if (tak && (zamiana || gosc)) return;
  wybieranie?.zwin();
  swiat.blisko = tak;
  document.body.classList.toggle("blisko", tak); // imię widać tylko z bliska
  zoomBlisko = 1;
  if (tak) swiat.przodem = obrotKu;
  pionKu = tak ? PION_BLISKO : PION;
  pupil.zatrzymaj(tak ? 4 : 1.5);
  graj(tak ? "pisk" : "klik");
  if (tak) { pomoce.zrobione("chomik"); pomoce.zrobione("dwa"); }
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
  if (gosc || pokazowka > 0) { // dotknięte zwierzątko pokazuje, co umie, a dotknięcie obok kończy oglądanie i niczego nie woła
    if (!naChomiku(e, 0)) { if (pokazowka > 0) koniecPokazowki(); return; }
    zaczepione = e;
    if (zamiana) return;
    if (pokazowka > 0) pokazowka = Math.max(pokazowka, 6);
    pomoce.zrobione("gosc");
    wybieranie.licz();
    return laskocz();
  }
  palce.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.setPointerCapture(e.pointerId);
  if (palce.size === 2) { // drugi palec: koniec obracania i klikania
    palec = null;
    szczypta = rozstaw();
  }
  if (palec || palce.size > 1) return;
  palec = { id: e.pointerId, x: e.clientX, y: e.clientY, ciagnie: false, zamiata: !swiat.blisko && !sklep.wlaczony && zgarnij(e), glaszcze: swiat.blisko && naChomiku(e) };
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
  if (sklep.wlaczony) return;
  if (palec.zamiata) return void zgarnij(e); // przeciąganie po górkach zgarnia kolejne, bez obracania widoku
  const dx = e.clientX - palec.x, dy = e.clientY - palec.y;
  if (!palec.ciagnie && Math.hypot(dx, dy) < 10) return; // drżenie małej rączki to jeszcze nie obrót
  palec.ciagnie = true;
  if (palec.glaszcze) return void glaszcz(); // palec na chomiku głaszcze, nie obraca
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
// ile > 1 przybliża; w widoku klatki przybliża ku miejscu pod palcami (kamera sama nie chodzi za chomikiem)
function przyblizaj(ile, x, y) {
  if (sklep.wlaczony || swiat.pozuje) return;
  if (swiat.blisko) return void (zoomBlisko = Math.max(0.6, Math.min(2.2, zoomBlisko / ile)));
  const nowy = Math.max(0.42, Math.min(ODDALENIE, zoom / ile)), pod = sledzi() ? null : wKlatce(x, y);
  if (pod) { // w obie strony tak samo, inaczej palce ruszane na zmianę ściągałyby kadr
    const udzial = 1 - nowy / zoom;
    przesuniecie.x += (pod.x - przesuniecie.x) * udzial;
    przesuniecie.z += (pod.z - przesuniecie.z) * udzial;
  }
  zoom = nowy;
  ogranicz();
}
function przesun(skad, dokad) {
  if (swiat.blisko || sklep.wlaczony || sledzi()) return;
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
// hojny obszar trafienia, żeby dziecko łatwo kliknęło także maluszka
function naChomiku(e, minR = 10) {
  celuj(e);
  const { zw, pozycja: p } = pupil;
  return trafiony(p.x, pupil.gruntY() + zw.wysokosc * 0.45, p.z, Math.max(minR, zw.wysokosc * 0.6));
}
let nastepneSerce = 0, zaczepione = null; // dotknięcie, które trafiło w oglądane zwierzątko
function glaszcz() {
  pupil.glaszczPalcem();
  const teraz = performance.now();
  if (teraz < nastepneSerce) return;
  nastepneSerce = teraz + 700;
  const { zw, pozycja: p } = pupil;
  graj("pisk");
  drgnij(20);
  pomoce.zrobione("glaskanie");
  serduszko(1 + Math.floor(Math.random() * 2));
  nagroda(opieka.poglaszcz(), p.x, pupil.gruntY() + zw.wysokosc, p.z);
}
// Dotknięte zwierzątko od razu coś pokazuje: za każdym razem co innego, a co trzeci raz to, co robiło dotąd (łaskotki, ogonek, kulka jeża).
function laskocz() {
  const swoje = swiat.pozuje || pupil.stan === "klebek" || Math.random() < 0.35;
  const co = (swoje && pupil.laskotki()) || (swiat.pozuje ? null : pupil.zaczepiony());
  graj("pisk");
  drgnij(30);
  if (swiat.blisko) pomoce.zrobione("glaskanie");
  else if (!gosc) pomoce.zrobione("chomik");
  if (co === "klebek") return; // jeż się wystraszył: serduszka dopiero za głaskanie
  serduszko(1);
  serduszko(2);
}
// czynności przy rzeczach: po dotknięciu samej rzeczy albo jej dymka
function dolej() {
  graj("woda");
  pomoce.zrobione("woda");
  nagroda(opieka.dolej(), POIDLO.x - 8, 25, POIDLO.z);
  odswiez();
  porzadki("poidelko");
}
function dosyp() {
  graj("karma");
  for (let i = 0; i < 9; i++) ziarno(i * 0.07);
  pomoce.zrobione("karma");
  nagroda(opieka.dosyp(), miska.x, 6, miska.z);
  odswiez();
  porzadki("miska"); // dosypanie nigdy nie woła: zje, kiedy sam zechce
}
// Głodny albo spragniony chomik, zawołany przez dziecko, zaspokaja potrzebę, gdy zacznie jeść albo pić.
// Sam z siebie też podchodzi, ale wtedy tylko ubywa z miski i buteleczki.
const zawolany = {}; // do kiedy (ms) czekamy, aż zacznie
const czekamy = (co) => performance.now() < (zawolany[co] ?? 0);
function doPotrzeby(co) {
  if (performance.now() < (cisza.zapas ?? 0) && co === "miska") return; // podwójne stuknięcie zaraz po dosypaniu nie woła
  delete cisza[co];
  zawolany[co] = performance.now() + 60e3;
  zawolaj(co);
}
function pilnujPotrzeb() {
  for (const [co, stan, zaspokoj] of [["miska", "je", opieka.najedz], ["poidelko", "pije", opieka.napij]]) {
    if (!czekamy(co) || pupil.stan !== stan) continue;
    zawolany[co] = 0;
    zaspokoj();
    graj("pisk");
    serduszko(1);
    serduszko(2);
    odswiez();
  }
}
// Dotknięcie miski: dosypuje, gdy karmy brakuje. Głodny chomik przychodzi jeść, najedzony pcha ziarenka w policzki i niesie do domku.
function uMiski() {
  if (opieka.stan.karma < NISKO) dosyp();
  else if (opieka.glodny()) doPotrzeby("miska");
  else zawolaj("zapas");
}
function uPoidelka() {
  if (opieka.stan.woda >= NISKO && opieka.spragniony()) doPotrzeby("poidelko");
  else dolej();
}
function kuweta() {
  if (!toaleta.brudna) {
    graj("klik");
    return popros("kuweta");
  }
  graj("sprzatanie");
  porzadki("kuweta");
  pomoce.zrobione("kupki");
  toaleta.posprzataj();
  klab(KUWETA.x, 6, KUWETA.z);
  nagroda(opieka.posprzataj(), KUWETA.x, 4, KUWETA.z);
  for (let i = 0; i < 24; i++) drobinki.sypnij(KUWETA.x + (Math.random() - 0.5) * 20, 3, KUWETA.z + (Math.random() - 0.5) * 16, { piasek: true, sila: 10 });
}
function zawolaj(gdzie) {
  graj("klik");
  popros(gdzie);
}
const DWA = 420; // tyle ms na drugie stuknięcie
let stukniecie = null;
function drugie(e) {
  const s = stukniecie;
  if (!s || e.timeStamp - s.t > DWA || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 60 * skala()) return false;
  stukniecie = null;
  return true;
}
function dotkniecie(e) {
  if (sklep.wlaczony) return; // przy urządzaniu klatki dotknięcia nie karmią ani nie wołają
  celuj(e);
  const { zw, pozycja: p } = pupil, { blisko } = swiat;
  // gdy chomik siedzi w kopcu, kliknięcie w kopiec go zaczepia
  if (pupil.kop && trafiony(p.x, pupil.gruntY() + zw.wysokosc * 0.3, p.z, KOPIEC.r * 0.75)) {
    graj("pisk");
    const co = pupil.zaczepWKopcu();
    if (co && co !== "glowka") for (let i = 0; i < 4; i++) serduszko(i);
    return;
  }
  if (naChomiku(e)) {
    // jedno dotknięcie to sztuczka, dwa szybkie przybliżają (pomysł autora)
    if (!blisko && drugie(e)) return przybliz(true);
    if (!blisko) stukniecie = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    laskocz();
  } else if (!blisko && drugie(e)) przybliz(true); // zwierzątko zdążyło odskoczyć spod palca
  else if (blisko) return;
  else if (trafiony(POIDLO.x, poidelko.grupa.position.y + 11, POIDLO.z, 13)) uPoidelka();
  else if (trafiony(miska.x, 4, miska.z, 12)) uMiski();
  else if (trafiony(WANIENKA.x, 8, WANIENKA.z, 16)) uWanienki();
  else if (trafiony(KUWETA.x, 2, KUWETA.z, 12)) kuweta();
  else if (trafiony(KOPIEC.x, 3, KOPIEC.z, KOPIEC.r * 0.75)) zawolaj("kopiec");
  else if (trafiony(KOLO.x, 21, KOLO.z, 18)) zawolaj("kolowrotek");
  else if (trafiony(DOMEK.x, 13, DOMEK.z, 17)) zawolaj("domek");
}
// wzory zabawek kupione w sklepiku
function pierwszyWzor(n) { return Object.keys(ZABAWKI[n].wersje)[0]; }
function wzorZabawki(n) { const w = opieka.wybrane(`z-${n}`, pierwszyWzor(n)); return Object.hasOwn(ZABAWKI[n].wersje, w) ? w : pierwszyWzor(n); }
const KATALOG_ZABAWEK = Object.fromEntries(Object.entries(ZABAWKI).map(([n, Z]) => [`z-${n}`, {
  nazwa: Z.nazwa, zabawka: n,
  warianty: Object.fromEntries(Object.entries(Z.wersje).map(([k, nazwa]) => [k, { nazwa }])),
}]));
// gwiazdka rozwija obrazki zabawek; dotknięta zabawka się pojawia
let zwin = 0;
function wybor(tak) {
  clearTimeout(zwin);
  // obrazki pokazują wzory wybrane w sklepiku
  if (tak) Object.keys(ZABAWKI).forEach((n, i) => { $("#zabawki").children[i].firstElementChild.src = adresIkony(wzorZabawki(n) === pierwszyWzor(n) ? `zabawka-${n}` : `zabawka-${n}-${wzorZabawki(n)}`); });
  $("#zabawki").hidden = !tak;
  $("#magia").classList.toggle("otwarta", tak);
  if (tak) zwin = setTimeout(() => wybor(false), 9000);
}
for (const [klucz, { nazwa }] of Object.entries(ZABAWKI)) {
  const b = document.createElement("button");
  b.setAttribute("aria-label", nazwa);
  b.append(ikona(`zabawka-${klucz}`));
  b.onclick = () => {
    wybor(false);
    if (!wyczaruj(klucz)) graj("nie");
  };
  $("#zabawki").append(b);
}
$("#magia").onclick = () => {
  pomoce.zrobione("magia");
  graj("klik");
  wybieranie.zwin();
  wybor($("#zabawki").hidden);
};
canvas.addEventListener("pointerdown", (e) => { if (e === zaczepione) return; wybor(false); wybieranie.zwin(); });
function opcje(tak) {
  $("#kamera-opcje").hidden = !tak;
  $("#opcje").setAttribute("aria-expanded", tak);
  for (const b of document.querySelectorAll("#kamera-opcje button")) b.setAttribute("aria-pressed", (b.dataset.kamera === "sledzenie") === sledzenie);
}
$("#opcje").onclick = () => {
  graj("klik");
  wybor(false);
  wybieranie.zwin();
  opcje($("#kamera-opcje").hidden);
};
for (const b of document.querySelectorAll("#kamera-opcje button")) b.onclick = () => {
  sledzenie = b.dataset.kamera === "sledzenie";
  try { localStorage.setItem("chomik-kamera", b.dataset.kamera); } catch {}
  zoom = 1;
  przesuniecie.set(0, 0, 0);
  calaKlatka = 0;
  graj("klik");
  opcje(false);
};
addEventListener("pointerdown", (e) => { if (!e.target.closest("#opcje,#kamera-opcje")) opcje(false); }, { capture: true });
$("#wroc").onclick = () => przybliz(false);
$("#trociny").onclick = () => {
  if (!stareTrociny() || zabawki.kopiec) return;
  const serc = opieka.wymienTrociny(); // zapisane od razu, a serduszka wylatują na koniec czarów
  podgladSmrodku = false;
  pomoce.zrobione("trociny");
  porzadki();
  graj("czar");
  drgnij();
  zoom = 1; // cała klatka, żeby było widać czary
  if (pupil.nudziSie) pupil.pozuj(); // siada i patrzy
  wymiana.zacznij({
    // kopiec chomika jest z trocin, więc znika ze starymi i usypuje się ze świeżych (życzenie autora); gniazdko i liście zostają
    czekaj: () => KOPIEC.rodzaj === "trociny" && pupil.zejdzZKopca(),
    kopiec(k) { if (KOPIEC.rodzaj === "trociny") { KOPIEC.znika = k < 1; pupil.ulozKopiec(k); } else KOPIEC.znika = false; },
    puf() { graj("puf"); graj("trociny"); drgnij(30); okruszki.zamiec(0, 0); },
    dzyn() {
      graj("swiezo");
      nagroda(serc, 0, 20, 0);
      if (!spanie?.faza && !gosc && !zamiana) pupil.swiezeTrociny(); // wyjątek od „porządki nie wołają”: autor chciał nura w świeże trociny
    },
  });
  odswiez();
};

// ── Sklepik: tryb urządzania ──
// Umaszczenia (tylko dla chomika z jednej bryły) kupuje się jak dodatki do klatki; obrazek to portret chomika w tych barwach.
// Wycofane ze sklepiku na życzenie autora („na razie”). Żeby przywrócić, wystarczy `true`; kod i barwy zostały.
const UMASZCZENIA_W_SKLEPIKU = false;
const masci = UMASZCZENIA_W_SKLEPIKU && GATUNKI[gatunek].bryla && {
  nazwa: "Umaszczenie",
  warianty: Object.fromEntries(Object.entries(UMASZCZENIA).map(([klucz, { nazwa }]) => [klucz, { nazwa, widok: () => portret(klucz) }])),
};
function portret(klucz) {
  const s = new T.Scene(), kam = new T.PerspectiveCamera(17, 152 / 120, 1, 2000), d = new T.DirectionalLight(0xffedd0, 2.2);
  const z = zbudujZwierzatko(GATUNKI[gatunek], etap, malowanie(klucz, etap));
  for (let i = 0; i < 40; i++) z.poza({ t: 1, siad: 1 }, 0.03);
  z.grupa.rotation.y = -0.45;
  d.position.set(-35, 90, 70);
  s.add(z.grupa, d, new T.HemisphereLight(0xffffff, 0xffe4d0, 1.6));
  const h = z.wysokosc;
  kam.position.set(0, h * 0.86, h * 3.75);
  kam.lookAt(0, h * 0.56, 0);
  return { s, kam, po: z.usun };
}
function ustawUmaszczenie(klucz) {
  if (Object.hasOwn(UMASZCZENIA, klucz)) pupil.umaszcz(klucz);
}
sklep = nowySklep({
  katalog: { ...KATALOG, ...(masci && { umaszczenia: masci }), ...KATALOG_ZABAWEK },
  dodatki: { ustawDodatek: (kat, k) => (kat === "umaszczenia" ? ustawUmaszczenie(k) : klatka.dodatki.ustawDodatek(kat, k)) },
  opieka, kamera,
  wystawa: (rodzaj, wzor) => zabawki.pokaz(rodzaj, wzor, pupil.pozycja, pupil.zw.skala),
  odswiez: () => { przygotujZaslony(); klatka.cienPrzyRzeczach(); odswiez(); },
});
$("#otworz-sklep").onclick = () => {
  graj("klik");
  if (zamiana || gosc) return;
  if (pokazowka > 0) koniecPokazowki();
  pomoce.zrobione("sklep");
  wybieranie.zwin();
  wybor(false);
  sklep.przelacz();
  if (sklep.wlaczony) { // urządza się zawsze przy zwykłym widoku całej klatki
    obrotKu = Math.round(obrotK / (Math.PI * 2)) * Math.PI * 2; // najkrótszą drogą do widoku od przodu
    pionKu = PION;
    zoom = 1;
  }
};
// ── Zmęczenie i sen ──
spanie = noweSpanie({
  opieka, graj,
  naSen() { // za ciemnym ekranem: wszystko się zamyka, a chomik kładzie się w domku
    wybieranie.zwin();
    if (zamiana?.czeka) zamiana = null;
    podmien(); // zaczęta zamiana kończy się od razu
    if (gosc) { zamiana = { kto: opieka.stan.zwierze, t: 0, po: false }; podmien(); } // gość wraca do siebie, śpi domownik
    zamiana = null;
    chce = widac;
    pokazowka = 0;
    if (swiat.blisko) przybliz(false);
    if (sklep.wlaczony) sklep.przelacz();
    wybor(false);
    mysli.ukryj();
    pupil.zasnij();
  },
  naPobudke() {
    graj("pisk");
    pupil.wstan();
    obrotKu = Math.round(obrotK / (Math.PI * 2)) * Math.PI * 2;
    pionKu = PION;
    zoom = 1;
    przesuniecie.set(0, 0, 0);
    odswiez();
  },
});
$("#sen").onclick = () => { graj("klik"); pupil.ziewnij(); };
przyciskGlosu($("#glos"));
pelnyEkran($("#pelny"));

// ── Podpowiedzi: dymki potrzeb i rączka ──
const brudno = 2; // od tylu kupek kuweta woła o sprzątanie
const pierwszaGorka = () => gorki.find((g) => g.visible);
const uChomika = (ile) => () => [pupil.pozycja.x, pupil.gruntY() + pupil.zw.wysokosc * ile, pupil.pozycja.z];
wybieranie = noweWybieranie({
  opieka, graj, zamien, etapZ,
  przygotuj: () => ZWIERZETA.forEach((g) => wczytajSiatke(plikSiatki(etapZ(g), g))),
  adoptuj(kto) {
    if (!opieka.adoptuj(kto)) return;
    graj("zakup");
    drgnij(30);
    zostaje(kto);
    odswiez();
  },
  naZwin: () => { if (!opieka.adoptowane(chce)) { chce = opieka.stan.zwierze; zamien(chce); } }, // bez adopcji gość wraca do siebie
  naRozwin: () => { pomoce.zrobione("zwierzeta"); wybor(false); },
});
if (szkic) $("#zwierzeta").remove();
// pozostałe zwierzątka wczytują się po cichu chwilę po starcie, żeby wybranie czy adopcja nie czekały na sieć
else setTimeout(async () => { for (const g of ZWIERZETA) await wczytajSiatke(plikSiatki(etapZ(g), g)); }, 2500);
const pomoce = nowePodpowiedzi({
  kamera,
  cele: [
    { id: "karma", nazwa: "Nakarm zwierzątko", dymek: "karma", gdy: () => opieka.stan.karma < NISKO || (opieka.glodny() && !czekamy("miska")), miejsce: () => [miska.x, 13, miska.z], zrob: uMiski },
    { id: "woda", nazwa: "Napój zwierzątko", dymek: "woda", gdy: () => opieka.stan.woda < NISKO || (opieka.spragniony() && !czekamy("poidelko")), miejsce: () => [POIDLO.x - 3, poidelko.grupa.position.y + 24, POIDLO.z], zrob: uPoidelka },
    { id: "kupki", nazwa: "Posprzątaj kuwetę", dymek: "miotla", gdy: () => opieka.stan.kupki >= brudno, miejsce: () => [KUWETA.x, 14, KUWETA.z], zrob: kuweta },
    { id: "sypki", nazwa: "Dosyp piasku", dymek: "wanienka", gdy: () => opieka.maloPiasku() && sypanie <= 0, miejsce: () => [WANIENKA.x, WANIENKA.podloga + WANIENKA.h + 8, WANIENKA.z], zrob: dosypPiasek },
    { id: "gorka", nazwa: "Zamieć trociny", dymek: "miotla", gdy: () => !!pierwszaGorka(), miejsce: () => { const { x, z } = pierwszaGorka().position; return [x, 8, z]; }, zrob: () => {
      const g = pierwszaGorka();
      if (!g) return;
      g.visible = false;
      porzadki();
      graj("zamiatanie");
      pomoce.zrobione("gorka");
      klab(g.position.x, 2, g.position.z);
  nagroda(opieka.zamiec(), g.position.x, 4, g.position.z);
    } },
    { id: "piasek", nazwa: "Zamieć piasek", dymek: "miotla", gdy: () => !!opieka.stan.piasek && kupka.visible, miejsce: () => [kupka.position.x, kupka.position.y + 8, kupka.position.z], zrob: zmiecPiasek },
    { id: "okruszki", nazwa: "Zamieć okruszki", dymek: "miotla", gdy: () => okruszki.ile >= DO_ZAMIECENIA && opieka.okruszkiZaSerce() && pupil.stan !== "je", miejsce: () => { const [x, z] = okruszki.srodek(); return [x, 13, z]; }, zrob: () => zmiecOkruszki(...okruszki.srodek()) },
    { id: "trociny", gdy: stareTrociny, miejsce: () => $("#trociny") },
    { id: "zwierzeta", gdy: () => !szkic && (opieka.czekaja().length > 0 || opieka.staceNaAdopcje()), miejsce: () => $("#zwierzak") },
    { id: "sklep", gdy: () => opieka.stan.serca >= 15 && !Object.keys(opieka.stan.kupione).length, miejsce: () => $("#otworz-sklep") },
    { id: "magia", gdy: () => zabawki.wolna && opieka.stan.serca >= 2, miejsce: () => $("#magia") },
    { id: "chomik", gdy: () => true, miejsce: uChomika(0.5) },
    { id: "dwa", dwa: true, gdy: () => pupil.stan !== "sztuczka" && !pupil.miejsce, miejsce: uChomika(0.5) }, // rączka stuka dwa razy: tak się przybliża
    { id: "gosc", tryb: "ogladanie", gdy: () => gosc && !zamiana, miejsce: uChomika(0.4) },
    { id: "glaskanie", tryb: "blisko", gdy: () => true, miejsce: uChomika(0.4) },
  ],
});
// Kółka potrzeb: głodny albo spragniony chomik przychodzi od razu, o ile jest do czego. Inaczej rączka pokazuje, gdzie się to robi.
for (const [guzik, cel] of [["#karma", "karma"], ["#woda", "woda"], ["#czysto", "kupki"]]) {
  $(guzik).onclick = () => {
    if (swiat.blisko) przybliz(false);
    zoom = 1; // cała klatka, żeby było widać, co pokazuje rączka
    calaKlatka = performance.now() + 5000;
    graj("klik");
    if (cel === "karma" && opieka.glodny() && opieka.stan.karma >= NISKO) doPotrzeby("miska");
    else if (cel === "woda" && opieka.spragniony() && opieka.stan.woda >= NISKO) doPotrzeby("poidelko");
    else pomoce.wskaz(cel);
  };
}

// ── Kamera i pętla ──
// Kamera krąży wokół punktu „patrz”: obrot w poziomie, pion w górę, dal to odległość.
const PION = 0.3, PION_BLISKO = 0.15;
// w sklepiku: tło oglądamy płasko, a podłogę i naczynia z piaskiem z lotu ptaka
const PIONY_SKLEPU = { tla: 0.13, trociny: 0.95, kuwety: 0.85, wanienki: 0.85 };
let zBoku = 0, obrotKu = 0, pionKu = PION, dalKu = 0, obrotK = 0, pion = PION, dal = 0;
let zoom = 1, zoomBlisko = 1; // mnożniki odległości: poniżej 1 to bliżej
const ODDALENIE = 1.12; // najdalej, jak da się odjechać (1 = cała klatka w kadrze)
const patrz = new T.Vector3(), celPatrzenia = new T.Vector3(), przesuniecie = new T.Vector3();
let uniesienie = 0, wBok = 0;
// Opcje gry, kamera (życzenie autora): swobodna stoi tam, gdzie się ją ustawi (domyślnie cała klatka), albo idzie za zwierzątkiem.
let sledzenie = false, calaKlatka = 0; // do kiedy (ms) przy śledzeniu widać całą klatkę, bo rączka coś w niej pokazuje
try { sledzenie = localStorage.getItem("chomik-kamera") === "sledzenie"; } catch {}
const SLEDZ_BLIZEJ = 0.62; // ułamek odległości, z której widać całą klatkę
const sledzi = () => sledzenie && !swiat.blisko && !sklep?.wlaczony && !wymiana.trwa && performance.now() > calaKlatka;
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
    const p = pupil.wozi ? { ...KOLO, y: KOLO.bieg.y + KOLO.promien * 0.35 } : pupil.pozycja, h = pupil.zw.wysokosc; // gdy wozi go koło, patrzymy na koło
    celPatrzenia.set(p.x, (pupil.wozi ? p.y : pupil.gruntY()) + h * 0.5, p.z);
    dalKu = ((h * 0.36 + 7.4) / pol) * zoomBlisko * (pupil.wozi ? 1.5 : 1); // maluszek także z bliska jest mniejszy niż dorosły
  } else {
    // cała klatka ma się mieścić na każdym poziomym ekranie. Kamera stoi w miejscu, żeby dało się spokojnie sprzątać.
    // Przy urządzaniu widok dopasowuje się do tego, co się wybiera: tło z daleka i płasko.
    const tlo = sklep?.kategoria === "tla";
    if (gosc || pokazowka > 0) { // wybrane zwierzątko z bliska
      const p = pupil.pozycja, h = pupil.zw.wysokosc;
      celPatrzenia.set(p.x, pupil.gruntY() + h * 0.5, p.z);
      dalKu = (h * 0.62 + 5) / pol;
      return;
    }
    if (swiat.pozuje) { // wybór umaszczenia: chomik z bliska, ale z miejscem dookoła
      const p = pupil.pozycja, h = pupil.zw.wysokosc;
      celPatrzenia.set(p.x, pupil.gruntY() + h * 0.45, p.z);
      dalKu = (h * 0.75 + 11) / pol;
      return;
    }
    const zab = sklep?.wlaczony && zabawki.naWystawie; // przy zabawkach kamera podjeżdża do tej, którą się wybiera
    if (zab) celPatrzenia.set(zab.x, zab.y + zab.Z.srodek * zab.k * 0.8, zab.z);
    else if (sklep?.wlaczony) celPatrzenia.set(0, tlo ? 24 : 9, 0);
    else celPatrzenia.set(przesuniecie.x, 9, przesuniecie.z);
    // przy oddaleniu kamera nie wjeżdża w drzewa
    dalKu = Math.min(320, (Math.max((POL + 9) / (pol * kamera.aspect), 36 / pol) + GLEB) * (sklep?.wlaczony ? (tlo ? 1.5 : PIONY_SKLEPU[sklep.kategoria] ? 1.25 : sklep.wysokoscPaska ? 1.08 : 1) : zoom));
    if (zab) dalKu = (Math.max((zab.Z.pol * 1.15) / kamera.aspect, zab.Z.srodek * 1.9) * zab.k) / pol + 45;
    else if (sledzi()) { // środek kadru nie dochodzi do samych ścianek, żeby nie patrzeć głównie poza klatkę
      const p = pupil.wozi ? KOLO : pupil.pozycja, h = pupil.zw.wysokosc;
      celPatrzenia.set(Math.max(30 - POL, Math.min(POL - 30, p.x)), (pupil.wozi ? KOLO.bieg.y : pupil.gruntY()) + h * 0.4, Math.max(20 - GLEB, Math.min(GLEB - 20, p.z)));
      dalKu *= SLEDZ_BLIZEJ;
    }
  }
}
const uJedzenia = () => pupil.stan === "je" || pupil.stan === "chomikuje";
function ustawKamere(dt) {
  if (spanie?.widok) return uSpiacego();
  ujecie();
  const k = 1 - Math.exp(-dt * 4), kObrot = 1 - Math.exp(-dt * 14); // obrót nadąża za palcem
  patrz.lerp(celPatrzenia, k);
  dal += (dalKu - dal) * k;
  zBoku += ((swiat.blisko && uJedzenia() ? 0.7 : 0) - zBoku) * (1 - Math.exp(-dt * 2.5)); // przy misce kamera zagląda z boku
  obrotK += (obrotKu + zBoku - obrotK) * kObrot;
  // w zbliżeniu na wanienkę patrzymy bardziej z góry, bo brzeg zasłaniałby małego chomika
  const pionTu = swiat.blisko && pupil.miejsce === "wanienka" ? Math.max(pionKu, 0.55) : swiat.blisko && uJedzenia() ? Math.max(pionKu, 0.24) // miska nie może zasłaniać maluszka
    : PIONY_SKLEPU[sklep?.kategoria] ?? pionKu;
  pion += (pionTu - pion) * (palec?.ciagnie ? kObrot : k);
  // pasek sklepiku zajmuje dół ekranu: obraz podjeżdża do góry, żeby cała klatka była nad nim
  uniesienie += ((sklep?.wysokoscPaska ?? 0) * (PIONY_SKLEPU[sklep?.kategoria] > 0.5 ? 0.54 : 0.45) - uniesienie) * Math.min(1, dt * 8);
  // portrety zajmują lewą stronę: gość stoi pośrodku wolnego miejsca obok nich
  wBok += ((gosc ? wybieranie.prawyBrzeg() / 2 : 0) - wBok) * Math.min(1, dt * 5);
  if (uniesienie > 0.5 || wBok > 0.5) kamera.setViewOffset(innerWidth, innerHeight, -wBok, uniesienie, innerWidth, innerHeight);
  else if (kamera.view?.enabled) kamera.clearViewOffset();
  kamera.position.set(Math.sin(obrotK) * Math.cos(pion), Math.sin(pion), Math.cos(obrotK) * Math.cos(pion)).multiplyScalar(dal).add(patrz);
  // nie wjeżdżamy kamerą pod trociny ani w kopiec
  const { x, y, z } = kamera.position;
  if (Math.abs(x) < POL && Math.abs(z) < GLEB) kamera.position.y = Math.max(y, wys(x, z) + 2.5);
  kamera.lookAt(patrz);
}
// podczas snu: pyszczek śpiącego w wejściu domku, z przodu
function uSpiacego() {
  const { zw, pozycja: p } = pupil, h = zw.wysokosc, pol = Math.tan((kamera.fov * Math.PI) / 360);
  patrz.set(p.x, pupil.gruntY() + h * 0.2, p.z); // pyszczek trochę nad środkiem, pod nim są napisy
  dal = (h * 0.55 + 9) / pol;
  obrotK = DOMEK.obrot + 0.12;
  pion = 0.12;
  uniesienie = wBok = 0;
  if (kamera.view?.enabled) kamera.clearViewOffset();
  kamera.position.set(Math.sin(obrotK) * Math.cos(pion), Math.sin(pion), Math.cos(obrotK) * Math.cos(pion)).multiplyScalar(dal).add(patrz);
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
ustawUmaszczenie(new URLSearchParams(location.search).get("umaszczenia")); // podgląd: ?umaszczenia=latek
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
const wPionie = matchMedia("(orientation:portrait)"); // widać wtedy scenkę „obróć telefon”, więc gra pod spodem odpoczywa
let ostatni = 0, nastepnyKes = 0;
renderer.setAnimationLoop((ms) => {
  const dt = Math.min(0.05, (ms - ostatni) / 1000 || 0), t = ms / 1000;
  if (wPionie.matches) return void (ostatni = ms);
  pilnujPlynnosci(ms - ostatni);
  ostatni = ms;
  zachowanie(dt, t);
  ustawKamere(dt);
  odslon(dt);
  kratka.ruch(dt, kamera.position);
  klatka.dodatki.ruch(dt, t, kamera.position, swiat.blisko);
  efektyZachowan(t);
  spizarnia.ruch(dt);
  efekty.ruch(dt, kamera);
  ruchMysli(dt);
  renderer.render(scena, kamera);
  sklep.ruch();
  pomoce.ruch(sklep.wlaczony ? "sklep" : gosc || pokazowka > 0 ? "ogladanie" : swiat.blisko ? "blisko" : "klatka", sledzi());
  // chrupanie i łykanie słychać, gdy chomik je albo pije
  if ((pupil.chrupie || pupil.stan === "pije") && t > nastepnyKes) {
    graj(pupil.stan === "pije" ? "lyk" : "chrup");
    nastepnyKes = t + (pupil.stan === "pije" ? 0.36 : 0.24);
  }
});

// do testów
// krok bez rysowania i samo rysowanie: testy przewijają nimi czas
const krok = (dt, t) => { zachowanie(dt, t); ustawKamere(dt); kratka.ruch(dt, kamera.position); efektyZachowan(t); spizarnia.ruch(dt); efekty.ruch(dt, kamera); ruchMysli(dt); };
const rysuj = () => { odslon(0.2); renderer.render(scena, kamera); sklep.ruch(); pomoce.ruch(sklep.wlaczony ? "sklep" : gosc || pokazowka > 0 ? "ogladanie" : swiat.blisko ? "blisko" : "klatka", sledzi()); };
for (let e = etap + 1; e < 3; e++) wczytajSiatke(plikSiatki(e)); // następne etapy w tle, żeby wzrost nie zacinał gry
window.CH = { wymiana, zamien, wybieranie, get zamiana() { return zamiana; }, get widok() { return { widac, chce, gosc, pokazowka }; }, spanie, zabawki, wyczaruj, okruszki, popros, mysli, kam: kamera, krok, rysuj, renderer, opieka, odswiez, sklep, gorki, pupil, klatka, KOPIEC, toaleta, przybliz, zachowanie, ustawEtap, obroc: (o, p = pionKu) => { obrotKu = o; pionKu = p; }, get kamera() { return { obrot: obrotKu, pion: pionKu, blisko: swiat.blisko, zoom, zoomBlisko, dal }; } };
