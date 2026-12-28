// Ikony interfejsu od autora, z ikony/ui/ (patrz ikony/wytnij.py).
export const adresIkony = (nazwa) => `ikony/ui/${nazwa}.webp`;
export function ikona(nazwa) {
  const i = document.createElement("img");
  i.src = adresIkony(nazwa);
  i.alt = "";
  i.draggable = false;
  return i;
}
