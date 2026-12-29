// Pełny ekran. Przeglądarka pozwala na niego dopiero po dotknięciu, więc włącza go każde dotknięcie,
// dopóki gra nie jest na całym ekranie. Przycisk włącza go i wyłącza; po wyłączeniu przyciskiem sam już nie wraca.
// iPhone tego nie umie: tam przycisk i podpowiedź pokazują, jak dodać grę do ekranu początkowego.
import { graj } from "./dzwiek.js?v=83";
const naCalym = () => document.fullscreenElement || document.webkitFullscreenElement;
const zIkony = () => navigator.standalone || matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches;

export function pelnyEkran(guzik) {
  const el = document.documentElement, pros = el.requestFullscreen ?? el.webkitRequestFullscreen;
  if (zIkony()) return; // z ikony gra i tak zajmuje cały ekran
  if (pros) {
    let wylaczony = false;
    const wlacz = async () => {
      if (naCalym()) return;
      try {
        await pros.call(el, { navigationUI: "hide" });
        await screen.orientation?.lock?.("landscape");
      } catch {}
    };
    const pokaz = () => {
      guzik.firstElementChild.src = `ikony/ui/${naCalym() ? "maly" : "pelny"}.svg`;
      guzik.setAttribute("aria-label", naCalym() ? "Zamknij pełny ekran" : "Pełny ekran");
    };
    addEventListener("pointerup", (e) => { if (!wylaczony && !guzik.contains(e.target)) wlacz(); }, { capture: true });
    for (const n of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(n, pokaz);
    guzik.onclick = async () => {
      graj("klik");
      wylaczony = !!naCalym();
      if (!wylaczony) return wlacz();
      try { await (document.exitFullscreen ?? document.webkitExitFullscreen).call(document); } catch {}
    };
    guzik.hidden = false;
    pokaz();
    return;
  }
  if (!/iPhone|iPod|iPad/.test(navigator.userAgent)) return;
  guzik.onclick = () => { graj("klik"); podpowiedz(); };
  guzik.hidden = false;
  try { if (sessionStorage.getItem("chomik-instalacja")) return; } catch {}
  podpowiedz();
}

function podpowiedz() {
  if (document.getElementById("instalacja")) return;
  const karta = document.createElement("div");
  karta.id = "instalacja";
  karta.innerHTML = `<span>Pełny ekran: dotknij <svg viewBox="0 0 24 24" aria-label="Udostępnij"><path d="M12 3v12M8 7l4-4 4 4M6 11H4v10h16V11h-2"/></svg> i wybierz „Do ekranu początkowego”</span><button aria-label="Zamknij">✕</button>`;
  karta.querySelector("button").onclick = () => {
    karta.remove();
    try { sessionStorage.setItem("chomik-instalacja", "1"); } catch {}
  };
  document.body.append(karta);
}
