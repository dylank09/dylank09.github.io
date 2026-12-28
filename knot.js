(() => {
  const grid = document.getElementById('horizon');
  const canvas = document.getElementById('knot');
  const spin = document.getElementById('spin');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let angle = -0.38;
  let drag, frame, previous;
  let visible = false;
  let paused = motion.matches;

  function drawGrid() {
    const w = grid.clientWidth, h = grid.clientHeight;
    const dpr = Math.min(2, devicePixelRatio);
    grid.width = w * dpr;
    grid.height = h * dpr;
    const ctx = grid.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.strokeStyle = getComputedStyle(grid).color;
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 0.8;
    ctx.translate(w / 2, h * 0.57);
    ctx.beginPath();
    for (let i = -70; i <= 70; i++) {
      ctx.moveTo(i * 14, 0);
      ctx.lineTo(i * 120, h * 0.43);
    }
    for (let y = 0; y < h * 0.43; y = y * 1.27 + 2) {
      ctx.moveTo(-w / 2, y);
      ctx.lineTo(w / 2, y);
    }
    ctx.stroke();
  }

  // Sweep a circular cross-section along a trefoil, one triangle strip per ring.
  function makeProgram() {
    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, `#version 300 es
      uniform float angle;
      out vec3 normal;
      out vec2 uv;
      vec3 curve(float t) {
        return vec3(sin(t) + 2.*sin(2.*t), cos(t) - 2.*cos(2.*t), -sin(3.*t));
      }
      void main() {
        uv = vec2(float(gl_InstanceID + gl_VertexID % 2) / 320., float(gl_VertexID / 2) / 64.);
        float t = uv.x * 6.2831853;
        float a = uv.y * 6.2831853;
        vec3 tangent = normalize(curve(t+.001) - curve(t-.001));
        vec3 axis = normalize(cross(tangent, vec3(0,0,1)));
        normal = axis*cos(a) + cross(tangent, axis)*sin(a);
        vec3 p = curve(t) + .63*normal;
        float c = cos(angle), s = sin(angle);
        mat3 turn = mat3(c,0,-s, 0,1,0, s,0,c);
        p = turn*p;
        normal = turn*normal;
        gl_Position = vec4(p.x, -p.y-.36, -p.z, 4.05-.12*p.z);
      }`);
    attach(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      uniform bool dark;
      in vec3 normal;
      in vec2 uv;
      out vec4 color;
      void main() {
        vec3 n = normalize(normal);
        n.y = -n.y;
        float light = max(0., dot(n, normalize(vec3(-.48,.8,.48))));
        float rim = pow(1.-abs(n.z), 3.);
        float sheen = pow(max(0., dot(n, normalize(vec3(-.26,.5,.84)))), 18.);
        vec3 ink = dark ? vec3(.025,.18,.31) : vec3(.008,.09,.21);
        vec3 blue = dark ? vec3(.22,.73,.98) : vec3(.01,.48,.78);
        vec3 surface = mix(ink, blue, .08+.88*light) + .28*sheen + blue*.7*rim;
        vec2 mesh = uv*vec2(160., 24.);
        vec2 d = abs(fract(mesh-.5)-.5)/max(fwidth(mesh),vec2(.001));
        float line = 1.-smoothstep(.05,.75,min(d.x,d.y));
        color = vec4(mix(surface, blue, .34*line), 1.);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    const turn = gl.getUniformLocation(program, 'angle');
    const dark = gl.getUniformLocation(program, 'dark');
    return () => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(turn, angle);
      gl.uniform1i(dark, document.documentElement.dataset.theme === 'dark');
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 130, 320);
    };
  }

  // Use a projected tube when browser GPU acceleration is unavailable.
  function fallback() {
    const ctx = canvas.getContext('2d');
    const size = canvas.width / 8.1;
    ctx.setTransform(size, 0, 0, size, size * 4.05, size * 4.41);
    ctx.clearRect(-5, -5, 10, 10);
    const points = Array.from({ length: 320 }, (_, i) => {
      const t = i * Math.PI / 160;
      const x = Math.sin(t) + 2 * Math.sin(2*t), z = -Math.sin(3*t);
      return [x*Math.cos(angle) + z*Math.sin(angle), Math.cos(t) - 2*Math.cos(2*t), z*Math.cos(angle) - x*Math.sin(angle)];
    });
    for (const [x, y, z] of points.sort((a, b) => a[2] - b[2])) {
      ctx.beginPath();
      ctx.arc(x, y, 0.63, 0, Math.PI * 2);
      ctx.fillStyle = `hsl(202 86% ${36 + z * 8}%)`;
      ctx.fill();
    }
  }

  const draw = gl ? makeProgram() : fallback;
  function tick(now) {
    angle += Math.min(50, now - previous) * 0.00038;
    previous = now;
    draw();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    spin.classList.toggle('paused', paused);
    spin.setAttribute('aria-label', paused ? 'Start rotation' : 'Pause rotation');
    if (visible && !paused && !drag) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  spin.hidden = false;
  spin.onclick = () => { paused = !paused; sync(); };
  motion.onchange = () => { paused = motion.matches; sync(); };
  canvas.onpointerdown = e => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, angle };
    sync();
  };
  canvas.onpointermove = e => {
    if (!drag || !e.isPrimary) return;
    angle = drag.angle + (e.clientX - drag.x) * 5 / canvas.clientWidth;
    draw();
  };
  canvas.onlostpointercapture = () => { drag = null; sync(); };
  canvas.onkeydown = e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    angle += e.key === 'ArrowLeft' ? -0.2 : 0.2;
    draw();
  };
  new ResizeObserver(() => {
    canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio));
    drawGrid();
    draw();
  }).observe(grid);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
  window.addEventListener('dk-theme-change', () => { drawGrid(); draw(); });
})();
