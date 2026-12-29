// Zapasy chomika: kupka ziarenek w głębi domku, którą widać przez wejście. Rośnie, gdy chomik przynosi je w policzkach.
import * as T from "../vendor/three.min.js";
import { nadgryziony } from "./smakolyki.js?v=80";
import { DOMEK } from "./dodatki.js?v=80";

export const ZIARNA = ["slonecznik", "dynia", "kukurydza", "owies", "groszek"];
// miejsca w kupce: trzy warstwy, każda następna węższa [ile, promień, wysokość]
const WARSTWY = [[1, 0, 0], [6, 3, 0], [4, 1.5, 1.4], [3, 3.4, 1.1], [1, 0, 2.7]];
const MIEJSCA = WARSTWY.flatMap(([n, r, y], w) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + w * 0.7; return [Math.sin(a) * r * 1.25, y, Math.cos(a) * r * 0.7]; }));

export function nowaSpizarnia(scena, opieka) {
  // jak wnętrza domków: bez światła, bo w środku byłoby widać same czarne plamki
  const mat = new T.MeshBasicMaterial({ vertexColors: true, color: 0xe6dccb }), g = new T.Group();
  const rodzaj = (i) => { const n = opieka.stan.spizarnia[i]; return ZIARNA.includes(n) ? n : ZIARNA[(i * 3) % ZIARNA.length]; };
  const ziarna = MIEJSCA.map(([x, y, z], i) => {
    const o = new T.Mesh(nadgryziony(rodzaj(i), 0), mat);
    o.position.set(x, y, z);
    o.rotation.set(-1.1 + Math.sin(i * 2.1) * 0.4, i * 1.9, Math.sin(i * 5.3) * 1.2);
    o.scale.setScalar(i < opieka.stan.spizarnia.length ? 0.72 : 0.001);
    g.add(o);
    return o;
  });
  scena.add(g);
  return {
    ruch(dt) {
      g.position.set(DOMEK.x - DOMEK.wejscie[0] * 4, DOMEK.podloga + 2.2, DOMEK.z - DOMEK.wejscie[1] * 4);
      g.rotation.y = DOMEK.obrot;
      ziarna.forEach((o, i) => {
        const ku = i < opieka.stan.spizarnia.length ? 0.72 : 0.001, bryla = nadgryziony(rodzaj(i), 0);
        if (o.geometry !== bryla) { o.geometry = bryla; o.scale.setScalar(0.001); } // te same ziarenka, które przyniósł w policzkach
        o.scale.setScalar(o.scale.x + (ku - o.scale.x) * Math.min(1, dt * 9));
        o.visible = o.scale.x > 0.02;
      });
    },
  };
}
