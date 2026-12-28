// Szkice kolorów trocin: przemalowanie gotowej ściółki i płatków z klatka.js.
import * as T from "../../vendor/three.min.js";

const barwa = (ciemny, jasny, platki) => (scena) => {
  const a = new T.Color(ciemny), b = new T.Color(jasny), c = new T.Color();
  scena.traverse((o) => {
    if (o.isInstancedMesh && o.count === 1300) {
      for (let i = 0; i < o.count; i++) o.setColorAt(i, c.set(platki[(i * 7 + (i >> 3)) % platki.length]));
      o.instanceColor.needsUpdate = true;
    } else if (o.isMesh && o.material.vertexColors && o.geometry.type === "PlaneGeometry") {
      const k = o.geometry.attributes.color, p = o.geometry.attributes.position;
      for (let i = 0; i < k.count; i++) {
        c.copy(a).lerp(b, 0.5 + 0.3 * Math.sin(p.getX(i) * 0.5 + p.getZ(i) * 0.8) + (Math.random() - 0.5) * 0.4);
        k.setXYZ(i, c.r, c.g, c.b);
      }
    }
  });
};
export const TROCINY = {
  rozowe: ["Różowe", barwa(0xf7a9bf, 0xffd9e3, [0xffe6ed, 0xffb3c8, 0xf794b2, 0xffc9d7])],
  mietowe: ["Miętowe", barwa(0x9adcc0, 0xd3f6e6, [0xe4fbf1, 0xa9e6cc, 0x7fd1b0, 0xc2f0de])],
  lawendowe: ["Lawendowe", barwa(0xbfa6ec, 0xe6dafb, [0xf1e9ff, 0xc9b2f2, 0xab8de0, 0xdccbf8])],
  blekitne: ["Błękitne", barwa(0x92cbf2, 0xd5eefe, [0xe8f6ff, 0xa6d8f8, 0x78bdec, 0xc4e6fb])],
  czekoladowe: ["Czekoladowe", barwa(0xa8744f, 0xcf9f78, [0xe0b48d, 0xb98058, 0x8f5d3e, 0xf0cfae])],
  konfetti: ["Kolorowa mieszanka", barwa(0xfbe3b8, 0xfff4dc, [0xffa3b8, 0xffd05e, 0x8fdcb4, 0x8fcbff, 0xc4a8f5, 0xfff6e6])],
};
