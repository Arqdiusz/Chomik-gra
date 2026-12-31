// Wspólny szkielet małych futrzaków: jedna giętka skóra na kręgosłupie (biodra, pierś, szyja),
// łapki stawiane na ziemi i drobne ruchy (oddech, uszy, wąsy, rozglądanie się).
// Wygląd bierze z opisu w gatunki.js. Przód to +z, ziemia to y = 0.
import * as T from "../vendor/three.min.js";
import { skoraMat, warstwy } from "./futerko.js?v=90";
import { noweZycie } from "./zycie.js?v=90";
import { zbudujBryle, maluj, stawyBryly } from "./bryla.js?v=90";
import { zrobKolce, zrobKlebek } from "./kolce.js?v=90";
import { nadgryziony, kesNaGryzy, wymiary, szerokosc, material as smakMat } from "./smakolyki.js?v=90";

const OKO = 0x2b1a1c, SUS = 0.75; // o tyle dłuższy jest krok w galopie
const { smoothstep, lerp, clamp } = T.MathUtils;
const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// ── Gładkie bryły ze zlanych owali ──
const zlej = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const owalSdf = (p, [cx, cy, cz], [a, b, c]) => {
  const x = p.x - cx, y = p.y - cy, z = p.z - cz;
  const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
  return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(a, b, c);
};
const ksztalt = (owale, k) => (p) => owale.reduce((d, [s, r]) => (d === null ? owalSdf(p, s, r) : zlej(d, owalSdf(p, s, r), k)), null);

