// Kolce jeża: jedna dodatkowa siatka na tych samych stawach co skóra (bryla.js), więc jeden rozkaz rysowania.
// Każdy kolec wyrasta z punktu skóry i bierze jego wagi, dlatego jest sztywny, a cały płaszczyk zgina się razem z grzbietem.
import * as T from "../vendor/three.min.js";

const { smoothstep, lerp } = T.MathUtils;
const los = (ziarno) => () => ((ziarno = Math.imul(ziarno ^ (ziarno >>> 15), 2246822519) + 0x6d2b79f5) >>> 0) / 4294967296;

// Przekrój listka: grzbiet na środku, boki ciemniejsze (jak obrys na rysunku autora), spód płaski.
const PRZEKROJ = [[-1, 0, 1], [-0.6, 0.34, 0.12], [0, 0.55, 0], [0.6, 0.34, 0.12], [1, 0, 1], [0, -0.22, 1]];
const WZDLUZ = [[0, 0.62], [0.2, 0.95], [0.45, 1], [0.7, 0.68], [0.88, 0.32], [1, 0.02]];

// opis: { odstep, gdzie(x,y,z) > 0 = tu rosną, kolec(x,y,z,los) → { dl, szer, wstan, kier:[x,y,z], barwa, ciemna, jasna } }
export function zrobKolce(skora, opis) {
  const p = skora.attributes.position, n = skora.attributes.normal, wg = skora.attributes.skinWeight, st = skora.attributes.skinIndex, cechy = skora.userData.cechy; // bez wag i cech: zwykła bryła (kłębek)
  const r = los(7), kolejnosc = [], O = opis.odstep, gesto = opis.gesto ?? (() => 1); // gesto(x, y, z) < 1 = tu rosną gęściej (np. na karku, który się rozciąga)
  for (let i = 0; i < p.count; i++) {
    const c = cechy ? cechy[i * 4] : 0; // rosną tylko na tułowiu (0) i główce (5)
    if ((c === 0 || c === 5) && opis.gdzie(p.getX(i), p.getY(i), p.getZ(i)) > 0) kolejnosc.push(i);
  }
  for (let i = kolejnosc.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kolejnosc[i], kolejnosc[j]] = [kolejnosc[j], kolejnosc[i]]; }
  // równe rozstawienie: nowy kolec tylko tam, gdzie w pobliżu nie ma innego
  const kratka = new Map(), klucz = (a, b, c) => a + b * 200 + c * 40000, wybrane = [];
  for (const i of kolejnosc) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.floor(x / O) + 90, b = Math.floor(y / O) + 90, c = Math.floor(z / O) + 90;
    const od = O * gesto(x, y, z);
    let wolne = true;
    for (let u = -1; u < 2 && wolne; u++) for (let v = -1; v < 2 && wolne; v++) for (let w = -1; w < 2 && wolne; w++)
      for (const j of kratka.get(klucz(a + u, b + v, c + w)) ?? []) if (Math.hypot(p.getX(j) - x, p.getY(j) - y, p.getZ(j) - z) < od) { wolne = false; break; }
    if (!wolne) continue;
    const k = klucz(a, b, c);
    kratka.has(k) ? kratka.get(k).push(i) : kratka.set(k, [i]);
    wybrane.push(i);
  }
  const M = PRZEKROJ.length, W = WZDLUZ.length, pkt = [], lezace = [], kol = [], wagi = [], stawy = [], idx = [];
  const N = new T.Vector3(), D = new T.Vector3(), B = new T.Vector3(), G = new T.Vector3(), q = new T.Vector3(), k = new T.Color();
  for (const i of wybrane) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), o = opis.kolec(x, y, z, r), baza = pkt.length / 3;
    N.set(n.getX(i), n.getY(i), n.getZ(i)).normalize();
    D.set(...o.kier);
    D.addScaledVector(N, -D.dot(N)).normalize();
    B.crossVectors(N, D).normalize(); // w bok
    for (let w = 0; w < W; w++) {
      const [u, gr] = WZDLUZ[w];
      for (const [bok, gora, brzeg] of PRZEKROJ) {
        for (const [ws, cel] of wg ? [[o.wstan, pkt], [Math.min(o.wstan, 0.1), lezace]] : [[o.wstan, pkt]]) { // zwykłe i położone po sobie
          const kat = lerp(ws, ws * 0.45, u); // przy skórze wstaje, dalej kładzie się do tyłu
          G.copy(N).multiplyScalar(Math.cos(kat)).addScaledVector(D, -Math.sin(kat));
          q.set(x, y, z).addScaledVector(N, -0.35 + Math.sin(ws) * u * o.dl * (1 - 0.25 * u)).addScaledVector(D, Math.cos(ws * 0.8) * u * o.dl)
            .addScaledVector(B, bok * gr * o.szer).addScaledVector(G, gora * gr * o.szer);
          cel.push(q.x, q.y, q.z);
        }
        k.copy(o.barwa).lerp(o.ciemna, 0.75 * (1 - smoothstep(u, 0, 0.5))).lerp(o.jasna, (o.czubek ?? 0.55) * smoothstep(u, o.czubek ? 0.5 : 0.3, 0.9) * (1 - brzeg * (o.czubek ? 0.4 : 1))).lerp(o.ciemna, brzeg * (o.czubek ? 0.6 * (1 - u) : 0.6));
        kol.push(k.r, k.g, k.b);
        if (wg) for (let s = 0; s < 4; s++) wagi.push(wg.getComponent(i, s)), stawy.push(st.getComponent(i, s));
      }
      if (w) for (let m = 0; m < M; m++) {
        const a = baza + (w - 1) * M + m, b = baza + (w - 1) * M + ((m + 1) % M);
        idx.push(a, a + M, b, b, a + M, b + M);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pkt, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
  if (wg) {
    geo.morphAttributes.position = [new T.Float32BufferAttribute(lezace, 3)]; // kładzie kolce po sobie: morphTargetInfluences[0]
    geo.setAttribute("skinWeight", new T.Float32BufferAttribute(wagi, 4));
    geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(stawy, 4));
  }
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.userData.ile = wybrane.length;
  return geo;
}

