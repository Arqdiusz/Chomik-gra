// Szukanie drogi po klatce: siatka co 4 jednostki, omija `PRZESZKODY` i ścianki. Zwierzątko planuje nią dojście
// do zabawki, a js/zabawki.js sprawdza, czy do nowej zabawki da się w ogóle dojść.
import { POL, GLEB, PRZESZKODY } from "./klatka.js?v=76";

const KROK = 4, NX = Math.floor((POL * 2) / KROK) + 1, NZ = Math.floor((GLEB * 2) / KROK) + 1;
const SASIEDZI = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
const X = (i) => (i % NX) * KROK - POL, Z = (i) => Math.floor(i / NX) * KROK - GLEB;

// r: ile miejsca potrzebuje idący; dodatkowe: koła [x, z, r], których jeszcze nie ma w PRZESZKODY.
// Oddaje { punkty: [[x, z], …], dlugosc } albo null, gdy dojść się nie da.
export function znajdzDroge(x0, z0, x1, z1, r, dodatkowe = []) {
  const juzIdzie = !dodatkowe.length; // przy wyborze miejsca dla zabawki sprawdzamy surowiej
  const kola = [...PRZESZKODY, ...dodatkowe], wolne = new Uint8Array(NX * NZ);
  for (let i = 0; i < wolne.length; i++) {
    const x = X(i), z = Z(i);
    wolne[i] = +(Math.abs(x) <= POL - r && Math.abs(z) <= GLEB - r && kola.every(([a, b, R]) => (x - a) ** 2 + (z - b) ** 2 > (R + r) ** 2));
  }
  // początek i koniec bywają tuż przy rzeczach: liczy się najbliższe pole, które się nadaje
  const najblizsze = (x, z, zasieg, dobre) => {
    let naj = -1, d = zasieg ** 2;
    for (let i = 0; i < wolne.length; i++) { const e = (X(i) - x) ** 2 + (Z(i) - z) ** 2; if (e < d && dobre(i)) { d = e; naj = i; } }
    return naj;
  };
  const meta = najblizsze(x1, z1, 14, (i) => wolne[i]);
  if (meta < 0) return null;
  const koszt = new Float32Array(wolne.length).fill(1e9), dalej = new Int32Array(wolne.length).fill(-1), kolejka = [meta];
  koszt[meta] = 0;
  for (let n = 0; n < kolejka.length; n++) {
    const i = kolejka[n], cx = i % NX, cz = Math.floor(i / NX);
    for (const [dx, dz, ile] of SASIEDZI) {
      const ax = cx + dx, az = cz + dz, j = az * NX + ax;
      if (ax < 0 || az < 0 || ax >= NX || az >= NZ || !wolne[j] || koszt[i] + ile >= koszt[j] - 0.001) continue;
      koszt[j] = koszt[i] + ile;
      dalej[j] = i;
      kolejka.push(j);
    }
  }
  // siedzi w wanience albo w kołowrotku: wyskoczy tam, skąd da się iść dalej
  const wRzeczy = PRZESZKODY.some(([a, b, R]) => (x0 - a) ** 2 + (z0 - b) ** 2 < R * R);
  const start = najblizsze(x0, z0, wRzeczy ? 60 : 26, (i) => wolne[i] && (!(wRzeczy || juzIdzie) || koszt[i] < 1e8));
  if (start < 0 || koszt[start] > 1e8) return null;
  const punkty = [];
  for (let i = start; i >= 0; i = dalej[i]) punkty.push([X(i), Z(i)]);
  punkty.push([x1, z1]);
  return { punkty, dlugosc: koszt[start] * KROK };
}
// Czy między dwoma punktami da się przejść prosto?
export function prosto(x0, z0, x1, z1, r) {
  const dx = x1 - x0, dz = z1 - z0, dl = dx * dx + dz * dz || 1;
  return PRZESZKODY.every(([a, b, R]) => {
    const u = Math.max(0, Math.min(1, ((a - x0) * dx + (b - z0) * dz) / dl)), d = Math.hypot(x0 + dx * u - a, z0 + dz * u - b);
    return d > R + r || d >= Math.hypot(x0 - a, z0 - b) - 0.01; // gdy już stoi blisko, może się oddalać
  });
}
