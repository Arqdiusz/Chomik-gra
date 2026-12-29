// Jedna gładka skóra na całe zwierzątko: tułów, głowa, uszy, łapki i ogonek to ta sama siatka,
// więc przy ruchu nic się nie rozłącza. Kształt powstaje z miękko zlanych brył (opis w gatunki.js, wpis `bryla`),
// a wagi stawów rozpływają się po powierzchni siatki, dlatego zgięcia są łagodne.
import * as T from "../vendor/three.min.js";
import { gotowaSiatka, odcisk } from "./zapas.js?v=82";

const { smoothstep, lerp, clamp } = T.MathUtils;

export const zlej = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const wytnij = (a, b, k) => -zlej(-a, b, k); // a bez b
// owal; `o` = odwrotny obrót (macierz 3×3) albo nic
export const owal = ([cx, cy, cz], [a, b, c], o) => (x, y, z) => {
  x -= cx; y -= cy; z -= cz;
  if (o) [x, y, z] = [o[0] * x + o[1] * y + o[2] * z, o[3] * x + o[4] * y + o[5] * z, o[6] * x + o[7] * y + o[8] * z];
  const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
  return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(a, b, c);
};
// zwężana kiełbaska od a (promień ra) do b (promień rb)
export const kielbaska = (a, b, ra, rb) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], dd = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const u = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / dd, 0, 1);
    return Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u, z - a[2] - dz * u) - lerp(ra, rb, u);
  };
};
const razem = (f, k) => !f.length ? null : (x, y, z) => {
  let d = f[0](x, y, z);
  for (let i = 1; i < f.length; i++) d = zlej(d, f[i](x, y, z), k);
  return d;
};
export const lustro = (f) => (x, y, z) => f(Math.abs(x), y, z);

// ── Siatka z pola odległości (surface nets): każda komórka przecięta powierzchnią daje jeden wierzchołek ──
function siatka(pole, min, max, h) {
  const n = min.map((a, i) => Math.ceil((max[i] - a) / h) + 1), [nx, ny, nz] = n, nxy = nx * ny, B = 6;
  const w = new Float32Array(nxy * nz);
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = B / 2, d = pole(min[0] + (i + c) * h, min[1] + (j + c) * h, min[2] + (k + c) * h), daleko = Math.abs(d) > B * h * 1.5;
    for (let r = k; r < Math.min(nz, k + B); r++) for (let q = j; q < Math.min(ny, j + B); q++) for (let p = i; p < Math.min(nx, i + B); p++)
      w[p + q * nx + r * nxy] = daleko ? d : pole(min[0] + p * h, min[1] + q * h, min[2] + r * h);
  }
  const nr = new Int32Array(w.length).fill(-1), pkt = [], idx = [];
  const rogi = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1];
  const kraw = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * nx + k * nxy;
    let ile = 0;
    for (const r of rogi) if (w[o + r] < 0) ile++;
    if (!ile || ile === 8) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of kraw) {
      const da = w[o + rogi[a]], db = w[o + rogi[b]];
      if (da < 0 === db < 0) continue;
      const u = da / (da - db);
      x += lerp(a & 1, b & 1, u); y += lerp((a >> 1) & 1, (b >> 1) & 1, u); z += lerp(a >> 2, b >> 2, u); m++;
    }
    nr[o] = pkt.length / 3;
    pkt.push(min[0] + (i + x / m) * h, min[1] + (j + y / m) * h, min[2] + (k + z / m) * h);
  }
  const krok = [1, nx, nxy];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + j * nx + k * nxy;
    for (let e = 0; e < 3; e++) {
      const a = w[o] < 0;
      if (a === w[o + krok[e]] < 0) continue;
      const u = krok[(e + 1) % 3], v = krok[(e + 2) % 3], q = [nr[o - u - v], nr[o - v], nr[o], nr[o - u]];
      if (!a) q.reverse();
      idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  return { pkt: new Float32Array(pkt), idx: new Uint32Array(idx) };
}

