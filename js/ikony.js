// Ikony interfejsu z ikony/ui/. Docelowe obrazki (np. PNG) wystarczy podmienić tutaj.
const WEBP = ["serce", "dzwiek", "cisza", "koszyk", "karma", "woda", "czysto", "zamknij", "gotowe"]; // od autora
export const adresIkony = (nazwa) => `ikony/ui/${nazwa}.${WEBP.includes(nazwa) ? "webp" : "svg"}`;
export function ikona(nazwa) {
  const i = document.createElement("img");
  i.src = adresIkony(nazwa);
  i.alt = "";
  i.draggable = false;
  return i;
}
