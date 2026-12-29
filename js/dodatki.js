// Wyposażenie klatki, które można podmieniać: trociny, miska, kołowrotek, kuweta, wanienka, domek i tło.
// `KATALOG` to spis, `ustawDodatek(kategoria, klucz)` podmienia. Nowa rzecz do wyboru = nowy wpis w odpowiednim pliku w js/dodatki/ (domki są w domki.js).
import * as T from "../vendor/three.min.js";
import { DOMKI } from "./domki.js?v=62";
import { TROCINY } from "./dodatki/trociny.js?v=62";
import { MISKI, KUWETY, WANIENKI } from "./dodatki/naczynia.js?v=62";
import { KOLOWROTKI } from "./dodatki/kolowrotki.js?v=62";
import { TLA, SKALA } from "./dodatki/tla.js?v=62";
import { dodaj, kula, kopczyk, sprzatnij, wSrodku } from "./dodatki/pomoc.js?v=62";

// Miejsca zabawy. Reszta pól (r, podloga, h, sciana, obrot, wejscie, kryje) zależy od wybranego przedmiotu.
export const KUWETA = { x: -74, z: 34, r: 15, podloga: 2.1, obrot: 0 };
export const WANIENKA = { x: 60, z: 28, r: 17, podloga: 4.6, h: 12, sciana: 12.5, obrot: 0 };
export const MISKA = { x: -6, z: 43 }, KOLO = { x: 62, z: -41, wejscie: [-0.6, 0.8], skala: 1.3 };
export const DOMEK = { x: -68, z: -34, r: 19, obrot: 0.35, wejscie: [Math.sin(0.35), Math.cos(0.35)] }; // próg i podloga zależą od wybranego domku

// Rzeczy nie stoją na baczność: każda jest trochę przekręcona, jak postawiona ręką.
const SKOS = { miska: 0.55, kuweta: 0.52, wanienka: -0.62 };
const PRZECHYL = { miska: [0.02, 0.07], kuweta: [-0.015, -0.035], wanienka: [0.02, 0.05] }; // lekko krzywo w trocinach

// Co można wstawić do klatki. Pierwszy wariant w każdej grupie to wygląd na start.
// Rzeczy mają `zbuduj()` (nowa grupa z samym modelem), trociny i tła `kolor` do obrazka.
const warianty = (lista) => Object.fromEntries(Object.entries(lista).map(([k, w]) => [k, w.nazwa ? w : { nazwa: w[0], ...(typeof w[1] === "function" ? { zbuduj: w[1] } : { kolor: w[1].ciemny }) }]));
export const KATALOG = {
  domki: { nazwa: "Domek", warianty: warianty(DOMKI) },
  trociny: { nazwa: "Trociny", warianty: warianty(TROCINY) },
  miski: { nazwa: "Miska", warianty: warianty(MISKI) },
  kolowrotki: { nazwa: "Kołowrotek", warianty: warianty(KOLOWROTKI) },
  kuwety: { nazwa: "Kuweta", warianty: warianty(KUWETY) },
  wanienki: { nazwa: "Wanienka", warianty: warianty(WANIENKI) },
  tla: { nazwa: "Tło", warianty: Object.fromEntries(Object.entries({ las: ["Las", null, 0x74c465], ...TLA }).map(([k, [nazwa, , kolor]]) => [k, { nazwa, kolor }])) },
};

