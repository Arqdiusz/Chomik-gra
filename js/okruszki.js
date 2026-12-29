// Okruszki i łupinki: lecą z pyszczka przy skubaniu i zostają na trocinach koło miski, aż ktoś je zamiecie palcem.
// Leżące pamięta opieka.stan.okruszki jako [x, z, smakołyk, łupinka 0/1].
import * as T from "../vendor/three.min.js";
import { wys } from "./klatka.js?v=80";
import { SMAKOLYKI, OKRUCHY } from "./smakolyki.js?v=80";

const ILE = 72; // tyle naraz w locie i na ziemi
export const NAJWIECEJ = 40;
const los = (a, b) => a + Math.random() * (b - a);

export function noweOkruszki(scena, opieka, miska) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.7, side: T.DoubleSide }), kolor = new T.Color(), o = new T.Object3D();
  const siatka = (g) => {
    const m = new T.InstancedMesh(g, mat, ILE);
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    m.setColorAt(0, kolor.set(0xffffff));
    scena.add(m);
    return m;
  };
  // okruszek to obła grudka, łupinka to wygięta miseczka
  const siatki = [siatka(new T.SphereGeometry(0.75, 10, 7).scale(1.2, 0.75, 1)), siatka(new T.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.42).translate(0, -0.45, 0).scale(1.75, 1.15, 1.1))];
  const lista = []; // { x, y, z, vx, vy, vz, smak, lupina, skala, obr, lezy, znika, wpis }
  const poza = (d) => Object.assign(d, { skala: los(0.75, 1.15) * d.duzy, obr: los(0, 6), pochyl: los(-0.35, 0.35) });
  const wczytaj = () => { for (const w of opieka.stan.okruszki) lista.push(poza({ x: w[0], z: w[1], y: 0, smak: SMAKOLYKI[w[2]] ?? SMAKOLYKI[0], lupina: w[3], duzy: 1, lezy: true, znika: 1, wpis: w })); };
  wczytaj();

  function zdmuchnij(d, kx, kz) { // zmieciony: podskakuje i znika w locie
    opieka.zgubOkruszek(d.wpis);
    Object.assign(d, { wpis: null, lezy: false, znika: 0.55, vx: kx * los(8, 20) + los(-6, 6), vz: kz * los(8, 20) + los(-6, 6), vy: los(12, 24) });
  }
  return {
    // inne zwierzątko ma własne okruszki
    odNowa() { lista.length = 0; wczytaj(); },
    // z pyszczka w stronę `kat`; `zostaje` = po upadku leży, inaczej po chwili znika
    sypnij(x, y, z, kat, smak, duzy, zostaje) {
      if (lista.length >= ILE) return;
      // przy misce rozsypują się szerzej i w bok, żeby było je widać zza miski
      const a = kat + los(-0.9, 0.9), v = los(1, 5), vy = los(0, 6), lot = (vy + Math.sqrt(vy * vy + 140 * Math.max(0.5, y - wys(x, z)))) / 70;
      const vx = zostaje ? los(0, 13) / lot : Math.sin(a) * v, vz = zostaje ? los(-5, 9) / lot : Math.cos(a) * v;
      lista.push(poza({ x, y, z, vx, vz, vy, smak, lupina: +(Math.random() < OKRUCHY[smak].lupiny), duzy: 0.7 + 0.3 * duzy, zostaje, lezy: false, znika: zostaje ? 1 : 0.9, wpis: null }));
    },
    get ile() { return opieka.stan.okruszki.length; },
    // środek leżących, dla dymka
    srodek() {
      const l = opieka.stan.okruszki, s = l.reduce((a, [x, z]) => [a[0] + x, a[1] + z], [0, 0]);
      return [s[0] / l.length, s[1] / l.length];
    },
    // zmiata okruszki w promieniu r (domyślnie wszystkie) i zwraca, ile ich było
    zamiec(x, z, r = Infinity) {
      let n = 0;
      for (const d of lista) {
        if (!d.wpis) continue;
        const dx = d.x - x, dz = d.z - z, l = Math.hypot(dx, dz);
        if (l > r) continue;
        zdmuchnij(d, dx / (l || 1), dz / (l || 1));
        n++;
      }
      return n;
    },
    ruch(dt) {
      const n = [0, 0];
      for (let i = lista.length - 1; i >= 0; i--) {
        const d = lista[i];
        if (!d.lezy) {
          d.vy -= 70 * dt;
          d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
          d.obr += dt * 7;
          if (d.znika < 1) d.znika -= dt;
          const dol = wys(d.x, d.z);
          if (d.zostaje !== undefined && d.y < dol) { // spadł
            if (d.zostaje && opieka.stan.okruszki.length < NAJWIECEJ) {
              const mx = d.x - miska.x, mz = d.z - miska.z, ml = Math.hypot(mx, mz) || 1, odl = Math.max(ml, los(10.5, 12.5)); // nie wpada pod samą miskę
              d.x = miska.x + (mx / ml) * odl;
              d.z = miska.z + (mz / ml) * odl;
              d.wpis = [+d.x.toFixed(1), +d.z.toFixed(1), SMAKOLYKI.indexOf(d.smak), d.lupina];
              opieka.stan.okruszki.push(d.wpis);
            } else d.znika = Math.min(d.znika, 0.5);
            d.lezy = true;
            d.zostaje = undefined;
          }
        } else if (!d.wpis) d.znika -= dt;
        if (d.znika <= 0) { lista.splice(i, 1); continue; }
        const k = d.lupina, j = n[k]++, s = d.skala * Math.min(1, d.znika * 3);
        o.position.set(d.x, d.lezy ? wys(d.x, d.z) + 0.35 : d.y, d.z);
        o.rotation.set(d.lezy ? d.pochyl : d.obr, d.obr, k && Math.floor(d.obr * 10) % 2 && d.lezy ? Math.PI : 0); // część łupinek leży do góry dnem
        o.scale.setScalar(s);
        o.updateMatrix();
        siatki[k].setMatrixAt(j, o.matrix);
        const b = OKRUCHY[d.smak].barwy;
        siatki[k].setColorAt(j, kolor.set(b[k ? 0 : 1 + (Math.floor(d.skala * 50) % (b.length - 1))]));
      }
      siatki.forEach((m, k) => {
        m.count = n[k];
        m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      });
    },
  };
}