// punkt na skórze w kierunku `kier` od środka
function naSkorze(sdf, srodek, kier, wysun = 0) {
  const d = kier.clone().normalize(), p = v3();
  let a = 0, b = 30;
  for (let i = 0; i < 20; i++) {
    const m = (a + b) / 2;
    if (sdf(p.copy(d).multiplyScalar(m).add(srodek)) < 0) a = m; else b = m;
  }
  return p.copy(d).multiplyScalar(a + wysun).add(srodek);
}
// `kolor(p, c)` ustawia barwę i zwraca długość futerka (0..1). Biegun siatki jest z przodu, żeby pasemka biegły ku tyłowi.
function skora(sdf, srodek, kolor) {
  const g = new T.SphereGeometry(1, 112, 84).rotateX(Math.PI / 2), dl = [], pos = g.attributes.position, nor = g.attributes.normal, col = [];
  const d = v3(), n = v3(), q = v3(), c = new T.Color(), e = 0.05;
  for (let i = 0; i < pos.count; i++) {
    const p = naSkorze(sdf, srodek, d.fromBufferAttribute(pos, i));
    for (const o of ["x", "y", "z"]) {
      q.copy(p)[o] += e;
      n[o] = sdf(q);
      q[o] -= 2 * e;
      n[o] -= sdf(q);
    }
    n.normalize();
    pos.setXYZ(i, p.x, p.y, p.z);
    nor.setXYZ(i, n.x, n.y, n.z);
    dl.push(kolor(p, c) ?? 1);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setAttribute("dlugosc", new T.Float32BufferAttribute(dl, 1));
  return g;
}

const kula = new T.SphereGeometry(1, 24, 18);
kula.userData.wspolna = true;
function owal(rodzic, m, [sx, sy, sz], [x, y, z]) {
  const o = new T.Mesh(kula, m);
  o.scale.set(sx, sy, sz);
  o.position.set(x, y, z);
  o.castShadow = true;
  rodzic.add(o);
  return o;
}
// wartość na sprężynce: dogania cel, lekko go przeskakując
const sprezyna = (k, tlum) => ({
  x: 0, v: 0,
  do(cel, dt) {
    for (let i = 0; i < 2; i++) {
      this.v += ((cel - this.x) * k - this.v * tlum) * (dt / 2);
      this.x += this.v * (dt / 2);
    }
    return this.x;
  },
});

// ramię: szersze i rude u góry, zwężone i jaśniejsze przy nadgarstku; y od -1 (bark) do 1 (łapka)
const ramieGeo = (gora, cien, dol) => {
  const g = new T.LatheGeometry([[0, -1], [0.62, -0.86], [0.98, -0.45], [0.95, 0], [0.7, 0.45], [0.47, 0.8], [0.38, 1], [0, 1.06]].map((p) => new T.Vector2(...p)), 24), p = g.attributes.position, col = [], c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    c.copy(gora).lerp(cien, 0.45 * (1 - smoothstep(p.getY(i), -0.8, 0.3))).lerp(dol, smoothstep(p.getY(i), 0.3, 0.95));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setAttribute("dlugosc", new T.Float32BufferAttribute(new Float32Array(p.count).fill(1), 1));
  return g;
};
// oko z tęczówką: źrenica z przodu, brązowy pierścień jaśniejszy u dołu, ciemna obwódka
const okoGeo = (teczowka) => {
  const g = new T.SphereGeometry(1, 40, 40).rotateX(Math.PI / 2), p = g.attributes.position, col = [], c = new T.Color(), czern = new T.Color(0x120a0a), t = new T.Color(teczowka);
  for (let i = 0; i < p.count; i++) {
    const a = Math.acos(clamp(p.getZ(i), -1, 1));
    c.copy(czern).lerp(t, smoothstep(a, 0.68, 0.8) * (1 - smoothstep(a, 1, 1.12)) * (0.5 - 0.6 * p.getY(i)));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  return g;
};

export function zbudujZwierzatko(g, etap, masc = null) { // masc: inne umaszczenie, patrz malowanie() w gatunki.js
  const kolce = [];
  g = { ...g, ...g.etapy?.[etap] };
  const skala = g.skala[etap], H = g.biodra;
  // miejsca stawów wzdłuż kręgosłupa
  const BIODRA_Z = g.biodraZ ?? -5, SZYJA = g.szyjaZ ?? 10.5, PIERS = g.piersZ ?? SZYJA * 0.524;
  const futerko = (inne) => new T.MeshPhysicalMaterial({ roughness: 0.9, sheen: 1, sheenRoughness: 0.38, sheenColor: new T.Color(0xfff0d8), ...inne });
  const futroMat = skoraMat(), gladkie = futerko({ color: g.grzbiet[etap] });
  const roz = new T.MeshStandardMaterial({ color: g.roz, roughness: 0.6 });
  const futro = new T.Color(g.futro[etap]), grzbiet = new T.Color(g.grzbiet[etap]), brzuch = new T.Color(g.brzuch);

  const grupa = new T.Group(), cialo = new T.Group();
  grupa.add(cialo);

  const bryla = g.bryla ? zbudujBryle(g.bryla) : null; // całe zwierzątko z jednej siatki

  // ── Tułów: skóra przypięta do trzech stawów ──
  const biodra = new T.Bone(), ledzwie = new T.Bone(), piers = new T.Bone(), szyja = new T.Bone(); // lędźwie dzielą zgięcie grzbietu z piersią, żeby wyginał się w łuk
  biodra.position.set(0, H, BIODRA_Z);
  ledzwie.position.set(0, 0, PIERS * 0.5);
  piers.position.set(0, 0, PIERS * 0.5);
  szyja.position.set(0, 0, SZYJA - PIERS);
  biodra.add(ledzwie);
  ledzwie.add(piers);
  piers.add(szyja);
  const szkielet = new T.Skeleton([biodra, piers, szyja]), wlos = [];
  cialo.add(biodra);
  if (!bryla) {
    const geo = skora(ksztalt(g.tulow, 3), v3(0, 0, SZYJA * 0.38), (p, c) => {
      if (g.krem) return void c.copy(futro).lerp(grzbiet, g.ciemniej(p)).lerp(brzuch, g.krem(p));
      c.copy(futro).lerp(grzbiet, smoothstep(p.y, 2.5, 6) * 0.9);
      c.lerp(brzuch, smoothstep(-p.y + p.z * 0.1 - Math.abs(p.x) * 0.25, 0.9, 2));
    });
    const wagi = [], stawy = [];
    for (let i = 0; i < geo.attributes.position.count; i++) {
      const z = geo.attributes.position.getZ(i), a = smoothstep(z, SZYJA * 0.095, SZYJA * 0.857), b = smoothstep(z, SZYJA * 0.81, SZYJA * 1.24);
      wagi.push(1 - a, a * (1 - b), a * b, 0);
      stawy.push(0, 1, 2, 0);
    }
    geo.setAttribute("skinWeight", new T.Float32BufferAttribute(wagi, 4));
    geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(stawy, 4));
    geo.translate(0, H, BIODRA_Z);
    const tulow = new T.SkinnedMesh(geo, futroMat);
    tulow.castShadow = true;
    tulow.frustumCulled = false;
    cialo.add(tulow);
    cialo.updateMatrixWorld(true);
    szkielet.calculateInverses();
    tulow.bind(szkielet);
    {
      const [wg, wm] = warstwy(geo, { dl: 0.8 }), w = new T.SkinnedMesh(wg, wm);
      w.frustumCulled = false;
      w.receiveShadow = false;
      cialo.add(w);
      w.bind(szkielet, tulow.bindMatrix);
      wlos.push(w);
    }
  }

  // ── Ogonek z członów, żeby falował ──
  // krótki, puszysty kikut zadarty do góry
  const kikut = (r, kolor) => {
    const k = new T.SphereGeometry(r, 28, 20), p = k.attributes.position, kol = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getY(i) / r, w = 1 - 0.35 * u; // zwęża się ku końcowi
      p.setXYZ(i, p.getX(i) * w, (u + 0.6) * r * 1.5, p.getZ(i) * w - 0.35 * r * (u + 0.6) ** 2);
      kol.push(...grzbiet.clone().lerp(kolor, smoothstep(u, -0.6, 0.3)).toArray());
    }
    k.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
    k.setAttribute("dlugosc", new T.Float32BufferAttribute(new Float32Array(p.count).fill(1), 1));
    k.rotateX(-1.05).computeVertexNormals();
    const m = new T.Mesh(k, futroMat), w = new T.Mesh(...warstwy(k, { dl: 0.4, gestosc: 1.6 }));
    w.frustumCulled = false;
    m.add(w);
    wlos.push(w);
    return m;
  };
  const ogon = [], ogonek = [], dlC = g.ogon.dlugosc / g.ogon.czlony;
  const nasada = naSkorze(ksztalt(g.tulow, 3), v3(), v3(0, -0.08, -1), -0.5);
  for (let i = 0, rodzic = biodra; i < g.ogon.czlony; i++) {
    const o = new T.Group(), r = g.ogon.grubosc * (1 - (i / g.ogon.czlony) * 0.65);
    if (i) o.position.z = -dlC; else o.position.copy(nasada);
    if (bryla) { // ogonek jest częścią skóry, tu zostaje tylko staw
      const n = g.bryla.czlonyOgona ?? 1, [a, b] = g.bryla.ogon;
      if (n > 1) { // długi ogonek: łańcuszek stawów, którym rządzi ulozOgonek()
        for (let k = 0; k < n; k++) {
          const c = k ? new T.Group() : o;
          c.position.set(...a).lerp(v3(...b), k / n);
          cialo.add(c);
          ogonek.push(c);
        }
        break;
      }
      o.position.set(...a).sub(biodra.position);
      biodra.add(o);
      ogon.push(o);
      break;
    }
    const m = g.ogon.futro ? kikut(r, new T.Color(g.ogon.futro)) : new T.Mesh(new T.CapsuleGeometry(r, dlC, 6, 12).rotateX(Math.PI / 2).translate(0, 0, -dlC / 2), roz);
    m.castShadow = true;
    o.add(m);
    rodzic.add(o);
    ogon.push(o);
    rodzic = o;
  }

  // ── Głowa ──
  const glowa = new T.Group(), S = v3();
  const [, gy, gz] = g.glowaPoz, PYSK = g.pyszczekDl ?? 0; // o tyle dalej z przodu są uśmiech, ząbki, języczek i trzymany smakołyk
  if (!bryla) glowa.scale.setScalar(g.glowaSkala[etap]); // jednej bryle główka rośnie dopiero po przypięciu skóry do stawów
  glowa.position.set(0, gy, gz - SZYJA);
  szyja.add(glowa);
  const glowaSdf = bryla ? (p) => bryla.lebek(p.x, p.y + H + gy, p.z + BIODRA_Z + gz) : ksztalt(g.glowa, g.zlewanieGlowy ?? 2.4);
  const oczko = naSkorze(glowaSdf, S, v3(...g.oczy.kier)), nosek = naSkorze(glowaSdf, S, v3(...(g.nosek?.kier ?? [0, -0.1, 1])));
  const czaszka = bryla ? new T.Group() : new T.Mesh(skora(glowaSdf, S, (p, c) => {
    // przy oczach, nosku i pyszczku futerko jest króciutkie
    const przyOku = Math.hypot(Math.abs(p.x) - oczko.x, p.y - oczko.y, p.z - oczko.z) / g.oczy.r;
    const dlugie = smoothstep(przyOku, 1.05, 2.6) * smoothstep(p.distanceTo(nosek), 0.9, 6.5);
    if (g.kremGlowy) {
      c.copy(futro).lerp(grzbiet, g.ciemniejGlowy(p)).lerp(brzuch, g.kremGlowy(p));
      return dlugie;
    }
    c.copy(futro).lerp(grzbiet, smoothstep(p.y - p.z * 0.35, 1.5, 4.5) * 0.8);
    const policzki = smoothstep(-p.y + Math.max(0, p.z) * 0.22 - 0.1, 0.4, 1.3);
    const strzalka = smoothstep(1.35 - p.y * 0.2 - Math.abs(p.x), 0, 0.45) * smoothstep(p.z, 0, 2);
    c.lerp(brzuch, Math.max(policzki, strzalka * g.strzalka[etap]));
    return dlugie;
  }), futroMat);
  czaszka.castShadow = true;
  glowa.add(czaszka);
  if (!bryla) {
    const [wg, wm] = warstwy(czaszka.geometry, { dl: 0.8 }), w = new T.Mesh(wg, wm);
    w.frustumCulled = false;
    czaszka.add(w);
    wlos.push(w);
  }

  const okoMat = new T.MeshStandardMaterial({ color: OKO, roughness: 0.12 }), blik = new T.MeshBasicMaterial({ color: 0xffffff });
  const rumieniec = new T.MeshStandardMaterial({ color: 0xff9aae, transparent: true, opacity: 0.6, roughness: 1 });
  const wasMat = new T.MeshBasicMaterial({ color: g.kolorWasow ?? 0xb98a68 });
  const oczy = [], galki = [], powieki = [], uszy = [], wasy = [];
  for (const s of [-1, 1]) {
    // oko patrzy w bok i do przodu, jak u gryzonia
    const [ox, oy, oz] = g.oczy.kier, r = g.oczy.r;
    const oko = new T.Group();
    oko.position.copy(naSkorze(glowaSdf, S, v3(s * ox, oy, oz), -(g.oczy.wglab ?? 0.2)));
    oko.rotation.set(-0.22, s * 0.62, 0, "YXZ");
    if (g.oczy.teczowka) {
      const galka = new T.Mesh(okoGeo(g.oczy.teczowka), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.08 }));
      const oczodol = new T.Group(); // gałka obraca się w środku, a jej kształt zostaje na miejscu
      oczodol.scale.set(r, r * 1.06, r * 0.8);
      oczodol.add(galka);
      if (bryla) { // prawdziwe powieki: połówki kuli obracające się na gałce
        for (const k of [1, -1]) {
          const o = new T.Mesh(new T.SphereGeometry(1.07, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshPhysicalMaterial({ color: g.powieki, side: T.DoubleSide, roughness: 0.9, sheen: 0.5, sheenColor: new T.Color(0xfff0d8) }));
          o.scale.y = k;
          oczodol.add(o);
          o.rotation.order = "ZXY";
          powieki.push([o, k, s]);
        }
      }
      oko.add(oczodol);
      galki.push(galka);
      const powieka = new T.Mesh(new T.TorusGeometry(r * 0.97, 0.15, 10, 36), new T.MeshStandardMaterial({ color: g.oczy.obwodka ?? 0x5a3424, roughness: 0.9 }));
      powieka.scale.y = 1.06;
      powieka.position.z = 0.16;
      oko.add(powieka);
    } else owal(oko, okoMat, [r, r * 1.12, 0.8], [0, 0, 0]);
    owal(oko, blik, [r * (bryla ? 0.31 : 0.27), r * (bryla ? 0.33 : 0.28), 0.15], [-0.28 * r, 0.42 * r, 0.72 * r]);
    owal(oko, blik, [r * 0.11, r * 0.11, 0.08], [0.32 * r, -0.36 * r, 0.7 * r]);
    const luk = new T.Mesh(new T.TorusGeometry(0.95, bryla ? 0.15 : 0.2, 10, 20, Math.PI), okoMat); // wesołe, zamknięte oko
    luk.position.copy(oko.position).add(v3(s * (bryla ? 0.5 : 0.25), -0.2, bryla ? 1.05 : 0.55));
    luk.rotation.copy(oko.rotation);
    luk.userData.z = luk.position.z;
    glowa.add(oko, luk);
    oczy.push([oko, luk]);

    const ucho = new T.Group(), [ux, uy, uz] = g.uszy.kier, [ua, ub] = g.uszy.r;
    ucho.position.copy(naSkorze(glowaSdf, S, v3(s * ux, uy, uz), -0.6));
    ucho.rotation.set(-0.1, s * (g.uszy.obrot ?? 0.35), -s * g.uszy.pochyl);
    if (bryla) {
      const u = g.bryla.ucho;
      ucho.position.set(0, -u.r[1] * 0.72, 0).applyEuler(new T.Euler(...u.obrot)).add(v3(...u.srodek)).sub(v3(0, H + gy, BIODRA_Z + gz));
      ucho.position.x *= s;
    } else if (g.uszy.miseczki) {
      // cienka miseczka otwarta do przodu, z zaokrąglonym brzegiem
      const m = new T.SphereGeometry(1, 36, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).rotateX(Math.PI / 2).scale(ua, ub, 1.15);
      const tyl = new T.MeshStandardMaterial({ color: g.uszy.miseczki, roughness: 0.85 }), srodek = new T.MeshStandardMaterial({ color: g.roz, roughness: 0.75, side: T.BackSide });
      for (const mm of [tyl, srodek]) {
        const o = new T.Mesh(m, mm);
        o.position.y = ub * 0.72;
        o.castShadow = mm === tyl;
        ucho.add(o);
      }
      const rant = new T.Mesh(new T.TorusGeometry(1, 0.09, 12, 48).scale(ua, ub, 1.6), tyl);
      rant.position.y = ub * 0.72;
      ucho.add(rant);
    } else {
      owal(ucho, gladkie, [ua, ub, 0.6], [0, ub * 0.72, 0]);
      owal(ucho, roz, [ua * 0.66, ub * 0.69, 0.35], [0, ub * 0.69, 0.38]);
    }
    glowa.add(ucho);
    uszy.push(ucho);

    if (!g.bezRumiencow) owal(glowa, rumieniec, [1.05, 0.7, 0.25], naSkorze(glowaSdf, S, v3(s * 0.85, -0.22, 0.75), -0.05).toArray()).rotation.y = s * 0.85;

    for (const [kat, dl] of [[0.28, 0.95], [0.02, 1.04], [-0.25, 0.9]]) {
      const d = dl * g.wasy, was = new T.Mesh(new T.CylinderGeometry(0.02, 0.055, d, 5).translate(0, d / 2, 0), wasMat);
      was.position.copy(naSkorze(glowaSdf, S, v3(s * 0.32, -0.24 + kat * 0.2, 1), -0.1));
      was.rotation.set(0.15, 0, -s * (Math.PI / 2 - kat));
      glowa.add(was);
      wasy.push([was, was.rotation.z, s]);
    }
    if (g.usmiech) continue;
    const usmiech = new T.Mesh(new T.TorusGeometry(0.5, 0.1, 8, 14, Math.PI), okoMat);
    usmiech.position.copy(naSkorze(glowaSdf, S, v3(s * 0.075, -0.3, 1)));
    usmiech.rotation.set(0.25, s * 0.2, Math.PI);
    glowa.add(usmiech);
  }
  const linie = []; // uśmiech znika, gdy pyszczek się otwiera
  let podkowka = null; // smutna buzia zamiast uśmiechu
  if (g.usmiech) {
    // kreska od noska w dół i uśmiech biegnący pod poduszeczkami
    const naPyszczku = (x, y) => naSkorze(glowaSdf, v3(0, -1.9, 2.5 + PYSK), v3(x, y, 3.4), PYSK ? 0.05 : 0.02);
    const kreska = new T.MeshStandardMaterial({ color: 0x8c4a3c, roughness: 0.8 });
    const linia = (pkt, r) => {
      const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pkt), 40, r, 8), kreska);
      glowa.add(m);
      linie.push(m);
      return m;
    };
    linia([[0, 0.35], [0, -0.3], [0, -0.95]].map((q) => naPyszczku(...q)), 0.055);
    linia(Array.from({ length: 17 }, (_, i) => { const x = (i / 8 - 1) * 1.75, a = Math.abs(x); return naPyszczku(x * (g.usmiechSzer ?? 1), -0.98 - 0.42 * Math.sin(Math.min(1, a / 1.5) * Math.PI / 2) + 0.95 * Math.max(0, a - 0.95) ** 1.5); }), 0.065);
    podkowka = linia(Array.from({ length: 13 }, (_, i) => { const x = (i / 6 - 1) * 1.6; return naPyszczku(x, -0.95 - 0.42 * x * x); }), 0.1);
  }
  if (g.czub) {
    // kosmyk między uszami: 1 = krótki, 2 = długa, rozczochrana grzywka opadająca na czoło
    const dlugi = g.czub > 1, ile = dlugi ? 13 : 7, wlosy = new T.MeshStandardMaterial({ color: g.futro[etap], roughness: 1 });
    for (let i = 0; i < ile; i++) {
      const u = (i / (ile - 1)) * 2 - 1, rzad = i % 3, h = dlugi ? 3.9 - Math.abs(u) * 1.1 - rzad * 0.5 : 2.3 - Math.abs(u) * 0.75;
      const k = new T.ConeGeometry(dlugi ? 0.5 : 0.42, h, 9, 8).translate(0, h * 0.4, 0), p = k.attributes.position;
      const zgiecie = dlugi ? (rzad === 1 ? 0.2 : -0.13) : 0; // co trzeci kosmyk leci do przodu
      for (let n = 0; n < p.count; n++) p.setZ(n, p.getZ(n) * 0.55 + zgiecie * Math.max(0, p.getY(n)) ** 2);
      k.computeVertexNormals();
      const o = new T.Mesh(k, wlosy);
      o.position.copy(naSkorze(glowaSdf, S, v3(u * 0.3, 1, 0.12 - rzad * 0.12 + (dlugi ? 0.2 : 0)), -0.25));
      o.rotation.set(dlugi ? (rzad === 1 ? 0.75 : -0.5 - rzad * 0.12) : -1.02 - rzad * 0.12, 0, -u * (dlugi ? 0.75 : 0.51) + (dlugi ? 0.2 : 0));
      glowa.add(o);
    }
  }
  const nosR = g.nosek?.r ?? [0.75, 0.52, 0.5], nos = owal(glowa, g.nosek?.kolor ? new T.MeshStandardMaterial({ color: g.nosek.kolor, roughness: 0.28 }) : roz, nosR, nosek.toArray()), nosY = nos.position.y;
  const jezyk = owal(glowa, new T.MeshStandardMaterial({ color: 0xff7f98 }), [0.45, 0.2, 0.9], naSkorze(glowaSdf, S, v3(0, -0.36, 1), 0.1).toArray());

  // otwarty pyszczek do ziewania: ciemne wnętrze, języczek, dwa ząbki i opadająca broda
  const paszcza = new T.Group(), zuchwa = new T.Group();
  paszcza.position.copy(naSkorze(glowaSdf, S, v3(0, -0.4, 1), -0.35));
  owal(paszcza, new T.MeshStandardMaterial({ color: 0x9c3b48, roughness: 0.8 }), [1.5, 1.9, 0.75], [0, -1.35, 0]);
  owal(paszcza, new T.MeshStandardMaterial({ color: 0xff8fa0, roughness: 0.6 }), [0.85, 0.95, 0.5], [0, -2.1, 0.42]);
  for (const s of [-1, 1]) owal(paszcza, new T.MeshStandardMaterial({ color: 0xfff6e0, roughness: 0.5 }), [0.24, 0.42, 0.16], [s * 0.24, 0.1, 0.62]);
  paszcza.rotation.x = 0.12;
  owal(zuchwa, new T.MeshStandardMaterial({ color: g.brzuch, roughness: 1 }), [1.45, 0.6, 0.95], [0, 0, -0.05]);
  paszcza.visible = false;
  paszcza.add(zuchwa);
  glowa.add(paszcza);

  // Pyszczek 3D: ząbki siedzą w główce, a języczek leży na ruchomej żuchwie i potrafi się wysunąć.
  const buzia = bryla && { zuchwa: new T.Group(), jezyk: new T.Group(), zabki: new T.Group() };
  if (buzia) {
    const { zawias, kat } = g.bryla.zuchwa, sr = v3(0, H + gy, BIODRA_Z + gz);
    buzia.zuchwa.position.set(...zawias).sub(sr);
    const dno = new T.Group(); // układ zamkniętej bródki, w nim leży języczek
    dno.rotation.x = kat;
    dno.add(buzia.jezyk);
    const j = new T.SphereGeometry(1, 28, 20), p = j.attributes.position;
    for (let i = 0; i < p.count; i++) { // płaski, z rowkiem pośrodku i końcem opadającym w dół
      const x = p.getX(i), y = p.getY(i), z = (p.getZ(i) + 1) / 2;
      p.setXYZ(i, x * 0.86 * (1 - 0.25 * z), y * 0.24 - (y > 0 ? 0.16 * Math.exp(-(x * x) / 0.05) * z : 0) - 0.35 * Math.max(0, z - 0.6) ** 2 * 4 * 0.4, z * 1.9);
    }
    j.computeVertexNormals();
    buzia.jezyk.add(new T.Mesh(j, new T.MeshStandardMaterial({ color: 0xff8d9f, roughness: 0.45 })));
    buzia.zuchwa.add(dno);
    const szkliwo = new T.MeshStandardMaterial({ color: 0xfff7e4, roughness: 0.35 });
    for (const s of [-1, 1]) owal(buzia.zabki, szkliwo, [0.27, 0.46, 0.17], [s * 0.27, -0.3, 0]);
    buzia.zabki.position.set(...(g.bryla.zabki ?? [0, 10.25, 12.55 + PYSK])).sub(sr);
    glowa.add(buzia.zuchwa, buzia.zabki);
  }

  // ── Łapki: stopa staje w wyliczonym miejscu, a ramię rozciąga się od barku do stopy ──
  const paluszki = (l, y, z, r, szer) => [-1, 0, 1].forEach((i) => owal(l, roz, [r, r * 0.8, r * 1.2], [i * szer, y, z - Math.abs(i) * 0.2]));
  const ramieMat = new T.MeshStandardMaterial({ color: etap ? g.brzuch : g.futro[0], roughness: 0.9 });
  const rece = g.rece ?? null, dlonMat = rece && skoraMat(), rekaGeo = rece && ramieGeo(futro, grzbiet, brzuch);
  const rekaWlos = rece && warstwy(rekaGeo, { dl: 0.3, gestosc: 2.6, wDol: true });
  // smukłe paluszki rozłożone w wachlarz
  const palce = (l, ile, dlug, r, z0) => {
    for (let i = 0; i < ile; i++) {
      const a = (i / (ile - 1) - 0.5) * 1.15, o = new T.Mesh(new T.CapsuleGeometry(r, dlug, 4, 10).rotateX(Math.PI / 2).translate(0, 0, dlug / 2), roz);
      o.position.set(Math.sin(a) * 0.75, -0.12, z0 + Math.cos(a) * 0.3);
      o.rotation.y = a;
      o.castShadow = true;
      l.add(o);
    }
  };
  const przednie = [], tylne = [], szer = g.tulow[1][1][0] * 0.56, szerT = g.tulow[0][1][0] * 0.72;
  const receB = [], nogiB = [], policzkiB = [];
  if (bryla) for (const s of [-1, 1]) {
    const b = g.bryla, w = ([x, y, z]) => v3(s * x, y, z), staw = (rodzic, p) => { const o = new T.Group(); o.position.copy(p); rodzic.add(o); return o; };
    const A = w(b.bark), B = w(b.lokiec), C = w(b.nadgarstek), D = w(b.dlon), U = w(b.biodro), F = w(b.stopa), srodekPiersi = v3(0, H, BIODRA_Z + PIERS);
    const stopa = staw(cialo, D), tyl = staw(cialo, F);
    tyl.rotation.y = s * 0.2;
    przednie.push({ stopa, s });
    tylne.push({ stopa: tyl, s });
    receB.push({ s, objecie: 0, stopa, ramie: staw(cialo, A), przed: staw(cialo, B), bark: A.clone().sub(srodekPiersi), nadg: C.clone().sub(D), l1: A.distanceTo(B), l2: B.distanceTo(C), k1: B.clone().sub(A).normalize(), k2: C.clone().sub(B).normalize(), zgiecie: B.clone().sub(A.clone().lerp(C, 0.5)).normalize() });
    const N = w(b.kolano), O = w(b.kostka);
    nogiB.push({ s, stopa: tyl, udo: staw(cialo, U), golen: staw(cialo, N), biodro: U.clone().sub(biodra.position), kostka: O.clone().sub(F).applyAxisAngle(v3(0, 1, 0), -s * 0.2), l1: U.distanceTo(N), l2: N.distanceTo(O), k1: N.clone().sub(U).normalize(), k2: O.clone().sub(N).normalize(), zgiecie: N.clone().sub(U.clone().lerp(O, 0.5)).normalize() });
    policzkiB.push(staw(glowa, w(b.policzek[0]).sub(v3(0, H + gy, BIODRA_Z + gz))));
  } else for (const s of [-1, 1]) {
    const stopa = new T.Group(), ramie = rece ? new T.Mesh(rekaGeo, dlonMat) : new T.Mesh(kula, ramieMat);
    ramie.castShadow = true;
    if (rece) {
      const w = new T.Mesh(...rekaWlos);
      w.frustumCulled = false;
      ramie.add(w);
      wlos.push(w);
    }
    owal(stopa, roz, [1, 0.65, 1.25], [0, 0, 0]);
    if (rece) palce(stopa, 4, 1.05, 0.3, 0.6);
    else paluszki(stopa, -0.05, 1.05, 0.38, 0.6);
    cialo.add(stopa, ramie);
    przednie.push({ stopa, ramie, s });
    const tyl = new T.Group();
    tyl.rotation.y = s * 0.2;
    owal(tyl, roz, [1.35, 0.8, 2.8], [0, 0, 0.6]);
    if (rece) palce(tyl, 4, 1.1, 0.36, 2.5);
    else paluszki(tyl, -0.1, 3.2, 0.5, 0.8);
    // udo widać tylko wtedy, gdy łapka sięga pod paszkę
    const udo = new T.Mesh(kula, ramieMat);
    udo.castShadow = true;
    udo.visible = false;
    cialo.add(tyl, udo);
    tylne.push({ stopa: tyl, udo, s });
  }
  if (bryla) {
    const [rl, rp] = receB, [nl, np] = nogiB, stawy = [biodra, piers, szyja, glowa, ogon[0] ?? ogonek[0], rl.ramie, rl.przed, rl.stopa, nl.udo, nl.stopa, uszy[0], policzkiB[0], rp.ramie, rp.przed, rp.stopa, np.udo, np.stopa, uszy[1], policzkiB[1], buzia.zuchwa, nl.golen, np.golen, ledzwie, ...ogonek.slice(1)];
    if (stawy.length !== stawyBryly(g.bryla).length) throw new Error("bryla: zła lista stawów");
    const skoraB = new T.SkinnedMesh(bryla.geo, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.82, sheen: 0.55, sheenRoughness: 0.5, sheenColor: new T.Color(g.polysk ?? 0xffe6c4) }));
    skoraB.castShadow = skoraB.receiveShadow = true;
    skoraB.frustumCulled = false;
    cialo.add(skoraB);
    cialo.updateMatrixWorld(true);
    skoraB.bind(new T.Skeleton(stawy), skoraB.matrixWorld);
    for (const k of g.kolce ?? []) { // kolce jeża: osobna siatka na tych samych stawach
      const m = new T.SkinnedMesh(zrobKolce(bryla.geo, k), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }));
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      cialo.add(m);
      m.bind(skoraB.skeleton, skoraB.bindMatrix);
      kolce.push(m);
    }
    glowa.scale.setScalar(g.glowaSkala[etap]);
  }
  const klebus = g.klebek ? new T.Group() : null; // zwinięty jeż: osobna bryła, podmieniana w połowie zwijania, liczona przy pierwszym zwinięciu
  if (klebus) grupa.add(klebus);
  const zwinSie = () => klebus.add(zrobKlebek(g.klebek, { skora: bryla.geo, zuchwa: g.bryla.zuchwa, srodek: v3(0, H + gy, BIODRA_Z + gz), dodatki: [nos, ...linie.filter((l) => l !== podkowka), ...oczy.map(([, luk]) => { const l = luk.clone(); l.rotation.z = Math.PI; return l; })] }));
  // smakołyk w łapkach: `chwyt` to wysokość, na której go trzyma, `polowa` to pół jego szerokości
  const chrupka = new T.Mesh(undefined, smakMat), SMAK = [1.14, 1.07, 1][etap], kesek = { chwyt: 0, polowa: 1.5, gora: 2 };
  chrupka.castShadow = true;
  chrupka.visible = false;
  cialo.add(chrupka);
  grupa.scale.setScalar(skala);

  // przemalowanie na inne umaszczenie (null wraca do zwykłego): skóra i powieki
  let pomalowany = false;
  function pomaluj(m) {
    if (!bryla || (!m && !pomalowany)) return;
    pomalowany = !!m;
    maluj(bryla.geo, m?.kolor ?? g.bryla.kolor);
    for (const [o] of powieki) o.material.color.set(m?.powieki ?? g.powieki);
  }
  pomaluj(masc);

  // Złożone uszko (`uszy.sklad`, `zawsze: 1` = na pleckach wszędzie, nie tylko w kole): `ku` = dokąd wskazuje czubek, `roz` = dokąd patrzy różowy środek; lewe jest odbiciem prawego.
  const zlozone = g.uszy.sklad && [-1, 1].map((s) => {
    const w = ([x, y, z]) => v3(s * x, y, z).normalize(), y = w(g.uszy.sklad.ku), z = w(g.uszy.sklad.roz);
    z.addScaledVector(y, -z.dot(y)).normalize();
    return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v3().crossVectors(y, z), y, z));
  });

  // ── Ruch ──
  const dlugoscKroku = (krok, galop) => g.krok * lerp(0.75, 1.05, krok) * (1 + SUS * galop); // wolniej = krótsze kroczki
  const spr = { ugiecie: sprezyna(320, 15), skretT: sprezyna(70, 13), glX: sprezyna(110, 15), glY: sprezyna(110, 15), glZ: sprezyna(70, 13), ucho: sprezyna(220, 11), ogon: sprezyna(30, 6) };
  const zycie = noweZycie();
  let zwrotGlowy = 0, fazaObr = 0;
  const OBROT = 0.75; // o tyle radianów obraca się w miejscu na jeden pełny cykl kroczków
  const M1 = new T.Matrix4(), M2 = new T.Matrix4(), bark = v3(), cel = v3(), ziemia = v3(), ziemia2 = v3(), osY = v3(0, 1, 0), kier = v3();
  // krok jednej łapki: przez część `stoi` stoi na ziemi i cofa się względem ciała, potem przenosi się do przodu; dl = droga ciała w całym cyklu
  const stawiaj = (faza, dl, stoi) => {
    const f = (((faza / (Math.PI * 2)) % 1) + 1) % 1, zasieg = dl * stoi;
    if (f < stoi) return [zasieg * 0.5 - f * dl, 0, smoothstep(f / stoi, 0.7, 1)]; // na koniec odbija się z paluszków
    const u = (f - stoi) / (1 - stoi);
    return [zasieg * (smoothstep(u, 0, 1) - 0.5), Math.sin(u * Math.PI), 1 - smoothstep(u, 0, 0.45)];
  };

  const NISKO = g.nisko ?? 1; // jak bardzo opuszcza główkę, leżąc i przeciskając się (jeż mniej, bo rozsuwają mu się kolce na karku)
  const PALUCH = 2.2; // od stawu tylnej stopy do nasady palców
  // kroczek przy obracaniu się w miejscu, wokół środka ciała
  function przestap(stopa, s, przes, ile) {
    const [a, ky] = stawiaj(fazaObr + (s > 0 ? Math.PI : 0) + przes, OBROT, 0.6), { x, z } = stopa.position, c = Math.cos(a * ile), n = Math.sin(a * ile);
    stopa.position.set(x * c + z * n, stopa.position.y + ky * 1.6 * ile, z * c - x * n);
  }
  function postaw(stopa, m) {
    stopa.position.lerp(ziemia2.set(m.x, m.y, m.z).sub(cialo.position), m.ile);
    stopa.rotation.x = lerp(stopa.rotation.x, m.kat, m.ile);
  }

  // Jedna skóra: ramię i przedramię zginają się w łokciu między barkiem a dłonią, udo idzie za stopą.
  const Q = new T.Quaternion(), Qo = new T.Quaternion(), Qz = new T.Quaternion(), pA = v3(), pB = v3(), pC = v3(), kr = v3(), zg = v3();
  const zwroc = (o, spocz, kierunek) => o.quaternion.copy(Q).multiply(Qz.setFromUnitVectors(spocz, kierunek.applyQuaternion(Qo)));
  // Droga łapki po główce (liczona od jej środka): od pyszczka, po policzku, aż pod uszko. Punkty leżą na skórze.
  const naGlowce = (q) => {
    const n = v3(), p = naSkorze(glowaSdf, S, v3(...q)), e = 0.05;
    for (const o of ["x", "y", "z"]) {
      const a = p.clone(), b = p.clone();
      a[o] += e; b[o] -= e;
      n[o] = glowaSdf(a) - glowaSdf(b);
    }
    return [p, n.normalize()];
  };
  const NA_OKU = bryla && naGlowce([g.oczy.kier[0], g.oczy.kier[1] - 0.05, g.oczy.kier[2]]);
  const DROGA = bryla && [[1.5, -3.5, 5 + PYSK * 1.3], [2.9, -3, 5.1 + PYSK * 0.3], [5, -2, 3.8], [6.4, -0.9, 1.6], [6.2, 0.6, 0.4], [5.8, 1.8, 0.3]].map(naGlowce);
  const M3 = new T.Matrix4(), M4 = new T.Matrix4(), naGl = v3(), nGl = v3(), palceKu = v3(), bokiem = v3();
  const Qg = new T.Quaternion();
  const pochylSmaku = new T.Euler(-0.3, 0, 0);
  const PYSK_Y = -2.6 + (g.glowaSkala[etap] - 1) * 4, PYSK_Z = 6.4 + PYSK; // tu, licząc od środka główki, ząbki spotykają smakołyk
  // Łapka przy główce: `mycie` głaszcze ją z boku (raz jedna, raz druga łapka, od uszka do pyszczka), `je` trzyma chrupkę przed pyszczkiem.
  function lapkaPrzyGlowie(rk, t, mycie, je, przebiera, zaslania = 0) {
    const { s, stopa } = rk, w = Math.min(1, mycie + je + zaslania);
    rk.objecie = w;
    if (w < 0.001) return;
    let przodem = 0; // przy samym pyszczku paluszki leżą obok siebie, do przodu
    if (zaslania > mycie + je) { // „a kuku”: dłonie leżą na oczkach
      naGl.copy(NA_OKU[0]).addScaledVector(NA_OKU[1], 0.9);
      nGl.copy(NA_OKU[1]);
      naGl.x *= s;
      nGl.x *= s;
    } else if (je > mycie) {
      // smakołyk stoi przed pyszczkiem, a łapki trzymają go z boków; obracając go, przebierają na zmianę
      naGl.set(s * (kesek.polowa + 0.35), PYSK_Y - (kesek.gora - kesek.chwyt) * SMAK + Math.sin(t * 15 + s * 1.6) * 0.32 * przebiera, PYSK_Z + (kesek.gora - kesek.chwyt) * SMAK * 0.3);
      nGl.set(s, -0.3, 0.12).normalize();
    } else {
      const pociera = smoothstep(Math.sin(t * 1.25), -0.5, 0), f = (((t * 1.25 + (s > 0 ? 0.5 : 0)) % 1) + 1) % 1;
      const glask = f < 0.62, u = glask ? 1 - smoothstep(f / 0.62, 0, 1) : smoothstep((f - 0.62) / 0.38, 0, 1);
      const x = u * pociera * smoothstep(mycie, 0.6, 1) * (DROGA.length - 1.001), i = Math.floor(x), [p0, n0] = DROGA[i], [p1, n1] = DROGA[i + 1];
      nGl.copy(n0).lerp(n1, x - i).normalize();
      naGl.copy(p0).lerp(p1, x - i).addScaledVector(nGl, 0.85 + 0.25 * (1 - smoothstep(x, 1, 2.5)) + (glask ? 0 : Math.sin(u * Math.PI) * 0.7 * pociera));
      naGl.y += (1 - pociera) * Math.sin(t * 15 + s) * 0.25; // lizanie łapek
      przodem = 1 - smoothstep(x, 0.2, 1.6);
      naGl.x *= s;
      nGl.x *= s;
    }
    naGl.applyMatrix4(M3);
    nGl.transformDirection(M3);
    // paluszki przedłużają przedramię, które przychodzi z boku
    palceKu.set(s * 2.4, -1.8, 0.6).add(rk.bark).applyMatrix4(M1).sub(naGl).negate();
    if (przodem) palceKu.normalize().lerp(bokiem.set(-s * 0.12, 0.25, 1).transformDirection(M3), przodem);
    palceKu.addScaledVector(nGl, -palceKu.dot(nGl)).normalize();
    M4.makeBasis(bokiem.crossVectors(nGl, palceKu), nGl, palceKu);
    stopa.position.lerp(naGl, w);
    stopa.quaternion.slerp(Qg.setFromRotationMatrix(M4), w);
  }
  // zgięcie w łokciu albo kolanie: środkowy staw pB między pA i pC, odchylony w stronę `zg`
  function zegnij(l1, l2) {
    const d = Math.max(0.5, kr.subVectors(pC, pA).length()), pelna = l1 + l2;
    kr.divideScalar(d);
    if (d >= pelna) return void pB.copy(pA).addScaledVector(kr, (d * l1) / pelna);
    const a = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1);
    zg.addScaledVector(kr, -zg.dot(kr)).normalize();
    pB.copy(pA).addScaledVector(kr, a).addScaledVector(zg, Math.sqrt(Math.max(0, l1 * l1 - a * a)));
  }
  // łapka nie rozciąga się ponad swoją długość: gdy brzeg jest za daleko, tylko do niego sięga
  function dosiegnij(stopa, pelna) {
    const d = kr.subVectors(pC, pA).length();
    if (d <= pelna) return;
    kr.multiplyScalar(pelna / d - 1);
    pC.add(kr);
    stopa.position.add(kr);
  }
  function ulozLapki(wspina) {
    Q.copy(biodra.quaternion).multiply(ledzwie.quaternion).multiply(piers.quaternion);
    Qo.copy(Q).invert();
    for (const r of receB) {
      pA.copy(r.bark).applyMatrix4(M1);
      pC.copy(r.nadg).applyQuaternion(r.stopa.quaternion).add(r.stopa.position);
      if (wspina) dosiegnij(r.stopa, (r.l1 + r.l2) * 1.12);
      const w = r.objecie, dluzej = lerp(1, Math.max(1, (pC.distanceTo(pA) * 1.2) / (r.l1 + r.l2)), w);
      zg.copy(r.zgiecie).lerp(bokiem.set(r.s, -0.45, -0.1), w).applyQuaternion(Q); // obejmując główkę odstawia łokcie na boki
      zegnij(r.l1 * dluzej, r.l2 * dluzej);
      r.ramie.position.copy(pA);
      r.przed.position.copy(pB);
      zwroc(r.ramie, r.k1, zg.subVectors(pB, pA).normalize());
      zwroc(r.przed, r.k2, zg.subVectors(pC, pB).normalize());
    }
    // tylna łapka: udo do przodu, kolano przy brzuszku, goleń do tyłu, do pięty
    Q.copy(biodra.quaternion);
    Qo.copy(Q).invert();
    for (const n of nogiB) {
      pA.copy(n.biodro).applyMatrix4(biodra.matrix);
      pC.copy(n.kostka).applyQuaternion(n.stopa.quaternion).add(n.stopa.position);
      if (wspina) dosiegnij(n.stopa, n.l1 + n.l2);
      zg.copy(n.zgiecie).applyQuaternion(Q);
      zegnij(n.l1, n.l2);
      n.udo.position.copy(pA);
      n.golen.position.copy(pB);
      zwroc(n.udo, n.k1, zg.subVectors(pB, pA).normalize());
      zwroc(n.golen, n.k2, zg.subVectors(pC, pB).normalize());
    }
  }

  // Długi ogonek: opada łukiem od bioder na ziemię, faluje, w biegu się unosi, a przy siedzeniu i we śnie owija się wokół ciałka.
  const koniec = v3(), wTyl = v3(0, 0, -1), kierO = v3();
  const srodekKola = v3(), odKola = v3(), wGoreO = v3(), Qc = new T.Quaternion();
  function ulozOgonek(t, { siad, krok, spi, wychyl, radosc, lot, kolo, wKole, promienKola, goni }) {
    if (!ogonek.length) return;
    const n = ogonek.length, dl = v3(...g.bryla.ogon[0]).distanceTo(v3(...g.bryla.ogon[1])) / n, spokoj = Math.max(siad, spi);
    koniec.set(...g.bryla.ogon[0]).sub(v3(0, H, BIODRA_Z)).applyMatrix4(biodra.matrix);
    const y0 = koniec.y;
    let kat = -biodra.rotation.y;
    // W kołowrotku ogonek idzie łukiem w górę (życzenie autora, jak na zdjęciu) i nie wychodzi poza bieżnię, także do góry nogami.
    Qc.copy(cialo.quaternion).invert();
    srodekKola.set(0, promienKola, 3.5).sub(cialo.position).applyQuaternion(Qc);
    const granica = promienKola - 2.2 + (1 - wKole) * 25;
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / n;
      const zakret = 0.05 + spokoj * 0.24 + spi * 0.1 - wychyl * 0.16; // siedząc, owija ogonek na bok
      kat += goni * (2.9 / n) * smoothstep(u, 0, 0.2) + zakret * smoothstep(u, 0, 0.35) * (1 - Math.abs(goni)) + Math.sin(t * (1.7 + krok * 6) - i * 0.75) * (0.1 + krok * 0.05 + radosc * 0.08) * (1 - spi * 0.85);
      const ziemia = lerp(y0, 1.5, smoothstep(u, 0, 0.5 - siad * 0.25)) + (1 - spi) * 2.6 * smoothstep(u, 0.62, 1) * (1 - siad * 0.85);
      const wGore = y0 + Math.sin(u * 2.6) * 2.2 + Math.sin(t * 7 - i * 0.6) * 0.35;
      const y = lerp(ziemia, wGore, Math.max(krok * 0.75, Math.min(1, Math.abs(lot))));
      const dy = clamp((y - koniec.y) / dl, -0.72, 0.72), plasko = Math.sqrt(1 - dy * dy);
      kierO.set(Math.sin(kat) * plasko, dy, -Math.cos(kat) * plasko);
      if (kolo > 0.01) {
        const bokO = Math.sin(t * 5 - i * 0.55) * 0.12 * u;
        let a = 1.75 * smoothstep(u, 0, 0.4) + 1.05 * smoothstep(u, 0.45, 1) + Math.sin(t * 9 - i * 0.6) * 0.1 * u;
        for (let k = 0; k < 14; k++, a += 0.12) {
          wGoreO.set(bokO, Math.sin(a), -Math.cos(a)).normalize().applyQuaternion(Qc);
          if (!promienKola) break;
          odKola.copy(koniec).addScaledVector(wGoreO, dl).sub(srodekKola).applyQuaternion(cialo.quaternion);
          if (Math.hypot(odKola.y, odKola.z) < granica) break;
        }
        kierO.lerp(wGoreO, kolo).normalize();
      }
      ogonek[i].position.copy(koniec);
      ogonek[i].quaternion.setFromUnitVectors(wTyl, kierO);
      koniec.addScaledVector(kierO, dl);
    }
  }

  // Wszystkie wartości 0..1, chyba że napisano inaczej:
  // siad 0 = na czterech łapkach, 1 = słupek; krok = siła chodu, faza w radianach (krokZaDroge);
  // mycie, wech, pije, radosc, kuli (przysiad przed skokiem), macha (łapki w powietrzu), otrzep;
  // zakret = prędkość skręcania rad/s, lot = -1..1 opadanie/wznoszenie, przechyl = obrót na bok/plecy w rad,
  // goni = -1..1 długi ogonek zagina się z tej strony ku pyszczkowi, wygiecie = wygięcie kręgosłupa w bok w rad, skret = dokąd zwrócona głowa w rad,
  // siega = pochyla się po jedzenie, je = trzyma chrupkę w łapkach i skubie, kes = 0..1 ile smakołyku `smak` zostało, gryzie = ząbki pracują, przebiera = obraca go w łapkach, obrotSmaku = kąt w rad, policzki = 0..1 wypchane,
  // spi = leży na brzuszku z pyszczkiem na łapkach i zamkniętymi oczami,
  // czujny = nagle zastyga i nasłuchuje (na czterech łapkach unosi jedną, w słupku się wyciąga), ped = -1..1 hamuje/rusza z miejsca,
  // galop = bieg susami: przednie łapki sięgają razem, potem tylne, a ciałko się wyciąga i zbiera,
  // ciag = przeciąganie z łapkami daleko z przodu, ziewa = otwarty pyszczek, boczek = -1..1 myje futerko na boku,
  // wspin = { kat, zgiecie, przod: [L, P], tyl: [L, P] }: wspinanie; kat unosi przód ciała, a każda łapka { x, y, z, kat, ile } stoi w podanym miejscu,
  // gracz = { bok, gora, chec }: skąd patrzy gracz (zycie.js),
  // kulka = zwinięty w kulkę z łapkami przy brzuszku, fikol = obrót w przód wokół środka ciałka w rad (fikołek),
  // trzyma = kurczowo trzyma się rozstawionymi łapkami, zawrot = kręci mu się w główce,
  // worek = 0..1 policzki pełne ziarenek (chomikuje), wpycha = 0..1 wsuwa do pyszczka cały smakołyk,
  // nisko = przeciska się przez wejście domku: na ugiętych łapkach, główka nisko, uszka złożone,
  // drapie = -1..1 tylna łapka drapie pod paszką (znak: która strona), zwin = zwinięcie brzuszkiem do środka,
  // papa = -1..1 macha jedną łapką obok główki (znak: którą), zaslania = 0..1 zasłania oczka obiema łapkami,
  // klebek = jeż zwija się cały w kulkę: pyszczek i łapki chowa do środka, widać same kolce
  function poza({ t = 0, siad = 0, krok = 0, faza = 0, mycie = 0, wech = 0, pije = 0, radosc = 0, kuli = 0, macha = 0, otrzep = 0,
    zakret = 0, lot = 0, przechyl = 0, wygiecie = 0, goni = 0, skret = 0, drapie = 0, zwin = 0, spi = 0, siega = 0, je = 0, kes = 0, policzki = 0,
    czujny = 0, ped = 0, gracz = null, smutek = 0, czapka = 0, smak = "groszek", gryzie = je, przebiera = 0, obrotSmaku = 0, galop = 0, ciag = 0, ziewa = 0, boczek = 0, kulka = 0, fikol = 0, trzyma = 0, zawrot = 0, wspin = null, worek = 0, wpycha = 0, nisko = 0, klebek = 0, kolo = 0, wKole = 0, promienKola = 0, krzywi = 0, papa = 0, zaslania = 0 }, dt = 0) {
    for (const k of kolce) k.morphTargetInfluences[0] = Math.max(spi * 0.5, nisko * 0.25, smoothstep(-Math.cos(przechyl), -0.4, 0.6)); // w wejściu do domku, we śnie (tu do połowy, bo prześwitywałby kark) i na pleckach kładzie kolce po sobie
    if (klebus) {
      kulka = Math.max(kulka, Math.min(1, klebek * 1.5));
      klebus.visible = klebek > 0.5;
      if (klebus.visible && !klebus.children.length) zwinSie();
      cialo.visible = !klebus.visible;
      const r = lerp(0.86, 1, smoothstep(klebek, 0.5, 1));
      klebus.scale.set(r, r * (1 + Math.sin(t * 2.2) * 0.012), r);
      if (klebus.visible) klebus.children[0].rotation.x = fikol; // turla się
    }
    const bok = Math.abs(boczek), lezy = bryla ? spi : 0, plasko = bryla ? Math.max(spi, nisko) : 0;
    siega *= 1 - (g.glowaSkala[etap] - 1) * 1.5; // maluszek ledwie sięga nad brzeg miski
    const sin = Math.sin, cos = Math.cos, drap = Math.abs(drapie), skrob = sin(t * 38) * drap;
    const swoboda = dt ? (1 - krok * 0.65) * (1 - pije) * (1 - mycie) * (1 - zaslania) * (1 - Math.abs(papa)) * (1 - macha) * (1 - drap) * (1 - spi) * (1 - je) * (1 - siega) * (1 - galop) * (1 - ciag) * (1 - bok) : 0;
    const zy = zycie(dt, { bieg: krok, spi, wech, czujny, gracz, glowa: zwrotGlowy });
    const gX = spr.glX.do(zy.wzrok.x * swoboda - czujny * 0.1, dt) + zy.nos * 0.01, gY = spr.glY.do(zy.wzrok.y * swoboda + skret + boczek * 0.85, dt), gZ = spr.glZ.do(zy.wzrok.z * swoboda, dt);
    zwrotGlowy = gY - skret - boczek * 0.85;
    const zk = spr.skretT.do(clamp(zakret * 0.16, -0.5, 0.5), dt) + wygiecie + drapie * 0.22 + boczek * 0.42;
    const ug = clamp(spr.ugiecie.do(-0.2 * kuli, dt), -0.4, 0.3);

    // całe ciało: sprężynowanie, przechył w zakręcie, otrzepywanie, obrót na plecki
    const drz = otrzep * sin(t * 42), fik = przechyl + drz * 0.2 - zk * 0.18 * krok;
    const rozc = ug + Math.abs(lot) * 0.1;
    cialo.scale.set(1 - rozc * 0.5, 1 + rozc, 1 - rozc * 0.4 + Math.abs(lot) * 0.12);
    cialo.rotation.set(-lot * 0.45, 0, fik);
    cialo.rotation.z += drapie * 0.12 + skrob * 0.015;
    cialo.position.set(sin(fik) * H, (1 - cos(fik)) * H + Math.max(0, lot) * 1.5, g.przesun ?? 0);

    cialo.rotation.x += fikol;

    // kręgosłup
    const oddech = zy.oddech, hop = krok * (1 - galop) * Math.abs(sin(faza + 0.6));
    // susy: 1 = wszystkie łapki wyciągnięte, -1 = zebrane pod brzuszkiem
    const sus = cos(faza + 0.5) * galop, wyciag = galop * 0.11 + sus * 0.16 + ciag * 0.2 + czujny * siad * 0.14;
    ledzwie.position.z = piers.position.z = PIERS * 0.5 * (1 + wyciag);
    szyja.position.z = (SZYJA - PIERS) * (1 + wyciag);
    biodra.position.set(0, H - 0.3 + siad * 0.1 + hop * 0.7 + oddech * 0.06 - kuli * 0.8 - spi * 0.9 + galop * (sin(faza + 0.9) * 0.5 - 0.7) + ciag * 0.7 + czujny * siad * 0.9, BIODRA_Z - galop * 0.6);
    biodra.rotation.set(-(0.6 + 0.24 * czujny) * siad + sin(faza - 0.3) * 0.12 * galop + ciag * 0.26 + bok * 0.12 - ped * 0.1 * (1 - siad) + siega * 0.42 - zwin * 0.3 + sin(faza * 2) * 0.035 * krok * (1 - galop) + macha * sin(t * 5) * 0.1, (sin(faza) * 0.1 * krok) * (1 - galop) - zk * 0.35, sin(faza) * 0.07 * krok * (1 - galop));
    piers.rotation.set(-0.42 * siad + sin(faza + 1.4) * 0.13 * galop + ciag * 0.05 + bok * 0.2 + siega * 0.34 + zwin * 0.55 - sin(faza * 2 + 0.8) * 0.05 * krok * (1 - galop) + oddech * 0.012 + wech * 0.08 + mycie * 0.12, -sin(faza) * 0.16 * krok * (1 - galop) + zk, -sin(faza) * 0.06 * krok * (1 - galop) - drz * 0.1);
    piers.scale.set(1 + oddech * 0.016, 1 + oddech * 0.012, 1);
    biodra.scale.set(1 + oddech * 0.012, 1 + oddech * 0.008, 1); // boki unoszą się przy oddechu
    szyja.rotation.set(0.4 * siad - ciag * 0.4 - (sin(faza - 0.3) * 0.12 + sin(faza + 1.4) * 0.13) * galop + bok * 0.16 + zwin * 0.5 + spi * 0.34 + (wech * 0.16 + mycie * 0.12), zk * 0.8 + gY * 0.45, -drz * 0.12);

    // głowa: wyrównuje pochylenie tułowia, więc pyszczek patrzy przed siebie
    const [sy, sz] = g.glowaSiad ?? [gy - 0.9, gz - 0.5];
    // w galopie główka jest niżej i dalej z przodu, na równi z grzbietem
    glowa.position.set(0, lerp(gy, sy, siad) - spi * 1.5 * NISKO - galop * 1.5 - ciag * 0.6, lerp(gz, sz, siad) - SZYJA + galop * 1.1 + ciag * 0.6);
    glowa.rotation.set(
      (0.58 + 0.12 * czujny) * siad - ziewa * 0.42 - ciag * 0.15 + bok * (0.14 + sin(t * 24) * 0.05) + ped * 0.12 + gX + wech * (0.18 + sin(t * 13) * 0.06) + mycie * (0.18 + sin(t * 9) * 0.12) + pije * sin(t * 12) * 0.05 - sin(faza * 2 + 1.6) * 0.05 * krok * (1 - galop) + lot * 0.2 + macha * 0.25 + je * 0.06 + gryzie * (0.08 + sin(t * 30) * 0.04) - siega * 0.1 - spi * 0.22 + smutek * 0.34 - krzywi * 0.16,
      gY * 0.55 + mycie * sin(t * 2.2) * 0.2,
      mycie * sin(t * 4.5) * 0.2 + radosc * sin(t * 8) * 0.13 - gY * 0.12 + gZ + boczek * 0.3 - drz * 0.25 - drapie * 0.3 + skrob * 0.05 + krzywi * sin(t * 15) * 0.09);

    if (bryla) { // do mycia i jedzenia chyli główkę do łapek
      glowa.rotation.x += mycie * 0.3 + je * 0.06;
      glowa.position.y -= mycie * 0.7 + je * 0.5;
      biodra.rotation.x += je * 0.2; // jedząc garbi się nad chrupką
      piers.rotation.x += je * 0.16;
      szyja.rotation.x -= je * 0.12;
    }

    if (bryla) { // w chodzie idzie nisko, barki i biodra kołyszą się na zmianę, a główka płynie prosto
      const ch = krok * (1 - galop);
      biodra.position.y -= ch * 0.55;
      biodra.position.x = sin(faza + 0.4) * 0.28 * ch;
      biodra.rotation.y += sin(faza) * 0.05 * ch;
      piers.rotation.z += sin(faza + 1.4) * 0.05 * ch;
      glowa.rotation.y += sin(faza) * 0.07 * ch;
      glowa.position.y += ch * 0.35;
      biodra.rotation.z += sin(faza + 0.5) * 0.06 * ch; // miednica opada raz po jednej, raz po drugiej stronie
    }
    if (plasko) { // brzuszek przy ziemi, pierś niżej od bioder, a główka zostaje w poziomie
      biodra.position.y -= lezy * 1.1 + (plasko - lezy) * 1.6;
      piers.rotation.x += plasko * 0.3 * NISKO;
      szyja.rotation.x -= plasko * 0.1;
      glowa.rotation.x -= plasko * 0.2;
      glowa.position.y -= ((plasko - lezy) * 1.5 + lezy * 0.6) * NISKO;
    }
    if (kulka) {
      biodra.rotation.x -= kulka * 0.9;
      piers.rotation.x += kulka * 1.65;
      szyja.rotation.x += kulka * 0.75;
      glowa.rotation.x += kulka * 0.45;
    }
    if (zawrot) { // główka zatacza kółka
      glowa.rotation.z += sin(t * 4.6) * 0.3 * zawrot;
      glowa.rotation.x += cos(t * 4.6) * 0.17 * zawrot;
      piers.rotation.z += sin(t * 4.6 - 0.6) * 0.1 * zawrot;
    }
    if (wspin) { // główka zostaje mniej więcej w poziomie
      biodra.rotation.x -= wspin.kat;
      piers.rotation.x += wspin.zgiecie;
      szyja.rotation.x += wspin.kat * 0.4 - wspin.zgiecie * 0.5;
      glowa.rotation.x += wspin.kat * 0.25;
    }
    // obracając się w miejscu przestępuje z łapki na łapkę; stopa stoi, gdy ciałko się nad nią obraca
    if (bryla) fazaObr += (zakret * dt * Math.PI * 2) / OBROT;
    const drepcze = bryla ? smoothstep(Math.abs(zakret), 0.25, 1.2) * (1 - krok) * (1 - spi) * (1 - Math.min(1, Math.abs(przechyl))) * (wspin ? 0 : 1) : 0;

    if (kes > 0.02) {
      const g3 = (chrupka.geometry = nadgryziony(smak, kesNaGryzy(kes))), { min: d } = wymiary(smak);
      kesek.gora = lerp(kesek.gora, g3.userData.gora, dt ? Math.min(1, dt * 14) : 1);
      kesek.chwyt = Math.max(d.y * 0.62, Math.min(-0.2, kesek.gora - 1.9));
      // bokiem smakołyk bywa węższy
      const b = Math.abs(cos(obrotSmaku)), { max: m } = wymiary(smak);
      kesek.polowa = Math.hypot(szerokosc(smak) * b, m.z * (1 - b)) * SMAK;
    }

    // łapki
    biodra.updateMatrix();
    if (bryla) { // połowę zgięcia przejmują lędźwie
      ledzwie.rotation.set(piers.rotation.x * 0.5, piers.rotation.y * 0.5, piers.rotation.z * 0.5);
      piers.rotation.set(piers.rotation.x * 0.5, piers.rotation.y * 0.5, piers.rotation.z * 0.5);
    }
    ledzwie.updateMatrix();
    piers.updateMatrix();
    M1.multiplyMatrices(biodra.matrix, ledzwie.matrix).multiply(piers.matrix);
    szyja.updateMatrix();
    glowa.updateMatrix();
    M3.multiplyMatrices(M1, szyja.matrix).multiply(glowa.matrix);
    if (fikol) { // toczy się: ziemi dotyka ten kawałek ciałka, który jest akurat najniżej, a środek zostaje nad tym samym miejscem
      const ile = smoothstep(1 - cos(fikol), 0, 0.5);
      let dol = 1e9, sr = 0;
      for (const [m, y, z, r] of [[biodra.matrix, 1, -0.6, 7], [M1, 0.1, -3.4, 6.5], [M1, 0.8, 0.8, 6], [M3, 0.8, -0.4, 5.6]]) {
        ziemia.set(0, y, z).applyMatrix4(m).applyEuler(cialo.rotation);
        dol = Math.min(dol, ziemia.y - r);
        sr += ziemia.z / 4;
      }
      cialo.position.y = lerp(cialo.position.y, -dol, ile);
      cialo.position.z = lerp(cialo.position.z, -sr, ile);
    }
    const dl = bryla ? dlugoscKroku(krok, galop) * smoothstep(krok, 0, 0.3) : g.krok * krok * (1 + SUS * galop), stoi = lerp(bryla ? 0.64 : 0.5, 0.38, galop);
    for (const { stopa, ramie, s } of przednie) {
      const [kz, ky, od] = stawiaj(faza + (bryla ? lerp(s > 0 ? Math.PI * 1.5 : Math.PI / 2, s > 0 ? 0.55 : 0, galop) : s > 0 ? lerp(Math.PI, 0.55, galop) : 0), dl, stoi);
      ziemia.set(s * (rece?.stopa[0] ?? szer) * (1 - spi * 0.25), 0.6 + ky * (1.7 + galop * 0.5) * krok - lot * 0.6, (rece ? rece.stopa[1] + BIODRA_Z : 4.9) + spi * 3.6 + kz + Math.abs(lot) * 2.2 + wech * 0.3 + ky * galop * 2.4 + galop * 0.8 + ciag * 4.6);
      if (czujny && s === zy.lapka) { // znieruchomiał z uniesioną łapką
        const w = czujny * (1 - krok) * (1 - spi);
        ziemia.y += w * 2.1;
        ziemia.z -= w * 0.7;
      }
      // łapki przy brzuszku, a przy myciu przy pyszczku
      // mycie: chwilę liże łapki przy pyszczku, potem kilka razy przeciąga nimi od uszu w dół po policzkach
      const pociera = smoothstep(sin(t * 1.9), -0.45, 0.1), f = pociera * (0.5 + 0.5 * sin(t * 8.5 + s * 0.35)), liz = (1 - pociera) * sin(t * 15 + s) * 0.35;
      const [rx, ry, rz] = rece?.siad ?? [2.1, -5.9, 2.9];
      cel.set(s * (rx + mycie * (f * 2.1 - 0.4)), ry + mycie * (f * 2.7 - 0.7 + liz) + macha * sin(t * 13 + s) * 0.8, rz + mycie * (2.3 + f * 5.2) + sin(t * 2 + s) * 0.12);
      if (je) cel.lerp(ziemia2.set(s * 1.25, -6.6, 5), je);
      // większa główka maluszka wymaga dalej wysuniętych łapek
      const dalej = (g.glowaSkala[etap] - 1) * 7.5 * Math.max(mycie, je);
      cel.y -= dalej * 0.85;
      cel.z += dalej * 0.5;
      cel.applyMatrix4(M1);
      if (bok) { // przytrzymuje futerko łapkami z boku
        ziemia2.set(boczek * (bryla ? 4.4 : 3.4) + s * 1.2, (bryla ? -6.4 : -4.6) + sin(t * 12 + s) * 0.25, 2.6).applyMatrix4(M1);
        cel.lerp(ziemia2, bok);
      }
      ziemia.lerp(cel, Math.max(siad, macha) * (1 - siega));
      if (kulka) ziemia.lerp(ziemia2.set(s * 2.4, -5.6, 3.6).applyMatrix4(M1), kulka);
      if (trzyma) ziemia.x += s * 2 * trzyma, ziemia.z += (1.6 + sin(t * 23 + s) * 0.12) * trzyma;
      if (siega) ziemia.y += siega * 1.6, ziemia.z += siega * 3.4;
      stopa.position.copy(ziemia);
      stopa.rotation.set(Math.max(siad, macha) * 0.5 - mycie * 0.9 - ky * 0.5 * krok, 0, 0);
      if (bryla) {
        stopa.rotation.x += od * 0.45 * krok;
        if (drepcze && siad < 0.5) przestap(stopa, s, 0, drepcze * (1 - siad));
        if (wspin) postaw(stopa, wspin.przod[s < 0 ? 0 : 1]);
        lapkaPrzyGlowie(receB[s < 0 ? 0 : 1], t, mycie, je, przebiera, zaslania);
        if (papa * s > 0.01) { // łapka blisko ciałka, pod policzkiem, wnętrzem do nas; kiwa się głównie sama dłoń (życzenie autora: delikatnie)
          const w = Math.abs(papa), kiwa = sin(t * 10);
          receB[s < 0 ? 0 : 1].objecie = w;
          naGl.set(s * (5.4 + kiwa * 0.35), -4.4, 5.6).applyMatrix4(M3);
          nGl.set(0, 0, -1).transformDirection(M3);
          palceKu.set(s * 0.2 + kiwa * s * 0.35, 1, 0.1).transformDirection(M3);
          M4.makeBasis(bokiem.crossVectors(nGl, palceKu), nGl, palceKu);
          stopa.position.lerp(naGl, w);
          stopa.quaternion.slerp(Qg.setFromRotationMatrix(M4), w);
        }
        continue;
      }
      if (rece) bark.set(s * rece.bark[0], rece.bark[1], rece.bark[2]).applyMatrix4(M1);
      else bark.set(s * szer * 0.95, -1.5, 3.2).applyMatrix4(M1);
      kier.subVectors(stopa.position, bark);
      const d = kier.length();
      ramie.position.copy(bark).addScaledVector(kier, 0.45);
      if (rece) ramie.scale.set(rece.gruby * 0.85, d * 0.5 + 0.5, rece.gruby);
      else ramie.scale.set(1.3, d * 0.5 + 0.7, 1.35);
      ramie.quaternion.setFromUnitVectors(osY, kier.divideScalar(d));
    }
    platki.visible = czapka > 0.5;
    chrupka.visible = kes > 0.02;
    if (chrupka.visible) {
      chrupka.position.addVectors(przednie[0].stopa.position, przednie[1].stopa.position).multiplyScalar(0.5);
      chrupka.quaternion.setFromRotationMatrix(bryla ? M3 : M1).multiply(Qg.setFromEuler(pochylSmaku));
      chrupka.position.addScaledVector(cel.set(0, -kesek.chwyt * SMAK, bryla ? 0 : 0.9).applyQuaternion(chrupka.quaternion), 1);
      chrupka.quaternion.multiply(Qg.setFromAxisAngle(osY, obrotSmaku));
      chrupka.scale.setScalar(SMAK * (1 - wpycha * 0.7));
      if (wpycha) chrupka.position.addScaledVector(cel.set(0, 1.5, -1.2).applyQuaternion(chrupka.quaternion), wpycha);
    }
    czaszka.scale.set(1 + policzki * 0.11 + worek * 0.08, 1, 1);
    for (const p of policzkiB) p.scale.setScalar(1 + policzki * 0.22 + worek * 0.72);
    for (const { stopa, udo, s } of tylne) {
      const [kz, ky, od] = stawiaj(faza + (bryla ? lerp(s > 0 ? Math.PI : 0, Math.PI + (s > 0 ? 0.35 : 0), galop) : s > 0 ? lerp(0, Math.PI + 0.35, galop) : Math.PI), dl, stoi);
      stopa.position.set(s * (rece?.tyl[0] ?? szerT), 0.75 + ky * 1.5 * krok + macha * (1.2 + sin(t * 15 + s * 2)) - zwin * 2.4, (rece ? rece.tyl[1] + BIODRA_Z : -3.8) + siad * 1.7 + kz - Math.abs(lot) * 2.4 - ky * galop * 1.6 - ciag * 0.8);
      if (kulka) stopa.position.lerp(ziemia2.set(s * 3.6, -5.2, 5).applyMatrix4(biodra.matrix), kulka);
      if (trzyma) stopa.position.x += s * 1.3 * trzyma, stopa.position.z -= 1.2 * trzyma;
      stopa.rotation.x = ky * 0.5 * krok + Math.abs(lot) * 0.7 - macha * 0.5;
      if (bryla) {
        stopa.position.y += ky * (1.1 + galop * 1.2) * krok;
        // odbicie: palce zostają na ziemi, a pięta idzie w górę
        const f = (od * 0.75 + ky * 0.25) * krok;
        stopa.rotation.x += f;
        stopa.position.y += sin(f) * PALUCH;
        stopa.position.z += (1 - cos(f)) * PALUCH;
        if (drepcze) przestap(stopa, s, Math.PI, drepcze);
        if (wspin) postaw(stopa, wspin.tyl[s < 0 ? 0 : 1]);
      }
      // drapanie: łapka unosi się w bok pod paszkę i szybko skrobie
      const d = clamp(drapie * s, 0, 1);
      if (udo) udo.visible = d > 0.05;
      if (d <= 0.05) continue;
      cel.set(s * (szer + 2.6 + (bryla ? (g.glowaSkala[etap] - 1) * 9 : 0)), -3.4 + sin(t * 38) * 0.9, 2.4 + sin(t * 38 + 1) * 0.5).applyMatrix4(M1);
      stopa.position.lerp(cel, d);
      stopa.position.x += s * sin(d * Math.PI) * 1.5;
      stopa.rotation.x -= d * 1.25;
      if (bryla) continue;
      bark.set(s * szerT * 0.8, 3.2, -3.6 + siad * 1.7);
      kier.subVectors(stopa.position, bark);
      const dlu = kier.length();
      udo.position.copy(bark).addScaledVector(kier, 0.42);
      udo.scale.set(1.9 * d, dlu * 0.5 + 0.6, 1.9 * d);
      udo.quaternion.setFromUnitVectors(osY, kier.divideScalar(dlu));
    }

    if (bryla) ulozLapki(!!wspin);

    // uszy, wąsy, nosek i ogonek reagują z opóźnieniem
    const klap = spr.ucho.do(-lot * 0.5 - hop * 0.25 - drz * 0.5, dt);
    uszy.forEach((u, i) => {
      const { kier, drga } = zy.ucho(i), s = i ? 1 : -1;
      // nasłuchując stawia uszy, w biegu i we śnie kładzie je po sobie
      u.rotation.x = -0.1 + klap + drga * 0.3 - wech * 0.1 + czujny * 0.16 - krok * 0.22 - galop * 0.2 - ziewa * 0.22 - spi * 0.3 - smutek * 0.7 - krzywi * 0.4;
      if (!zlozone) u.rotation.x -= plasko * 1.1; // kładzie uszka płasko na karku
      u.rotation.y = s * ((g.uszy.obrot ?? 0.35) + kier - czujny * 0.2);
      u.rotation.z = -s * (g.uszy.pochyl - czujny * 0.14 + spi * 0.18);
      if (zlozone) { // składane uszy: kładą się na boki i do tyłu, różowym w dół, futerkiem na zewnątrz (życzenie autora)
        const zloz = Math.max(plasko, (g.uszy.sklad.zawsze ?? wKole) * (1 - cos(przechyl)) * 0.5), sk = g.uszy.sklad.zwez ?? 1;
        u.quaternion.slerp(zlozone[i], zloz);
        u.scale.set(lerp(1, sk, zloz), lerp(1, sk, zloz), 1);
      }
    });
    wasy.forEach(([w, z, s], i) => (w.rotation.z = z + s * (zy.was * (0.09 + (i % 3) * 0.02) + zy.niuch * 0.06)));
    nos.scale.x = nosR[0] * (1 + zy.nos * 0.09 + krzywi * 0.3);
    nos.scale.y = nosR[1] * (1 - zy.nos * 0.07 - krzywi * 0.25);
    nos.position.y = nosY + (bryla ? gryzie * sin(t * 30) * 0.06 : 0) + zy.nos * 0.1 + zy.niuch * 0.06 + krzywi * (0.16 + sin(t * 22) * 0.07); // krzywi: marszczy nosek
    const og = spr.ogon.do(-zk * 0.8, dt);
    ulozOgonek(t, { siad, krok, spi, wychyl: og, radosc, lot, kolo, wKole, promienKola, goni });
    ogon.forEach((o, i) => {
      const n = ogon.length, fala = n > 1 ? 1 / Math.sqrt(n) : 0.6;
      o.rotation.y = (og * 0.8 + sin(t * (2 + krok * 5) - i * 0.7) * 0.28) * fala + (radosc * sin(t * 20) * 0.4) / n;
      o.rotation.x = i ? -0.02 : 0.35 * (n === 1) + siad * (n > 1 ? 0.6 : 0.2) - (n > 1) * 0.35;
    });

    for (const o of galki) o.rotation.set(zy.oko.x, zy.oko.y, 0);
    const wesole = Math.max(radosc, zaslania, mycie, macha, otrzep, drap, bryla ? 0 : je) > 0.5; // żywy chomik je z otwartymi oczami
    const zamkniete = spi > 0.5 || ziewa > 0.45 || bok > 0.6;
    const zamk = wesole || zamkniete ? 1 : Math.max(1 - zy.powieka, smutek * 0.4, ziewa, krzywi * 0.36);
    for (const [o, k, s] of powieki) {
      o.rotation.x = k > 0 ? lerp(-1.15, 0.78, zamk) : lerp(1.45, 0.8, zamk);
      o.rotation.z = k > 0 && !wesole ? -s * smutek * 0.5 * (1 - smoothstep(zamk, 0.6, 0.95)) : 0; // smutne powieki opadają na zewnątrz
    }
    for (const [oko, luk] of oczy) {
      if (bryla) {
        oko.children[0].scale.z = g.oczy.r * lerp(0.8, 0.3, zamk);
        luk.visible = zamk > 0.97;
        luk.position.z = luk.userData.z - 0.25;
        oko.children.forEach((o, i) => (o.visible = !i || zamk < 0.9)); // zamknięte oko to sama powieka i rzęsy
        luk.rotation.z = wesole && !zamkniete ? 0 : Math.PI;
        continue;
      }
      oko.visible = !wesole && !zamkniete;
      luk.visible = wesole || zamkniete;
      luk.rotation.z = zamkniete ? Math.PI : 0; // śpi: powieki w dół, cieszy się: w górę
      oko.scale.y = (0.08 + 0.92 * zy.powieka) * (1 - smutek * 0.45);
    }
    if (buzia) {
      const kat = g.bryla.zuchwa.kat, { jezyk: j, zuchwa: zu, zabki } = buzia;
      const skubie = gryzie * (0.5 + 0.5 * sin(t * 30)), lize = mycie * (1 - smoothstep(sin(t * 1.25), -0.5, 0)), chlipie = pije * (0.5 + 0.5 * sin(t * 12));
      const cmok = 0.5 + 0.5 * sin(t * 15);
      const otw = clamp(Math.max(ziewa * 1.45, skubie * 0.8, lize * (0.6 + 0.15 * cmok), pije * 0.5 + chlipie * 0.15), 0, g.bryla.zuchwa.max ?? 1.45);
      zu.rotation.x = kat * (otw - 1);
      // język: przy lizaniu łapek i piciu wysuwa się i chowa, przy ziewaniu lekko się podwija
      const wysun = Math.max(lize * (0.35 + 0.65 * cmok), chlipie);
      j.scale.set(1, 1, 0.85 + wysun * 0.6);
      j.position.set(0, -0.32 + wysun * 0.05, 1.6 + PYSK * 0.9 + wysun * 1.7);
      j.rotation.x = 0.12 * wysun - ziewa * 0.3;
      j.visible = otw > 0.05;
      zabki.visible = otw > 0.05;
      zabki.scale.y = smoothstep(otw, 0, 0.3);
    }
    paszcza.visible = !bryla && ziewa > 0.04;
    if (paszcza.visible) {
      paszcza.scale.set(0.55 + 0.45 * ziewa, ziewa, 0.4 + 0.6 * ziewa);
      zuchwa.position.y = -3.3 * ziewa; // broda opada razem z pyszczkiem
    }
    linie.forEach((l, i) => { l.visible = (!!bryla || ziewa < 0.12) && (i === 0 || (l === podkowka) === smutek > 0.5); });
    jezyk.visible = !bryla && pije > 0.5;
    jezyk.scale.z = 0.7 + sin(t * 12) * 0.4;
  }
  // płatki trocin na głowie po wyskoku z kopca
  const platki = new T.Group(), czubek = naSkorze(glowaSdf, S, v3(0, 1, 0.3));
  [0xf2cd8a, 0xffe0a8, 0xe3b56c].forEach((kolor, k) => {
    const m = new T.MeshStandardMaterial({ color: kolor, roughness: 1 });
    for (let i = k; i < 9; i += 3) {
      const a = i * 2.4, r = i ? 1.2 + (i % 4) * 0.8 : 0;
      owal(platki, m, [1.5, 0.3, 0.85], [czubek.x + Math.cos(a) * r, czubek.y + 0.7 - r * r * 0.07, czubek.z + Math.sin(a) * r * 0.8]).rotation.set(Math.sin(a * 3) * 0.4, a, Math.cos(a) * 0.45);
    }
  });
  platki.visible = false;
  glowa.add(platki);
  // gdzie jest pyszczek, gdy zwierzątko siedzi (do ustawienia rurki poidełka)
  poza({ siad: 1 });
  grupa.updateMatrixWorld(true);
  const pyszczek = jezyk.getWorldPosition(v3());
  return {
    grupa, poza, pyszczek, skala, dlugiOgon: ogonek.length > 0, zwijaSie: !!g.klebek, naKolce: g.kolce ? 3.2 : 0, // o tyle dalej od bieżni kładzie się na pleckach
    wysokosc: 25 * skala, obrys: g.obrys ?? [[-4, 7.5], [11.5, 7.5]],
    // włoski rysowane tylko z bliska: 0 = wcale, 1 = wszystkie warstwy
    puszek(ile) {
      for (const w of wlos) {
        w.visible = ile > 0;
        w.geometry.instanceCount = Math.max(1, Math.round(14 * ile));
      }
    },
    predkosc: g.predkosc[etap],
    // środek ciałka w świecie, w ostatniej pozie
    srodek(v) { grupa.updateMatrixWorld(true); biodra.getWorldPosition(v); return v.add(piers.getWorldPosition(ziemia2)).multiplyScalar(0.5); },
    // umie wchodzić przez brzeg na łapkach; miejsca bioder [y, z] i łapek [x, y, z], gdy stoi
    wspina: bryla && { doBarku: g.bryla.bark[2] - BIODRA_Z, biodra: [H, BIODRA_Z + (g.przesun ?? 0)], przod: [rece.stopa[0], 0.6, rece.stopa[1] + BIODRA_Z + (g.przesun ?? 0)], tyl: [rece.tyl[0], 0.75, rece.tyl[1] + BIODRA_Z + (g.przesun ?? 0)] },
    krokZaDroge: (droga, galop = 0, krok = 1) => (droga / ((bryla ? dlugoscKroku(krok, galop) : g.krok * (1 + SUS * galop)) * skala)) * Math.PI * 2, // faza chodu z przebytej drogi, żeby łapki się nie ślizgały
    ugnij: (sila = 1) => (spr.ugiecie.v -= 3 * sila), // lądowanie, podskok z radości
    pomaluj,
    usun() {
      grupa.removeFromParent();
      grupa.traverse((o) => {
        if (!o.isMesh) return;
        if (!o.geometry.userData.wspolna) o.geometry.dispose();
        o.skeleton?.dispose();
        o.material.dispose();
      });
    },
  };
}
