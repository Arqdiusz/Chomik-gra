// Futerko z warstw: cienkie „skorupki” wokół skóry, a w każdej widać tylko przekroje włosków.
// Całość to jedno polecenie rysowania. Z daleka włosków i tak nie widać, więc wtedy się ich nie rysuje.
import * as T from "../vendor/three.min.js";

const SZUM = `
  float los1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
`;
// Delikatne pasemka na samej skórze: ten sam układ co włoski, więc z daleka wygląda podobnie.
const PASMA = (sila) => `
  { vec3 k = vBaza * vec3(2.1, 2.1, 0.62); vec3 a = floor(k), u = fract(k); u = u * u * (3.0 - 2.0 * u);
    float n = mix(mix(mix(los1(a), los1(a + vec3(1,0,0)), u.x), mix(los1(a + vec3(0,1,0)), los1(a + vec3(1,1,0)), u.x), u.y),
                  mix(mix(los1(a + vec3(0,0,1)), los1(a + vec3(1,0,1)), u.x), mix(los1(a + vec3(0,1,1)), los1(a + vec3(1,1,1)), u.x), u.y), u.z);
    diffuseColor.rgb *= vec3(1.0) + (n - 0.5) * vec3(0.8, 1.0, 1.25) * ${sila.toFixed(2)} * vDl; }
`;
const wstaw = (s, po, co) => s.replace(po, `${po}\n${co}`);

export function skoraMat(inne = {}) {
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.92, sheen: 0.7, sheenRoughness: 0.45, sheenColor: new T.Color(0xffe9cc), ...inne });
  m.onBeforeCompile = (s) => {
    s.vertexShader = wstaw(`attribute float dlugosc; varying vec3 vBaza; varying float vDl;\n${s.vertexShader}`, "#include <begin_vertex>", "vBaza = position; vDl = dlugosc;");
    s.fragmentShader = wstaw(`varying vec3 vBaza; varying float vDl;\n${SZUM}${s.fragmentShader}`, "#include <color_fragment>", PASMA(0.34));
  };
  return m;
}

// geo: skóra z atrybutami color i dlugosc (0..1); dl: długość włosków, wDol: układają się wzdłuż +y (rączki). Zwraca geometrię i materiał warstw.
export function warstwy(geo, { ile = 14, dl = 1, gestosc = 1, wDol = false } = {}) {
  const g = new T.InstancedBufferGeometry();
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.setIndex(geo.index);
  g.setAttribute("warstwa", new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: ile }, (_, i) => (i + 1) / ile)), 1));
  g.instanceCount = ile;
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  m.customProgramCacheKey = () => `futerko ${dl} ${gestosc} ${wDol}`;
  m.onBeforeCompile = (s) => {
    s.vertexShader = wstaw(`attribute float dlugosc; attribute float warstwa; varying vec3 vBaza; varying float vW; varying float vDl;\n${s.vertexShader}`, "#include <begin_vertex>", `
      vBaza = position * ${gestosc.toFixed(2)}; vW = warstwa; vDl = dlugosc;
      { float h = warstwa * dlugosc * ${dl.toFixed(2)};
        vec3 wTyl = ${wDol ? "vec3(0.0, 1.0, 0.0)" : "vec3(0.0, -0.45, -1.0)"}; wTyl -= objectNormal * dot(wTyl, objectNormal);
        transformed += objectNormal * h * 0.62 + wTyl * h * warstwa * 1.25; }`);
    s.fragmentShader = wstaw(`varying vec3 vBaza; varying float vW; varying float vDl;\n${SZUM}${s.fragmentShader}`, "#include <color_fragment>", `
      if (vDl < 0.04) discard;
      ${PASMA(0.34)}
      { vec3 k = vBaza * vec3(6.4, 6.4, 5.0), a = floor(k), f = fract(k) - 0.5;
        float r = los1(a), q = los1(a + 17.0);
        vec3 sr = (vec3(los1(a + 5.0), los1(a + 9.0), los1(a + 13.0)) - 0.5) * 0.5;
        if (0.35 + 0.65 * r < vW || length(f - sr) > 0.62 * (1.0 - vW * 0.72)) discard;
        diffuseColor.rgb *= mix(vec3(0.96, 0.87, 0.76), vec3(1.07, 1.06, 1.03), vW) * (0.92 + 0.16 * q); }`);
  };
  return [g, m];
}
