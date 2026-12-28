// Pełny ekran. Przeglądarka pozwala na niego dopiero po dotknięciu, więc włącza go każde dotknięcie,
// dopóki gra nie jest na całym ekranie. iPhone tego nie umie: tam podpowiadamy dodanie do ekranu początkowego.
const naCalym = () => document.fullscreenElement || document.webkitFullscreenElement;
const zIkony = () => navigator.standalone || matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches;

export function pelnyEkran() {
  const el = document.documentElement, pros = el.requestFullscreen ?? el.webkitRequestFullscreen;
  if (zIkony()) return;
  if (pros) {
    const wlacz = async () => {
      if (naCalym()) return;
      try {
        await pros.call(el, { navigationUI: "hide" });
        await screen.orientation?.lock?.("landscape");
      } catch {}
    };
    addEventListener("pointerup", wlacz, { capture: true });
    return;
  }
  if (!/iPhone|iPod|iPad/.test(navigator.userAgent)) return;
  try { if (sessionStorage.getItem("chomik-instalacja")) return; } catch {}
  const karta = document.createElement("div");
  karta.id = "instalacja";
  karta.innerHTML = `<span>Pełny ekran: dotknij <svg viewBox="0 0 24 24" aria-label="Udostępnij"><path d="M12 3v12M8 7l4-4 4 4M6 11H4v10h16V11h-2"/></svg> i wybierz „Do ekranu początkowego”</span><button aria-label="Zamknij">✕</button>`;
  karta.querySelector("button").onclick = () => {
    karta.remove();
    try { sessionStorage.setItem("chomik-instalacja", "1"); } catch {}
  };
  document.body.append(karta);
}