export function zbudujDodatki({ scena, PRZESZKODY, zaslony, las, kolorTrocin, postawDomek }) {
  const przeszkoda = (m) => PRZESZKODY.find(([x, z]) => x === m.x && z === m.z);
  const miejsce = (m) => {
    const g = new T.Group();
    g.position.set(m.x, 0.3, m.z);
    scena.add(g);
    return g;
  };
  const miska = miejsce(MISKA), kolo = miejsce(KOLO), kuweta = miejsce(KUWETA), wanienka = miejsce(WANIENKA);
  for (const [g, [x, z]] of [[miska, PRZECHYL.miska], [kuweta, PRZECHYL.kuweta], [wanienka, PRZECHYL.wanienka]]) Object.assign(g.rotation, { x, z });
  const postaw = (grupa, m, [, zbuduj, opis = {}], r) => {
    sprzatnij(grupa);
    const nowe = zbuduj();
    grupa.add(nowe);
    grupa.rotation.y = opis.obrot ?? 0;
    przeszkoda(m)[2] = opis.r ?? r;
    return [nowe, opis];
  };
  // obraca naczynie razem z kierunkiem, z którego się do niego wchodzi
  const przekrec = (grupa, m, kat) => {
    m.obrot += kat;
    grupa.rotation.y = m.obrot;
    if (m.wejscie) {
      const [x, z] = m.wejscie, c = Math.cos(kat), s = Math.sin(kat);
      m.wejscie = [x * c + z * s, z * c - x * s];
    }
  };
  // po podmianie trzeba na nowo zebrać materiały, które robią się przezroczyste
  const odswiez = (z) => {
    z.widac = 1;
    z.materialy = new Set();
    z.grupa.traverse((o) => o.isMesh && z.materialy.add(o.material));
  };
  const zaslonaKola = { srodek: new T.Vector3(KOLO.x, 20, KOLO.z), r: 20, grupa: kolo, miejsce: "kolowrotek" };
  const zaslonaKuwety = { srodek: new T.Vector3(KUWETA.x, 6, KUWETA.z), r: 0, grupa: kuweta };
  zaslony.push(zaslonaKola, zaslonaKuwety);

  // ── Siusiu i kupki: leżą w kuwecie niezależnie od jej kształtu ──
  const brud = miejsce(KUWETA);
  const plama = dodaj(brud, new T.CircleGeometry(3.4, 28).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0xe5c878, roughness: 1, transparent: true, opacity: 0 }), 0, 0.06, 0);
  plama.castShadow = false;
  const kupki = Array.from({ length: 9 }, (_, i) => {
    const k = dodaj(brud, kula(1), 0x7a4b34);
    k.scale.set(1.35, 0.8, 0.85);
    k.rotation.y = i * 1.7;
    k.visible = false;
    return k;
  });
  function rozlozKupki(obrys) {
    kupki.forEach((k, i) => {
      let x = Math.cos(i * 2.4) * (4 + (i % 3) * 2.2), z = Math.sin(i * 2.4) * (3 + (i % 3) * 1.8);
      while (!wSrodku(obrys, x * 1.25, z * 1.25) && Math.hypot(x, z) > 1) { x *= 0.9; z *= 0.9; }
      k.position.set(x, 0.55, z);
    });
  }
  let ileKupek = 0;
  const toaleta = {
    get brudna() { return ileKupek > 0; },
    get ile() { return ileKupek; },
    ustaw(ile) {
      ileKupek = Math.min(ile, kupki.length / 3);
      kupki.forEach((k, i) => (k.visible = i < ileKupek * 3)); // jedne odwiedziny to trzy bobki
    },
    zalatw(ile) { // ile nowych kupek; siusiu zawsze
      this.ustaw(ileKupek + ile);
      plama.material.opacity = Math.min(0.9, plama.material.opacity + 0.45);
    },
    posprzataj() {
      this.ustaw(0);
      plama.material.opacity = 0;
    },
  };

  // ── Tło ──
  const swiatla = scena.children.filter((o) => o.isLight).map((s) => [s, s.intensity, s.color.clone(), s.groundColor?.clone()]);
  let tlo = null;
  function postawTlo(zbuduj, skala) {
    if (tlo) {
      tlo.userData.niebo.dispose();
      sprzatnij(tlo);
      scena.remove(tlo);
    }
    tlo = new T.Group();
    tlo.scale.setScalar(skala);
    tlo.position.y = 5 * (skala - 1); // ziemia zostaje na y = -5
    const nastroj = zbuduj(tlo);
    scena.add(tlo);
    scena.background = tlo.userData.niebo;
    scena.fog = tlo.userData.mgla;
    for (const [s, moc, barwa, ziemia] of swiatla) {
      s.intensity = nastroj ? (ziemia ? nastroj.niebo * 0.46 : nastroj.slonce * 1.6) : moc;
      s.color.set(nastroj ? (ziemia ? nastroj.barwaNieba : nastroj.barwaSlonca) : barwa);
      if (ziemia) s.groundColor.set(nastroj ? nastroj.barwaZiemi : ziemia);
    }
  }

  // ── Kołowrotek: chomik go rozpędza, a potem jeszcze chwilę kręci się sam ──
  let krecone = null, obroty = 0, napedzany = false;
  const kolowrotek = {
    get obroty() { return obroty; },
    napedzaj(predkosc) { // prędkość biegu; dodatnia, gdy chomik biegnie w stronę +x
      obroty = -predkosc / KOLO.promien;
      napedzany = true;
    },
    ruch(dt) {
      krecone.rotation.z += obroty * dt;
      if (!napedzany) obroty *= Math.exp(-dt * 1.1);
      napedzany = false;
    },
  };

  // ── Karma: chrupki są osobno od miski i znikają, gdy jej ubywa (poziom 0..1) ──
  let karma = null, pelnaKarma = 0, poziomKarmy = 1;
  function ustawKarme(poziom) {
    poziomKarmy = poziom;
    karma.count = Math.round(pelnaKarma * poziom);
  }

  // ── Piasek w wanience: ubywa go po kąpielach (poziom 0..1), zostaje coraz mniejsza łacha ──
  let sypki = null, poziomPiasku = 1;
  function ustawPiasek(poziom) {
    poziomPiasku = poziom;
    const k = 0.45 + 0.55 * poziom;
    sypki?.scale.set(k, 1, k);
    if (sypki) sypki.position.y = (poziom - 1) * 1.4;
  }

  // ── Podmiana ──
  const zamien = {
    domki(k) {
      postawDomek(k);
      Object.assign(DOMEK, { prog: DOMKI[k].prog, podloga: DOMKI[k].podloga });
    },
    trociny: (k) => kolorTrocin(TROCINY[k][1]),
    miski(k) {
      karma = postaw(miska, MISKA, MISKI[k], 10)[0].userData.karma;
      miska.rotation.y += SKOS.miska;
      pelnaKarma = karma.count;
      ustawKarme(poziomKarmy);
    },
    kolowrotki(k) {
      const [nowe] = postaw(kolo, KOLO, KOLOWROTKI[k], 16), p = przeszkoda(KOLO);
      kolo.scale.setScalar(KOLO.skala); // dorosły chomik musi się zmieścić
      KOLO.r = p[2] = Math.min(24, p[2] * KOLO.skala);
      krecone = nowe.userData.kolo;
      kolo.updateMatrixWorld(true);
      // miejsce biegu: najniższy punkt bieżni (na talerzu bliżej jego dolnego brzegu)
      const { bieznia, bieg = [0, -bieznia, 0.6] } = nowe.userData, m = krecone.parent;
      const punkt = krecone.position.clone().add(new T.Vector3(...bieg)), os = new T.Vector3(0, 0, 1).transformDirection(m.matrixWorld);
      Object.assign(KOLO, { bieg: m.localToWorld(punkt), promien: Math.abs(bieg[1]) * kolo.scale.x * nowe.scale.x, pochyl: bieznia ? 0 : Math.atan2(os.z, os.y) });
      odswiez(zaslonaKola);
    },
    kuwety(k) {
      const [nowa, o] = postaw(kuweta, KUWETA, KUWETY[k], 15);
      Object.assign(KUWETA, { r: 15, podloga: 2.1, obrot: 0, wejscie: undefined, srodek: undefined, kryje: 0 }, o);
      przekrec(kuweta, KUWETA, SKOS.kuweta);
      KUWETA.podloga += kuweta.position.y;
      brud.position.y = KUWETA.podloga;
      brud.rotation.y = KUWETA.obrot;
      rozlozKupki(nowa.userData.pole);
      zaslonaKuwety.r = KUWETA.kryje;
      odswiez(zaslonaKuwety);
    },
    wanienki(k) {
      const [nowa, o] = postaw(wanienka, WANIENKA, WANIENKI[k], 17);
      sypki = nowa.children.find((c) => c.userData.piasek);
      ustawPiasek(poziomPiasku);
      Object.assign(WANIENKA, { obrot: 0, wejscie: undefined, srodek: undefined }, o);
      przekrec(wanienka, WANIENKA, SKOS.wanienka);
      WANIENKA.podloga += wanienka.position.y;
    },
    tla: (k) => (k === "las" ? postawTlo(las, 1) : postawTlo(TLA[k][1], SKALA)),
  };
  // obrazki do sklepiku dla rzeczy, które nie są pojedynczym modelem
  function scenka(niebo, ziemia, slonce, fov) {
    const s = new T.Scene(), kam = new T.PerspectiveCamera(fov, 152 / 120, 1, 4000), k = new T.DirectionalLight(slonce, 1.7);
    k.position.set(-62, 92, 58);
    s.add(new T.HemisphereLight(niebo, ziemia, 1.9), k);
    return { s, kam };
  }
  for (const [k, w] of Object.entries(KATALOG.trociny.warianty)) {
    w.widok = () => {
      const { s, kam } = scenka(0xffffff, 0xffe4d0, 0xfff1dc, 30);
      s.add(kopczyk(TROCINY[k][1]));
      kam.position.set(0, 24, 40);
      kam.lookAt(0, 2, 0);
      return { s, kam };
    };
  }
  for (const [k, w] of Object.entries(KATALOG.tla.warianty)) {
    w.widok = () => {
      const g = new T.Group(), n = (k === "las" ? las : TLA[k][1])(g);
      const { s, kam } = n ? scenka(n.barwaNieba, n.barwaZiemi, n.barwaSlonca, 50) : scenka(0xffffff, 0xffe4d0, 0xfff1dc, 50);
      s.add(g);
      s.background = g.userData.niebo;
      s.fog = g.userData.mgla;
      kam.position.set(0, 80, 230);
      kam.lookAt(0, 22, -200);
      return { s, kam };
    };
  }

  const wybrane = {};
  // Podmienia jedną rzecz, np. ustawDodatek("wanienki", "muszla"). Niczego nie zapisuje.
  function ustawDodatek(kategoria, klucz) {
    if (!Object.hasOwn(KATALOG[kategoria]?.warianty ?? {}, klucz) || wybrane[kategoria] === klucz) return;
    zamien[kategoria](klucz);
    wybrane[kategoria] = klucz;
  }
  // wygląd na start albo podgląd z adresu: ?wanienki=muszla&tla=plaza
  const adres = new URLSearchParams(location.search);
  for (const k in KATALOG) {
    ustawDodatek(k, adres.get(k));
    if (!wybrane[k]) ustawDodatek(k, Object.keys(KATALOG[k].warianty)[0]);
  }

  const kierunek = new T.Vector2();
  return {
    naczynia: [kuweta, wanienka], toaleta, kolowrotek, wybrane, ustawDodatek, ustawKarme, ustawPiasek,
    // ożywia tło i chowa jego wysokie ozdoby, gdy kamera przelatuje obok nich
    ruch(dt, t, kamera, blisko) {
      kolowrotek.ruch(dt);
      tlo.userData.ruch?.(t);
      kierunek.set(kamera.x, kamera.z).normalize();
      for (const g of tlo.userData.znikaja ?? []) {
        const { x, z } = g.position, d = Math.hypot(x, z), zawadza = !blisko && d < 280 && (x * kierunek.x + z * kierunek.y) / d > 0.25;
        g.userData.widac = (g.userData.widac ?? 1) + (+!zawadza - (g.userData.widac ?? 1)) * Math.min(1, dt * 9);
        g.scale.setScalar(Math.max(0.001, g.userData.s * g.userData.widac));
        g.visible = g.userData.widac > 0.02;
      }
    },
  };
}
