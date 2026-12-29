// Unoszące się obrazki z arkusza autora: serduszka, gwiazdki, iskierki, kłęby piasku, bąbelki, korona. Smakołyki lecą jako bryły 3D.
import * as T from "../vendor/three.min.js";
import { adresIkony } from "./ikony.js?v=80";
import { SMAKOLYKI, nadgryziony, material as smakMat } from "./smakolyki.js?v=80";

const NAZWY = ["serduszko", "gwiazdka", "iskierka", "piasek", "babelki", "korona"];
const KIERUNKOWE = ["piasek"];
const los = (a, b) => a + Math.random() * (b - a);

export function noweEfekty(scena) {
  const ladowarka = new T.TextureLoader(), tekstury = {}, lecace = [];
  for (const n of NAZWY) {
    tekstury[n] = ladowarka.load(adresIkony(n));
    tekstury[n].colorSpace = T.SRGBColorSpace;
  }
  // obrazki, które mają kierunek (narysowane jako lecące w prawo), dostają też odbicie lustrzane
  const lustra = {}, prawo = new T.Vector3();
  for (const n of KIERUNKOWE) {
    lustra[n] = ladowarka.load(adresIkony(n));
    lustra[n].colorSpace = T.SRGBColorSpace;
    lustra[n].repeat.x = -1;
    lustra[n].offset.x = 1;
  }
  return {
    // kat: przechył, bujaj: kołysanie przechyłu,
    // s: wielkość, vx/vy/vz: lot, g: opadanie, ile: czas życia, po: opóźnienie, kolysz: chwianie, obrot: kręcenie, rosnie: puchnięcie
    pusc(nazwa, x, y, z, { s = 6, vx = 0, vy = 8, vz = 0, g = 0, ile = 1.5, po = 0, kolysz = 1, obrot = 0, rosnie = 0, kat = 0, bujaj = 0 } = {}) {
      if (lecace.length > 60) return;
      const bryla = SMAKOLYKI.includes(nazwa);
      const o = bryla ? new T.Mesh(nadgryziony(nazwa, 0), smakMat) : new T.Sprite(new T.SpriteMaterial({ map: tekstury[nazwa], transparent: true, depthWrite: false, toneMapped: false, fog: false }));
      o.position.set(x, y, z);
      o.visible = false;
      if (bryla) o.rotation.set(los(-0.6, 0.6), los(-0.6, 0.6), los(-0.6, 0.6));
      else o.material.rotation = obrot ? los(-0.5, 0.5) : kat;
      scena.add(o);
      lecace.push({ o, bryla, nazwa, s, x, vx, vy, vz, g, ile, t: -po, kolysz, obrot: obrot * (Math.random() < 0.5 ? -1 : 1), rosnie, kat, bujaj, faza: los(0, 6) });
    },
    ruch(dt, kamera) {
      prawo.setFromMatrixColumn(kamera.matrixWorld, 0); // gdzie na ekranie jest „w prawo”
      for (let i = lecace.length - 1; i >= 0; i--) {
        const e = lecace[i];
        e.t += dt;
        if (e.t < 0) continue;
        if (e.t > e.ile) {
          scena.remove(e.o);
          if (!e.bryla) e.o.material.dispose();
          lecace.splice(i, 1);
          continue;
        }
        e.o.visible = true;
        e.vy -= e.g * dt;
        e.x += e.vx * dt;
        e.o.position.x = e.x + Math.sin(e.t * 5 + e.faza) * e.kolysz;
        e.o.position.y += e.vy * dt;
        e.o.position.z += e.vz * dt;
        if (e.bryla) { // koziołkuje, a pod koniec się kurczy
          e.o.rotation.x += e.obrot * dt;
          e.o.rotation.z += e.obrot * 0.6 * dt;
          e.o.scale.setScalar(Math.max(0.01, (e.s / 5.2) * Math.min(1, e.t / 0.15, (e.ile - e.t) / 0.15)));
          continue;
        }
        if (lustra[e.nazwa]) e.o.material.map = (e.vx * prawo.x + e.vz * prawo.z < 0 ? lustra : tekstury)[e.nazwa];
        e.o.material.rotation += e.obrot * dt;
        if (e.bujaj) e.o.material.rotation = e.kat + Math.sin(e.t * 4 + e.faza) * e.bujaj; // przechyla się w lewo i w prawo
        // wyskakuje z lekkim przerośnięciem i gaśnie pod koniec
        const wejscie = Math.min(1, e.t / 0.22), skok = wejscie * (1 + Math.sin(wejscie * Math.PI) * 0.35);
        e.o.scale.setScalar(Math.max(0.01, e.s * skok * (1 + e.rosnie * e.t)));
        e.o.material.opacity = Math.min(1, (e.ile - e.t) / (e.ile * 0.35));
      }
    },
  };
}
