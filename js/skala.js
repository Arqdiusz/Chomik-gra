// Wielkość interfejsu (życzenie autora: przyciski mają być zawsze duże, na komputerze też). Przyciski i napisy rosną
// z ekranem przez `zoom: var(--s)` w style.css; rzeczy ustawiane z kodu w pikselach ekranu dzielą je przez `skala()`.
let s = 1;
export const skala = () => s;
function ustaw() {
  s = Math.max(1, Math.min(2.4, innerHeight / 320, innerWidth / 600));
  document.documentElement.style.setProperty("--s", s.toFixed(3));
  document.documentElement.classList.toggle("waski", innerWidth / s < 700);
}
addEventListener("resize", ustaw);
ustaw();
