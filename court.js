// WebGL2 renderer for the handball court: an analytic ray tracer, no libraries.
// World units are 10ft: x in [-1, 1], y in [0, 2], z runs from BACK to 4 (front wall).
// Global light is a radiosity solve done once per theme on the CPU and stored as a lightmap.
(() => {
  const BACK = -2;
  const LEN = 4 - BACK;
  const DEPTH = 4;
  const PANEL = { x: 0.46, hx: 0.24, hz: 0.27 }; // two columns, one row every 10ft

  // Each theme has a key light on top of the lamps: low sun through the gallery windows behind
  // the camera by day, a single house spot from the same end after dark.
  const SUN = [0.27, 0.43, -1];
  const WINDOW = { x0: -0.3, x1: 1.8, y0: 1.05, y1: 2.95, across: 3, up: 2 };
  const SPOT = [0.3, 1.9, -1.9];
  const THEMES = {
    light: { panel: [3.1, 3.25, 3.5], glow: [0.2, 0.25, 0.32], key: [5.2, 4.5, 3.4], exposure: 0.94, gloss: 0.62, spot: 0, fill: [0.75, 0.74, 0.7] },
    dark: { panel: [0.05, 0.068, 0.105], glow: [0.03, 0.042, 0.07], key: [1.12, 1.01, 0.83], exposure: 1, gloss: 1.2, spot: 1, fill: [0.42, 0.44, 0.5] }
  };
  const ALBEDO = [[0.36, 0.27, 0.19], [0.74, 0.74, 0.73], [0.74, 0.735, 0.715], [0.76, 0.755, 0.735], [0.35, 0.35, 0.35]];

  // ---- Radiosity --------------------------------------------------------------------------
  // Faces: 0 floor, 1 ceiling, 2 side wall, 3 front, 4 back, 5 = the mirrored side wall.
  const place = (f, u, v) => f < 2 ? [2 * u - 1, 2 * f, BACK + LEN * v]
    : f === 2 || f === 5 ? [f === 2 ? -1 : 1, 2 * v, BACK + LEN * u]
      : [2 * u - 1, 2 * v, f === 3 ? 4 : BACK];
  const NORMAL = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [0, 0, -1], [0, 0, 1], [-1, 0, 0]];
  const G = 12;
  const HI = 32;
  let formFactors;

  // Disc approximation keeps neighbouring patches finite in the corners.
  function transfer(p, n, q, m, area) {
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
    const a = n[0] * dx + n[1] * dy + n[2] * dz;
    const b = -(m[0] * dx + m[1] * dy + m[2] * dz);
    const d2 = dx * dx + dy * dy + dz * dz;
    return a > 0 && b > 0 ? a * b * area / (d2 * (Math.PI * d2 + area)) : 0;
  }

  function buildFormFactors() {
    const cells = [];
    for (let f = 0; f < 6; f++) for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      cells.push([place(f, (i + 0.5) / G, (j + 0.5) / G), NORMAL[f], (f > 2 && f < 5 ? 4 : 2 * LEN) / (G * G)]);
    }
    const rows = 5 * G * G;
    const F = new Float32Array(rows * cells.length);
    for (let r = 0; r < rows; r++) {
      let sum = 0;
      for (let s = 0; s < cells.length; s++) {
        sum += F[r * cells.length + s] = transfer(cells[r][0], cells[r][1], cells[s][0], cells[s][1], cells[s][2]);
      }
      for (let s = 0; s < cells.length; s++) F[r * cells.length + s] /= sum;
    }
    return F;
  }

  function direct(theme, f, p) {
    const e = [0, 0, 0];
    if (f !== 1) {
      let k = 0;
      const area = 4 * PANEL.hx * PANEL.hz / 4;
      for (let z = BACK + 0.5; z < 4; z++) for (const x of [-PANEL.x, PANEL.x]) {
        for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) {
          k += transfer(p, NORMAL[f], [x + i * PANEL.hx, 2, z + j * PANEL.hz], NORMAL[1], area);
        }
      }
      theme.panel.forEach((c, i) => { e[i] += c * k; });
    }
    return e;
  }

  function keyLight(theme, f, p) {
    if (theme.spot) {
      const l = SPOT.map((c, i) => c - p[i]), d = Math.hypot(...l), aim = [SPOT[0], SPOT[1] - 0.98, SPOT[2] - 4], a = Math.hypot(...aim);
      const cone = (l[0] * aim[0] + l[1] * aim[1] + l[2] * aim[2]) / (d * a);
      const k = Math.min(1, Math.max(0, (cone - 0.977) / 0.023));
      return k * k * Math.max(0, l.reduce((t, c, i) => t + c * NORMAL[f][i], 0) / d) * 36 / (d * d);
    }
    const t = (BACK - p[2]) / SUN[2], x = p[0] + SUN[0] * t, y = p[1] + SUN[1] * t;
    const inside = x > WINDOW.x0 && x < WINDOW.x1 && y > WINDOW.y0 && y < WINDOW.y1;
    return inside ? Math.max(0, SUN.reduce((q, c, i) => q + c * NORMAL[f][i], 0) / Math.hypot(...SUN)) * 0.85 : 0;
  }

  function solve(theme) {
    formFactors ||= buildFormFactors();
    const n = G * G, rows = 5 * n, cols = 6 * n;
    const emit = new Float32Array(rows * 3), light = new Float32Array(rows * 3), out = new Float32Array(cols * 3);
    const panelShare = 2 * 4 * PANEL.hx * PANEL.hz / 2; // fraction of the ceiling that is lamp
    for (let r = 0; r < rows; r++) {
      const f = r / n | 0;
      const p = place(f, (r % G + 0.5) / G, ((r % n / G | 0) + 0.5) / G), d = direct(theme, f, p), key = keyLight(theme, f, p);
      for (let c = 0; c < 3; c++) {
        // Lamps reach the walls through direct(); here only their first bounce matters.
        emit[r * 3 + c] = (d[c] + key * theme.key[c]) * ALBEDO[f][c] + (f === 4 ? theme.glow[c] : 0);
      }
    }
    for (let bounce = 0; bounce < 8; bounce++) {
      for (let r = 0; r < rows; r++) for (let c = 0; c < 3; c++) {
        out[r * 3 + c] = emit[r * 3 + c] + ALBEDO[r / n | 0][c] * light[r * 3 + c];
      }
      out.copyWithin(5 * n * 3, 2 * n * 3, 3 * n * 3);
      for (let r = 0; r < rows; r++) {
        let x = 0, y = 0, z = 0;
        for (let s = 0, k = r * cols; s < cols; s++, k++) {
          const w = formFactors[k];
          x += w * out[s * 3]; y += w * out[s * 3 + 1]; z += w * out[s * 3 + 2];
        }
        light[r * 3] = x; light[r * 3 + 1] = y; light[r * 3 + 2] = z;
      }
    }
    const map = new Float32Array(5 * HI * HI * 4);
    for (let f = 0, o = 0; f < 5; f++) for (let j = 0; j < HI; j++) for (let i = 0; i < HI; i++, o += 4) {
      const u = (i + 0.5) / HI, v = (j + 0.5) / HI;
      const d = direct(theme, f, place(f, u, v));
      const gx = Math.min(G - 1.001, Math.max(0, u * G - 0.5)), gy = Math.min(G - 1.001, Math.max(0, v * G - 0.5));
      const a = f * n + (gy | 0) * G + (gx | 0), s = gx % 1, t = gy % 1;
      for (let c = 0; c < 3; c++) {
        const at = (k) => light[(a + k) * 3 + c];
        map[o + c] = d[c] + (at(0) * (1 - s) + at(1) * s) * (1 - t) + (at(G) * (1 - s) + at(G + 1) * s) * t;
      }
      map[o + 3] = 1;
    }
    // What a ball or glove sees: outgoing light per patch, with the lamps smeared over the ceiling.
    for (let s = n; s < 2 * n; s++) for (let c = 0; c < 3; c++) out[s * 3 + c] += theme.panel[c] * panelShare;
    return { map, out };
  }

  // Irradiance on the six axis directions at a point in the room (an ambient cube).
  const RAYS = Array.from({ length: 24 }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / 24), a = i * 2.39996;
    return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)];
  });
  function ambientCube(out, p, cube, ease) {
    for (let axis = 0; axis < 6; axis++) {
      const a = axis >> 1, sign = axis & 1 ? -1 : 1, sum = [0, 0, 0];
      for (const ray of RAYS) {
        const d = [0, 0, 0];
        d[a] = ray[2] * sign; d[(a + 1) % 3] = ray[0]; d[(a + 2) % 3] = ray[1];
        const tx = ((d[0] > 0 ? 1 : -1) - p[0]) / (d[0] || 1e-6);
        const ty = ((d[1] > 0 ? 2 : 0) - p[1]) / (d[1] || 1e-6);
        const tz = ((d[2] > 0 ? 4 : BACK) - p[2]) / (d[2] || 1e-6);
        const t = Math.min(tx, ty, tz);
        const x = p[0] + d[0] * t, y = p[1] + d[1] * t, z = (p[2] + d[2] * t - BACK) / LEN;
        const f = t === ty ? +(d[1] > 0) : t === tx ? 2 : d[2] > 0 ? 3 : 4;
        const cell = (v) => Math.min(G - 1, Math.max(0, v * G | 0));
        const u = f === 2 ? z : (x + 1) / 2, v = f < 2 ? z : y / 2;
        const at = (f * G * G + cell(v) * G + cell(u)) * 3;
        sum[0] += out[at]; sum[1] += out[at + 1]; sum[2] += out[at + 2];
      }
      for (let c = 0; c < 3; c++) cube[axis * 3 + c] += (sum[c] / RAYS.length - cube[axis * 3 + c]) * ease;
    }
  }

  // ---- Shaders ----------------------------------------------------------------------------
  const VERT = `#version 300 es
  void main(){ gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`;

  // Bakes the maple floor (kind 0) and tileable plaster (kind 1) into mipmapped textures.
  const BAKE = `#version 300 es
  precision highp float;
  uniform vec2 uSize; uniform int uKind; out vec4 o;
  float hash(vec2 p){ vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p, vec2 period){
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    #define H(a) hash(mod(i + a, period))
    return mix(mix(H(vec2(0)), H(vec2(1, 0)), f.x), mix(H(vec2(0, 1)), H(vec2(1)), f.x), f.y);
  }
  float fbm(vec2 p, vec2 period){
    float s = 0., a = .5;
    for (int i = 0; i < 5; i++) { s += a * noise(p, period); p *= 2.; period *= 2.; a *= .5; }
    return s;
  }
  void main(){
    vec2 uv = gl_FragCoord.xy / uSize;
    if (uKind == 1) {
      float e = 1. / uSize.x, h = fbm(uv * 24., vec2(24));
      o = vec4(fbm(uv * 3., vec2(3)), .5 + (fbm((uv + vec2(e, 0)) * 24., vec2(24)) - h) * 3., .5 + (fbm((uv + vec2(0, e)) * 24., vec2(24)) - h) * 3., 1);
      return;
    }
    const float STRIPS = 52.;
    float s = uv.x * STRIPS, strip = floor(s), across = fract(s);
    float run = uv.y * 6. + hash(vec2(strip, 7)) * 6.;
    float board = floor(run), along = fract(run);
    vec2 id = vec2(strip, mod(board, 6.));
    float tone = hash(id + 3.), warm = hash(id + 17.);
    vec2 g = vec2(uv.x * STRIPS * 7. + tone * 40., uv.y * 48.);
    float grain = fbm(g, vec2(4096, 48)), streak = fbm(vec2(g.x * .35, uv.y * 12.), vec2(4096, 12));
    vec3 c = mix(vec3(.56, .345, .16), vec3(.43, .23, .09), warm * .8);
    c *= .84 + .3 * tone;
    c *= .86 + .28 * grain;
    c = mix(c, c * vec3(.62, .5, .4), smoothstep(.58, .8, streak) * .55);
    float gap = min(min(across, 1. - across) * uSize.x / STRIPS, min(along, 1. - along) * uSize.y / 6.);
    c *= mix(.52, 1., smoothstep(.2, 1.6, gap));
    o = vec4(sqrt(c), .5 + .5 * grain);
  }`;

  const FRAG = `#version 300 es
  precision highp float;
  precision highp int;
  precision mediump sampler2DArray;
  out vec4 o;
  uniform vec2 uRes;
  uniform vec3 uLens, uCam;              // lens: principal point and focal length in px
  uniform vec3 uPanel, uKey, uFill, uBallAmb[6], uHandAmb[12];
  uniform float uExposure, uGloss, uSpot, uSeed;
  uniform vec4 uBall, uTail, uOcc[7];    // tail.w = alpha
  uniform vec3 uSquash;
  uniform mat3 uSpin, uHandM[2];
  uniform vec4 uHand[2];                 // centre, 1 / size
  uniform vec3 uHandLook[2];             // handedness, alpha, bounding radius
  uniform vec4 uHits[5], uFlash, uTargets[4], uZone, uZoneCol, uDepth, uLanding;
  uniform int uZoneFace;
  uniform sampler2DArray uLight;
  uniform sampler2D uFloor, uPlaster, uMarks, uLabel;

  const float BACK = ${BACK}.;
  const vec3 BLUE = vec3(.0095, .062, .315), GOLD = vec3(.93, .5, .032), RED = vec3(.42, .028, .022);
  float sq(float x){ return x * x; }

  float box(vec3 p, vec3 d, out int f){
    vec3 t = (mix(vec3(-1, 0, BACK), vec3(1, 2, 4), step(0., d)) - p) / d;
    if (t.y < min(t.x, t.z)) { f = d.y < 0. ? 0 : 1; return t.y; }
    if (t.x < t.z) { f = 2; return t.x; }
    f = d.z > 0. ? 3 : 4; return t.z;
  }
  vec3 normalOf(int f, vec3 p){
    return f == 0 ? vec3(0, 1, 0) : f == 1 ? vec3(0, -1, 0) : f == 2 ? vec3(-sign(p.x), 0, 0) : f == 3 ? vec3(0, 0, -1) : vec3(0, 0, 1);
  }
  vec3 irradiance(vec3 p, int f){
    vec2 uv = f < 2 ? vec2(p.x * .5 + .5, (p.z - BACK) / ${LEN}.) : f == 2 ? vec2((p.z - BACK) / ${LEN}., p.y * .5) : vec2(p.x * .5 + .5, p.y * .5);
    return textureLod(uLight, vec3(uv, f), 0.).rgb;
  }
  // Soft-edged interval; w is the blur or pixel footprint, so edges stay antialiased in reflections too.
  float bar(float v, float a, float b, float w){ return smoothstep(a - w, a + w, v) - smoothstep(b - w, b + w, v); }

  float lamp(vec3 p, vec2 w, float grow){
    vec2 q = vec2(abs(abs(p.x) - ${PANEL.x}), abs(fract(p.z) - .5));
    vec2 h = vec2(${PANEL.hx}, ${PANEL.hz}) + grow;
    return (1. - smoothstep(h.x - w.x, h.x + w.x, q.x)) * (1. - smoothstep(h.y - w.y, h.y + w.y, q.y));
  }
  const vec3 SUN = normalize(vec3(${SUN})), SPOT = vec3(${SPOT});
  vec3 toKey(vec3 p){ return uSpot > 0. ? normalize(SPOT - p) : SUN; }
  float keyLight(vec3 p, vec3 n, float blur){
    float facing = max(dot(n, toKey(p)), 0.);
    if (uSpot > 0.) {
      vec3 l = SPOT - p; float cone = dot(normalize(l), normalize(SPOT - vec3(0, .98, 4)));
      return facing * sq(clamp((cone - .977) / .023, 0., 1.)) * 36. / dot(l, l);
    }
    float t = (p.z - BACK) / -SUN.z, w = .012 + .012 * t + blur; vec2 q = p.xy + SUN.xy * t;
    vec2 pane = vec2(${WINDOW.x0}, ${WINDOW.x1}); vec2 s = abs(fract(vec2((q.x - pane.x) / (pane.y - pane.x), (q.y - ${WINDOW.y0}) / ${WINDOW.y1 - WINDOW.y0}) * vec2(${WINDOW.across}, ${WINDOW.up}) + .5) - .5) * .8;
    float bars = smoothstep(.022 - w, .022 + w, s.x) * smoothstep(.022 - w, .022 + w, s.y);
    return facing * bar(q.x, pane.x, pane.y, w) * bar(q.y, ${WINDOW.y0}, ${WINDOW.y1}, w) * mix(bars, 1., min(1., blur * 8.));
  }

  // Light leaving a wall, floor or ceiling. blur is the reflection cone's width, w the pixel footprint.
  // lit scales the baked and the key light separately, so each can carry its own shadows.
  vec3 surface(vec3 p, int f, vec3 w, float blur, vec3 dx, vec3 dy, vec2 lit){
    vec3 e = irradiance(p, f) * lit.x, a;
    w = max(w * .75, vec3(blur));
    // Fine contact darkening, below the lightmap's resolution.
    vec3 edge = max(vec3(1. - abs(p.x), min(p.y, 2. - p.y), 4. - p.z), 0.);
    vec3 ao = 1. - .2 * exp(-edge * 11.) - .16 * exp(-edge * 42.);
    e *= f == 2 ? ao.y * ao.z : f == 3 ? ao.x * ao.y : ao.x * ao.z;
    if (lit.y > 0.) e += uKey * lit.y * keyLight(p, normalOf(f, p), blur);
    if (f == 0) {
      vec2 uv = vec2(p.x * .5 + .5, (p.z - BACK) / ${LEN}.);
      a = textureGrad(uFloor, uv, dx.xz * vec2(.5, 1. / ${LEN}.), dy.xz * vec2(.5, 1. / ${LEN}.)).rgb; a *= a;
      float line = bar(p.z, 1.975, 2.025, w.z) + bar(p.z, 2.535, 2.585, w.z)
        + bar(abs(p.x), .745, .775, w.x) * bar(p.z, 2., 2.56, w.z);
      a = mix(a, RED, .92 * min(line, 1.));
      return a * e;
    }
    if (f == 1) {
      float glow = lamp(p, w.xz, 0.), rim = lamp(p, w.xz, .022);
      vec2 q = vec2(abs(abs(p.x) - ${PANEL.x}) / ${PANEL.hx}, abs(fract(p.z) - .5) / ${PANEL.hz});
      vec3 l = uPanel * (.78 + .22 * (1. - dot(q, q) * .5));
      return mix(e * mix(.8, .3, rim), l, glow);
    }
    a = vec3(.8, .803, .79);
    vec2 uv = f == 2 ? p.zy : p.xy, gx = f == 2 ? dx.zy : dx.xy, gy = f == 2 ? dy.zy : dy.xy;
    if (blur < .01) {
      vec3 n = textureGrad(uPlaster, uv * .9, gx * .9, gy * .9).rgb;
      a *= .965 + .07 * n.r;
      a *= 1. + (n.b - .5) * .16 + (n.g - .5) * (f == 2 ? .16 : .06);
    }
    if (f == 2) a = mix(a, RED, .9 * bar(p.z, 1.97, 2.03, w.z) * step(p.y, .84));
    a = mix(a, BLUE, bar(p.y, 1.7, 1.77, w.y));
    a = mix(a, GOLD, bar(p.y, 1.646, 1.676, w.y));
    a *= 1. - .55 * bar(p.y, -1., .012, w.y);       // shadow gap where plaster meets floor
    if (f == 3) {
      vec4 m = texture(uMarks, p.xy * .5 + vec2(.5, 0));
      a *= 1. - m.a * step(blur, .001) * vec3(.62, .5, .36);
      #define DISC(R) (1. - smoothstep(R - k, R + k, r))
      for (int i = 0; i < 4; i++) {
        vec4 t = uTargets[i]; if (t.w <= 0.) continue;
        float r = length(p.xy - t.xy) / t.z, k = max(w.x, w.y) / t.z;
        a *= 1. - .35 * (1. - smoothstep(.9, 1.2, length(p.xy - t.xy + vec2(0, .02)) / t.z));
        if (t.w > 1.5) { a = mix(a, vec3(.9), DISC(1.)); a = mix(a, GOLD, DISC(.9)); a = mix(a, vec3(.9), DISC(.5)); a = mix(a, GOLD, DISC(.38)); }
        else { a = mix(a, vec3(.86), DISC(1.)); a = mix(a, BLUE, DISC(.93)); a = mix(a, vec3(.86), DISC(.7)); a = mix(a, GOLD, DISC(.45)); }
        e *= 1. + (t.w > 1.5 ? .7 : .25) * DISC(1.);
      }
      if (uFlash.w > 0.) e += uFlash.w * vec3(1, .93, .8) * exp(-dot(p.xy - uFlash.xy, p.xy - uFlash.xy) * 9.);
    }
    return a * e;
  }

  // Share of a lamp (angular radius sl) hidden by a sphere, from the overlap of two caps on the sky.
  float capShadow(vec3 p, vec3 l, float sl, vec4 s){
    vec3 d = s.xyz - p; float r = s.w / length(d);
    float gap = length(normalize(d) - l);
    return min(1., r * r / (sl * sl)) * (1. - smoothstep(abs(sl - r), sl + r, gap));
  }
  float shadows(vec3 p, vec3 n){
    float ao = 1.;
    for (int i = 0; i < 7; i++) {
      vec4 s = uOcc[i]; if (s.w <= 0.) continue;
      vec3 d = s.xyz - p; float d2 = dot(d, d);
      if (d2 < sq(s.w * 9.)) ao *= 1. - .85 * clamp(dot(n, d) / sqrt(d2), 0., 1.) * min(1., s.w * s.w / d2);
    }
    float hidden = 0., total = 1e-3;
    for (int k = 0; k < 3; k++) {  // the three nearest rows of ceiling lamps
      vec3 l = vec3(0, 2, clamp(floor(p.z), -1., 2.) + float(k) - .5) - p;
      float d2 = dot(l, l); l /= sqrt(d2);
      float g = max(dot(n, l), 0.) * max(l.y, 0.) / d2, v = 1.;
      if (g <= 0.) continue;
      for (int i = 0; i < 7; i++) if (uOcc[i].w > 0.) v *= 1. - capShadow(p, l, .34 / sqrt(d2), uOcc[i]);
      hidden += g * (1. - v); total += g;
    }
    return ao * (1. - .6 * hidden / total);
  }

  vec3 cube(vec3 a[6], vec3 n){
    vec3 s = n * n;
    return a[n.x > 0. ? 0 : 1] * s.x + a[n.y > 0. ? 2 : 3] * s.y + a[n.z > 0. ? 4 : 5] * s.z;
  }
  vec3 mirrored(vec3 p, vec3 r, float rough){
    int f; r += 1e-5; float t = box(p, r, f); vec3 q = p + r * t;
    return surface(q, f, vec3(0), rough * t, vec3(rough * t), vec3(0), vec2(1));
  }

  // A soft key from over the left shoulder keeps the ball and gloves modelled wherever they are.
  vec3 modelled(vec3 amb[6], vec3 n){ return cube(amb, n) * .72 + uFill * sq(max(dot(n, vec3(-.46, .66, -.594)) * .68 + .32, 0.)); }

  vec3 rubber(vec3 n){
    vec3 d = uSpin * n;
    float seam = 1. - smoothstep(.02, .045, abs(d.y));
    float ring = bar(length(d.yz), .4, .5, .02) + (1. - smoothstep(.17, .21, length(d.yz)));
    vec3 c = mix(vec3(.012, .1, .36), vec3(.85, .84, .8), .92 * ring);
    return c * (1. - .6 * seam);
  }

  // Ball, sampled along its path through the open shutter.
  vec4 ball(vec3 ro, vec3 rd, float px, float jitter, out float depth){
    depth = 1e3;
    if (uTail.w <= 0.) return vec4(0);
    vec3 path = uTail.xyz - uBall.xyz, mid = uBall.xyz + path * .5 - ro;
    float reach = uBall.w * 1.4 + length(path) * .5;
    float tm = dot(mid, rd) / dot(rd, rd);
    if (length(mid - rd * tm) > reach) return vec4(0);
    float cover = 0.; vec3 n = vec3(0), d = rd / uSquash, dn = normalize(d); float r = uBall.w;
    for (int i = 0; i < 8; i++) {
      vec3 c = uBall.xyz + path * (float(i) + jitter) / 8., q = (ro - c) / uSquash;
      float t = -dot(q, d) / dot(d, d); q += d * t;
      float l = length(q), k = clamp((r - l) / (t * px) + .5, 0., 1.);
      if (k <= 0.) continue;
      n += k * (q - dn * sqrt(max(r * r - l * l, 0.))) / r;
      cover += k; depth = min(depth, t);
    }
    if (cover <= 0.) return vec4(0);
    n = normalize(n); vec3 p = uBall.xyz + n * r, v = normalize(rd), a = rubber(n);
    float key = keyLight(uBall.xyz, toKey(uBall.xyz), .02);
    vec3 col = a * (modelled(uBallAmb, n) + uKey * key * .3 * max(dot(n, toKey(p)), 0.));
    float fr = .035 + .5 * pow(1. - max(dot(-v, n), 0.), 5.);
    col += fr * mirrored(p, reflect(v, n), .16) * .8;
    col *= .8 + .2 * smoothstep(-1., .4, n.y);
    return vec4(col, cover / 8. * uTail.w);
  }

  // ---- Glove: back of the hand faces -z, fingers up, thumb towards -x. ----
  float cap(vec3 p, vec3 a, vec3 b, float ra, float rb){
    vec3 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0., 1.);
    return length(q - d * h) - mix(ra, rb, h);
  }
  float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
  float finger(vec3 p, vec3 a, vec3 b, vec3 c, float r){ return smin(cap(p, a, b, r * 1.12, r * .97), cap(p, b, c, r * 1.02, r * .86), .02); }
  float cuff(vec2 p, vec2 r, float y, float h, float e){
    vec2 q = vec2((length(p / r) - 1.) * min(r.x, r.y), abs(y) - h) + e;
    return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - e;
  }
  float glove(vec3 p){
    vec3 q = p - vec3(.02 + .03 * p.y, -.2, .015 + .06 * p.x * p.x);
    q.x /= 1. + .2 * q.y;
    vec3 b = abs(q) - vec3(.29, .25, .02);
    float d = length(max(b, 0.)) + min(max(b.x, max(b.y, b.z)), 0.) - .15;
    d = smin(d, cap(p, vec3(-.3, -.42, .06), vec3(-.12, -.62, .06), .2, .24), .16);   // heel of the thumb
    d = smin(d, cap(p, vec3(0, -.5, .02), vec3(0, -.62, .02), .29, .28), .14);
    float f = finger(p, vec3(-.33, .08, .01), vec3(-.405, .42, .02), vec3(-.425, .67, .14), .106);
    f = min(f, finger(p, vec3(-.095, .12, 0), vec3(-.12, .53, 0), vec3(-.115, .82, .14), .11));
    f = min(f, finger(p, vec3(.145, .1, .01), vec3(.175, .47, .02), vec3(.18, .74, .16), .106));
    f = min(f, finger(p, vec3(.365, .02, .03), vec3(.435, .31, .05), vec3(.455, .51, .17), .092));
    d = smin(d, f, .07);
    d = smin(d, finger(p, vec3(-.34, -.34, .06), vec3(-.6, -.06, .06), vec3(-.74, .17, .02), .128), .1);
    // Raised club panel, wrist strap with its overlapping tab, and the rolled cuff.
    d = min(d, cuff(p.xz - vec2(0, .02), vec2(.345, .315), p.y + .7, .1, .025));
    d = min(d, cuff(p.xz - vec2(0, .02), vec2(.315, .285), p.y + .84, .13, .03));
    vec3 tab = abs(p - vec3(.17, -.7, -.285)) - vec3(.13, .075, .02);
    return min(d, length(max(tab, 0.)) + min(max(tab.x, max(tab.y, tab.z)), 0.) - .012);
  }
  float panelShape(vec2 p){
    p -= vec2(.03, -.225); p.x /= 1. + .16 * p.y;
    vec2 q = abs(p) - vec2(.23, .235);
    return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .1;
  }
  vec3 gloveSkin(vec3 p, inout vec3 n, float side, int who, out float rough){
    bool home = who == 0;
    vec3 trim = home ? BLUE * 1.25 : vec3(.12, .006, .012), back = home ? GOLD * vec3(.86, .82, 1) : vec3(.5, .018, .03);
    vec3 grain = textureLod(uPlaster, p.xy * 1.7 + p.z * .6, 1.).rgb - .5;
    vec3 c = (home ? vec3(.44, .435, .415) : vec3(.1, .105, .12)) * (1. + grain.r * .3);
    n = normalize(n + vec3(grain.gb, 0) * .6); rough = .3;
    if (p.y < -.585) {
      float strap = step(-.815, p.y);
      c = mix(trim * .35, trim, strap); rough = .85;
      if (strap > .5) {
        c *= .85 + .3 * step(.5, fract(p.y * 60.));
        vec2 t = abs(p.xy - vec2(.17, -.7)) - vec2(.13, .075);
        float e = max(t.x, t.y);
        if (p.z < -.2 && abs(e + .012) < .006) c = home ? GOLD : vec3(.6);
      }
      return c;
    }
    if (n.z < .35 && p.z < .1) {
      float s = panelShape(p.xy);
      if (s < 0.) {
        // Woven mesh: alternate the lie of the thread so it catches the light.
        vec2 m = p.xy * 34.; vec2 k = fract(m) - .5; float over = mod(floor(m.x) + floor(m.y), 2.);
        c = back * (1. - 1.6 * dot(k, k)); rough = .6;
        n = normalize(n + (over > .5 ? vec3(k.x, 0, 0) : vec3(0, k.y, 0)) * .7);
      }
      float pipe = 1. - smoothstep(.014, .022, abs(s));
      c = mix(c, trim, pipe);
      c *= 1. - .45 * (1. - smoothstep(.0, .035, abs(s - .035)));
      vec2 l = (p.xy - vec2(.03, -.225)) * vec2(side, 1) / .5 + .5;
      if (l == clamp(l, 0., 1.)) {
        vec4 t = texture(uLabel, vec2((l.x + float(who)) * .5, l.y));
        t.rgb *= t.rgb; c = mix(c, t.rgb, t.a); if (t.a > .5) rough = .35;
      }
      // Each finger: punched vents, creases at the joints and a stitched seam down either side.
      vec4 bx = vec4(-.33, -.095, .145, .365), by = vec4(.08, .12, .1, .02), tx = vec4(-.095, -.02, .035, .09), ty = vec4(.59, .7, .64, .49);
      vec4 len = sqrt(tx * tx + ty * ty), qx = p.x - bx, qy = p.y - by;
      vec4 along = (qx * tx + qy * ty) / (len * len), across = abs(qx * ty - qy * tx) / len;
      for (int k = 0; k < 4; k++) if (along[k] > .1 && across[k] < .12) {
        float u = along[k] * len[k], v = across[k], j = min(abs(along[k] - .5), abs(along[k] - .82)) * len[k];
        c *= mix(.1, 1., smoothstep(.012, .022, length(vec2(v, min(abs(along[k] - .32), abs(along[k] - .66)) * len[k]))));
        c *= 1. - .3 * (1. - smoothstep(.004, .022, j)) * (1. - smoothstep(.05, .1, v));
        c *= 1. - .38 * (1. - smoothstep(.003, .008, abs(v - .066))) * step(.35, fract(u * 26.)) * step(.16, along[k]);
      }
    }
    return c;
  }
  // Shadow the key light casts, traced against the real glove so the wall shows a hand, not a blob.
  float keyShadow(vec3 p){
    vec3 l = toKey(p); float v = 1.;
    if (uBall.w > 0. && uTail.w > 0.) v = 1. - capShadow(p, l, .02, uBall);
    for (int i = 0; i < 2; i++) if (uHandLook[i].y > 0.) {
      vec4 h = uHand[i]; vec3 q = uHandM[i] * (p - h.xyz) * h.w, d = uHandM[i] * l;
      float b = -dot(q, d), c = dot(q, q) - b * b;
      if (b < 0. || c > 1.7) continue;
      float t = max(b - 1.1, 0.), s = 1., soft = .02 * b + .02;
      for (int k = 0; k < 18 && t < b + 1.1; k++) {
        float g = glove(q + d * t);
        s = min(s, .5 + .5 * g / soft); if (s <= 0.) break;
        t += clamp(g, .04, .4);
      }
      v *= mix(1., smoothstep(0., 1., s), uHandLook[i].y);
    }
    return v;
  }
  vec4 gloveLayer(int i, vec3 ro, vec3 rd, float px, out float depth){
    depth = 1e3;
    vec3 look = uHandLook[i]; if (look.y <= 0.) return vec4(0);
    mat3 m = uHandM[i]; vec4 h = uHand[i];
    vec3 q = m * (ro - h.xyz) * h.w, d = m * rd * h.w;
    float dd = dot(d, d), b = dot(q, d) / dd, disc = b * b - (dot(q, q) - look.z * look.z) / dd;
    if (disc < 0.) return vec4(0);
    disc = sqrt(disc); float t = -b - disc, far = -b + disc, len = sqrt(dd), best = 9., at = t;
    for (int k = 0; k < 44; k++) {
      float s = glove(q + d * t), c = s / (len * t * px);
      if (c < best) { best = c; at = t; }
      if (c < .15 || t > far) break;
      t += s * .92 / len;
    }
    float a = clamp(1. - best, 0., 1.); if (best < .15) a = 1.;
    if (a <= 0.) return vec4(0);
    depth = at;
    vec3 p = q + d * at, n = vec3(0);
    for (int k = 0; k < 4; k++) {
      vec3 e = .5773 * (2. * vec3((k + 3 >> 1) & 1, k >> 1 & 1, k & 1) - 1.);
      n += e * glove(p + e * .004);
    }
    n = normalize(n);
    float ao = clamp(.12 + glove(p + n * .06) / .06 * .5 + glove(p + n * .2) / .2 * .38, 0., 1.);
    float rough; vec3 c = gloveSkin(p, n, look.x, i, rough);
    vec3 w = normalize(n * m), v = normalize(rd);
    vec3 amb[6]; for (int k = 0; k < 6; k++) amb[k] = uHandAmb[i * 6 + k];
    vec3 key = toKey(h.xyz); float lit = keyLight(h.xyz, key, .02);
    vec3 col = c * (modelled(amb, w) * ao + uKey * lit * .25 * max(dot(w, key), 0.) * smoothstep(.2, .7, ao));
    float graze = 1. - max(dot(-v, w), 0.), fr = .04 + .4 * pow(graze, 4.);
    col += (c + .05) * uFill * .35 * pow(graze, 3.) * ao;   // light wrapping round from the front wall
    col += fr * (1. - rough) * mirrored(ro + rd * at, reflect(v, w), rough) * ao;
    return vec4(col, a * look.y);
  }

  vec3 film(vec3 c){ // ACES fit
    c *= uExposure; return clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0., 1.);
  }

  void main(){
    vec3 rd = vec3((gl_FragCoord.xy - uLens.xy) / uLens.z, ${DEPTH}.) + 1e-6, ro = uCam;
    float px = 1. / uLens.z;
    float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uSeed, vec2(.06711056, .00583715))));
    int f; float t = box(ro, rd, f);
    vec3 p = ro + rd * t, dx = dFdx(p), dy = dFdy(p), w = abs(dx) + abs(dy), n = normalOf(f, p), v = normalize(rd);
    float key = keyLight(p, n, 0.);
    vec3 col = surface(p, f, w, 0., dx, dy, vec2(shadows(p, n), key > .001 ? keyShadow(p) : 0.));

    if (f == 0) {
      // Lacquer: every board lies at a slightly different angle, which breaks up the reflection.
      vec2 id = vec2(floor((p.x * .5 + .5) * 52.), 0); float h = fract(sin(id.x * 91.7) * 4375.5);
      vec3 b = textureGrad(uPlaster, p.xz * vec2(1.3, .5), dx.xz, dy.xz).rgb - .5;
      vec3 m = normalize(vec3((h - .5) * .012 + b.g * .05, 1, b.b * .03));
      vec3 r = reflect(v, m); r.y = max(r.y, .001); r += 1e-6;
      vec2 to = vec2(sign(r.x) - p.x, 4. - p.z) / vec2(r.x, max(r.z, 1e-4));
      float s = min(to.x, to.y), blur = .006 + .035 * s, front = smoothstep(-.12, .12, (to.x - to.y) / (.15 + s));
      vec3 e = vec3(0);
      if (front < 1.) e += (1. - front) * surface(p + r * to.x, 2, vec3(0), blur, vec3(blur * .5), vec3(0), vec2(1));
      if (front > 0.) e += front * surface(p + r * to.y, 3, vec3(0), blur, vec3(blur * .5), vec3(0), vec2(1));
      for (int i = 0; i < 7; i++) if (uOcc[i].w > 0.) {
        vec3 c = uOcc[i].xyz - p; float k = max(dot(c, r), 0.), l = length(c - r * k), soft = .01 + .05 * k;
        vec3 tint = i == 0 ? vec3(.02, .12, .4) * cube(uBallAmb, -r) : vec3(.4, .36, .25) * uHandAmb[i < 4 ? 5 : 11];
        e = mix(e, tint, (i == 0 ? .9 * uTail.w : .7) * (1. - smoothstep(uOcc[i].w - soft, uOcc[i].w + soft, l)) * step(k, s));
      }
      float fr = (.045 + .955 * pow(1. - max(dot(-v, m), 0.), 5.)) * uGloss;
      col = mix(col, e, min(fr * (.85 + .3 * textureGrad(uFloor, vec2(p.x * .5 + .5, (p.z - BACK) / ${LEN}.), dx.xz * .5, dy.xz * .17).a), .9));
    }

    // Impacts: a pressure ring that shades like a shallow wave in the surface.
    for (int i = 0; i < 5; i++) if (uHits[i].w > 0.) {
      float age = 1. - uHits[i].w, r = length(p - uHits[i].xyz), R = .05 + .5 * age;
      float x = (r - R) / (.03 + .05 * age);
      col *= 1. - x * exp(-x * x) * .6 * uHits[i].w * uHits[i].w;
    }
    // Light cues: drill zone, the ball's depth and where it will land.
    if (f == uZoneFace) {
      vec4 z = uZone; vec2 q = f == 1 ? p.xz : f == 2 ? p.zy : p.xy;
      col = mix(col, col * uZoneCol.rgb, uZoneCol.w * bar(q.x, z.x, z.y, .05) * bar(q.y, z.z, z.w, .05));
    }
    if (uDepth.w > -9. && f != 3) col = mix(col, uDepth.rgb * clamp(dot(col, vec3(.35)), .12, .3) * 2.2, .5 * bar(p.z, uDepth.w - .008, uDepth.w + .008, w.z * .75));
    if (uLanding.w > 0. && f == 0) {
      float r = length(p.xz - uLanding.xy);
      col = mix(col, uDepth.rgb * clamp(dot(col, vec3(.4)), .12, .3) * 2.2, uLanding.w * bar(r, uLanding.z - .012, uLanding.z + .012, max(w.x, w.z) * .6));
    }

    // Composite far to near.
    float tb, th, ta;
    vec4 b = ball(ro, rd, px, grain, tb), h, a, s;
    float k;
    for (int i = 0; i < 2; i++) { a = h; ta = th; h = gloveLayer(1 - i, ro, rd, px, th); }
    if (tb < ta) { s = a; a = b; b = s; k = ta; ta = tb; tb = k; }  // b is now the farther of ball and AI glove
    if (th > ta) { s = h; h = a; a = s; if (th > tb) { s = a; a = b; b = s; } }
    col = mix(col, b.rgb, b.a); col = mix(col, a.rgb, a.a); col = mix(col, h.rgb, h.a);

    vec2 c = gl_FragCoord.xy / uRes - .5;
    col *= 1. - .34 * dot(c, c);
    col = film(col);
    col = mix(col * 12.92, 1.055 * pow(max(col, .0031308), vec3(1. / 2.4)) - .055, step(.0031308, col));
    o = vec4(col + (grain - .5) / 128., 1);
  }`;

  // ---- Setup ------------------------------------------------------------------------------
  // The glove's stitched patches, drawn once: the player's on the left, the opponent's on the right.
  function drawLabels() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    for (const [x, ink, name, sub] of [[0, '#122a5e', 'KEARNEY', 'GLOVES'], [512, '#3b0a12', 'AI', '']]) {
      g.save(); g.translate(x, 0);
      g.fillStyle = ink; g.beginPath(); g.roundRect(26, 40, 460, 432, 44); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.78)'; g.lineWidth = 8; g.setLineDash([22, 14]);
      g.beginPath(); g.roundRect(50, 64, 412, 384, 28); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
      if (sub) {
        g.setLineDash([]); g.lineWidth = 11;
        for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(120 + i * 14, 122 + i * 24); g.lineTo(392 - i * 6, 122 + i * 24); g.stroke(); }
        g.fillStyle = '#ffc432'; g.beginPath(); g.arc(318, 170, 46, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.font = '800 84px -apple-system, "Helvetica Neue", Arial, sans-serif';
        g.fillText(name, 256, 310, 372);
        g.fillStyle = '#ffc432'; g.font = '700 50px -apple-system, "Helvetica Neue", Arial, sans-serif';
        g.fillText(sub, 256, 388, 300);
      } else {
        g.font = '800 230px -apple-system, "Helvetica Neue", Arial, sans-serif';
        g.fillText(name, 256, 268, 360);
      }
      g.restore();
    }
    return c;
  }

  // Rubber left on the plaster, redrawn only when the ball adds a mark.
  function drawMarks(c, scuffs) {
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    scuffs.forEach((s, i) => {
      const x = (s.x * 0.5 + 0.5) * c.width, y = (1 - s.y) * c.height;
      const age = (i + 1) / scuffs.length;
      for (let k = 0; k < 7; k++) {
        const a = Math.sin(s.x * 913 + s.y * 377 + k * 71.7) * 43758.5, r = a - Math.floor(a);
        const bx = x + (r - 0.5) * 13, by = y + (r * 7 % 1 - 0.5) * 11, size = 4 + (r * 13 % 1) * 8;
        const d = g.createRadialGradient(bx, by, 0, bx, by, size);
        d.addColorStop(0, `rgba(0,0,0,${(s.alpha * age * 0.55).toFixed(3)})`);
        d.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = d;
        g.fillRect(bx - size, by - size, size * 2, size * 2);
      }
    });
  }

  function createRenderer(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');

    const link = (frag) => {
      const program = gl.createProgram();
      const shaders = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].map(([type, src]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s);
        return s;
      });
      gl.linkProgram(program);
      return { program, shaders };
    };
    const main = link(FRAG);
    const bake = link(BAKE);
    let state = 'loading';
    let at;
    const textures = {};
    const marks = document.createElement('canvas');
    marks.width = marks.height = 512;
    const lit = {};
    let theme = null;
    let markKey = null;
    let ambient = [];
    const spin = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    let last = null;
    const squashAxis = [0, 0, 1];

    function texture(unit, target, wrap, filter) {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target, t);
      gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return t;
    }
    function bakeTexture(unit, w, h, kind) {
      const t = texture(unit, gl.TEXTURE_2D, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR);
      gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.viewport(0, 0, w, h);
      gl.useProgram(bake.program);
      gl.uniform2f(gl.getUniformLocation(bake.program, 'uSize'), w, h);
      gl.uniform1i(gl.getUniformLocation(bake.program, 'uKind'), kind);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fb);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }

    function finish() {
      for (const { program, shaders } of [main, bake]) {
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          if (!gl.isContextLost()) console.warn('Court shader:', gl.getProgramInfoLog(program), shaders.map((s) => gl.getShaderInfoLog(s)).join('\n'));
          state = 'failed';
          return;
        }
      }
      gl.bindVertexArray(gl.createVertexArray());
      textures.light = texture(0, gl.TEXTURE_2D_ARRAY, gl.CLAMP_TO_EDGE, gl.LINEAR);
      bakeTexture(1, 1024, 2048, 0);
      bakeTexture(2, 512, 512, 1);
      textures.marks = texture(3, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE, gl.LINEAR);
      texture(4, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawLabels());
      gl.generateMipmap(gl.TEXTURE_2D);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      gl.useProgram(main.program);
      at = new Proxy({}, { get: (o, k) => k in o ? o[k] : (o[k] = gl.getUniformLocation(main.program, k)) });
      ['uLight', 'uFloor', 'uPlaster', 'uMarks', 'uLabel'].forEach((k, i) => gl.uniform1i(at[k], i));
      state = 'ready';
    }

    function setTheme(name) {
      theme = name;
      const th = THEMES[name];
      lit[name] ||= solve(th);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, textures.light);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA16F, HI, HI, 5, 0, gl.RGBA, gl.FLOAT, lit[name].map);
      gl.uniform3fv(at.uPanel, th.panel);
      gl.uniform3fv(at.uKey, th.key);
      gl.uniform1f(at.uExposure, th.exposure);
      gl.uniform1f(at.uGloss, th.gloss);
      gl.uniform1f(at.uSpot, th.spot);
      gl.uniform3fv(at.uFill, th.fill);
      ambient = [];
    }

    function updateSpin(b, dt) {
      const p = [b.x, b.y, b.z];
      const v = last ? p.map((c, i) => (c - last.p[i]) / Math.max(dt, 0.004)) : [0, 0, 0];
      if (last && b.squash > last.squash) {
        const dv = v.map((c, i) => Math.abs(c - last.v[i]));
        const k = dv.indexOf(Math.max(...dv));
        squashAxis.fill(0); squashAxis[k] = 1;
      }
      last = { p, v, squash: b.squash };
      // Rolls about the axis across its direction of travel.
      const speed = Math.min(5, Math.hypot(v[0], v[2]));
      const w = speed > 0.05 ? [v[2] / speed, 0.25, -v[0] / speed] : [0.2, 0.95, 0];
      const a = -(0.6 + speed * 3.2) * dt, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(...w);
      const [x, y, z] = w.map((k) => k / l), q = 1 - c;
      const r = [c + x * x * q, x * y * q - z * s, x * z * q + y * s, y * x * q + z * s, c + y * y * q, y * z * q - x * s, z * x * q - y * s, z * y * q + x * s, c + z * z * q];
      const m = spin.slice(); // object from world, column-major
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        spin[j * 3 + i] = m[i] * r[j * 3] + m[3 + i] * r[j * 3 + 1] + m[6 + i] * r[j * 3 + 2];
      }
    }

    // World-to-glove rotation: roll about the view axis, pitch the fingers forward, turn towards centre.
    function gloveMatrix(h) {
      const [cr, sr, cp, sp, cy, sy] = [h.roll, h.pitch, h.yaw].flatMap((a) => [Math.cos(a), Math.sin(a)]);
      const x = [cr * cy, -sr, -cr * sy], up = [sr * cy, cr, -sr * sy], z = [sy, 0, cy];
      const y2 = up.map((c, i) => c * cp + z[i] * sp), z2 = z.map((c, i) => c * cp - up[i] * sp);
      return { x, y: y2, z: z2, m: [0, 1, 2].flatMap((i) => [x[i] * h.side, y2[i], z2[i]]) };
    }

    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); state = 'lost'; });

    return {
      get state() {
        if (state === 'loading' && (!parallel || [main, bake].every((p) => gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR)))) finish();
        return state;
      },
      gl,
      render(s) {
        if (s.theme !== theme) setTheme(s.theme);
        const { width: W, height: H } = canvas;
        gl.viewport(0, 0, W, H);
        gl.uniform2f(at.uRes, W, H);
        gl.uniform3f(at.uLens, s.lens.x * s.scale, H - s.lens.y * s.scale, s.lens.focal * s.scale);
        gl.uniform3f(at.uCam, s.cam.x, s.cam.y, s.cam.z);
        gl.uniform1f(at.uSeed, s.still ? 0 : (performance.now() * 0.06 | 0) % 64 * 5.588);

        const occ = new Float32Array(28);
        const cube = (i, p) => {
          const fresh = !ambient[i];
          ambient[i] ||= new Float32Array(18);
          ambientCube(lit[theme].out, p, ambient[i], fresh ? 1 : 0.3);
          return ambient[i];
        };
        const b = s.ball;
        gl.uniform4f(at.uTail, b.tail[0], b.tail[1], b.tail[2], b.show ? 1 : 0);
        if (b.show) {
          updateSpin(b, s.dt);
          gl.uniform4f(at.uBall, b.x, b.y, b.z, b.r);
          gl.uniform3f(at.uSquash, ...squashAxis.map((k) => k ? 1 - b.squash * 0.26 : 1 + b.squash * 0.12));
          gl.uniformMatrix3fv(at.uSpin, false, spin);
          gl.uniform3fv(at.uBallAmb, cube(0, [b.x, b.y, b.z]));
          occ.set([b.x, b.y, b.z, b.r], 0);
        } else last = null;

        const handAmb = new Float32Array(36);
        s.hands.forEach((h, i) => {
          gl.uniform3f(at[`uHandLook[${i}]`], h.side, h.alpha, 1.12);
          if (!h.alpha) return;
          const { y, z, m } = gloveMatrix(h);
          gl.uniform4f(at[`uHand[${i}]`], h.x, h.y, h.z, 1 / h.size);
          gl.uniformMatrix3fv(at[`uHandM[${i}]`], false, m);
          handAmb.set(cube(i + 1, [h.x, h.y, Math.min(h.z, 3.9)]), i * 18);
          // Three spheres stand in for the glove when it blocks light: fingers, palm, wrist.
          [[0.42, 0.3, 0.06], [-0.18, 0.4, 0], [-0.72, 0.3, 0]].forEach(([up, r, out], k) => {
            occ.set([h.x + (y[0] * up + z[0] * out) * h.size, h.y + (y[1] * up + z[1] * out) * h.size, h.z + (y[2] * up + z[2] * out) * h.size, r * h.size * (h.alpha > 0.7 ? 1 : 0.8)], (1 + i * 3 + k) * 4);
          });
        });
        gl.uniform3fv(at.uHandAmb, handAmb);
        gl.uniform4fv(at.uOcc, occ);

        const hits = new Float32Array(20);
        s.hits.slice(-5).forEach((h, i) => hits.set([h.x, h.y, h.z, h.alpha], i * 4));
        gl.uniform4fv(at.uHits, hits);
        gl.uniform4fv(at.uFlash, s.flash);
        const targets = new Float32Array(16);
        s.targets.slice(0, 4).forEach((t, i) => targets.set(t, i * 4));
        gl.uniform4fv(at.uTargets, targets);
        gl.uniform4fv(at.uZone, s.zone?.rect || [0, 0, 0, 0]);
        gl.uniform4fv(at.uZoneCol, s.zone ? [...s.zone.color, s.zone.strength] : [0, 0, 0, 0]);
        gl.uniform1i(at.uZoneFace, s.zone ? s.zone.face : -1);
        gl.uniform4fv(at.uDepth, s.depth || [0, 0, 0, -10]);
        gl.uniform4fv(at.uLanding, s.landing || [0, 0, 0, 0]);

        const newest = s.scuffs[s.scuffs.length - 1];
        if (newest !== markKey) {
          markKey = newest;
          drawMarks(marks, s.scuffs);
          gl.activeTexture(gl.TEXTURE3);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, marks);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }

  window.createCourt = (canvas) => {
    let renderer = createRenderer(canvas);
    if (!renderer) return null;
    canvas.addEventListener('webglcontextrestored', () => { renderer = createRenderer(canvas); });
    return {
      get state() { return renderer ? renderer.state : 'failed'; },
      get gl() { return renderer?.gl; },
      render(scene) { renderer.render(scene); }
    };
  };
})();
