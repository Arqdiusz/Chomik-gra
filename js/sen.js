// Literki „z” unoszące się nad śpiącym zwierzątkiem.
import * as T from "../vendor/three.min.js";

export function nowySen(scena) {
  const c = document.createElement("canvas"), tekstura = new T.CanvasTexture(c);
  c.width = c.height = 96;
  tekstura.colorSpace = T.SRGBColorSpace;
  const rysuj = () => {
    const g = c.getContext("2d");
    g.clearRect(0, 0, 96, 96);
    g.font = "600 88px Fredoka, sans-serif";
    g.textAlign = "center";
    g.lineJoin = "round";
    g.lineWidth = 13;
    g.strokeStyle = "#fff";
    g.strokeText("z", 48, 70);
    g.fillStyle = "#8f7be0";
    g.fillText("z", 48, 70);
    tekstura.needsUpdate = true;
  };
  rysuj();
  document.fonts?.load("600 88px Fredoka").then(rysuj, () => {});
  const literki = [0, 1, 2].map(() => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: tekstura, transparent: true, depthWrite: false }));
    s.visible = false;
    scena.add(s);
    return s;
  });
  let sila = 0;
  // co klatkę: czy śpi, skąd wylatują i jak duże jest zwierzątko
  return (dt, t, spi, x, y, z, skala) => {
    sila += (+spi - sila) * Math.min(1, dt * 3);
    literki.forEach((s, i) => {
      const f = (t * 0.28 + i / 3) % 1;
      s.visible = sila > 0.02;
      s.position.set(x + (1 + f * 7 + Math.sin(f * 9 + i) * 0.8) * skala, y + f * 15 * skala, z);
      s.scale.setScalar((3 + f * 4.5) * skala);
      s.material.opacity = sila * Math.min(1, f * 6, (1 - f) * 3);
    });
  };
}
