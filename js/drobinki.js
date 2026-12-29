// Drobinki w powietrzu: trociny spod łapek i pył z piasku. Jedna pula, żeby telefon miał lekko.
import * as T from "../vendor/three.min.js";
import { wys, BARWY_TROCIN, KOPIEC } from "./klatka.js?v=84";

export function zbudujDrobinki(scena, ile = 180) {
  const m = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), new T.MeshStandardMaterial({ roughness: 1 }), ile);
  m.frustumCulled = false;
  const o = new T.Object3D(), kolor = new T.Color(), los = (a, b) => a + Math.random() * (b - a);
  const p = Array.from({ length: ile }, () => ({ zycie: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, obr: 0, piasek: false, dno: null }));
  p.forEach((_, i) => m.setColorAt(i, kolor.set(0xffffff)));
  scena.add(m);
  let nast = 0;
  return {
    // dno: gdzie opadają (domyślnie na trociny), kierunek: w którą stronę lecą (radiany), rozrzut: jak szeroko, duze: mnożnik wielkości
    sypnij(x, y, z, { piasek = false, kierunek = 0, rozrzut = Math.PI, sila = 14, dno = null, duze = 1 } = {}) {
      // z gniazdka i kupki liści lecą strzępki i listki, nie trociny
      if (KOPIEC.sypnij && !piasek && Math.hypot(x - KOPIEC.x, z - KOPIEC.z) < KOPIEC.r * 1.25) return KOPIEC.sypnij(x, y, z, { kierunek, rozrzut, sila });
      const i = nast, d = p[i], a = kierunek + los(-rozrzut, rozrzut), v = los(0.3, 1) * sila;
      nast = (nast + 1) % ile;
      Object.assign(d, { zycie: 1.1, x, y, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: los(0.8, 1.6) * sila, s: (piasek ? los(0.22, 0.45) : los(0.7, 1.2)) * duze, obr: los(0, 6), piasek, dno });
      m.setColorAt(i, kolor.set(piasek ? 0xf5ead6 : BARWY_TROCIN.platki[i % BARWY_TROCIN.platki.length]));
      m.instanceColor.needsUpdate = true;
    },
    ruch(dt) {
      KOPIEC.ruch?.(dt);
      p.forEach((d, i) => {
        if (d.zycie > 0) {
          d.zycie -= dt;
          d.vy -= 55 * dt;
          d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
          if (d.y < (d.dno ?? wys(d.x, d.z))) d.zycie = 0;
        }
        const s = d.zycie > 0 ? d.s * Math.min(1, d.zycie * 4) : 0;
        o.position.set(d.x, d.y, d.z);
        o.rotation.set(d.obr + d.zycie * 7, d.obr, 0);
        o.scale.set(d.piasek ? s : s * 1.5, d.piasek ? s : s * 0.3, s * 0.8);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
