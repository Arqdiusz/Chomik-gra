// Wspólny szkielet małych futrzaków: jedna giętka skóra na kręgosłupie (biodra, pierś, szyja),
// łapki stawiane na ziemi i drobne ruchy (oddech, uszy, wąsy, rozglądanie się).
// Wygląd bierze z opisu w gatunki.js. Przód to +z, ziemia to y = 0.
import * as T from "../vendor/three.min.js";

const OKO = 0x2b1a1c;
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
function skora(sdf, srodek, kolor) {
  const g = new T.SphereGeometry(1, 96, 72), pos = g.attributes.position, nor = g.attributes.normal, col = [];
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
    kolor(p, c);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  return g;
}

const kula = new T.SphereGeometry(1, 24, 18);
kula.userData.wspolna = true;
const kulkaChrupki = new T.SphereGeometry(1.5, 16, 12).scale(1.15, 0.9, 0.9); // chrupka trzymana w łapkach
kulkaChrupki.userData.wspolna = true;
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

const BIODRA_Z = -5, PIERS = 5.5, SZYJA = 10.5; // miejsca stawów wzdłuż kręgosłupa

export function zbudujZwierzatko(g, etap) {
  const skala = g.skala[etap], H = g.biodra;
  const futerko = (inne) => new T.MeshPhysicalMaterial({ roughness: 0.9, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new T.Color(0xffe2bd), ...inne });
  const futroMat = futerko({ vertexColors: true }), gladkie = futerko({ color: g.grzbiet[etap] });
  const roz = new T.MeshStandardMaterial({ color: g.roz, roughness: 0.6 });
  const futro = new T.Color(g.futro[etap]), grzbiet = new T.Color(g.grzbiet[etap]), brzuch = new T.Color(g.brzuch);

  const grupa = new T.Group(), cialo = new T.Group();
  grupa.add(cialo);

  // ── Tułów: skóra przypięta do trzech stawów ──
  const biodra = new T.Bone(), piers = new T.Bone(), szyja = new T.Bone();
  biodra.position.set(0, H, BIODRA_Z);
  piers.position.set(0, 0, PIERS);
  szyja.position.set(0, 0, SZYJA - PIERS);
  biodra.add(piers);
  piers.add(szyja);
  const geo = skora(ksztalt(g.tulow, 3), v3(0, 0, 4), (p, c) => {
    c.copy(futro).lerp(grzbiet, smoothstep(p.y, 2.5, 6) * 0.9);
    c.lerp(brzuch, smoothstep(-p.y + p.z * 0.1 - Math.abs(p.x) * 0.25, 0.9, 2));
  });
  const wagi = [], stawy = [];
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const z = geo.attributes.position.getZ(i), a = smoothstep(z, 1, 9), b = smoothstep(z, 8.5, 13);
    wagi.push(1 - a, a * (1 - b), a * b, 0);
    stawy.push(0, 1, 2, 0);
  }
  geo.setAttribute("skinWeight", new T.Float32BufferAttribute(wagi, 4));
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(stawy, 4));
  geo.translate(0, H, BIODRA_Z);
  const tulow = new T.SkinnedMesh(geo, futroMat);
  tulow.castShadow = true;
  tulow.frustumCulled = false;
  cialo.add(biodra, tulow);
  cialo.updateMatrixWorld(true);
  tulow.bind(new T.Skeleton([biodra, piers, szyja]));

  // ── Ogonek z członów, żeby falował ──
  const ogon = [], dlC = g.ogon.dlugosc / g.ogon.czlony;
  const nasada = naSkorze(ksztalt(g.tulow, 3), v3(), v3(0, -0.08, -1), -0.5);
  for (let i = 0, rodzic = biodra; i < g.ogon.czlony; i++) {
    const o = new T.Group(), r = g.ogon.grubosc * (1 - (i / g.ogon.czlony) * 0.65);
    if (i) o.position.z = -dlC; else o.position.copy(nasada);
    const m = new T.Mesh(new T.CapsuleGeometry(r, dlC, 6, 12).rotateX(Math.PI / 2).translate(0, 0, -dlC / 2), roz);
    m.castShadow = true;
    o.add(m);
    rodzic.add(o);
    ogon.push(o);
    rodzic = o;
  }

  // ── Głowa ──
  const glowa = new T.Group(), S = v3();
  const [, gy, gz] = g.glowaPoz;
  glowa.scale.setScalar(g.glowaSkala[etap]);
  glowa.position.set(0, gy, gz - SZYJA);
  szyja.add(glowa);
  const glowaSdf = ksztalt(g.glowa, 2.4);
  const czaszka = new T.Mesh(skora(glowaSdf, S, (p, c) => {
    c.copy(futro).lerp(grzbiet, smoothstep(p.y - p.z * 0.35, 1.5, 4.5) * 0.8);
    const policzki = smoothstep(-p.y + Math.max(0, p.z) * 0.22 - 0.1, 0.4, 1.3);
    const strzalka = smoothstep(1.35 - p.y * 0.2 - Math.abs(p.x), 0, 0.45) * smoothstep(p.z, 0, 2);
    c.lerp(brzuch, Math.max(policzki, strzalka * g.strzalka[etap]));
  }), futroMat);
  czaszka.castShadow = true;
  glowa.add(czaszka);

  const okoMat = new T.MeshStandardMaterial({ color: OKO, roughness: 0.12 }), blik = new T.MeshBasicMaterial({ color: 0xffffff });
  const rumieniec = new T.MeshStandardMaterial({ color: 0xff9aae, transparent: true, opacity: 0.6, roughness: 1 });
  const wasMat = new T.MeshBasicMaterial({ color: 0xb98a68 });
  const oczy = [], uszy = [], wasy = [];
  for (const s of [-1, 1]) {
    // oko patrzy w bok i do przodu, jak u gryzonia
    const [ox, oy, oz] = g.oczy.kier, r = g.oczy.r;
    const oko = new T.Group();
    oko.position.copy(naSkorze(glowaSdf, S, v3(s * ox, oy, oz), -0.2));
    oko.rotation.set(-0.22, s * 0.62, 0, "YXZ");
    owal(oko, okoMat, [r, r * 1.12, 0.8], [0, 0, 0]);
    owal(oko, blik, [0.42, 0.45, 0.2], [-0.35, 0.55, 0.66]);
    owal(oko, blik, [0.17, 0.17, 0.1], [0.4, -0.45, 0.68]);
    const luk = new T.Mesh(new T.TorusGeometry(0.95, 0.2, 10, 20, Math.PI), okoMat); // wesołe, zamknięte oko
    luk.position.copy(oko.position).add(v3(s * 0.25, -0.2, 0.55));
    luk.rotation.copy(oko.rotation);
    glowa.add(oko, luk);
    oczy.push([oko, luk]);

    const ucho = new T.Group(), [ux, uy, uz] = g.uszy.kier, [ua, ub] = g.uszy.r;
    ucho.position.copy(naSkorze(glowaSdf, S, v3(s * ux, uy, uz), -0.6));
    ucho.rotation.set(-0.1, s * 0.35, -s * g.uszy.pochyl);
    owal(ucho, gladkie, [ua, ub, 0.6], [0, ub * 0.72, 0]);
    owal(ucho, roz, [ua * 0.66, ub * 0.69, 0.35], [0, ub * 0.69, 0.38]);
    glowa.add(ucho);
    uszy.push(ucho);

    owal(glowa, rumieniec, [1.05, 0.7, 0.25], naSkorze(glowaSdf, S, v3(s * 0.85, -0.22, 0.75), -0.05).toArray()).rotation.y = s * 0.85;

    for (const [kat, dl] of [[0.28, 0.95], [0.02, 1.04], [-0.25, 0.9]]) {
      const d = dl * g.wasy, was = new T.Mesh(new T.CylinderGeometry(0.02, 0.055, d, 5).translate(0, d / 2, 0), wasMat);
      was.position.copy(naSkorze(glowaSdf, S, v3(s * 0.32, -0.24 + kat * 0.2, 1), -0.1));
      was.rotation.set(0.15, 0, -s * (Math.PI / 2 - kat));
      glowa.add(was);
      wasy.push([was, was.rotation.z, s]);
    }
    const usmiech = new T.Mesh(new T.TorusGeometry(0.5, 0.1, 8, 14, Math.PI), okoMat);
    usmiech.position.copy(naSkorze(glowaSdf, S, v3(s * 0.075, -0.3, 1)));
    usmiech.rotation.set(0.25, s * 0.2, Math.PI);
    glowa.add(usmiech);
  }
  const nos = owal(glowa, roz, [0.75, 0.52, 0.5], naSkorze(glowaSdf, S, v3(0, -0.1, 1)).toArray()), nosY = nos.position.y;
  const jezyk = owal(glowa, new T.MeshStandardMaterial({ color: 0xff7f98 }), [0.45, 0.2, 0.9], naSkorze(glowaSdf, S, v3(0, -0.36, 1), 0.1).toArray());

  // ── Łapki: stopa staje w wyliczonym miejscu, a ramię rozciąga się od barku do stopy ──
  const paluszki = (l, y, z, r, szer) => [-1, 0, 1].forEach((i) => owal(l, roz, [r, r * 0.8, r * 1.2], [i * szer, y, z - Math.abs(i) * 0.2]));
  const ramieMat = new T.MeshStandardMaterial({ color: etap ? g.brzuch : g.futro[0], roughness: 0.9 });
  const przednie = [], tylne = [], szer = g.tulow[1][1][0] * 0.56, szerT = g.tulow[0][1][0] * 0.72;
  for (const s of [-1, 1]) {
    const stopa = new T.Group(), ramie = new T.Mesh(kula, ramieMat);
    ramie.castShadow = true;
    owal(stopa, roz, [1, 0.65, 1.25], [0, 0, 0]);
    paluszki(stopa, -0.05, 1.05, 0.38, 0.6);
    cialo.add(stopa, ramie);
    przednie.push({ stopa, ramie, s });
    const tyl = new T.Group();
    tyl.rotation.y = s * 0.2;
    owal(tyl, roz, [1.35, 0.8, 2.8], [0, 0, 0.6]);
    paluszki(tyl, -0.1, 3.2, 0.5, 0.8);
    // udo widać tylko wtedy, gdy łapka sięga pod paszkę
    const udo = new T.Mesh(kula, ramieMat);
    udo.castShadow = true;
    udo.visible = false;
    cialo.add(tyl, udo);
    tylne.push({ stopa: tyl, udo, s });
  }
  const chrupka = owal(cialo, new T.MeshStandardMaterial({ color: 0xf2a65a, roughness: 0.7 }), [1, 1, 1], [0, 0, 0]);
  chrupka.geometry = kulkaChrupki;
  chrupka.visible = false;
  grupa.scale.setScalar(skala);

  // ── Ruch ──
  const spr = { ugiecie: sprezyna(320, 15), skretT: sprezyna(70, 13), glX: sprezyna(110, 15), glY: sprezyna(110, 15), ucho: sprezyna(220, 11), ogon: sprezyna(30, 6) };
  const spojrz = { x: 0, y: 0, za: 0 };
  const M1 = new T.Matrix4(), M2 = new T.Matrix4(), bark = v3(), cel = v3(), ziemia = v3(), ziemia2 = v3(), osY = v3(0, 1, 0), kier = v3();
  // krok jednej łapki: połowę czasu stoi na ziemi i cofa się względem ciała, potem przenosi się do przodu
  const stawiaj = (faza, dl) => {
    const f = (((faza / (Math.PI * 2)) % 1) + 1) % 1;
    if (f < 0.5) return [dl * (0.5 - f * 2), 0];
    const u = (f - 0.5) * 2;
    return [dl * (smoothstep(u, 0, 1) - 0.5), Math.sin(u * Math.PI)];
  };

  // Wszystkie wartości 0..1, chyba że napisano inaczej:
  // siad 0 = na czterech łapkach, 1 = słupek; krok = siła chodu, faza w radianach (krokZaDroge);
  // mycie, wech, pije, radosc, kuli (przysiad przed skokiem), macha (łapki w powietrzu), otrzep;
  // zakret = prędkość skręcania rad/s, lot = -1..1 opadanie/wznoszenie, przechyl = obrót na bok/plecy w rad,
  // wygiecie = wygięcie kręgosłupa w bok w rad, skret = dokąd zwrócona głowa w rad,
  // siega = pochyla się po jedzenie, je = trzyma chrupkę w łapkach i skubie, kes = 0..1 ile chrupki zostało, policzki = 0..1 wypchane,
  // spi = leży na brzuszku z pyszczkiem na łapkach i zamkniętymi oczami,
  // drapie = -1..1 tylna łapka drapie pod paszką (znak: która strona), zwin = zwinięcie brzuszkiem do środka
  function poza({ t = 0, siad = 0, krok = 0, faza = 0, mycie = 0, wech = 0, pije = 0, radosc = 0, kuli = 0, macha = 0, otrzep = 0,
    zakret = 0, lot = 0, przechyl = 0, wygiecie = 0, skret = 0, drapie = 0, zwin = 0, spi = 0, siega = 0, je = 0, kes = 0, policzki = 0 }, dt = 0) {
    siega *= 1 - (g.glowaSkala[etap] - 1) * 1.5; // maluszek ledwie sięga nad brzeg miski
    const sin = Math.sin, cos = Math.cos, drap = Math.abs(drapie), skrob = sin(t * 38) * drap;
    // rozglądanie się: szybkie, krótkie ruchy głowy i chwila bezruchu
    if ((spojrz.za -= dt) < 0) {
      spojrz.za = 0.5 + Math.random() * 1.8;
      spojrz.y = (Math.random() * 2 - 1) * 0.55;
      spojrz.x = (Math.random() * 2 - 1) * 0.16;
    }
    const swoboda = dt ? (1 - krok * 0.65) * (1 - pije) * (1 - mycie) * (1 - macha) * (1 - drap) * (1 - spi) * (1 - je) * (1 - siega) : 0;
    const gX = spr.glX.do(spojrz.x * swoboda, dt), gY = spr.glY.do(spojrz.y * swoboda + skret, dt);
    const zk = spr.skretT.do(clamp(zakret * 0.16, -0.5, 0.5), dt) + wygiecie + drapie * 0.22;
    const ug = clamp(spr.ugiecie.do(-0.2 * kuli, dt), -0.4, 0.3);

    // całe ciało: sprężynowanie, przechył w zakręcie, otrzepywanie, obrót na plecki
    const drz = otrzep * sin(t * 42), fik = przechyl + drz * 0.2 - zk * 0.18 * krok;
    const rozc = ug + Math.abs(lot) * 0.1;
    cialo.scale.set(1 - rozc * 0.5, 1 + rozc, 1 - rozc * 0.4 + Math.abs(lot) * 0.12);
    cialo.rotation.set(-lot * 0.45, 0, fik);
    cialo.rotation.z += drapie * 0.12 + skrob * 0.015;
    cialo.position.set(sin(fik) * H, (1 - cos(fik)) * H + Math.max(0, lot) * 1.5, 0);

    // kręgosłup
    const oddech = sin(t * (3.2 - spi * 1.4 + krok * 4)) * (1 + spi * 1.6), hop = krok * Math.abs(sin(faza + 0.6));
    biodra.position.set(0, H - 0.3 + siad * 0.1 + hop * 0.7 + oddech * 0.06 - kuli * 0.8 - spi * 0.9, BIODRA_Z);
    biodra.rotation.set(-0.6 * siad + siega * 0.42 - zwin * 0.3 + sin(faza * 2) * 0.035 * krok + macha * sin(t * 5) * 0.1, sin(faza) * 0.1 * krok - zk * 0.35, sin(faza) * 0.07 * krok);
    piers.rotation.set(-0.42 * siad + siega * 0.34 + zwin * 0.55 - sin(faza * 2 + 0.8) * 0.05 * krok + oddech * 0.012 + wech * 0.08 + mycie * 0.12, -sin(faza) * 0.16 * krok + zk, -sin(faza) * 0.06 * krok - drz * 0.1);
    piers.scale.setScalar(1 + oddech * 0.013);
    szyja.rotation.set(0.4 * siad + zwin * 0.5 + spi * 0.34 + (wech * 0.16 + mycie * 0.12), zk * 0.8 + gY * 0.45, -drz * 0.12);

    // głowa: wyrównuje pochylenie tułowia, więc pyszczek patrzy przed siebie
    glowa.position.set(0, gy - siad * 0.9 - spi * 1.5, gz - SZYJA - siad * 0.5);
    glowa.rotation.set(
      0.58 * siad + gX + wech * (0.18 + sin(t * 13) * 0.06) + mycie * (0.18 + sin(t * 9) * 0.12) + pije * sin(t * 12) * 0.05 - sin(faza * 2 + 1.6) * 0.05 * krok + lot * 0.2 + macha * 0.25 + je * (0.12 + sin(t * 21) * 0.045) - siega * 0.1 - spi * 0.22,
      gY * 0.55 + mycie * sin(t * 2.2) * 0.2,
      mycie * sin(t * 4.5) * 0.2 + radosc * sin(t * 8) * 0.13 - gY * 0.12 - drz * 0.25 - drapie * 0.3 + skrob * 0.05);

    // łapki
    biodra.updateMatrix();
    piers.updateMatrix();
    M1.multiplyMatrices(biodra.matrix, piers.matrix);
    const dl = (g.krok / 2) * krok;
    for (const { stopa, ramie, s } of przednie) {
      const [kz, ky] = stawiaj(faza + (s > 0 ? Math.PI : 0), dl);
      ziemia.set(s * szer * (1 - spi * 0.25), 0.6 + ky * 1.7 * krok - lot * 0.6, 4.9 + spi * 3.6 + kz + Math.abs(lot) * 2.2 + wech * 0.3);
      // łapki przy brzuszku, a przy myciu przy pyszczku
      // mycie: chwilę liże łapki przy pyszczku, potem kilka razy przeciąga nimi od uszu w dół po policzkach
      const pociera = smoothstep(sin(t * 1.9), -0.45, 0.1), f = pociera * (0.5 + 0.5 * sin(t * 8.5 + s * 0.35)), liz = (1 - pociera) * sin(t * 15 + s) * 0.35;
      cel.set(s * (2.1 + mycie * (f * 2.1 - 0.4)), -5.9 + mycie * (f * 2.7 - 0.7 + liz) + macha * sin(t * 13 + s) * 0.8, 2.9 + mycie * (2.3 + f * 5.2) + sin(t * 2 + s) * 0.12);
      if (je) cel.lerp(ziemia2.set(s * 1.25, -6.6 + sin(t * 21) * 0.12, 5), je);
      // większa główka maluszka wymaga dalej wysuniętych łapek
      const dalej = (g.glowaSkala[etap] - 1) * 7.5 * Math.max(mycie, je);
      cel.y -= dalej * 0.85;
      cel.z += dalej * 0.5;
      cel.applyMatrix4(M1);
      ziemia.lerp(cel, Math.max(siad, macha) * (1 - siega));
      if (siega) ziemia.y += siega * 1.6, ziemia.z += siega * 3.4;
      stopa.position.copy(ziemia);
      stopa.rotation.set(Math.max(siad, macha) * 0.5 - mycie * 0.9 - ky * 0.5 * krok, 0, 0);
      bark.set(s * szer * 0.95, -1.5, 3.2).applyMatrix4(M1);
      kier.subVectors(stopa.position, bark);
      const d = kier.length();
      ramie.position.copy(bark).addScaledVector(kier, 0.45);
      ramie.scale.set(1.3, d * 0.5 + 0.7, 1.35);
      ramie.quaternion.setFromUnitVectors(osY, kier.divideScalar(d));
    }
    chrupka.visible = kes > 0.02;
    if (chrupka.visible) {
      chrupka.position.addVectors(przednie[0].stopa.position, przednie[1].stopa.position).multiplyScalar(0.5);
      chrupka.position.addScaledVector(cel.set(0, -0.5, 0.9).applyQuaternion(biodra.quaternion), 1);
      chrupka.scale.setScalar(0.45 + 0.55 * kes);
    }
    czaszka.scale.set(1 + policzki * 0.11, 1, 1);
    for (const { stopa, udo, s } of tylne) {
      const [kz, ky] = stawiaj(faza + (s > 0 ? 0 : Math.PI), dl);
      stopa.position.set(s * szerT, 0.75 + ky * 1.5 * krok + macha * (1.2 + sin(t * 15 + s * 2)) - zwin * 2.4, -3.8 + siad * 1.7 + kz - Math.abs(lot) * 2.4);
      stopa.rotation.x = ky * 0.5 * krok + Math.abs(lot) * 0.7 - macha * 0.5;
      // drapanie: łapka unosi się w bok pod paszkę i szybko skrobie
      const d = clamp(drapie * s, 0, 1);
      udo.visible = d > 0.05;
      if (!udo.visible) continue;
      cel.set(s * (szer + 2.6), -3.4 + sin(t * 38) * 0.9, 2.4 + sin(t * 38 + 1) * 0.5).applyMatrix4(M1);
      stopa.position.lerp(cel, d);
      stopa.position.x += s * sin(d * Math.PI) * 1.5;
      stopa.rotation.x -= d * 1.25;
      bark.set(s * szerT * 0.8, 3.2, -3.6 + siad * 1.7);
      kier.subVectors(stopa.position, bark);
      const dlu = kier.length();
      udo.position.copy(bark).addScaledVector(kier, 0.42);
      udo.scale.set(1.9 * d, dlu * 0.5 + 0.6, 1.9 * d);
      udo.quaternion.setFromUnitVectors(osY, kier.divideScalar(dlu));
    }

    // uszy, wąsy, nosek i ogonek reagują z opóźnieniem
    const klap = spr.ucho.do(-lot * 0.5 - hop * 0.25 - drz * 0.5, dt);
    uszy.forEach((u, i) => {
      const drgnij = Math.max(0, sin(t * 1.3 + i * 0.4) - 0.96) * 8 * sin(t * 40) * 0.3;
      u.rotation.x = -0.1 + klap + drgnij - wech * 0.1;
    });
    const wasT = sin(t * 17) * (0.05 + wech * 0.1);
    for (const [w, z, s] of wasy) w.rotation.z = z + s * wasT;
    nos.scale.x = 0.75 + sin(t * 14) * (0.05 + wech * 0.06);
    nos.position.y = nosY + sin(t * 14) * (0.05 + wech * 0.1);
    const og = spr.ogon.do(-zk * 0.8, dt);
    ogon.forEach((o, i) => {
      const n = ogon.length, fala = n > 1 ? 1 / Math.sqrt(n) : 0.6;
      o.rotation.y = (og * 0.8 + sin(t * (2 + krok * 5) - i * 0.7) * 0.28) * fala + (radosc * sin(t * 20) * 0.4) / n;
      o.rotation.x = i ? -0.02 : 0.35 * (n === 1) + siad * (n > 1 ? 0.6 : 0.2) - (n > 1) * 0.35;
    });

    const mruga = t % 3.7 < 0.13 || t % 9.1 < 0.1 ? 0.1 : 1;
    const wesole = Math.max(radosc, mycie, macha, otrzep, drap, je) > 0.5;
    const zamkniete = spi > 0.5;
    for (const [oko, luk] of oczy) {
      oko.visible = !wesole && !zamkniete;
      luk.visible = wesole || zamkniete;
      luk.rotation.z = zamkniete ? Math.PI : 0; // śpi: powieki w dół, cieszy się: w górę
      oko.scale.y = mruga;
    }
    jezyk.visible = pije > 0.5;
    jezyk.scale.z = 0.7 + sin(t * 12) * 0.4;
  }
  // gdzie jest pyszczek, gdy zwierzątko siedzi (do ustawienia rurki poidełka)
  poza({ siad: 1 });
  grupa.updateMatrixWorld(true);
  const pyszczek = jezyk.getWorldPosition(v3());
  return {
    grupa, poza, pyszczek, skala, wysokosc: 25 * skala,
    predkosc: g.predkosc[etap],
    krokZaDroge: (droga) => (droga / (g.krok * skala)) * Math.PI * 2, // faza chodu z przebytej drogi, żeby łapki się nie ślizgały
    ugnij: (sila = 1) => (spr.ugiecie.v -= 3 * sila), // lądowanie, podskok z radości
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