// Sama główka z uszami wycięta z gotowej skóry, z zamkniętą buzią, w układzie od środka główki.
function glowka(skora, { zawias, kat }, srodek) {
  const a = skora.attributes, p = a.position, cechy = skora.userData.cechy, wg = a.skinWeight, st = a.skinIndex, idx = skora.index, nr = new Map(), pkt = [], kol = [], wynik = [];
  const nalezy = (i) => cechy[i * 4] === 1 || cechy[i * 4 + 2] > 0.5;
  for (let t = 0; t < idx.count; t += 3) {
    const f = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
    if (!f.every(nalezy)) continue;
    for (const i of f) {
      if (!nr.has(i)) {
        nr.set(i, pkt.length / 3);
        let w = 0;
        for (let s = 0; s < 4; s++) if (st.getComponent(i, s) === 19) w += wg.getComponent(i, s); // 19 = żuchwa
        const y = p.getY(i) - zawias[1], z = p.getZ(i) - zawias[2], c = Math.cos(-kat * w), n = Math.sin(-kat * w);
        pkt.push(p.getX(i) - srodek.x, y * c - z * n + zawias[1] - srodek.y, y * n + z * c + zawias[2] - srodek.z);
        kol.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i));
      }
      wynik.push(nr.get(i));
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pkt, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
  geo.setIndex(wynik);
  geo.computeVertexNormals();
  return geo;
}

// Jeż zwinięty w kłębek (wzór: zdjęcia od autora): kula z kolców z szerokim okienkiem, a w nim ta sama główka co zwykle,
// z uszami i zamkniętymi oczami, przednie łapki przy policzkach, tylne pod bródką.
// opis: { r, okno: { gora (rad), a, b (połowa szerokości i wysokości w rad) }, glowa: { poz, skala, pochyl }, kolce, barwy: { krem, spod, lapki, poduszki } }
// buzia: { skora, zuchwa, srodek, dodatki: [nosek, uśmiech, zamknięte oczy] } z zwierzatko.js
export function zrobKlebek({ r, okno, glowa, kolce, lapki, barwy }, buzia) {
  const kula = new T.Group(), v = new T.Vector3(), c = new T.Color(), osX = new T.Vector3(1, 0, 0);
  // jak daleko (mniej więcej w radianach) punkt leży poza brzegiem okienka; ujemne = w środku
  const pas = (x, y, z) => {
    v.set(x, y, z).applyAxisAngle(osX, okno.gora).normalize();
    return (Math.hypot(Math.atan2(v.x, v.z) / okno.a, Math.asin(Math.max(-1, Math.min(1, v.y))) / okno.b) - 1) * okno.b;
  };
  const g = new T.SphereGeometry(1, 180, 130), p = g.attributes.position, kol = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 - smoothstep(pas(x, y, z), -0.3, 0.02), R = r * (1 - 0.3 * w);
    p.setXYZ(i, x * R, y * R * 0.94, z * R);
    c.copy(barwy.spod).lerp(barwy.krem, 1 - smoothstep(pas(x, y, z), -0.05, 0.08));
    kol.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
  g.computeVertexNormals();
  const mat = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const dodaj = (rodzic, geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; rodzic.add(o); return o; };
  dodaj(kula, g, mat());
  for (const k of kolce) dodaj(kula, zrobKolce(g, { ...k, gdzie: (x, y, z) => k.pas(pas(x, y, z), x, y, z) }), mat());

  const gl = new T.Group();
  gl.position.set(...glowa.poz);
  gl.rotation.x = glowa.pochyl;
  gl.scale.setScalar(glowa.skala);
  dodaj(gl, glowka(buzia.skora, buzia.zuchwa, buzia.srodek), mat());
  for (const o of buzia.dodatki) { const k = o.clone(); k.visible = true; gl.add(k); }
  kula.add(gl);

  // łapka spodem do nas: dłoń, cztery paluszki i jaśniejsze poduszeczki
  const lapka = new T.MeshStandardMaterial({ color: barwy.lapki, roughness: 0.7 }), poduszka = new T.MeshStandardMaterial({ color: barwy.poduszki, roughness: 0.6 });
  const owal = (rodzic, m, [a, b, d], poz) => { const o = dodaj(rodzic, new T.SphereGeometry(1, 24, 16).scale(a, b, d), m); o.position.set(...poz); return o; };
  for (const { poz, obrot, dl } of lapki) for (const s of [-1, 1]) {
    const l = new T.Group();
    l.position.set(s * poz[0], poz[1], poz[2]);
    l.rotation.set(obrot[0], s * obrot[1], s * obrot[2], "YXZ");
    owal(l, lapka, [0.95, dl, 0.62], [0, 0, 0]);
    owal(l, poduszka, [0.55, 0.42, 0.25], [0, dl * 0.25, 0.48]);
    [-0.52, -0.18, 0.18, 0.52].forEach((q, i) => {
      const w = dl * 0.85 + (i % 3 ? 0.32 : 0.05);
      owal(l, lapka, [0.29, 0.52, 0.3], [q * 1.45, w, 0.12]).rotation.z = -q * 0.7;
      owal(l, poduszka, [0.17, 0.18, 0.12], [q * 1.6, w + 0.18, 0.36]);
    });
    kula.add(l);
  }
  kula.position.y = r * 0.94;
  return kula;
}
