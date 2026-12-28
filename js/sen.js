// Obrazek „Zzz” unoszący się nad śpiącym zwierzątkiem.
import * as T from "../vendor/three.min.js";
import { adresIkony } from "./ikony.js?v=45";

export function nowySen(scena) {
  const tekstura = new T.TextureLoader().load(adresIkony("zzz"));
  tekstura.colorSpace = T.SRGBColorSpace;
  const literki = [0, 1].map(() => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: tekstura, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    s.visible = false;
    scena.add(s);
    return s;
  });
  let sila = 0;
  // co klatkę: czy śpi, skąd wylatują i jak duże jest zwierzątko
  return (dt, t, spi, x, y, z, skala) => {
    sila += (+spi - sila) * Math.min(1, dt * 3);
    literki.forEach((s, i) => {
      const f = (t * 0.22 + i / 2) % 1;
      s.visible = sila > 0.02;
      s.position.set(x + (1 + f * 7 + Math.sin(f * 9 + i) * 0.8) * skala, y + f * 15 * skala, z);
      s.scale.setScalar((5 + f * 5) * skala);
      s.material.opacity = sila * Math.min(1, f * 6, (1 - f) * 3);
    });
  };
}
