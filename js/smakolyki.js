// Smakołyki 3D według obrazków autora (ikony/ui). Każdy to jedna gładka bryła z kolorami w wierzchołkach.
// `smakolyk(nazwa, kes)` daje kształt nadgryziony od góry: kes 1 = cały, 0 = zjedzony. Oś y w górę, przód patrzy w +z.
import * as T from "../vendor/three.min.js";

const { sin, cos, PI, abs, hypot, max, min, pow, exp, sqrt } = Math;
const st = T.MathUtils.smoothstep, lerp = T.MathUtils.lerp, mieszaj = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const K = (hex) => new T.Color(hex).toArray();
// kształt opisany wzorem: promień w danym kierunku, liczony od środka bryły wypukłej
function promien(sdf, x, y, z) {
  let a = 0, b = 6;
  for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (sdf(x * m, y * m, z * m) < 0) a = m; else b = m; }
  return a;
}
const zlej = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + (h * h * k) / 4; };
const plaster = (x, y, z) => zlej(hypot(x, y) - 2.35, abs(z) - 0.85, 0.7);
// ćwiartka jabłka: kula przecięta dwiema płaszczyznami, które schodzą się na górze
const JR = 3.6, JG = 1.75, JK = 0.62, js = sin(JK), jc = cos(JK);
const skorka = (x, y, z) => hypot(x, (y - JG) * 1.04, z) - JR, miazszA = (x, y, z) => abs(z) * jc + (y - JG) * js;
const cwiartka = (x, y, z) => zlej(zlej(skorka(x, y, z), miazszA(x, y, z), 0.45), y - 1.2, 0.5);

const C = {
  ciemny: K(0x4b4643), krem: K(0xf6e9cf), pestka: K(0xfaedc9), pestkaRant: K(0xd6ad66), kuku: K(0xffcf14), kukuJasny: K(0xffec7a), korzonek: K(0xf3e2bd),
  slomka: K(0xe5bd70), slomkaCien: K(0xb98740), skorupa: K(0xe0ab68), siatka: K(0xf0c88c), rowek: K(0xc48b4c), brazowy: K(0xa9562a), brazCien: K(0x86401f), meszek: K(0xecd2a4),
  marchew: K(0xf97000), marchewBok: K(0xf06a08), rdzen: K(0xffb347), groszek: K(0x5fae45), wglebienie: K(0x4d9a3e), miazsz: K(0xfff2cf), skora: K(0xe2434f), gniazdo: K(0xf0dc9c), nasionko: K(0x7a4424),
};
// kropla: u = 0 u góry, 1 na dole; zwraca szerokość
const kropla = (u, ostro) => pow(sin(PI * pow(u, ostro)), 0.86);

