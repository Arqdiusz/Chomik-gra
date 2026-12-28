// Drobne życie zwierzątka: niuchanie noskiem, oddech, mruganie, uszy i wzrok.
// Wszystko dzieje się w losowych chwilach, żeby nic nie powtarzało się w równym rytmie.
import * as T from "../vendor/three.min.js";

const { clamp, lerp } = T.MathUtils;
const los = (a, b) => a + Math.random() * (b - a);

export function noweZycie() {
  const nos = { faza: 0, sila: 0, niucha: false, za: 0.6 };
  const oko = { t: 1, za: 2, drugi: false, x: 0, y: 0 };
  const wzrok = { x: 0, y: 0, z: 0, za: 0, naGracza: false };
  const uszy = [-1, 1].map(() => ({ kier: 0, cel: 0, za: los(0.5, 2), drga: 0 }));
  let oddech = 0, zadyszka = 0, czuwal = false, lapka = 1;

  // gracz: { bok, gora } – gdzie względem zwierzątka jest patrzący (w radianach), chec 0..1 – jak chętnie na niego zerka
  // glowa: dokąd głowa jest teraz zwrócona (w rad); oczy wyprzedzają ją o ułamek sekundy
  return function krok(dt, { bieg = 0, spi = 0, wech = 0, czujny = 0, gracz = null, glowa = 0 }) {
    // ── Nosek: serie szybkiego niuchania i chwile spokoju ──
    if ((nos.za -= dt) < 0) {
      nos.niucha = !nos.niucha;
      nos.za = nos.niucha ? los(0.5, 1.7) : los(0.25, 1.3) * (1 + spi * 4);
    }
    const chce = Math.max(nos.niucha ? 1 - spi * 0.6 : 0.08, wech, czujny * 0.8);
    nos.sila += (chce - nos.sila) * Math.min(1, dt * 12);
    nos.faza += dt * (46 + 14 * wech - 18 * spi);

    // ── Oddech: szybki i płytki, po biegu zadyszka, we śnie wolny i głęboki ──
    zadyszka = bieg > 0.6 ? Math.min(1, zadyszka + dt * 0.3) : Math.max(0, zadyszka - dt * 0.22);
    oddech += dt * lerp(5.2 + zadyszka * 9 + bieg * 3, 2, spi);
    const glebia = lerp(1 + zadyszka * 0.7, 2.6, spi) * (1 - czujny * 0.75);

    // ── Mruganie: co kilka sekund, czasem dwa razy pod rząd ──
    oko.t += dt;
    if ((oko.za -= dt) < 0) {
      oko.t = 0;
      oko.drugi = !oko.drugi && Math.random() < 0.2;
      oko.za = oko.drugi ? 0.26 : los(1.8, 6);
    }
    const powieka = oko.t < 0.06 ? 1 - oko.t / 0.06 : Math.min(1, (oko.t - 0.06) / 0.12);

    // ── Wzrok: szybkie spojrzenia, także na gracza; nasłuchując patrzy w jedno miejsce ──
    const nasluch = czujny > 0.4;
    if (nasluch && !czuwal) { wzrok.za = 0; lapka = Math.random() < 0.5 ? -1 : 1; }
    if (nasluch === czuwal || !nasluch) wzrok.za -= dt * (nasluch ? 0.3 : 1);
    czuwal = nasluch;
    if (dt && wzrok.za <= 0) {
      wzrok.naGracza = !!gracz && Math.abs(gracz.bok) < 1.5 && Math.random() < gracz.chec;
      wzrok.za = wzrok.naGracza ? los(0.9, 2.4) : los(0.4, 2);
      wzrok.y = los(-0.6, 0.6);
      wzrok.x = los(-0.18, 0.16);
      wzrok.z = wzrok.naGracza ? los(-0.2, 0.2) : los(-0.05, 0.05); // ciekawskie przekrzywienie główki
    }
    if (wzrok.naGracza && gracz) {
      wzrok.y = clamp(gracz.bok, -1, 1);
      wzrok.x = clamp(-gracz.gora * 0.6, -0.35, 0.1);
    }
    const kO = Math.min(1, dt * 30);
    oko.y += (clamp((wzrok.y - glowa) * 0.7, -0.3, 0.3) - oko.y) * kO;
    oko.x += (clamp(wzrok.x * 0.6, -0.15, 0.15) - oko.x) * kO;

    // ── Uszy: każde osobno zwraca się za dźwiękiem i czasem strzepuje ──
    for (const u of uszy) {
      if ((u.za -= dt) < 0) {
        u.za = los(0.7, 3.2);
        if (Math.random() < 0.35) u.drga = 1;
        else u.cel = los(-0.3, 0.4);
      }
      u.kier += (u.cel * (1 - spi) * (1 - bieg * 0.6) - u.kier) * Math.min(1, dt * 14);
      u.drga = Math.max(0, u.drga - dt * 3.2);
    }

    return {
      nos: Math.sin(nos.faza) * nos.sila, niuch: nos.sila, was: Math.sin(nos.faza * 0.5) * nos.sila,
      oddech: Math.sin(oddech) * glebia, powieka, wzrok, oko, lapka,
      ucho: (i) => ({ kier: uszy[i].kier, drga: Math.sin(uszy[i].drga * 22) * uszy[i].drga }),
    };
  };
}
