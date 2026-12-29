// Gotowe siatki zwierzątek (siatki/*.gz), policzone wcześniej przez `siatki/zapisz.cjs`, żeby telefon nie liczył ich przy starcie.
// Plik pamięta odcisk opisu i kodu bryły: gdy się nie zgadza albo pliku brak, siatka po prostu liczy się na miejscu (bryla.js).
import * as T from "../vendor/three.min.js";

const pliki = new Map();
const ZAKRES = 36; // współrzędne mieszczą się w ±36 (myszka ma długi ogonek)
export const odcisk = (tekst) => {
  let h = 2166136261;
  for (let i = 0; i < tekst.length; i++) h = Math.imul(h ^ tekst.charCodeAt(i), 16777619);
  return h >>> 0;
};

// Liczby zapisane są jako różnice od poprzedniej, osobno młodsze i starsze bajty, bo tak najlepiej się pakują.
const kolumny = (n, m) => [[n, 3], [n, 3], [n, 3], [n, 4], [n, 4], [m, 1], [n, 4]]; // położenie, normalna, kolor, wagi, stawy, trójkąty, cechy do malowania
export function pakuj(geo, klucz) {
  const a = geo.attributes, u16 = (t, f) => Uint16Array.from(t, f), n = a.position.count, m = geo.index.count;
  if (a.position.array.some((v) => Math.abs(v) > ZAKRES)) throw new Error("Siatka nie mieści się w zakresie, zwiększ ZAKRES");
  const wagi = u16(a.skinWeight.array, (v) => Math.round(v * 65535));
  for (let i = 0; i < n; i++) wagi[i * 4] = 65535 - wagi[i * 4 + 1] - wagi[i * 4 + 2] - wagi[i * 4 + 3]; // razem zawsze 1
  const dane = [
    u16(a.position.array, (v) => Math.round((v / ZAKRES * 0.5 + 0.5) * 65535)), u16(a.normal.array, (v) => Math.round((v * 0.5 + 0.5) * 65535)),
    u16(a.color.array, (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535)), wagi, a.skinIndex.array, geo.index.array,
    u16(geo.userData.cechy, (v, i) => [v, Math.round((v / 4 + 0.5) * 255) * 257, Math.round(v * 255) * 257, Math.round(v * 255) * 257][i % 4]),
  ];
  const ile = dane.reduce((s, d) => s + d.length, 0), wynik = new Uint8Array(12 + ile * 2);
  new Uint32Array(wynik.buffer, 0, 3).set([klucz, n, m]);
  let o = 12;
  kolumny(n, m).forEach(([k, s], j) => {
    for (let c = 0; c < s; c++) for (let i = 0, p = 0; i < k; i++, o++) {
      const v = dane[j][i * s + c], d = (v - p) & 65535;
      wynik[o] = d & 255; wynik[o + ile] = d >> 8;
      p = v;
    }
  });
  return wynik;
}
function rozpakuj(bajty) {
  const [klucz, n, m] = new Uint32Array(bajty.buffer, 0, 3), ile = (bajty.length - 12) / 2;
  let o = 12;
  const dane = kolumny(n, m).map(([k, s]) => {
    const t = new Uint16Array(k * s);
    for (let c = 0; c < s; c++) for (let i = 0, p = 0; i < k; i++, o++) t[i * s + c] = p = (p + bajty[o] + (bajty[o + ile] << 8)) & 65535;
    return t;
  });
  return { klucz, dane };
}

export async function wczytajSiatke(nazwa) {
  if (!nazwa || pliki.has(nazwa)) return;
  try {
    const r = await fetch(new URL(`../siatki/${nazwa}.gz?v=85`, import.meta.url), { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return;
    const s = r.body.pipeThrough(new DecompressionStream("gzip"));
    pliki.set(nazwa, rozpakuj(new Uint8Array(await new Response(s).arrayBuffer())));
  } catch {} // stara przeglądarka albo brak sieci: siatka policzy się na miejscu
}

export function gotowaSiatka(nazwa, klucz) {
  const p = pliki.get(nazwa);
  if (!p) return null;
  if (p.klucz !== klucz) return console.warn(`Siatka ${nazwa} jest nieaktualna, uruchom siatki/zapisz.cjs`), null;
  const [pol, nor, kol, wagi, stawy, idx, cechy] = p.dane, geo = new T.BufferGeometry();
  const liczby = (t, a, b) => new T.BufferAttribute(Float32Array.from(t, (v) => (v / 65535) * a + b), 3);
  geo.setAttribute("position", liczby(pol, 2 * ZAKRES, -ZAKRES));
  geo.setAttribute("normal", liczby(nor, 2, -1));
  geo.setAttribute("color", liczby(kol, 1, 0));
  geo.setAttribute("skinWeight", new T.BufferAttribute(wagi, 4, true));
  geo.setAttribute("skinIndex", new T.BufferAttribute(stawy, 4));
  geo.setIndex(new T.BufferAttribute(idx, 1));
  geo.userData.cechy = Float32Array.from(cechy, (v, i) => [v, (v / 65535) * 4 - 2, v / 65535, v / 65535][i % 4]);
  return geo;
}