// ksztalt(u, f) → [x, y, z, kolor]: u od góry do dołu, f dookoła (f = 0 to przód).
// `w` = połowa szerokości dla łapek, `srodek` = kolor po nadgryzieniu
const WZORY = {
  slonecznik: { w: 1.35, srodek: 0xf7e7c2, k(u, f) {
    const r = kropla(u, 1.32), pas = abs(sin(f * 3.5 + 0.35)), kolor = mieszaj(C.krem, C.ciemny, st(pas, 0.32, 0.46));
    return [sin(f) * r * 1.5, 2.5 * cos(PI * u), cos(f) * r * 0.98 * (1 + 0.03 * pas), kolor];
  } },
  dynia: { w: 1.4, srodek: 0xdfe6ab, k(u, f) {
    const r = kropla(u, 1.36), sf = sin(f), cf = cos(f), a = pow(abs(cf), 0.8) * Math.sign(cf);
    const x = sf * r * 1.6, y = 2.45 * cos(PI * u), brzeg = max(abs(sf), abs(cos(PI * u)) ** 3), rant = exp(-(((brzeg - 0.86) / 0.09) ** 2));
    return [x, y, a * r * 0.52 + rant * Math.sign(cf) * 0.3 * r, mieszaj(C.pestka, C.pestkaRant, rant * 0.8)];
  } },
  kukurydza: { w: 1.5, srodek: 0xfff2bd, k(u, f) {
    const y = cos(PI * u), dol = st(-y, 0.62, 0.8), r = pow(max(0, sin(PI * u)), 0.62) * lerp(1.72, 0.92, st(-y, -0.5, 0.95)) * (1 - dol * 0.3);
    const przod = max(0, cos(f)), wgn = exp(-((sin(f) * 1.8) ** 2) - ((y + 0.15) * 1.9) ** 2) * przod;
    return [sin(f) * r, y * 2.15 - dol * 0.35, cos(f) * r * 0.66 - wgn * 0.22, mieszaj(mieszaj(C.kuku, C.kukuJasny, wgn), C.korzonek, dol)];
  } },
  owies: { w: 1.1, srodek: 0xfdf3da, k(u, f) {
    const lodyga = st(u, 0.86, 0.92), r = lerp(pow(sin(PI * pow(min(1, u * 1.04), 0.85)), 1.15) * 1.25, 0.24, lodyga) * (u > 0.985 ? sqrt(max(0, (1 - u) / 0.015)) : 1);
    // trzy łuski zachodzące na siebie, u góry rozchylone w szpice
    const l = abs(sin(f * 1.5 + 0.5)), rowek = (1 - st(l, 0.05, 0.3)) * (1 - lodyga), szpic = 1 - st(u, 0.02, 0.24), zylka = 0.5 + 0.5 * sin(f * 12);
    const rr = r * (1 - rowek * 0.3) + szpic * l * 0.6 * st(u, 0, 0.03);
    return [sin(f) * rr, 2.85 * (1 - 2 * u) - (1 - l) * szpic * 1.5, cos(f) * rr * 0.86, mieszaj(C.slomka, C.slomkaCien, min(1, rowek * 0.85 + zylka * 0.13 + lodyga * 0.25))];
  } },
  orzeszek: { w: 1.45, srodek: 0xf0c58d, k(u, f) {
    const y = cos(PI * u), r = pow(sin(PI * u), 0.62) * (1.3 + 0.13 * -y - 0.34 * exp(-(((y - 0.08) / 0.3) ** 2)));
    const a = abs(sin(f * 4)), b = abs(sin(y * 8.2)), oczko = min(a, b * 1.1), nit = 1 - st(oczko, 0.12, 0.42), kr = st(sin(PI * u), 0.2, 0.5);
    return [sin(f) * r * (1 + nit * kr * 0.05) + 0.12 * y, y * 2.65 + 0.25 * st(y, 0.85, 1), cos(f) * r * (0.94 + nit * kr * 0.05), mieszaj(mieszaj(C.skorupa, C.rowek, (1 - nit) * 0.28 * kr), C.siatka, nit * kr)];
  } },
  laskowy: { w: 1.7, srodek: 0xf9ead0, k(u, f) {
    const y = cos(PI * u), r = pow(sin(PI * u), 0.9) * 1.95 * (1 - 0.16 * st(y, 0.3, 0.95)), zab = sin(f * 11) * 0.05 + sin(f * 7 + 1) * 0.04;
    const gora = st(y, 0.74 + zab, 0.84 + zab), dol = st(-y, 0.52 + zab, 0.6 + zab), pasek = 0.5 + 0.5 * sin(f * 13 + sin(f * 3));
    return [sin(f) * r * (1 - dol * 0.03), y * 1.85 + 0.6 * pow(max(0, (y - 0.7) / 0.3), 2), cos(f) * r * 0.96 * (1 - dol * 0.03), mieszaj(mieszaj(C.brazowy, C.brazCien, pasek * 0.45), C.meszek, max(gora, dol))];
  } },
  marchew: { w: 1.75, srodek: 0xffb468, sdf: plaster, kolor(x, y, z) {
    const r = hypot(x, y), a = Math.atan2(y, x), prom = st(cos(a * 9 + sin(a * 2)), 0.75, 0.97) * st(r, 0.95, 1.1) * (1 - st(r, 1.65, 1.95));
    const lico = st(abs(z), 0.6, 0.76);
    return mieszaj(C.marchewBok, mieszaj(C.marchew, C.rdzen, max(1 - st(r, 0.72, 1.02) * 0.85, prom * 0.8) * (r < 2 ? 1 : 0)), lico);
  } },
  groszek: { w: 1.55, srodek: 0xbfeb90, k(u, f) {
    const x = sin(f) * sin(PI * u), y = cos(PI * u), z = cos(f) * sin(PI * u), d = exp(-(hypot(x - 0.45, y + 0.3, z - 0.84) ** 2) / 0.012), r = 1.75 * (1 - 0.06 * d);
    return [x * r, y * r, z * r, mieszaj(C.groszek, C.wglebienie, d)];
  } },
  // trochę większe od reszty (życzenie autora)
  jablko: { w: 2.5, srodek: 0xffecbe, sdf: cwiartka, kolor(x, y, z) {
    const wsk = skorka(x, y, z) - miazszA(x, y, z), gn = hypot(x / 1.35, (y - 0.55) / 0.62), p = min(...[-0.5, 0.5].map((q) => hypot((x - q) / 0.24, (y - 0.42) / 0.42)));
    return mieszaj(mieszaj(mieszaj(C.miazsz, C.gniazdo, (1 - st(gn, 0.72, 1)) * 0.75), C.nasionko, 1 - st(p, 0.75, 1)), C.skora, st(wsk, -0.5, -0.12));
  } },
};
export const SMAKOLYKI = Object.keys(WZORY);
// co z nich spada przy jedzeniu: `lupiny` = jaka część to łupinki, barwy: [łupinka, okruszki…]
export const OKRUCHY = {
  slonecznik: { lupiny: 0.75, barwy: [0x4b4440, 0xfff6e0] }, dynia: { lupiny: 0.7, barwy: [0xfffaf0, 0xb9cf62] }, kukurydza: { lupiny: 0.15, barwy: [0xffd24a, 0xffd24a, 0xfff0b8] },
  owies: { lupiny: 0.75, barwy: [0xf0c052, 0xfffaf0] }, orzeszek: { lupiny: 0.7, barwy: [0xe0a055, 0xffe2b0, 0xd08a40] }, laskowy: { lupiny: 0.65, barwy: [0xc0622c, 0xf6e4c2] },
  marchew: { lupiny: 0, barwy: [0xff8a2b, 0xff8a2b, 0xffb055] }, groszek: { lupiny: 0.3, barwy: [0x6cbf4e, 0x8fd66c] }, jablko: { lupiny: 0.35, barwy: [0xe2434f, 0xfff0cc, 0xffe2b0] },
};
export const szerokosc = (nazwa) => WZORY[nazwa].w;
export const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, color: new T.Color(1.28, 1.28, 1.24) });

