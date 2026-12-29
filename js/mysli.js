// Chmurka z myślą nad zwierzątkiem: pokazuje obrazkiem, na co ma teraz ochotę, gdy nie robi tego, o co je proszono.
import * as T from "../vendor/three.min.js";
import { KOPIEC } from "./klatka.js?v=84";
import { adresIkony } from "./ikony.js?v=84";

const OBRAZKI = { gniazdko: "gniazdko", liscie: "liscie", kopiec: "trociny", wanienka: "wanienka", kolowrotek: "kolowrotek", domek: "domek", kuweta: "kuweta", miska: "karma", zapas: "karma", poidelko: "woda" };
const ILE = 3.4, KULKI = [[0.33, 0.45, 0.21], [0.68, 0.45, 0.21], [0.5, 0.3, 0.23], [0.5, 0.58, 0.22], [0.34, 0.31, 0.15], [0.68, 0.31, 0.15]];

function chmurka(nazwa) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), R = 256;
  c.width = c.height = R;
  const tekstura = new T.CanvasTexture(c), obrazek = new Image();
  tekstura.colorSpace = T.SRGBColorSpace;
  const kola = (barwa, wiecej) => {
    g.fillStyle = barwa;
    g.beginPath();
    for (const [x, y, r] of [...KULKI, [0.4, 0.86, 0.055], [0.33, 0.96, 0.03]]) { g.moveTo(x * R, y * R); g.arc(x * R, y * R, r * R + wiecej, 0, Math.PI * 2); }
    g.fill();
  };
  obrazek.onload = () => {
    kola("#f2b8c6", 0);
    kola("#fffaf0", -6);
    const k = R * Math.min(0.56 / obrazek.width, 0.48 / obrazek.height), w = obrazek.width * k, h = obrazek.height * k;
    g.imageSmoothingQuality = "high";
    g.drawImage(obrazek, R * 0.505 - w / 2, R * 0.445 - h / 2, w, h);
    tekstura.needsUpdate = true;
  };
  obrazek.src = adresIkony(`mysl-${nazwa}`); // sam rysunek, bez okrągłego przycisku (wycina `ikony/mysli.py`)
  return tekstura;
}

export function noweMysli(scena) {
  const tekstury = {}, s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
  for (const [k, n] of Object.entries(OBRAZKI)) tekstury[k] = chmurka(n);
  s.visible = false;
  s.renderOrder = 5;
  s.center.set(0.35, 0); // kuleczki myśli są tuż nad główką
  scena.add(s);
  let t = ILE;
  return {
    pokaz(nazwa) {
      if (nazwa === "kopiec" && tekstury[KOPIEC.rodzaj]) nazwa = KOPIEC.rodzaj;
      if (!tekstury[nazwa]) return;
      s.material.map = tekstury[nazwa];
      s.material.needsUpdate = true;
      t = 0;
    },
    ukryj() { t = Math.max(t, ILE - 0.25); },
    get widac() { return t < ILE; },
    // co klatkę: miejsce nad główką i wielkość chmurki
    ruch(dt, x, y, z, wielkosc) {
      t += dt;
      s.visible = t < ILE;
      if (!s.visible) return;
      const wejscie = Math.min(1, t / 0.25);
      s.position.set(x, y + Math.sin(t * 2.4) * 0.03 * wielkosc, z);
      s.scale.setScalar(wielkosc * wejscie * (1 + Math.sin(wejscie * Math.PI) * 0.25));
      s.material.opacity = Math.min(1, (ILE - t) / 0.25);
    },
  };
}