const PALCE = [-0.58, -0.2, 0.2, 0.58];
// opis: { tulow, glowa, zlewanie…, bark, lokiec, dlon, biodro, kostka, ogon, ucho, krem, … } (układ: ziemia y = 0, przód +z)
// Zwraca geometrię z kolorem i wagami; kolejność stawów w STAWY.
export const STAWY = ["biodra", "piers", "szyja", "glowa", "ogon", "ramieL", "przedL", "dlonL", "udoL", "stopaL", "uchoL", "policzekL", "ramieP", "przedP", "dlonP", "udoP", "stopaP", "uchoP", "policzekP", "zuchwa", "golenL", "golenP", "ledzwie"];
// Kolor każdego punktu skóry z jego „cech” (część ciała, głębia ucha, ile to główka, cień w fałdce).
// Dzięki temu ta sama siatka daje się przemalować na inne umaszczenie bez liczenia kształtu od nowa.
const CZESCI = ["tulow", "ucho", "dlon", "stopa", "ogon", "glowa", "jama", "ramie"];
export function maluj(geo, kolor) {
  const pol = geo.attributes.position, cechy = geo.userData.cechy, kol = geo.attributes.color, c = new T.Color();
  for (let i = 0; i < pol.count; i++) {
    const [czesc, glebia, gl, cien] = [cechy[i * 4], cechy[i * 4 + 1], cechy[i * 4 + 2], cechy[i * 4 + 3]];
    kolor(c, pol.getX(i), pol.getY(i), pol.getZ(i), CZESCI[czesc], glebia, gl);
    kol.setXYZ(i, c.r * (1 - cien * 0.2), c.g * (1 - cien * 0.4), c.b * (1 - cien * 0.55));
  }
  kol.needsUpdate = true;
}
// długi ogonek (`czlonyOgona`) ma własny łańcuszek stawów, dopisany na końcu listy
export const stawyBryly = (b) => [...STAWY, ...Array.from({ length: Math.max(0, (b.czlonyOgona ?? 1) - 1) }, (_, i) => `ogon${i + 1}`)];
// zmienia się razem z opisem i kodem, od których zależy siatka
export const kluczBryly = (b) => odcisk(JSON.stringify(b, (_, v) => (typeof v === "function" ? String(v) : v)) + zbudujBryle + maluj + CZESCI + siatka + zlej + wytnij + owal + kielbaska + obrot + PALCE + STAWY);
export function zbudujBryle(b, h = 0.3) {
  const owale = (l) => l.map(([s, r]) => owal(s, r));
  const bezUd = razem(owale(b.tulow), b.zlewanieTulowia ?? 3.4), uda = lustro(owal(...b.udo));
  const leb = razem([owal(...b.czaszka), lustro(owal(...b.policzek))], 2.6), mordka = razem([...owale(b.pyszczek), lustro(owal(...b.poduszeczka))], 1);
  const czub = razem((b.czub ?? []).map((k) => kielbaska(...k)), 0.35), zCzubem = b.czub ? (x, y, z) => (y > 16 ? zlej(leb(x, y, z), czub(x, y, z), 0.9) : leb(x, y, z)) : leb;
  const gora = (x, y, z) => zlej(zCzubem(x, y, z), mordka(x, y, z), 1.8);
  // Pyszczek modelowany jest otwarty, a zamyka go staw żuchwy: obrót o -kat wokół zawiasu.
  const { zawias, kat, bryly, jama, kacik = 0 } = b.zuchwa, cs = Math.cos(kat), sn = Math.sin(kat);
  const brodka = razem(owale(bryly), 0.8);
  const zuchwa = (x, y, z) => { const Y = y - zawias[1], Z = z - zawias[2]; return brodka(x, zawias[1] + Y * cs + Z * sn, zawias[2] - Y * sn + Z * cs); };
  const wnetrze = owal(jama[0], jama[1], obrot(jama[2], 0, 0));
  const lebek = (x, y, z) => wytnij(zlej(gora(x, y, z), zuchwa(x, y, z), lerp(1.4, 0.35, smoothstep(z, 9 + kacik, 10.6 + kacik))), wnetrze(x, y, z), 0.3);
  const zamkniety = (x, y, z) => zlej(gora(x, y, z), brodka(x, y, z), 0.6);
  // łapka z czterema paluszkami; kat = odchylenie na zewnątrz
  const paluszki = ([px, py, pz], dl, r, kat, rozstaw) => PALCE.map((a, i) => {
    const kt = a + kat, x = px + Math.sin(kt) * rozstaw, z = pz + Math.cos(kt) * rozstaw * 0.75, d = dl * (i % 3 ? 1 : 0.82);
    return kielbaska([x, py, z], [x + Math.sin(kt) * d, py - 0.12, z + Math.cos(kt) * d], r, r * 0.92);
  });
  const [dx, dy, dz] = b.dlon, [sx, sy, sz] = b.stopa;
  const ramie = lustro(razem([kielbaska(b.bark, b.lokiec, b.grubosc[0], b.grubosc[1]), kielbaska(b.lokiec, b.nadgarstek, b.grubosc[1], b.grubosc[2])], 1.2));
  const dlon = lustro(razem([owal([dx, dy + 0.05, dz + 0.1], [1.12, 0.62, 1.05]), ...paluszki([dx, dy - 0.12, dz + 0.1], 1.15, 0.36, 0, 1)], 0.28));
  const goraDloni = lustro(razem([kielbaska(b.nadgarstek, [dx, dy + 0.2, dz], b.grubosc[2], 0.75)], 1));
  const podudzie = lustro(kielbaska(b.kolano, b.kostka, 1.8, 0.9));
  const stopa = lustro(razem([owal([sx, sy, sz + 0.5], [1.15, 0.68, 2.3], obrot(0, 0.2, 0)), ...paluszki([sx + 0.4, sy - 0.12, sz + 2], 1.15, 0.4, 0.2, 1)], 0.3));
  const ogon = kielbaska(...b.ogon);
  const mU = obrot(...b.ucho.obrot), [ua, ub] = b.ucho.r, mu = b.ucho.srodek;
  let glebia = 9; // odległość od wnętrza ucha w ostatnio sprawdzanym punkcie
  const ucho = lustro((x, y, z) => {
    x -= mu[0]; y -= mu[1]; z -= mu[2];
    const X = mU[0] * x + mU[1] * y + mU[2] * z, Y = mU[3] * x + mU[4] * y + mU[5] * z, Z = mU[6] * x + mU[7] * y + mU[8] * z;
    glebia = wglebienie(X, Y, Z);
    return wytnij(muszla(X, Y, Z), glebia, 0.35);
  });
  const muszla = owal([0, 0, 0], [ua, ub, 0.95]), wglebienie = owal([0, 0.05, 1], [ua * 0.8, ub * 0.8, 1.15]);

  const zOgonem = (x, y, z) => zlej(zlej(bezUd(x, y, z), uda(x, y, z), 1.7), ogon(x, y, z), 1.3);
  const pole = (x, y, z) => {
    let d = zlej(zOgonem(x, y, z), ramie(x, y, z), 1.5);
    if (y < 9) d = zlej(d, podudzie(x, y, z), 2.4);
    // kark przechodzi płynnie w grzbiet; `gardlo` = jak miękko policzki i bródka przechodzą w pierś (1 = wyraźne odcięcie)
    if (y > 4 && z > -4) d = zlej(d, lebek(x, y, z), lerp(b.gardlo ?? 1, b.kark ?? 3.2, smoothstep(y - z * 0.35, 7, 12)));
    if (b.gardlo && z > 6) d = wytnij(d, wnetrze(x, y, z), 0.3); // miękkie gardło nie może zalać wnętrza buzi
    if (y > 13) d = zlej(d, ucho(x, y, z), 0.7);
    if (y < 3.5) d = zlej(zlej(zlej(d, goraDloni(x, y, z), 0.5), dlon(x, y, z), 0.45), stopa(x, y, z), 0.6);
    return d;
  };
  const gotowa = b.plik && gotowaSiatka(b.plik, kluczBryly(b));
  if (gotowa) return { geo: gotowa, lebek: zamkniety, otwarty: lebek };
  const { pkt, idx } = siatka(pole, ...(b.zakres ?? [[-9.6, -0.6, Math.min(-15.6, b.ogon[1][2] - 2)], [9.6, 22.5, 15.6]]), h), n = pkt.length / 3;

  // dociągnięcie do powierzchni i normalne z gradientu
  const nor = new Float32Array(n * 3), e = 0.04;
  for (let i = 0; i < n; i++) {
    let x = pkt[i * 3], y = pkt[i * 3 + 1], z = pkt[i * 3 + 2], gx, gy, gz;
    for (let k = 0; k < 2; k++) {
      gx = pole(x + e, y, z) - pole(x - e, y, z); gy = pole(x, y + e, z) - pole(x, y - e, z); gz = pole(x, y, z + e) - pole(x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1;
      gx /= l; gy /= l; gz /= l;
      if (k) break;
      const d = clamp((pole(x, y, z) * 2 * e) / l, -h * 0.5, h * 0.5);
      x -= gx * d; y -= gy * d; z -= gz * d;
    }
    pkt.set([x, y, z], i * 3);
    nor.set([gx, gy, gz], i * 3);
  }

  // ── Wagi: każdy punkt dostaje swój staw, a potem wagi rozlewają się po sąsiadach na siatce ──
  const S = stawyBryly(b).length, czlony = b.czlonyOgona ?? 1, wagi = new Float32Array(n * S), miekko = new Float32Array(n);
  const cechy = new Float32Array(n * 4);
  const [bz, pz, szz] = b.stawyZ;
  const naOdcinku = (p, a, q) => { const d = q.map((v, i) => v - a[i]); return clamp(d.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / d.reduce((s, v) => s + v * v, 0), 0, 1); };
  for (let i = 0; i < n; i++) {
    const x = pkt[i * 3], y = pkt[i * 3 + 1], z = pkt[i * 3 + 2], bok = x < 0 ? 0 : 7, q = [Math.abs(x), y, z], u = (s, v) => (wagi[i * S + s] += v);
    const dT = bezUd(x, y, z), dU = uda(x, y, z), dG = lebek(x, y, z), dR = ramie(x, y, z), dO = ogon(x, y, z), dD = Math.min(dlon(x, y, z), goraDloni(x, y, z) + 0.2), dS = Math.min(stopa(x, y, z)), dP = podudzie(x, y, z), dE = y > 13 ? ucho(x, y, z) : 9;
    const m = Math.min(dT, dU, dG, dR, dO, dD, dS, dP, dE);
    miekko[i] = 1;
    let czesc = "tulow";
    if (m === dE) { u(10 + bok, 1); czesc = "ucho"; miekko[i] = 0.25; }
    else if (m === dD) { u(7 + bok, 1); czesc = "dlon"; miekko[i] = 0.12; }
    else if (m === dS) { u(9 + bok, 1); czesc = "stopa"; miekko[i] = 0.12; }
    else if (m === dO) {
      czesc = "ogon";
      if (czlony > 1) {
        const f = clamp(naOdcinku([x, y, z], b.ogon[0], b.ogon[1]) * czlony - 0.5, 0, czlony - 1), k = Math.min(czlony - 2, Math.floor(f)), staw = (j) => (j ? STAWY.length + j - 1 : 4);
        u(staw(k), 1 - f + k); u(staw(k + 1), f - k);
        miekko[i] = f > 0.6 ? 0.12 : 1;
      } else u(4, 1);
    }
    else if (m === dG) {
      const pol = Math.exp(-((Math.max(0, owal(...b.policzek)(...q)) / 0.8) ** 2)) * smoothstep(q[0], 2.5, 5.5);
      const wJamie = Math.abs(wnetrze(x, y, z)) < 0.2, naDole = wJamie ? smoothstep(b.zuchwa.srodek(z) - y, -0.1, 0.1) : +(zuchwa(x, y, z) < gora(x, y, z));
      const broda = naDole * smoothstep(z, 8.8 + kacik * 0.6, 10 + kacik);
      u(19, broda); u(11 + bok, pol * (1 - broda)); u(3, (1 - pol) * (1 - broda)); czesc = wJamie ? "jama" : "glowa";
      if (z > 10.2 && Math.abs(x) < 2.4 && y < 11) miekko[i] = 0.12;
    } else if (m === dR) {
      const g = naOdcinku(q, b.bark, b.lokiec), l = smoothstep(naOdcinku(q, b.lokiec, b.nadgarstek), 0, 0.35);
      const r = smoothstep(g, 0.05, 0.5);
      u(1, 1 - r); u(5 + bok, r * (1 - l)); u(6 + bok, r * l); czesc = "ramie";
    } else {
      const noga = m === dP ? 1 : m === dU ? smoothstep(b.biodro[1] - y, -1.5, 2) : 0;
      const g = m === dP ? smoothstep(naOdcinku(q, b.kolano, b.kostka), 0.05, 0.45) : 0; // poniżej kolana rządzi goleń
      u(8 + bok, noga * (1 - g)); u(x < 0 ? 20 : 21, noga * g);
      const l = smoothstep(z, lerp(bz, pz, -0.1), lerp(bz, pz, 0.6)), a = smoothstep(z, lerp(bz, pz, 0.45), lerp(pz, szz, 0.7)), s = smoothstep(z, lerp(pz, szz, 0.6), szz + 2);
      u(0, (1 - noga) * (1 - l)); u(22, (1 - noga) * l * (1 - a)); u(1, (1 - noga) * l * a * (1 - s)); u(2, (1 - noga) * l * a * s);
    }
    // delikatny, ciepły cień w fałdkach: przy udzie, pod paszką i pod policzkami
    const fald = (p, q, sila) => sila * Math.exp(-(((p - q) / 0.55) ** 2)), pod = 1 - smoothstep(y, 10.5, 12.5);
    const cien = (b.faldy ?? 1) * Math.min(0.75, Math.max(fald(dU, dT, 0.55 * smoothstep(Math.abs(x), 3, 5)), fald(dR, dT, 0.55 * smoothstep(Math.abs(x), 1.5, 3)), fald(dG, Math.min(dT, dR), (b.faldaGardla ?? 0.75) * pod)));
    cechy.set([CZESCI.indexOf(czesc), czesc === "ucho" ? clamp(glebia, -2, 2) : 0, smoothstep(Math.min(dT, dU, dR) - dG, -0.45, 0.45), cien], i * 4);
  }
  // sąsiedzi po krawędziach czworokątów
  const sas = new Int32Array(n * 8).fill(-1), ile = new Uint8Array(n);
  const dodaj = (a, q) => { for (let k = 0; k < ile[a]; k++) if (sas[a * 8 + k] === q) return; if (ile[a] < 8) sas[a * 8 + ile[a]++] = q; };
  for (let i = 0; i < idx.length; i += 6) {
    const f = [idx[i], idx[i + 1], idx[i + 2], idx[i + 5]];
    for (let k = 0; k < 4; k++) { dodaj(f[k], f[(k + 1) % 4]); dodaj(f[(k + 1) % 4], f[k]); }
  }
  for (let powt = Math.round(5.5 / (h * h)), s = 0; s < powt; s++) {
    for (let i = 0; i < n; i++) {
      const m = ile[i], o = i * S, sila = miekko[i] * 0.8;
      if (!m) continue;
      for (let k = 0; k < S; k++) {
        let r = 0;
        for (let j = 0; j < m; j++) r += wagi[sas[i * 8 + j] * S + k];
        wagi[o + k] += (r / m - wagi[o + k]) * sila;
      }
    }
  }
  const sw = new Float32Array(n * 4), si = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) {
    const l = Array.from({ length: S }, (_, k) => [wagi[i * S + k], k]).sort((a, q) => q[0] - a[0]).slice(0, 4), s = l.reduce((a, q) => a + q[0], 0);
    l.forEach(([v, k], j) => { sw[i * 4 + j] = v / s; si[i * 4 + j] = k; });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(pkt, 3));
  geo.setAttribute("normal", new T.BufferAttribute(nor, 3));
  geo.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute("skinWeight", new T.BufferAttribute(sw, 4));
  geo.setAttribute("skinIndex", new T.BufferAttribute(si, 4));
  geo.setIndex(new T.BufferAttribute(idx, 1));
  geo.userData.cechy = cechy;
  maluj(geo, b.kolor);
  return { geo, lebek: zamkniety, otwarty: lebek };
}
// kolumny macierzy obrotu (odwrotność przez transpozycję przy użyciu)
function obrot(x, y, z) {
  return new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(x, y, z))).elements;
}
