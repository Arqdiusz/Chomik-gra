// Dźwięki rysowane w locie (Web Audio, bez plików), lekka wibracja i przycisk wyciszenia.
// Nowy dźwięk = nowy wpis w DZWIEKI.
import { adresIkony } from "./ikony.js?v=91";

const KLUCZ = "chomik-cisza";
let ac = null, wyjscie = null, szum = null, cisza = false;
try { cisza = localStorage.getItem(KLUCZ) === "1"; } catch {}

// przeglądarka pozwala grać dopiero po dotknięciu strony
function obudz() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  if (!ac) {
    ac = new AC();
    wyjscie = ac.createGain();
    wyjscie.gain.value = 0.5;
    wyjscie.connect(ac.destination);
    szum = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = szum.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume();
}
for (const e of ["pointerdown", "pointerup", "keydown"]) addEventListener(e, obudz, { capture: true });

function glosnosc(start, ile, moc) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(moc, start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + ile);
  g.connect(wyjscie);
  return g;
}
// ton od częstotliwości `od` do `do_`
function ton(od, do_, ile, moc = 0.3, po = 0, typ = "sine") {
  const t = ac.currentTime + po, o = ac.createOscillator();
  o.type = typ;
  o.frequency.setValueAtTime(od, t);
  o.frequency.exponentialRampToValueAtTime(do_, t + ile);
  o.connect(glosnosc(t, ile, moc));
  o.start(t);
  o.stop(t + ile + 0.02);
}
// szelest: przefiltrowany szum
function szelest(od, do_, ile, moc = 0.3, po = 0, ostrosc = 1) {
  const t = ac.currentTime + po, z = ac.createBufferSource(), f = ac.createBiquadFilter();
  z.buffer = szum;
  f.type = "bandpass";
  f.Q.value = ostrosc;
  f.frequency.setValueAtTime(od, t);
  f.frequency.exponentialRampToValueAtTime(do_, t + ile);
  z.connect(f).connect(glosnosc(t, ile, moc));
  z.start(t, Math.random() * 0.4, ile + 0.02);
}
const los = (a, b) => a + Math.random() * (b - a);