export function bryla(nazwa, N = 72, M = 48) { // N dookoła, M od góry do dołu
  const w = WZORY[nazwa], poz = [], kol = [], idx = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
    const u = lerp(0.0015, 0.9985, j / M), f = (i / N) * PI * 2;
    if (w.sdf) {
      const a = PI * u, x = sin(a) * sin(f), y = cos(a), z = sin(a) * cos(f), r = promien(w.sdf, x, y, z);
      poz.push(x * r, y * r, z * r);
      kol.push(...w.kolor(x * r, y * r, z * r));
    } else {
      const [x, y, z, k] = w.k(u, f);
      poz.push(x, y, z);
      kol.push(...k);
    }
    if (j < M) {
      const a = j * N + i, b = j * N + ((i + 1) % N);
      idx.push(a, a + N, b, b, a + N, b + N);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(poz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.userData.N = N;
  return g;
}

export const GRYZY = 6; // na tyle gryzów znika smakołyk
const gotowe = {};
// Bryła z `n` odgryzionymi kęsami. `userData.gora` to wysokość, na której są teraz ząbki.
export function nadgryziony(nazwa, n) {
  const klucz = nazwa + n;
  if (gotowe[klucz]) return gotowe[klucz];
  if (!n) {
    const g = (gotowe[klucz] = nazwa === "jablko" ? bryla(nazwa, 144, 84) : bryla(nazwa));
    g.userData.gora = g.boundingBox.max.y;
    return g;
  }
  const cala = nadgryziony(nazwa, 0), g = cala.clone(), p = g.attributes.position, c = g.attributes.color, { min: a, max: b } = cala.boundingBox;
  const gora = lerp(b.y, a.y, 0.06 + (n / GRYZY) * 0.86), srodek = K(WZORY[nazwa].srodek), szer = (b.x - a.x) / 2;
  // ślady ząbków: kilka zachodzących na siebie łuków; co kęs w trochę innym miejscu
  const luki = [-0.62, 0, 0.62].map((q, i) => [(q + 0.16 * sin(n * 2.3 + i)) * szer, 0.44 * szer, (0.34 + 0.12 * sin(n * 1.7 + i * 2)) * min(1.5, szer)]);
  const brzeg = (x) => {
    let d = 0;
    for (const [lx, lr, gl] of luki) d = max(d, gl * sqrt(max(0, 1 - ((x - lx) / lr) ** 2)));
    return gora + 0.18 - d;
  };
  // każdy południk ucinamy na brzegu ugryzienia, a jego górna część tworzy miąższ od brzegu do środka
  const N = cala.userData.N, M = p.count / N - 1, nad = (i, j) => p.getY(j * N + i) - brzeg(p.getX(j * N + i));
  for (let i = 0; i < N; i++) {
    let j = 0;
    while (j < M && nad(i, j) > 0) j++;
    if (!j) continue;
    const a = j * N + i, o = a - N, t = nad(i, j - 1) / (nad(i, j - 1) - nad(i, j)), ex = lerp(p.getX(o), p.getX(a), t), ez = lerp(p.getZ(o), p.getZ(a), t);
    for (let q = 0; q < j; q++) {
      const w = j > 1 ? q / (j - 1) : 1, x = ex * w;
      p.setXYZ(q * N + i, x, brzeg(x), ez * w);
      c.setXYZ(q * N + i, ...srodek);
    }
  }
  g.computeVertexNormals();
  g.userData = { gora: gora - 0.15 };
  return (gotowe[klucz] = g);
}
export const wymiary = (nazwa) => nadgryziony(nazwa, 0).boundingBox;
export const kesNaGryzy = (kes) => min(GRYZY - 1, Math.floor((1 - kes) * GRYZY + 0.001));
