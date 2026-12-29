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
  const M = PRZEKROJ.length, W = WZDLUZ.length, pkt = [], kol = [], wagi = [], stawy = [], idx = [];
  const N = new T.Vector3(), D = new T.Vector3(), B = new T.Vector3(), G = new T.Vector3(), q = new T.Vector3(), k = new T.Color();
  for (const i of wybrane) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), o = opis.kolec(x, y, z, r), baza = pkt.length / 3;
    N.set(n.getX(i), n.getY(i), n.getZ(i)).normalize();
    D.set(...o.kier);
    D.addScaledVector(N, -D.dot(N)).normalize();
    B.crossVectors(N, D).normalize(); // w bok
    for (let w = 0; w < W; w++) {
      const [u, gr] = WZDLUZ[w], kat = lerp(o.wstan, o.wstan * 0.45, u); // przy skórze wstaje, dalej kładzie się do tyłu
      G.copy(N).multiplyScalar(Math.cos(kat)).addScaledVector(D, -Math.sin(kat));
      for (const [bok, gora, brzeg] of PRZEKROJ) {
        q.set(x, y, z).addScaledVector(N, -0.35 + Math.sin(o.wstan) * u * o.dl * (1 - 0.25 * u)).addScaledVector(D, Math.cos(o.wstan * 0.8) * u * o.dl)
          .addScaledVector(B, bok * gr * o.szer).addScaledVector(G, gora * gr * o.szer);
        pkt.push(q.x, q.y, q.z);
        k.copy(o.barwa).lerp(o.ciemna, 0.75 * (1 - smoothstep(u, 0, 0.5))).lerp(o.jasna, 0.55 * smoothstep(u, 0.3, 0.9) * (1 - brzeg)).lerp(o.ciemna, brzeg * 0.6);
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
    geo.setAttribute("skinWeight", new T.Float32BufferAttribute(wagi, 4));
    geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(stawy, 4));
  }
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.userData.ile = wybrane.length;
  return geo;
}

// Jeż zwinięty w kłębek: kula z kolców z okienkiem, z którego wystają nosek, zamknięte oczy i łapki.
// opis: { r, okno: [kierunek], kat (jak duże okienko), kolce: [opisy jak wyżej], barwy: { krem, spod, nos, lapki, kreska, rumieniec } }
export function zrobKlebek({ r, okno, kat, kolce, barwy }) {
  const grupa = new T.Group(), kula = new T.Group(), f = new T.Vector3(...okno).normalize(), v = new T.Vector3(), c = new T.Color();
  const g = new T.SphereGeometry(1, 160, 110), p = g.attributes.position, kol = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const a = v.angleTo(f), w = 1 - smoothstep(a, kat, kat + 0.12);
    v.multiplyScalar(r * (1 - 0.09 * w));
    p.setXYZ(i, v.x, v.y * 0.95, v.z);
    c.copy(barwy.spod).lerp(barwy.krem, w);
    kol.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(kol, 3));
  g.computeVertexNormals();
  const mat = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const dodaj = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; kula.add(o); return o; };
  dodaj(g, mat());
  for (const k of kolce) dodaj(zrobKolce(g, { ...k, gdzie: (x, y, z) => k.pas(v.set(x, y, z).angleTo(f) - kat) }), mat());
  // buzia w okienku; x, y to przesunięcie od środka okienka
  const naBuzi = (o, x, y, wysun) => {
    v.copy(f).multiplyScalar(r).add(new T.Vector3(x, y, 0)).normalize().multiplyScalar(r * 0.91 + wysun);
    o.position.set(v.x, v.y * 0.95, v.z);
    o.lookAt(v.multiplyScalar(2));
    kula.add(o);
    return o;
  };
  const gladki = (kolor, roughness = 0.8) => new T.MeshStandardMaterial({ color: kolor, roughness });
  const owal = (kolor, a, b, d, rough) => { const o = new T.Mesh(new T.SphereGeometry(1, 28, 20).scale(a, b, d), gladki(kolor, rough)); o.castShadow = true; return o; };
  naBuzi(owal(barwy.krem, 2, 1.7, 1.5), 0, -0.35, -0.1);
  naBuzi(owal(barwy.nos, 1, 0.8, 0.75, 0.28), 0, 0.15, 1.5);
  for (const s of [-1, 1]) {
    naBuzi(new T.Mesh(new T.TorusGeometry(0.85, 0.15, 10, 20, Math.PI).rotateZ(Math.PI), gladki(barwy.kreska)), s * 2.55, 1.35, 0.05);
    naBuzi(owal(barwy.rumieniec, 0.95, 0.65, 0.12), s * 3.1, -0.35, -0.02);
    const l = naBuzi(new T.Group(), s * 1.75, -3.1, 0.15);
    l.add(owal(barwy.lapki, 1.05, 0.8, 0.8));
    for (const q of [-1, 0, 1]) { const o = owal(barwy.lapki, 0.33, 0.5, 0.36); o.position.set(q * 0.55, 0.65 - Math.abs(q) * 0.12, 0.35); l.add(o); }
  }
  grupa.add(kula);
  kula.position.y = r * 0.95;
  grupa.visible = false;
  return grupa;
}
