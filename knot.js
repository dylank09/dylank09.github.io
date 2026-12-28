(() => {
  const TAU = Math.PI * 2;
  const SAMPLES = 1024;
  const HALF_WIDTH = 0.142;
  const HALF_DEPTH = 0.062;
  const stage = document.getElementById('top');
  const canvas = document.getElementById('knot');
  const copy = stage.querySelector('.hero-copy');
  const statement = stage.querySelector('.hero-statement');
  const toggle = document.getElementById('spin');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  // ---------------------------------------------------------------- geometry
  // Resample a closed polyline to equal steps so the wires are evenly spaced.
  function resample(points, count) {
    const lengths = [0];
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      lengths.push(lengths[i] + Math.hypot(q[0] - p[0], q[1] - p[1]));
    });
    const total = lengths.at(-1);
    let j = 0;
    return Array.from({ length: count }, (_, i) => {
      const at = total * i / count;
      while (lengths[j + 1] < at) j++;
      const p = points[j], q = points[(j + 1) % points.length];
      const t = (at - lengths[j]) / (lengths[j + 1] - lengths[j]);
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    });
  }

  // Three equal circles; the knot follows each one between its two outer meeting points.
  function triquetra(radius, offset) {
    const points = [];
    const tip = Math.sqrt(radius * radius - (offset * offset * 3) / 4) + offset / 2;
    for (let k = 0; k < 3; k++) {
      const centre = Math.PI / 2 + Math.PI + k * TAU / 3;
      const c = [offset * Math.cos(centre), offset * Math.sin(centre)];
      const angleTo = a => Math.atan2(tip * Math.sin(a) - c[1], tip * Math.cos(a) - c[0]);
      const from = angleTo(centre - Math.PI / 3);
      let to = angleTo(centre + Math.PI / 3);
      while (to > from) to -= TAU;
      for (let i = 0; i < 400; i++) {
        const a = from + (to - from) * i / 400;
        points.push([c[0] + radius * Math.cos(a), c[1] + radius * Math.sin(a)]);
      }
    }
    return points;
  }

  // Soften the points of the triquetra just enough for a strap to turn through them.
  function soften(points, reach) {
    const n = points.length;
    const weights = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-4.5 * ((i - reach) / reach) ** 2));
    const sum = weights.reduce((a, b) => a + b);
    return points.map((_, i) => [0, 1].map(axis =>
      weights.reduce((acc, w, j) => acc + w * points[(i + j - reach + n) % n][axis], 0) / sum));
  }

  // Find every crossing in the drawing, then alternate over and under along each strap.
  function interlace(curves) {
    const visits = curves.map(() => []);
    const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    curves.forEach((A, ai) => curves.forEach((B, bi) => {
      if (bi < ai) return;
      for (let i = 0; i < SAMPLES; i++) {
        const a0 = A[i], a1 = A[(i + 1) % SAMPLES];
        for (let j = ai === bi ? i + 2 : 0; j < SAMPLES; j++) {
          const b0 = B[j];
          if (Math.abs(a0[0] - b0[0]) > 0.05 || Math.abs(a0[1] - b0[1]) > 0.05) continue;
          if (ai === bi && i === 0 && j === SAMPLES - 1) continue;
          const b1 = B[(j + 1) % SAMPLES];
          if (cross(a0, a1, b0) * cross(a0, a1, b1) < 0 && cross(b0, b1, a0) * cross(b0, b1, a1) < 0) {
            const over = { height: 0 }, under = { height: 0 };
            over.other = under; under.other = over;
            visits[ai].push(Object.assign(over, { at: i, curve: ai }));
            visits[bi].push(Object.assign(under, { at: j, curve: bi }));
          }
        }
      }
    }));
    visits.forEach(list => list.sort((a, b) => a.at - b.at));
    const queue = [[visits[0][0], 1]];
    while (queue.length) {
      const [visit, height] = queue.pop();
      if (visit.height) continue;
      visit.height = height;
      const list = visits[visit.curve];
      queue.push([visit.other, -height], [list[(list.indexOf(visit) + 1) % list.length], -height]);
    }
    return curves.map((curve, c) => {
      const list = visits[c];
      return curve.map(([x, y], i) => {
        let k = list.findIndex(v => v.at > i);
        if (k < 0) k = 0;
        const next = list[k], prev = list[(k + list.length - 1) % list.length];
        const gap = (next.at - prev.at + SAMPLES) % SAMPLES || SAMPLES;
        const t = ((i - prev.at + SAMPLES) % SAMPLES) / gap;
        const wave = smooth(0.14, 0.86, t);
        return [x, y, (prev.height + (next.height - prev.height) * wave) * (HALF_DEPTH + 0.03)];
      });
    });
  }

  const ring = Array.from({ length: 720 }, (_, i) => [1.06 * Math.cos(-TAU * i / 720), 1.06 * Math.sin(-TAU * i / 720)]);
  const curves = interlace([
    resample(soften(resample(triquetra(1.38, 0.96), SAMPLES), 13), SAMPLES),
    resample(ring, SAMPLES)
  ]);

  // ----------------------------------------------------------------- shaders
  const strandGLSL = `
    uniform highp sampler2D path;
    uniform int row, wires, steps;
    uniform float time, weave, untie, aspect, tanFov, dist;
    uniform mat3 turn;
    uniform vec3 pointer;
    const float TAU = 6.2831853;

    vec3 centre(int i) { return texelFetch(path, ivec2((i + ${SAMPLES}) % ${SAMPLES}, row), 0).xyz; }
    float hash(float n) { return fract(sin(n * 91.345 + float(row) * 17.13) * 47453.5453); }

    // Position of one wire at u (0..1 along the strap).
    vec3 wire(float u, float id) {
      float f = u * ${SAMPLES}.;
      int i = int(floor(f));
      float k = f - float(i);
      vec3 a = centre(i), b = centre(i + 1);
      vec3 p = mix(a, b, k);
      vec3 along = normalize(mix(b - centre(i - 1), centre(i + 2) - a, k));
      vec3 side = normalize(vec3(-along.y, along.x, 0.));
      vec3 up = cross(along, side);
      float angle = TAU * (id / float(wires) + u * (row == 0 ? 5. : 3.));
      angle += .196 * sin(2. * angle); // even spacing around an ellipse
      vec2 lens = vec2(cos(angle), sin(angle));

      vec3 flat0 = turn * (p + side * lens.x * ${HALF_WIDTH} + up * lens.y * ${HALF_DEPTH});
      float near = pointer.z * exp(-dot(flat0.xy - pointer.xy, flat0.xy - pointer.xy) * 9.);
      float loose = near * (.55 + .12 * sin(time * 9. + id * 2.4 + u * 60.));
      loose += (1. - weave) * (1.5 + 3. * hash(id));
      vec3 q = p + side * lens.x * ${HALF_WIDTH} * (1. + loose) + up * lens.y * ${HALF_DEPTH} * (1. + loose * 5.);
      q = turn * q;
      if (untie <= 0.) return q;

      // Untied: the same wires, drawn out across the window.
      float r = hash(id + 3.), r2 = hash(id * 1.7 + 9.);
      float m = smoothstep(0., 1., clamp(untie * 1.5 - .42 * r - .08 * abs(u - .5), 0., 1.));
      vec2 view = vec2(aspect, 1.) * tanFov * dist;
      float lane = (id + .5) / float(wires) * 2. - 1.;
      float x = (u - .5) * 2.6 * view.x;
      float bend = sin(x * .55 + float(row) * 1.3 + time * .16) * .2 + sin(x * 1.3 - time * .11 + lane) * .06;
      float spread = .1 + .34 * smoothstep(-.9, 1., x / view.x);
      vec3 open = vec3(x, view.y * (.36 + lane * spread + bend * .5), -.5 + r2 * .9);
      return mix(q, open, m);
    }`;

  const strandVertex = shadow => `#version 300 es
    precision highp float; precision highp int;
    ${strandGLSL}
    uniform mat4 project;
    uniform vec2 shift;
    uniform vec3 light;
    uniform float radius;
    ${shadow ? '' : 'out vec3 world, along, across; out vec2 uv; flat out float wireId;'}
    void main() {
      float id = float(gl_InstanceID);
      float u = float(gl_VertexID / 2) / float(steps);
      float v = float(gl_VertexID % 2) * 2. - 1.;
      float h = .75 / float(steps);
      vec3 p = wire(u, id);
      vec3 t = normalize(wire(min(u + h, .99999), id) - wire(max(u - h, 0.), id));
      vec3 toEye = ${shadow ? 'light' : 'normalize(vec3(0., 0., dist) - p)'};
      vec3 s = normalize(cross(t, toEye));
      float drawn = smoothstep(0., .06, weave * 1.5 - hash(id + 5.) * .4 - u);
      vec3 q = p + s * v * radius * drawn;
      ${shadow
        ? 'gl_Position = project * vec4(q, 1.);'
        : `world = p; along = t; across = s; uv = vec2(u, v); wireId = id;
      gl_Position = project * vec4(q, 1.);
      gl_Position.xy += shift * gl_Position.w;`}
    }`;

  const lightGLSL = `
    uniform highp sampler2DShadow shade;
    uniform mat4 lightProject;
    const vec2 disc[12] = vec2[](vec2(-.326,-.406),vec2(-.84,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.48),
      vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
    float lit(vec3 p, float blur, float bias) {
      vec3 c = (lightProject * vec4(p, 1.)).xyz * .5 + .5;
      float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853;
      mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a));
      float sum = 0.;
      for (int i = 0; i < 12; i++) sum += texture(shade, vec3(c.xy + r * disc[i] * blur, c.z - bias));
      return sum / 12.;
    }`;

  const strandFragment = `#version 300 es
    precision highp float; precision highp int;
    uniform bool dark;
    uniform float time, untie, dist;
    uniform int row;
    uniform vec3 light;
    in vec3 world, along, across;
    in vec2 uv;
    flat in float wireId;
    out vec4 color;
    ${lightGLSL}
    float hash(float n) { return fract(sin(n * 91.345 + float(row) * 17.13) * 47453.5453); }
    float box(vec3 d, vec3 c, vec3 right, float w, float h, float soft) {
      float f = dot(d, c);
      if (f <= 0.) return 0.;
      vec3 up = cross(c, right);
      vec2 p = abs(vec2(dot(d, right), dot(d, up)) / f);
      return smoothstep(w + soft, w - soft, p.x) * smoothstep(h + soft, h - soft, p.y);
    }
    // A photographer's room: big overhead softbox, tall strip on the left, thin rim light behind.
    vec3 studio(vec3 d) {
      vec3 room = dark ? mix(vec3(.012,.016,.024), vec3(.05,.07,.1), d.y * .5 + .5)
                       : mix(vec3(.07,.075,.09), vec3(.5,.54,.6), smoothstep(-.5, .9, d.y));
      room += (dark ? 3.4 : 3.1) * box(d, normalize(vec3(-.25,.85,.6)), normalize(vec3(1.,.294,0.)), .75, .4, .22);
      room += (dark ? 2.2 : 1.7) * vec3(.88,.95,1.) * box(d, normalize(vec3(-.95,.05,.42)), normalize(vec3(.404,0.,.914)), .16, 1.3, .12);
      room += (dark ? 1.9 : 1.3) * vec3(1.,.93,.82) * box(d, normalize(vec3(.9,.25,-.12)), normalize(vec3(.132,0.,.991)), .3, 1.1, .2);
      return room;
    }
    void main() {
      vec3 t = normalize(along), s = normalize(across);
      vec3 n = normalize(s * uv.y + cross(s, t) * sqrt(max(0., 1. - uv.y * uv.y)));
      vec3 eye = normalize(vec3(0., 0., dist) - world);
      if (dot(n, eye) < 0.) n = -n;

      bool gold = row == 1;
      vec3 metal = gold ? vec3(1., .56, .1) : (dark ? vec3(.05, .33, .9) : vec3(.012, .17, .6));
      metal *= .82 + .36 * hash(wireId);

      float key = 1., around = 1.;
      if (untie < .5) {
        float open = smoothstep(.1, .5, untie);
        key = mix(lit(world + n * .012, .0035, .0016), 1., open);
        around = mix(lit(world + n * .02, .028, .003), 1., open);
      }
      float crease = mix(.38, 1., sqrt(max(0., 1. - uv.y * uv.y)));
      vec3 bounce = reflect(-eye, n);
      float fresnel = pow(1. - max(0., dot(n, eye)), 5.);
      vec3 c = studio(bounce) * mix(metal, vec3(1.), fresnel * .5) * mix(.16, 1., around);
      c += metal * max(0., dot(n, light)) * key * (dark ? .28 : .5);
      c += metal * (dark ? .02 : .1) * around;
      c *= crease;

      // Light running along single wires.
      float speed = .035 + .05 * hash(wireId + 2.);
      float head = fract(uv.x + hash(wireId + 7.) - time * speed);
      float live = step(gold ? .55 : .68, hash(wireId + 11.));
      float spark = live * (exp(-head * 26.) + .55 * smoothstep(.992, 1., head));
      vec3 glow = gold ? vec3(1., .86, .55) : (dark ? vec3(.45, .85, 1.) : vec3(.35, .8, 1.));
      c += glow * spark * (dark ? 2.6 : 1.5) * mix(.55, 1., around);

      c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.);
      float ends = smoothstep(0., .1, uv.x) * smoothstep(1., .9, uv.x);
      float a = mix(1., ends, smoothstep(.1, .5, untie));
      color = vec4(pow(c, vec3(1. / 2.2)) * a, a);
    }`;

  const wallVertex = `#version 300 es
    precision highp float; precision highp int;
    uniform float aspect, tanFov, dist;
    uniform vec2 shift;
    out vec3 world;
    void main() {
      vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.;
      float z = -.62;
      world = vec3((p - shift) * vec2(aspect, 1.) * tanFov * (dist - z), z);
      gl_Position = vec4(p, .9999, 1.);
    }`;
  const wallFragment = `#version 300 es
    precision highp float; precision highp int;
    uniform bool dark;
    uniform float untie;
    in vec3 world;
    out vec4 color;
    ${lightGLSL}
    void main() {
      float edge = smoothstep(2.9, 1.9, length(world.xy));
      if (edge <= 0.) discard;
      float wide = 1. - lit(world, .05, .002), tight = 1. - lit(world, .02, .002);
      float a = (wide * .6 + tight * .4) * edge * (dark ? .5 : .3) * (1. - smoothstep(.05, .4, untie));
      color = vec4((dark ? vec3(0.) : vec3(.05, .1, .19)) * a, a);
    }`;

  // ---------------------------------------------------------------- renderer
  const TAN_FOV = Math.tan(0.235);
  const SHADOW = 2048;
  const LIGHT = (v => v.map(c => c / Math.hypot(...v)))([-0.5, 0.74, 1.15]);
  let gl, paint;

  function program(vertex, fragment) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, source]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const where = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name, type } = gl.getActiveUniform(p, i);
      where[name] = [gl.getUniformLocation(p, name), type];
    }
    return values => {
      gl.useProgram(p);
      for (const [name, value] of Object.entries(values)) {
        if (!where[name]) continue;
        const [at, type] = where[name];
        if (type === gl.FLOAT) gl.uniform1f(at, value);
        else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, value);
        else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, value);
        else if (type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(at, false, value);
        else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(at, false, value);
        else gl.uniform1i(at, value);
      }
    };
  }

  function lightMatrix() {
    const [x, y, z] = LIGHT, side = Math.hypot(x, z);
    const r = [z / side, 0, -x / side], u = [y * r[2], z * r[0] - x * r[2], -y * r[0]], s = 1 / 2.5, d = -1 / 3.2;
    return new Float32Array([r[0]*s, u[0]*s, x*d, 0, r[1]*s, u[1]*s, y*d, 0, r[2]*s, u[2]*s, z*d, 0, 0, 0, 0, 1]);
  }

  function start() {
    const small = innerWidth < 760;
    const wires = small ? 34 : 42, steps = small ? 700 : 1100;
    const cast = program(strandVertex(true), '#version 300 es\nprecision lowp float; void main() {}');
    const strands = program(strandVertex(false), strandFragment);
    const wall = program(wallVertex, wallFragment);
    const lightProject = lightMatrix();

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, SAMPLES, curves.length, 0, gl.RGBA, gl.FLOAT,
      new Float32Array(curves.flat().flatMap(p => [...p, 1])));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    gl.activeTexture(gl.TEXTURE1);
    const depth = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);

    const near = 1, far = 40;
    return view => {
      const { aspect, dist } = view;
      const project = new Float32Array([1 / (TAN_FOV * aspect), 0, 0, 0, 0, 1 / TAN_FOV, 0, 0,
        0, 0, -(far + near) / (far - near), -1, 0, 0, dist * (far + near) / (far - near) - 2 * far * near / (far - near), dist]);
      const shared = { ...view, path: 0, shade: 1, wires, steps, tanFov: TAN_FOV, light: LIGHT, lightProject,
        radius: 0.0101 * 44 / wires * (1 - 0.3 * view.untie), dark: document.documentElement.dataset.theme === 'dark' };
      const drawStrands = () => curves.forEach((_, row) => {
        gl.uniform1i(gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM), 'row'), row);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (steps + 1) * 2, wires);
      });

      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, SHADOW, SHADOW);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      if (view.untie < 0.5) {
        cast({ ...shared, project: lightProject });
        drawStrands();
      }
      gl.bindTexture(gl.TEXTURE_2D, depth);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (view.untie < 0.4) {
        gl.depthMask(false);
        wall(shared);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.depthMask(true);
      }
      strands({ ...shared, project });
      drawStrands();
    };
  }

  // Without WebGL2, draw the same interlace flat: deepest pieces first.
  function flat() {
    const ctx = canvas.getContext('2d');
    const pieces = curves.flatMap((curve, row) => curve.map((p, i) => ({ row, z: p[2], from: p, to: curve[(i + 9) % SAMPLES] })))
      .sort((a, b) => a.z - b.z);
    return ({ aspect, dist, shift }) => {
      const scale = canvas.height / 2 / (TAN_FOV * dist);
      ctx.setTransform(scale, 0, 0, -scale, canvas.width / 2 * (1 + shift[0]), canvas.height / 2 * (1 - shift[1]));
      ctx.clearRect(-20, -20, 40, 40);
      const paper = getComputedStyle(document.documentElement).getPropertyValue('--bg');
      for (const { row, from, to } of pieces) for (const [width, ink] of [[0.54, paper], [0.42, row ? '#d99a1c' : '#0a4f8f']]) {
        ctx.beginPath();
        ctx.moveTo(from[0], from[1]);
        ctx.lineTo(to[0], to[1]);
        ctx.lineWidth = width;
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
    };
  }

  // ------------------------------------------------------------- interaction
  const pointer = { x: 0, y: 0, tiltX: 0, tiltY: 0, over: 0, strength: 0 };
  const spin = { x: 0, y: 0, vx: 0, vy: 0 };
  let drag = null, frame = 0, previous = 0, time = 0, weave = calm.matches ? 1 : 0;
  let visible = false, paused = calm.matches, scale = Math.min(2, devicePixelRatio), slow = 0;
  let view, travel = 0, untie = 0, target = 0;

  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight, aspect = w / h;
    const wide = w >= 900;
    const bar = 56, room = copy.offsetTop - bar;
    const size = wide ? Math.min(h * 0.8, w * 0.5) : Math.min(w * 0.86, room);
    return {
      aspect,
      dist: 1.92 / (TAN_FOV * size / h),
      home: wide ? [0.4, -0.02] : [0, 1 - (2 * bar + room) / h]
    };
  }

  function draw() {
    const { aspect, dist, home } = view;
    const sway = 1 - untie;
    const yaw = spin.x + (Math.sin(time * 0.42) * 0.34 + pointer.tiltX * 0.22) * sway;
    const pitch = spin.y + (Math.sin(time * 0.31 + 1) * 0.13 + pointer.tiltY * 0.16) * sway;
    const [cy, sy, cx, sx] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    const shift = home.map(v => v * (1 - smooth(0, 0.8, untie)));
    const halfHeight = TAN_FOV * dist;
    paint({
      aspect, dist, shift, time, untie, weave: 1 - (1 - weave) ** 3,
      turn: new Float32Array([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]),
      pointer: [(pointer.x - shift[0]) * halfHeight * aspect, (pointer.y - shift[1]) * halfHeight, pointer.strength * sway]
    });
  }

  function step(now) {
    // Drop resolution if this machine can't keep up.
    slow = now - previous > 20 ? slow + 1 : Math.max(0, slow - 0.25);
    if (slow > 12 && scale > 1) { slow = 0; scale = Math.max(1, scale - 0.25); resize(); }
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    if (!paused) {
      time += dt;
      weave = Math.min(1, weave + dt / 2.6);
    }
    const ease = 1 - Math.exp(-dt * 6);
    pointer.strength += ((drag ? 0 : pointer.over) - pointer.strength) * ease;
    pointer.tiltX += (pointer.x * pointer.over - pointer.tiltX) * ease * 0.5;
    pointer.tiltY += (-pointer.y * pointer.over - pointer.tiltY) * ease * 0.5;
    if (!drag) for (const [p, v] of [['x', 'vx'], ['y', 'vy']]) {
      spin[v] += (-spin[p] * 14 - spin[v] * 4.2) * dt;
      spin[p] += spin[v] * dt;
    }
    // Glide towards the scroll position so wheel steps never show.
    untie += (target - untie) * (1 - Math.exp(-dt * 9));
    if (Math.abs(target - untie) < 0.0005) untie = target;
    present();
    draw();
    const settled = untie === target && Math.abs(spin.x) + Math.abs(spin.y) + Math.abs(spin.vx) + Math.abs(spin.vy) < 0.002 &&
      Math.abs(pointer.over - pointer.strength) < 0.01;
    frame = visible && (!paused || drag || !settled) ? requestAnimationFrame(step) : 0;
  }
  function wake() {
    if (frame || !visible) return;
    previous = performance.now();
    frame = requestAnimationFrame(step);
  }

  function present() {
    copy.style.opacity = clamp(1 - untie * 3);
    copy.style.translate = `0 ${-untie * 140}px`;
    copy.inert = untie > 0.3;
    statement.style.opacity = clamp((untie - 0.55) * 3.2);
    statement.style.translate = `0 ${(1 - untie) * 70}px`;
  }

  function onScroll() {
    target = travel ? smooth(0, 1, scrollY / (travel * 0.88)) : 0;
    if (target !== untie) wake();
  }

  function resize() {
    view = layout();
    travel = calm.matches ? 0 : stage.offsetHeight - canvas.clientHeight;
    onScroll();
    canvas.width = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
    draw();
  }

  function setPaused(value) {
    paused = value;
    if (paused) weave = 1;
    toggle.classList.toggle('paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    wake();
  }

  function place(e) {
    const r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) / r.width * 2 - 1;
    pointer.y = 1 - (e.clientY - r.top) / r.height * 2;
  }
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || untie > 0.3) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, sx: spin.x, sy: spin.y };
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (!e.isPrimary) return;
    place(e);
    pointer.over = e.pointerType === 'mouse' ? 1 : 0;
    if (drag) {
      spin.x = drag.sx + (e.clientX - drag.x) * 0.008;
      spin.y = drag.sy + (e.clientY - drag.y) * 0.008;
    }
    wake();
  });
  canvas.addEventListener('pointerleave', () => { pointer.over = 0; wake(); });
  canvas.addEventListener('lostpointercapture', () => { drag = null; wake(); });
  canvas.addEventListener('keydown', e => {
    const push = { ArrowLeft: ['vx', -5], ArrowRight: ['vx', 5] }[e.key];
    if (!push) return;
    e.preventDefault();
    spin[push[0]] += push[1];
    wake();
  });
  toggle.addEventListener('click', () => setPaused(!paused));
  calm.addEventListener('change', () => { setPaused(calm.matches); resize(); });

  function boot() {
    gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' });
    paint = gl ? start() : flat();
    stage.classList.toggle('flat', !gl);
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(frame); frame = 0; visible = false; });
  canvas.addEventListener('webglcontextrestored', () => { boot(); visible = true; wake(); });

  boot();
  resize();
  toggle.hidden = !gl;
  setPaused(paused);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(canvas);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('dk-theme-change', draw);
})();
