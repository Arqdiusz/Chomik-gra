// Piłeczka z sianka z dzwonkiem: leży w klatce na stałe i nikomu nie zagradza drogi. Toczy się, odbija od rzeczy i ścianek,
// zsuwa z kopca, gdy na nią najedzie, i ustępuje chomikowi. Model: js/dodatki/zabawki.js, zabawa: `gonPilke()` w js/mieszkaniec.js.
import * as T from "../vendor/three.min.js";
import { PILKA, pilka } from "./dodatki/zabawki.js?v=60";
import { wys, POL, GLEB, PRZESZKODY, KOPIEC } from "./klatka.js?v=60";

const los = (a, b) => a + Math.random() * (b - a);
const OS = new T.Vector3(), OBROT = new T.Quaternion();
const PODPARCIE = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]; // punkty pod piłką, w promieniach

export function nowaPilka(scena, { skala, przyDzwonku }) {
  const model = pilka(), s = { x: 30, y: 0, z: 6, vx: 0, vz: 0, hop: 0, vhop: 0, r: PILKA.r * skala() };
  let cisza = 0, dzwonil = 0, wCiasnocie = 0, leci = false; // leci: przeskakuje nad rzeczami
  scena.add(model);

  // Na co wpadła: [kierunek od przeszkody, jak głęboko]. Kopiec liczy się tylko przy szukaniu wolnego miejsca.
  function zajete(x, z, r, zKopcem = true) {
    let naj = null; // to, w co wbiła się najgłębiej
    const sprawdz = (nx, nz, brak) => { if (brak > (naj?.[2] ?? 0)) naj = [nx, nz, brak]; };
    sprawdz(-Math.sign(x), 0, Math.abs(x) - POL + r);
    sprawdz(0, -Math.sign(z), Math.abs(z) - GLEB + r);
    for (const [a, b, R] of PRZESZKODY) { const d = Math.hypot(x - a, z - b) || 1; sprawdz((x - a) / d, (z - b) / d, R + r - d); }
    if (zKopcem) { const d = Math.hypot(x - KOPIEC.x, z - KOPIEC.z) || 1; sprawdz((x - KOPIEC.x) / d, (z - KOPIEC.z) / d, KOPIEC.r * 0.86 + r - d); }
    return naj;
  }
  function brzdeknij(moc) {
    if (dzwonil > 0) return;
    dzwonil = 0.16;
    przyDzwonku?.(moc < 20);
  }
  const doliczDroge = (a) => { let d = 0; while (d < 80 && !zajete(s.x + Math.sin(a) * (d + 4), s.z + Math.cos(a) * (d + 4), s.r)) d += 4; return d; };
  // Przeskakuje tam, gdzie jest luźno.
  function przeskocz(sila = 70) {
    let naj = -1, kat = 0, ile = 0;
    for (let i = 0; i < 16; i++) for (const d of [26, 38, 52]) {
      const a = i * 0.3927, x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d;
      if (zajete(x, z, s.r + 1)) continue;
      const o = los(0, 1) - d * 0.012;
      if (o > naj || !ile) { naj = o; kat = a; ile = d; }
    }
    if (!ile) { kat = Math.atan2(-s.x, -s.z); ile = 30; }
    s.vhop = 95;
    const lot = (2 * s.vhop) / 150;
    s.vx = (Math.sin(kat) * ile) / lot;
    s.vz = (Math.cos(kat) * ile) / lot;
    leci = true;
    brzdeknij(sila);
  }

  function krok(dt) {
    const r = s.r, v0 = Math.hypot(s.vx, s.vz), hamuj = leci ? 1 : Math.max(0, 1 - dt * (0.75 + 5 / Math.max(1, v0)));
    s.vx *= hamuj;
    s.vz *= hamuj;
    // na kopcu toczy się w dół
    if (!leci && Math.hypot(s.x - KOPIEC.x, (s.z - KOPIEC.z) * 1.15) < KOPIEC.r + 1) {
      const e = 1.5, gx = (wys(s.x + e, s.z) - wys(s.x - e, s.z)) / (2 * e), gz = (wys(s.x, s.z + e) - wys(s.x, s.z - e)) / (2 * e);
      s.vx -= gx * 170 * dt;
      s.vz -= gz * 170 * dt;
    }
    s.x += s.vx * dt;
    s.z += s.vz * dt;
    const w = leci ? null : zajete(s.x, s.z, r + 0.5, false);
    if (w) {
      const [nx, nz, brak] = w, n = s.vx * nx + s.vz * nz, ile = Math.min(brak, Math.max(40, v0 * 1.5) * dt);
      s.x += nx * ile;
      s.z += nz * ile;
      if (n < 0) {
        s.vx -= 1.7 * n * nx;
        s.vz -= 1.7 * n * nz;
        if (n < -12) { s.vhop = Math.min(28, -n * 0.45); brzdeknij(30); }
      }
      if (brak > 1.2 && (wCiasnocie += dt) > 0.6) przeskocz(); // coś ją przygniotło
    } else wCiasnocie = 0;
    s.x = Math.max(-POL + r, Math.min(POL - r, s.x));
    s.z = Math.max(-GLEB + r, Math.min(GLEB - r, s.z));
    s.vhop -= 150 * dt;
    s.hop += s.vhop * dt;
    if (s.hop < 0) {
      if (leci) { leci = false; s.vx *= 0.6; s.vz *= 0.6; brzdeknij(30); }
      s.hop = 0;
      s.vhop = s.vhop < -14 ? s.vhop * -0.42 : 0;
    }
    const v = Math.hypot(s.vx, s.vz);
    if (v > 0.01) model.userData.kula.quaternion.premultiply(OBROT.setFromAxisAngle(OS.set(s.vz / v, 0, -s.vx / v), (v * dt) / r));
    if ((cisza -= dt) < 0 && v > 14 && !leci) { cisza = 0.3 + 9 / v; brzdeknij(10); }
  }

  function postaw() {
    s.y = Math.max(...PODPARCIE.map(([a, b]) => wys(s.x + a * s.r, s.z + b * s.r) - (a || b ? 0.2 * s.r : 0)));
    model.position.set(s.x, s.y + s.hop, s.z);
    model.scale.setScalar(s.r / PILKA.r);
  }
  // na początku leży w wolnym miejscu, za każdym razem gdzie indziej
  for (let i = 0; i < 300; i++) {
    const x = los(-0.7, 0.7) * POL, z = los(-0.3, 0.85) * GLEB;
    if (!zajete(x, z, s.r + 7) && Math.hypot(x, z) > 26) { s.x = x; s.z = z; break; }
  }
  postaw();

  return Object.assign(s, {
    model, wolne: (x, z, r) => !zajete(x, z, r),
    // Popycha piłeczkę mniej więcej w stronę `kat`, tam gdzie ma najwięcej miejsca; z kąta przeskakuje nad główką chomika.
    kopnij(kat, sila, hop = 0) {
      let naj = -1e9, gdzie = kat, wolno = 0;
      for (let i = -5; i <= 5; i++) {
        const w = doliczDroge(kat + i * 0.26), o = w + los(0, 30) - Math.abs(i) * 4;
        wolno = Math.max(wolno, w);
        if (o > naj) { naj = o; gdzie = kat + i * 0.26; }
      }
      if (wolno < 28) return przeskocz();
      s.vx = Math.sin(gdzie) * sila;
      s.vz = Math.cos(gdzie) * sila;
      s.vhop = hop;
      brzdeknij(sila);
    },
    // dotknięta palcem podskakuje i dzwoni
    podskocz() { if (s.hop < 1) s.vhop = 42; brzdeknij(30); },
    // Coś okrągłego (ciałko chomika) napiera na piłkę: odtacza się na bok.
    potrac(x, z, r) {
      const dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz) || 1, brak = r + s.r - d;
      if (brak <= 0 || s.hop > s.r || leci) return;
      const v = (s.vx * dx + s.vz * dz) / d, chce = Math.min(34, 12 + brak * 6);
      if (v < chce) { s.vx += (dx / d) * (chce - v); s.vz += (dz / d) * (chce - v); if (v < 5) brzdeknij(10); }
    },
    ruch(dt) {
      dzwonil -= dt;
      s.r += (PILKA.r * skala() - s.r) * Math.min(1, dt * 4); // rośnie razem z chomikiem
      for (let i = 0; i < 2; i++) krok(dt / 2);
      postaw();
    },
  });
}
