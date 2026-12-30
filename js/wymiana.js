// Wymiana trocin: przyjazny „smrodek” nad klatką, a po dotknięciu przycisku magiczny wir i świeże trociny jak konfetti.
// Zasady (kiedy trociny są stare, ile serduszek) są w js/opieka.js. Zawijasy to jedno polecenie rysowania, płatki drugie.
import * as T from "../vendor/three.min.js";
import { wys, BARWY_TROCIN, POL, GLEB } from "./klatka.js?v=89";
import { ISKRA, KROPKA, GWIAZDKA } from "./magia.js?v=89";

const { smoothstep, lerp, clamp } = T.MathUtils, los = (a, b) => a + Math.random() * (b - a);
const STARE = new T.Color(0xcfc79a), SWIEZE = new T.Color(0xffffff); // stare trociny są tylko lekko przygaszone
const PUF = 1.75, DZYN = 3.4, KONIEC = 4.4; // sekundy: wir znika i sypie się świeże, „dzyń!”, koniec
const PASM = 8, ODC = 40, PLATKOW = 320;

function zawijasy() {
  const geo = new T.BufferGeometry(), poz = [], pas = [], idx = [];
  for (let i = 0; i < PASM; i++) {
    const x = ((i + 0.5) / PASM * 2 - 1) * POL * 0.86, z = (i % 2 ? 0.45 : -0.4) * GLEB + los(-6, 6), f = (i * 0.618) % 1;
    for (let j = 0; j <= ODC; j++) for (const b of [-1, 1]) {
      poz.push(x, 9, z);
      pas.push(j / ODC, b, f);
      if (j < ODC && b < 0) { const n = poz.length / 3 - 1; idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
    }
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(poz, 3));
  geo.setAttribute("pas", new T.Float32BufferAttribute(pas, 3));
  geo.setIndex(idx);
  const m = new T.Mesh(geo, new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, moc: { value: 0 }, wir: { value: 0 } },
    transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `attribute vec3 pas; uniform float t, moc, wir; varying vec3 vP;
      // wstążka: faluje w górę, a na końcu zwija się w ślimaczka
      vec2 tor(float u, float f){ float v=min(u/.6,1.), w=max(0.,(u-.6)/.4), a=w*5.4, r=mix(4.6,1.5,w);
        vec2 p=vec2(sin(v*6.3-t*1.7+f*20.)*2.8*(.35+.65*v), v*17.);
        p+=vec2(r==4.6?0.:4.6-r*cos(a), r*sin(a)); p.x*=f<.5?1.:-1.; return p; }
      void main(){ float u=pas.x, f=pas.z, l=fract(t/5.5+f);
        vec2 a=tor(u,f), k=normalize(tor(u+.004,f)-tor(u-.004,f));
        a*=1.2; a+=vec2(-k.y,k.x)*pas.y*2.3*smoothstep(-.02,.16,u)*(1.-.45*u);
        float o=wir*wir*7., q=1.-.85*wir;
        vec3 p=position; p.xz=mat2(cos(o),sin(o),-sin(o),cos(o))*p.xz*q; p.y+=l*13.+wir*20.;
        vec4 m=modelViewMatrix*vec4(p,1.); m.xy+=a*q; gl_Position=projectionMatrix*m;
        vP=vec3(u,pas.y,moc*smoothstep(0.,.2,l)*(1.-smoothstep(.62,1.,l))*(1.-smoothstep(.75,1.,wir))); }`,
    fragmentShader: `varying vec3 vP;
      void main(){ float b=abs(vP.y), a=vP.z*(1.-smoothstep(.8,1.,b))*smoothstep(0.,.18,vP.x)*(1.-smoothstep(.97,1.,vP.x));
        if(a<.01) discard;
        gl_FragColor=vec4(mix(vec3(.84,.97,.55), vec3(.34,.62,.18), smoothstep(.3,.85,b)), a*.92);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = m.visible = false;
  m.renderOrder = 3;
  return m;
}

// trociny: { sciolka, platki } z klatka.js
export function nowaWymiana(scena, { magia, trociny }) {
  const smrodek = zawijasy(), u = smrodek.material.uniforms, WSZYSTKIE = trociny.platki.count;
  const lataja = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshStandardMaterial({ roughness: 1 }), PLATKOW);
  const o = new T.Object3D(), barwa = new T.Color(), opis = Array.from({ length: PLATKOW }, () => ({}));
  lataja.frustumCulled = lataja.visible = false;
  scena.add(smrodek, lataja);
  let czar = null, stare = 0, iskier = 0;

  function rozrzuc(swieze) {
    opis.forEach((d, i) => {
      Object.assign(d, { x: los(-1, 1) * (POL - 5), z: los(-1, 1) * (GLEB - 5), po: los(0, swieze ? 1 : 0.8), y: los(58, 72), v: los(46, 62), f: los(0, 6.28), s: los(0.9, 1.5), ox: los(0, 6.28), oy: los(0, 6.28), oz: los(0, 6.28), vx: los(-7, 7), vz: los(-5, 5) });
      const k = BARWY_TROCIN.platki;
      barwa.set(k[i % k.length]);
      lataja.setColorAt(i, swieze ? barwa : barwa.multiply(STARE));
    });
    lataja.instanceColor.needsUpdate = true;
  }
  function plataj(t) {
    opis.forEach((d, i) => {
      let s = d.s;
      if (t < PUF) { // stare: wirują coraz ciaśniej i wyżej
        const w = clamp((t - d.po) / (PUF - 0.8), 0, 1), kat = w * w * 9, q = 1 - 0.85 * smoothstep(w, 0.1, 1), c = Math.cos(kat) * q, n = Math.sin(kat) * q;
        o.position.set(d.x * c - d.z * n, wys(d.x, d.z) + 0.5 + 46 * w * w + Math.sin(d.f + t * 5) * 2 * w, d.x * n + d.z * c);
        s *= smoothstep(t, d.po, d.po + 0.15) * (1 - smoothstep(w, 0.85, 1));
      } else { // świeże: opadają, kołysząc się jak konfetti
        const w = t - PUF - d.po, y = d.y - d.v * w, dno = wys(d.x, d.z);
        o.position.set(d.x + Math.sin(d.f + w * 6) * 2.5, Math.max(y, dno + 0.2), d.z + Math.cos(d.f + w * 5) * 1.5);
        s *= w < 0 ? 0 : smoothstep(w, 0, 0.12) * (1 - smoothstep(dno - y, 0, 14));
      }
      o.rotation.set(d.ox + t * d.vx, d.oy, d.oz + t * d.vz); // każdy płatek koziołkuje po swojemu, inaczej wygląda to, jakby leciały w jedną stronę
      o.scale.set(s * 1.7, s * 0.35, s * 0.9);
      o.updateMatrix();
      lataja.setMatrixAt(i, o.matrix);
    });
    lataja.instanceMatrix.needsUpdate = true;
  }
  function iskrzy(t, dt) { // iskierki lecą po spirali razem z trocinami
    for (iskier += dt * 130; iskier > 1; iskier--) {
      const w = clamp(t / PUF, 0, 1), a = t * 8 + Math.floor(los(0, 3)) * 2.09 + los(-0.3, 0.3), r = lerp(62, 9, w) * los(0.8, 1.1), v = lerp(26, 50, w), l = Math.random();
      magia.pusc(l < 0.2 ? GWIAZDKA : l < 0.6 ? ISKRA : KROPKA, Math.cos(a) * r, 4 + 44 * w * w + los(-3, 6), Math.sin(a) * r * 0.65, { vx: -Math.sin(a) * v, vz: Math.cos(a) * v * 0.65, vy: los(4, 14), opor: 1.5, s: l < 0.2 ? los(4, 7) : los(3, 7), ile: los(0.6, 1.2) });
    }
  }
  function wybuch() {
    for (let i = 0; i < 130; i++) {
      const a = los(0, 6.28), v = los(15, 75), l = i % 4;
      magia.pusc(l ? (l === 1 ? ISKRA : KROPKA) : GWIAZDKA, los(-4, 4), 48 + los(-4, 4), los(-4, 4), { vx: Math.cos(a) * v, vz: Math.sin(a) * v * 0.6, vy: los(4, 34), g: 38, opor: 0.9, s: l ? los(3, 7) : los(6, 11), ile: los(1.1, 2.2) });
    }
  }
  return {
    get trwa() { return !!czar; },
    // kiedy: { czekaj(): true, dopóki zwierzątko wychodzi z kopca, kopiec(0..1): jego wielkość, puf(), dzyn() }
    zacznij(kiedy) {
      if (czar) return;
      czar = { t: 0, kiedy };
      rozrzuc(false);
    },
    // `czekaja`: trociny są do wymiany, `moc`: jak wyraźny smrodek (0 chowa go)
    ruch(dt, czekaja, moc) {
      const { sciolka, platki } = trociny;
      if (!czar) stare += ((czekaja ? 1 : 0) - stare) * Math.min(1, dt * 1.5);
      u.t.value += dt;
      u.moc.value += ((czar ? 1 : czekaja ? moc : 0) - u.moc.value) * Math.min(1, dt * 3);
      if (czar && (czar.t > 0 || !czar.kiedy.czekaj())) {
        const przed = czar.t, t = (czar.t += dt), minelo = (c) => przed < c && t >= c;
        u.wir.value = clamp(t / 1.5, 0, 1);
        if (t < PUF) {
          iskrzy(t, dt);
          platki.count = Math.round(WSZYSTKIE * (1 - smoothstep(t, 0.1, 1.1)));
          if (przed < 1.1) czar.kiedy.kopiec(1 - smoothstep(t, 0.1, 1.1));
        } else {
          if (minelo(PUF)) { rozrzuc(true); wybuch(); czar.kiedy.puf(); }
          stare = 1 - smoothstep(t, PUF + 0.7, DZYN);
          platki.count = Math.round(WSZYSTKIE * smoothstep(t, PUF + 0.8, DZYN));
          if (przed < DZYN) czar.kiedy.kopiec(smoothstep(t, PUF + 0.6, DZYN));
        }
        lataja.visible = true;
        plataj(t);
        if (minelo(DZYN)) czar.kiedy.dzyn();
        if (t > KONIEC) {
          czar = null;
          lataja.visible = false;
          platki.count = WSZYSTKIE;
          stare = u.wir.value = u.moc.value = 0;
        }
      }
      smrodek.visible = u.moc.value > 0.01 && u.wir.value < 1;
      sciolka.material.color.lerpColors(SWIEZE, STARE, stare);
      platki.material.color.copy(sciolka.material.color);
    },
  };
}
