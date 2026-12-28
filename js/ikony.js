// Ikony interfejsu z ikony/ui/. Docelowe obrazki (np. PNG) wystarczy podmienić tutaj.
const PNG = ["serce", "dzwiek", "cisza", "koszyk", "karma", "woda", "czysto"]; // wycięte z makiety autora
export const adresIkony = (nazwa) => `ikony/ui/${nazwa}.${PNG.includes(nazwa) ? "png" : "svg"}`;
export function ikona(nazwa) {
  const i = document.createElement("img");
  i.src = adresIkony(nazwa);
  i.alt = "";
  i.draggable = false;
  return i;
}
