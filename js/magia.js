// Bajkowa magia: gwiazdka z ogonkiem, magiczny krąg na trocinach, obłoczki i migoczący pył.
// Wszystkie drobinki to jedno polecenie rysowania; gdy nic się nie dzieje, magia nic nie kosztuje.
import * as T from "../vendor/three.min.js";

const ILE = 700;
const BARWY = [0xffcf3f, 0xff86c0, 0xb48cff, 0x62d0ff, 0x8df0c0].map((k) => new T.Color(k)), ZLOTO = new T.Color(0xffc928), BIEL = new T.Color(0xffffff);
const OBLOKI = [0xffd3e8, 0xe6d8ff, 0xd3f0ff, 0xfff3cf, 0xffffff].map((k) => new T.Color(k));
const los = (a, b) => a + Math.random() * (b - a), ktorys = (l) => l[Math.floor(Math.random() * l.length)];
const { smoothstep, lerp } = T.MathUtils;
export const KROPKA = 0, ISKRA = 1, GWIAZDKA = 2, OBLOK = 3;

function gwiazda(x, r, R, n, obrot = -Math.PI / 2) {
  x.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = obrot + (i * Math.PI) / n, q = i % 2 ? r : R; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  x.closePath();
}
// cztery obrazki obok siebie, w odcieniach szarości; kolor nadaje drobinka
function obrazki() {
  const B = 128, c = document.createElement("canvas"), x = c.getContext("2d");
  c.width = B * 4;
  c.height = B;
  const poswiata = (r, l) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); l.forEach(([p, k]) => g.addColorStop(p, k)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
  const pole = (i, f) => { x.save(); x.translate(B * (i + 0.5), B / 2); f(); x.restore(); };
  pole(KROPKA, () => poswiata(60, [[0, "#fff"], [0.22, "#fff"], [0.4, "rgba(255,255,255,.55)"], [1, "rgba(255,255,255,0)"]]));
  pole(ISKRA, () => {
    poswiata(34, [[0, "rgba(255,255,255,.55)"], [1, "rgba(255,255,255,0)"]]);
    x.fillStyle = "#fff";
    x.beginPath();
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; x[i ? "lineTo" : "moveTo"](Math.cos(a) * 60, Math.sin(a) * 60); x.bezierCurveTo(Math.cos(a) * 9, Math.sin(a) * 9, Math.cos(a + 1.571) * 9, Math.sin(a + 1.571) * 9, Math.cos(a + 1.571) * 60, Math.sin(a + 1.571) * 60); }
    x.fill();
  });
  pole(GWIAZDKA, () => {
    x.lineJoin = "round";
    gwiazda(x, 24, 44, 5);
    x.lineWidth = 24; x.strokeStyle = "#fff"; x.stroke();
    x.lineWidth = 11; x.strokeStyle = "#dcdcdc"; x.stroke();
    x.fillStyle = "#e6e6e6"; x.fill();
    x.translate(-9, -10);
    poswiata(24, [[0, "rgba(255,255,255,.95)"], [1, "rgba(255,255,255,0)"]]);
  });
  pole(OBLOK, () => {
    const kule = [[0, 8, 34], [-28, 14, 24], [28, 14, 24], [-14, -12, 27], [16, -10, 25]];
    x.fillStyle = "#e9e4f2";
    for (const [a, b, r] of kule) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
    x.globalCompositeOperation = "source-atop";
    for (const [a, b, r] of kule) { x.save(); x.translate(a - 3, b - 6); poswiata(r, [[0, "#fff"], [0.6, "rgba(255,255,255,.9)"], [1, "rgba(255,255,255,0)"]]); x.restore(); }
  });
  const t = new T.CanvasTexture(c);
  t.generateMipmaps = true;
  return t;
}
// krąg na ziemi: miękka poświata i wieniec gwiazdek
function krag() {
  const c = document.createElement("canvas"), x = c.getContext("2d"), B = 512;
  c.width = c.height = B;
  x.translate(B / 2, B / 2);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 250);
  for (const [p, k] of [[0, "rgba(255,246,196,.95)"], [0.45, "rgba(255,206,232,.8)"], [0.75, "rgba(201,174,255,.55)"], [1, "rgba(201,174,255,0)"]]) g.addColorStop(p, k);
  x.fillStyle = g;
  x.fillRect(-256, -256, 512, 512);
  x.strokeStyle = "rgba(255,255,255,.95)";
  for (const [r, w] of [[196, 6], [150, 3]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
  for (let i = 0; i < 12; i++) {
    x.save();
    x.rotate((i * Math.PI) / 6);
    x.translate(0, -173);
    gwiazda(x, i % 2 ? 5 : 8, i % 2 ? 10 : 18, 5);
    x.lineJoin = "round"; x.lineWidth = 6; x.strokeStyle = x.fillStyle = i % 2 ? "#fff" : "#ffd451";
    x.stroke();
    x.fill();
    x.restore();
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

export function nowaMagia(scena) {
  const geo = new T.BufferGeometry(), dane = { position: 3, barwa: 4, inne: 3 }, tab = {};
  for (const n in dane) {
    tab[n] = new Float32Array(ILE * dane[n]);
    geo.setAttribute(n, new T.BufferAttribute(tab[n], dane[n]).setUsage(T.DynamicDrawUsage));
  }
  const material = new T.ShaderMaterial({
    uniforms: { obrazki: { value: obrazki() }, wys: { value: 400 } },
    transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 barwa; attribute vec3 inne; varying vec4 vB; varying vec2 vI; uniform float wys;
      void main(){ vB=barwa; vI=inne.yz; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=inne.x*wys*projectionMatrix[1][1]/gl_Position.w;
        // magia ma być przed zabawką, a nie w środku: liczy się tak, jakby była trochę bliżej kamery
        vec4 b=projectionMatrix*(m+vec4(0.,0.,min(inne.y>2.5?34.:20.,-m.z*.3),0.)); gl_Position.z=b.z/b.w*gl_Position.w; }`,
    fragmentShader: `uniform sampler2D obrazki; varying vec4 vB; varying vec2 vI;
      void main(){ vec2 q=gl_PointCoord-.5; float c=cos(vI.y), s=sin(vI.y); q=vec2(c*q.x-s*q.y, s*q.x+c*q.y);
        if(abs(q.x)>.49||abs(q.y)>.49) discard;
        vec4 o=texture2D(obrazki, vec2((q.x+.5+vI.x)/4., .5-q.y)); if(o.a*vB.a<.01) discard;
        float jasno=smoothstep(.93,1.,o.r)*(vI.x<.5?smoothstep(.75,1.,o.a):vI.x<1.5?.4:1.);
        gl_FragColor=vec4(vI.x>2.5 ? vB.rgb*o.rgb : mix(vB.rgb*(.55+.45*o.r), vec3(1.), jasno), o.a*vB.a);
        #include <colorspace_fragment>
      }`,
  });
  const chmura = new T.Points(geo, material), rozmiar = new T.Vector2();
  chmura.frustumCulled = chmura.visible = false;
  chmura.renderOrder = 5;
  chmura.onBeforeRender = (r) => { material.uniforms.wys.value = r.getDrawingBufferSize(rozmiar).y / 2; };
  const kolo = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: krag(), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  const podKolem = new T.Group();
  podKolem.add(kolo);
  podKolem.visible = false;
  kolo.renderOrder = 4;
  scena.add(chmura, podKolem);

  const zywe = [];
  let czar = null;
  // t < 0: czeka; opor hamuje, g ciągnie w dół (ujemne unosi), mig: jak mocno migocze
  function pusc(rodzaj, x, y, z, o = {}) {
    if (zywe.length < ILE) zywe.push({ rodzaj, x, y, z, vx: 0, vy: 0, vz: 0, g: 0, opor: 0, s: 3, ile: 1, t: -(o.po ?? 0), kat: los(0, 6), obrot: los(-2, 2), barwa: ktorys(BARWY), mig: 0.35, rosnie: 0, moc: 1, faza: los(0, 6), ...o });
  }
  // gwiazdka z ogonkiem: ciągnie za sobą pył i małe gwiazdki
  function ogon(q, k, dt) {
    czar.pyl += dt * 210;
    for (; czar.pyl > 1; czar.pyl--) {
      const w = Math.random(), e = [lerp(czar.byl.x, q.x, w), lerp(czar.byl.y, q.y, w), lerp(czar.byl.z, q.z, w)].map((v) => v + los(-1.8, 1.8) * k), l = Math.random();
      pusc(l < 0.14 ? GWIAZDKA : l < 0.4 ? ISKRA : KROPKA, ...e, { vx: los(-3, 3) * k, vy: los(-5, 1) * k, vz: los(-3, 3) * k, g: 5 * k, s: (l < 0.14 ? los(3, 5) : l < 0.4 ? los(3.5, 6.5) : los(2, 5)) * k, ile: los(0.7, 1.7) });
    }
    czar.byl.copy(q);
  }
  // „puf!”: pastelowe obłoczki zasłaniają zabawkę, a z nich strzelają gwiazdki
  function puf({ srodek: c, os, pol, wys, k }) {
    for (let i = 0; i < 24 + (wys / k) * 0.8; i++) {
      const u = los(-1, 1) * pol, a = los(0, 6.28), v = los(6, 15) * k;
      pusc(OBLOK, c.x + os.x * u, c.y + los(-1, 1) * wys, c.z + os.z * u, { vx: Math.cos(a) * v + os.x * u * 0.5, vy: los(2, 11) * k, vz: Math.sin(a) * v + os.z * u * 0.5, opor: 2.6, s: los(19, 32) * k, rosnie: 0.5, ile: los(0.75, 1.25), barwa: ktorys(OBLOKI), mig: 0, obrot: los(-0.4, 0.4), kat: los(-0.4, 0.4), moc: 0.96 });
    }
    for (let i = 0; i < 90; i++) {
      const u = los(-1, 1) * pol, a = los(0, 6.28), v = los(12, 42) * k, l = i % 4;
      pusc(l ? (l === 1 ? ISKRA : KROPKA) : GWIAZDKA, c.x + os.x * u, c.y + los(-0.6, 1) * wys, c.z + os.z * u, { vx: Math.cos(a) * v, vy: los(14, 46) * k, vz: Math.sin(a) * v, g: 34 * k, opor: 1.3, s: (l ? los(2.4, 6) : los(4.5, 9)) * k, ile: los(1.1, 2.4) });
    }
  }
  // migoczący pył powoli opada na zabawkę albo się z niej unosi
  function mzy({ srodek: c, os, pol, wys, k }, ile, wGore) {
    for (let i = 0; i < ile; i++) {
      const u = los(-1.1, 1.1) * pol, a = los(0, 6.28), r = los(4, 15) * k;
      pusc(Math.random() < 0.45 ? ISKRA : KROPKA, c.x + os.x * u + Math.cos(a) * r, c.y + (wGore ? los(-1, 1.2) * wys : wys + los(2, 18) * k), c.z + os.z * u + Math.sin(a) * r, { vy: (wGore ? los(8, 20) : los(-9, -4)) * k, vx: los(-2, 2) * k, vz: los(-2, 2) * k, s: los(2.4, 6) * k, ile: los(0.9, 1.9), po: los(0, 0.25), mig: 0.8 });
    }
  }
  const gdzie = new T.Vector3(), glowka = { rodzaj: GWIAZDKA, barwa: ZLOTO, kat: 0, s: 0, moc: 0, x: 0, y: 0, z: 0 }, blask = { rodzaj: KROPKA, barwa: new T.Color(0xffe9a0), kat: 0, s: 0, moc: 0, x: 0, y: 0, z: 0 };
  // Droga gwiazdki: 0..0.45 spływa łukiem z nieba, 0.45..1 okrąża miejsce coraz ciaśniejszą spiralą
  function droga(w, m) {
    const kat = 1.9 + smoothstep(w, 0.3, 1) * 9.5, r = lerp(1.25, 0.5, smoothstep(w, 0.45, 1)), leci = 1 - smoothstep(w, 0, 0.5);
    const u = Math.cos(kat) * (m.pol + 9 * m.k) * r, b = Math.sin(kat) * 21 * m.k * r;
    return gdzie.set(m.srodek.x + m.os.x * u + m.os.z * b - 90 * leci, m.srodek.y + (3 * m.k + 9 * m.k * Math.sin(w * 5) * w) + (m.wys - 6 * m.k) * Math.sin(w * 9) * 0.8 + 78 * leci ** 1.4, m.srodek.z + m.os.z * u - m.os.x * b - 40 * leci);
  }
  const CZAS = { pojaw: 2.7, znikaj: 2.6 };

  return {
    get trwa() { return !!czar; },
    puf, // sam obłoczek, bez kręgu i gwiazdki: { srodek, os, pol, wys, k }
    pusc, // pojedyncza drobinka (używa jej też js/wymiana.js)
    // miejsce = { srodek, os (kierunek długiej osi), pol (połowa długości), k (skala), naZiemi (wysokość trocin) }
    // `zmiana(0..1)` podaje wielkość zabawki, `chwila()` woła się przy „puf!”
    zacznij(rodzaj, miejsce, zmiana, chwila, koniec) {
      czar = { rodzaj, m: miejsce, t: 0, pyl: 0, zmiana, chwila, koniec, byl: null };
      podKolem.position.set(miejsce.srodek.x, miejsce.naZiemi + 1.3, miejsce.srodek.z);
      podKolem.rotation.y = Math.atan2(-miejsce.os.z, miejsce.os.x);
      podKolem.scale.set(miejsce.pol + 17 * miejsce.k, 1, 25 * miejsce.k);
    },
    ruch(dt) {
      glowka.moc = blask.moc = 0;
      if (czar) {
        const { m, rodzaj } = czar, t = (czar.t += dt), PUF = rodzaj === "pojaw" ? 1.55 : 0.95;
        const jasny = rodzaj === "pojaw" ? smoothstep(t, 0.35, 1.1) * (1 - smoothstep(t, 1.9, 2.6)) : smoothstep(t, 0, 0.5) * (1 - smoothstep(t, 1.2, 2));
        podKolem.visible = jasny > 0.01;
        kolo.material.opacity = jasny;
        kolo.rotation.y = t * 0.9;
        kolo.scale.setScalar(0.6 + 0.4 * jasny);
        if (rodzaj === "pojaw") {
          if (t < PUF) {
            const q = droga(t / PUF, m);
            czar.byl ??= q.clone();
            ogon(q, m.k, dt);
            Object.assign(glowka, { x: q.x, y: q.y, z: q.z, s: 14 * m.k, moc: 1, kat: t * 5 });
          }
          czar.zmiana(t < PUF ? 0 : sprezyna((t - PUF) / 0.7));
          if (t > PUF + 0.25 && t < PUF + 0.9 && Math.random() < dt * 30) mzy(m, 2, false);
        } else {
          if (t < PUF) { if (Math.random() < dt * 45) mzy(m, 3, true); }
          else {
            // z obłoczka wyskakuje gwiazdka i odlatuje do nieba
            const w = Math.min(1, (t - PUF) / 1.35), kat = 1 + w * 7, r = 15 * Math.sin(w * Math.PI) * m.k;
            const q = gdzie.set(m.srodek.x + Math.cos(kat) * r + 80 * w ** 2.4, m.srodek.y + 95 * w ** 1.7, m.srodek.z + Math.sin(kat) * r - 45 * w ** 2);
            czar.byl ??= q.clone();
            if (w < 1) {
              ogon(q, m.k, dt);
              Object.assign(glowka, { x: q.x, y: q.y, z: q.z, s: 14 * m.k * (1 - 0.4 * w), moc: 1, kat: t * 5 });
            }
          }
          czar.zmiana(t < PUF - 0.1 ? 1 + 0.05 * Math.sin(t * 24) * smoothstep(t, 0.1, 0.8) : 1 - smoothstep(t, PUF - 0.1, PUF + 0.25));
        }
        if (t >= PUF && !czar.puf) { czar.puf = true; puf(m); czar.chwila?.(); }
        Object.assign(blask, { x: glowka.x, y: glowka.y, z: glowka.z, s: glowka.s * 2.4, moc: glowka.moc * 0.8 });
        if (t > CZAS[rodzaj]) {
          const { koniec } = czar;
          czar = null;
          podKolem.visible = false;
          koniec?.();
        }
      }
      let n = 0;
      const wpisz = (o, s, moc) => {
        if (n >= ILE || moc < 0.01) return;
        tab.position.set([o.x, o.y, o.z], n * 3);
        tab.barwa.set([o.barwa.r, o.barwa.g, o.barwa.b, moc], n * 4);
        tab.inne.set([s, o.rodzaj, o.kat], n * 3);
        n++;
      };
      // obłoczki najpierw, żeby gwiazdki były przed nimi
      for (let i = zywe.length - 1; i >= 0; i--) {
        const o = zywe[i];
        if ((o.t += dt) < 0) continue;
        if (o.t > o.ile) { zywe[i] = zywe[zywe.length - 1]; zywe.pop(); continue; }
        const h = Math.exp(-o.opor * dt);
        o.vx *= h; o.vz *= h;
        o.vy = o.vy * h - o.g * dt;
        o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
        o.kat += o.obrot * dt;
      }
      wpisz(blask, blask.s, blask.moc);
      for (const warstwa of [true, false]) for (const o of zywe) {
        if (o.t < 0 || (o.rodzaj === OBLOK) !== warstwa) continue;
        const w = o.t / o.ile, mig = 1 - o.mig * (0.5 + 0.5 * Math.sin(o.t * 17 + o.faza));
        wpisz(o, o.s * Math.min(1, o.t / 0.12 + 0.25) * (1 + o.rosnie * w) * mig, o.moc * (1 - smoothstep(w, warstwa ? 0.4 : 0.65, 1)));
      }
      wpisz(glowka, glowka.s, glowka.moc);
      chmura.visible = n > 0;
      geo.setDrawRange(0, n);
      if (n) for (const a in dane) geo.attributes[a].needsUpdate = true;
    },
  };
}
// wyskakuje z lekkim przerośnięciem i się uspokaja
const sprezyna = (u) => (u >= 1 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(u * 9.5) * (1 - u));