const DZWIEKI = {
  kolysanka: () => [659, 523, 587, 440, 523].forEach((f, i) => ton(f, f, 0.6, 0.09, i * 0.5, "sine")),
  budzik: () => [784, 988, 1175, 988, 1568].forEach((f, i) => ton(f, f * 1.02, 0.18, 0.16, i * 0.14, "triangle")),
  klik: () => ton(520 * los(0.95, 1.05), 780, 0.09, 0.22),
  serce: () => { const k = los(0.97, 1.04); [880, 1175, 1568].forEach((f, i) => ton(f * k, f * k, 0.22, 0.16, i * 0.07, "triangle")); },
  karma: () => { for (let i = 0; i < 9; i++) szelest(los(1800, 3600), 1500, 0.05, 0.4, i * 0.045 + los(0, 0.02), 3); },
  chrup: () => szelest(los(1500, 2600), 900, 0.06, 0.16, 0, 4),
  hop: () => { const k = los(0.94, 1.08); ton(420 * k, 900 * k, 0.09, 0.2); }, // ziarenko wskakuje do policzka
  stuk: () => szelest(los(1700, 2600), 1200, 0.05, 0.3, 0, 5), // ziarenko ląduje w spiżarni
  woda: () => { for (let i = 0; i < 5; i++) ton(los(320, 460), los(700, 950), 0.1, 0.22, i * 0.09); },
  lyk: () => ton(los(380, 460), 760, 0.08, 0.08),
  sprzatanie: () => { szelest(600, 3000, 0.28, 0.35); ton(1400, 2100, 0.18, 0.12, 0.24); },
  zamiatanie: () => szelest(los(2200, 3000), 700, 0.22, 0.35),
  trociny: () => { for (let i = 0; i < 7; i++) szelest(los(1200, 3200), 500, 0.2, 0.25, i * 0.11); },
  pisk: () => { const k = los(0.9, 1.1); ton(1500 * k, 2300 * k, 0.08, 0.14); ton(1900 * k, 2500 * k, 0.09, 0.12, 0.11); },
  zakup: () => [523, 659, 784, 1047].forEach((f, i) => ton(f, f, 0.3, 0.2, i * 0.09, "triangle")),
  wzrost: () => [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => ton(f, f, 0.32, 0.2, i * 0.11, "triangle")),
  mrr: () => { const k = los(0.94, 1.06); ton(620 * k, 540 * k, 0.12, 0.14, 0, "triangle"); ton(560 * k, 700 * k, 0.16, 0.13, 0.15, "triangle"); }, // „mhm, nie teraz”
  czar: () => [1047, 1319, 1568, 1976, 2349, 2637, 3136].forEach((f, i) => { ton(f, f * 1.004, 0.5, 0.08, i * 0.17); ton(f * 2, f * 2, 0.25, 0.025, i * 0.17 + 0.05); }), // dzwoneczki
  puf: () => { szelest(500, 2600, 0.35, 0.22); [2093, 2637, 3136, 3951].forEach((f, i) => ton(f, f, 0.45, 0.06, 0.06 + i * 0.05)); },
  dzwonek: () => { const k = los(0.96, 1.05); for (let i = 0; i < 3; i++) { ton(2350 * k, 2340 * k, 0.3, 0.1 / (i + 1), i * 0.07); ton(3890 * k, 3880 * k, 0.18, 0.05 / (i + 1), i * 0.07); } }, // piłeczka
  dzyn: () => { const k = los(0.95, 1.08); ton(2350 * k, 2340 * k, 0.16, 0.035); ton(3890 * k, 3880 * k, 0.1, 0.015); },
  swiezo: () => [1568, 2093, 3136].forEach((f, i) => ton(f, f * 0.998, 0.9, 0.13 / (i + 1), i * 0.03)), // jedno czyste „dzyń!” po wymianie trocin
  // sztuczki (js/sztuczki.js)
  muzyka: () => [523, 659, 784, 659, 698, 880, 784, 0, 587, 698, 784, 1047].forEach((f, i) => f && ton(f, f, 0.24, 0.12, i * 0.36, "triangle")),
  piruet: () => [784, 988, 1175, 1568, 1175, 1568, 1976, 2349].forEach((f, i) => ton(f, f * 1.003, 0.32, 0.09, i * 0.25)),
  kuku: () => { ton(988, 980, 0.16, 0.2, 0, "triangle"); ton(784, 776, 0.28, 0.2, 0.19, "triangle"); },
  apsik: () => { ton(1900, 900, 0.12, 0.16); szelest(4200, 900, 0.26, 0.4, 0.03); },
  bec: () => { ton(260, 120, 0.16, 0.28); szelest(1400, 500, 0.18, 0.25); },
  szur: () => { for (let i = 0; i < 5; i++) szelest(los(900, 1800), 500, 0.22, 0.14, i * 0.2); },
  dmuch: () => { szelest(700, 1900, 0.3, 0.16, 0, 2); ton(380, 620, 0.28, 0.05); },
  pyk: () => { ton(900, 260, 0.07, 0.35); szelest(2600, 900, 0.09, 0.3); },
  nie: () => { ton(330, 290, 0.14, 0.2, 0, "triangle"); ton(290, 250, 0.18, 0.2, 0.15, "triangle"); },
};

export function graj(nazwa) {
  if (cisza || !ac) return;
  obudz();
  DZWIEKI[nazwa]?.();
}
export function drgnij(ms = 20) {
  if (cisza || !navigator.userActivation?.hasBeenActive) return;
  navigator.vibrate?.(ms);
}
export function przyciskGlosu(b) {
  const pokaz = () => {
    b.classList.toggle("cisza", cisza);
    b.firstElementChild.src = adresIkony(cisza ? "cisza" : "dzwiek");
    b.setAttribute("aria-label", cisza ? "Włącz dźwięk" : "Wycisz");
  };
  b.onclick = () => {
    cisza = !cisza;
    try { localStorage.setItem(KLUCZ, cisza ? "1" : "0"); } catch {}
    pokaz();
    obudz();
    graj("klik");
  };
  pokaz();
}
