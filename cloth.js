// The loom itself: turns rows of colour into woven texture, hangs it as real cloth
// (verlet points, drawn with WebGL), and dangles one bead per habit under it.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const icon = n => `<svg class="ic" viewBox="0 0 256 256" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hex2 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex2(a), B = hex2(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* ---------- weaving a grid of colours into a picture ---------- */

const shadeTiles = {};
function shadeTile(px) { // a 2x2 over-under tile laid on top of flat colour
  if (shadeTiles[px]) return shadeTiles[px];
  const c = document.createElement('canvas'); c.width = c.height = px * 2;
  const g = c.getContext('2d');
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    const X = x * px, Y = y * px, over = (x + y) % 2 === 0, e = Math.max(1, px * .17);
    if (over) { // weft on top: light upper edge, dark lower edge
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(X, Y + e, px, e);
      g.fillStyle = 'rgba(30,0,12,.24)'; g.fillRect(X, Y + px - e, px, e);
    } else { // warp on top
      g.fillStyle = 'rgba(30,0,12,.13)'; g.fillRect(X, Y, px, px);
      g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(X + px * .3, Y, px * .3, px);
      g.fillStyle = 'rgba(30,0,12,.2)'; g.fillRect(X, Y, e, px); g.fillRect(X + px - e, Y, e, px);
    }
  }
  return shadeTiles[px] = c;
}

// grid: array of rows, each an array of hex colours. Draws at px per cell.
function weave(ctx, grid, px, x0 = 0, y0 = 0) {
  for (let y = 0; y < grid.length; y++) {
    const r = grid[y];
    for (let x = 0; x < r.length;) {
      let e = x + 1; while (e < r.length && r[e] === r[x]) e++;
      if (r[x]) { ctx.fillStyle = r[x]; ctx.fillRect(x0 + x * px, y0 + y * px, (e - x) * px, px); }
      x = e;
    }
  }
  if (px >= 3 && grid.length) {
    ctx.save(); ctx.translate(x0, y0);
    ctx.fillStyle = ctx.createPattern(shadeTile(px), 'repeat');
    ctx.fillRect(0, 0, grid[0].length * px, grid.length * px); ctx.restore();
  }
}

// Longer runs earn richer patterns. Returns true where the lighter second thread shows.
function motif(run, x, y, w) {
  if (run >= 66) { const p = Math.abs((x % 8) - 4) + Math.abs((y % 8) - 4); return p === 4 || p <= 1; }
  if (run >= 21) return (x + Math.abs((y % 8) - 4)) % 4 === 0;
  if (run >= 7) return (x + y) % 4 === 0;
  return false;
}
const MOTIFS = [[1, 'Plain', '1 to 6 days'], [7, 'Twill', '7 to 20 days'], [21, 'Zigzag', '21 to 65 days'], [66, 'Diamond', '66 days and on']];
const GOLD = '#f2b705';

// One day of one habit. st: {f: 0..1, tiny, mend, rest, due, run}
function cellColor(dye, st, x, bw, y, base) {
  if (st.rest) return (x + y) % 2 ? mix(base, dye, .22) : base;
  if (st.mend) return (x + y) % 3 ? GOLD : mix(GOLD, '#ffffff', .45);
  if (st.f > 0 && x < Math.max(1, Math.round(bw * Math.min(1, st.f)))) {
    if (st.tiny) return (x + y) % 2 ? dye : mix(base, dye, .35);
    return motif(st.run, x, y, bw) ? mix(dye, '#ffffff', .5) : dye;
  }
  return st.due === false ? mix(base, dye, .1) : ((x === 0 || x === bw >> 1) ? mix(base, dye, .3) : base);
}

/* ---------- pixel lettering, woven ---------- */

const textCache = {};
function pixelText(text, size, maxW, font = '"Jersey 10"') {
  const key = [text, size, maxW, font, document.fonts?.check?.(`${size}px ${font}`)].join('|');
  if (textCache[key]) return textCache[key];
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  let s = size;
  const f = () => g.font = `${s}px ${font}, "Figtree", sans-serif`;
  f(); while (g.measureText(text).width > maxW && s > 7) { s--; f(); }
  c.width = Math.min(maxW, Math.ceil(g.measureText(text).width) + 1); c.height = size + 6; f();
  g.textBaseline = 'middle'; g.fillText(text, 0, c.height / 2);
  const d = g.getImageData(0, 0, c.width, c.height).data, rows = [];
  for (let y = 0; y < c.height; y++) { const r = []; for (let x = 0; x < c.width; x++) r.push(d[(y * c.width + x) * 4 + 3] > 110); rows.push(r); }
  while (rows.length && !rows[0].some(Boolean)) rows.shift();
  while (rows.length && !rows.at(-1).some(Boolean)) rows.pop();
  return textCache[key] = rows;
}
function stamp(grid, rows, x0, y0, color) {
  rows.forEach((r, y) => r.forEach((on, x) => { if (on && grid[y0 + y] && x0 + x >= 0 && x0 + x < grid[0].length) grid[y0 + y][x0 + x] = color; }));
}

/* ---------- the hanging cloth ---------- */

const VS = `attribute vec3 p;attribute vec2 u;attribute float l;varying vec2 v;varying float s;uniform vec2 r;
void main(){v=u;s=l;gl_Position=vec4(p.x/r.x*2.-1.,1.-p.y/r.y*2.,0.,1.);}`;
const FS = `precision mediump float;varying vec2 v;varying float s;uniform sampler2D t;
void main(){vec4 c=texture2D(t,v);float k=clamp(s,.5,1.4);gl_FragColor=vec4(k<1.?c.rgb*k:mix(c.rgb,vec3(1.),(k-1.)*.7),1.)*c.a;}`;

class Cloth {
  // host: positioned element. onPull(id) fires when a bead is pulled far enough.
  constructor(host, { onPull, cols = 72, beam = true } = {}) {
    this.host = host; this.onPull = onPull; this.cols = cols; this.beam = beam;
    host.innerHTML = '<canvas aria-hidden="true"></canvas><canvas aria-hidden="true"></canvas><div class="tag" hidden></div>';
    [this.c3, this.c2] = host.querySelectorAll('canvas'); this.tag = host.querySelector('.tag');
    this.g = this.c2.getContext('2d');
    this.tex = document.createElement('canvas');
    this.strands = []; this.grid = [[]]; this.NX = 18; this.NY = 18;
    this.initGL();
    this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(host);
    this.io = new IntersectionObserver(e => { this.seen = e[0].isIntersecting; this.wake(); }); this.io.observe(host);
    this.c2.addEventListener('pointerdown', e => this.down(e));
    this.c2.addEventListener('pointermove', e => this.move(e));
    for (const n of ['pointerup', 'pointercancel']) this.c2.addEventListener(n, e => this.up(e));
    this.c2.addEventListener('pointerleave', () => { if (!this.grab) this.tag.hidden = true; });
    // Beads and cloth take the drag, everything else scrolls the page.
    this.c2.addEventListener('touchstart', e => { const p = this.pt(e.touches[0]); if (this.hit(p) || this.inCloth(p)) e.preventDefault(); }, { passive: false });
    this.frame = this.frame.bind(this);
  }
  initGL() {
    const gl = this.gl = this.c3.getContext('webgl', { premultipliedAlpha: true, antialias: true });
    if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr); this.pr = pr;
    this.vb = gl.createBuffer(); this.ib = gl.createBuffer(); this.tx = gl.createTexture();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
    [['p', 3, 0], ['u', 2, 12], ['l', 1, 20]].forEach(([n, k, o]) => { const a = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, k, gl.FLOAT, false, 24, o); });
    gl.bindTexture(gl.TEXTURE_2D, this.tx);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const ix = [], X = this.NX, Y = this.NY;
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const a = y * (X + 1) + x; ix.push(a, a + 1, a + X + 1, a + 1, a + X + 2, a + X + 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); this.nIx = ix.length;
    this.c3.addEventListener('webglcontextlost', e => { e.preventDefault(); });
    this.c3.addEventListener('webglcontextrestored', () => { this.initGL(); this.texDirty = true; this.wake(); });
  }

  // strands: [{id, color, label, done, x (0..1)}]
  set(grid, strands) {
    const rowsChanged = grid.length !== this.grid.length;
    this.grid = grid; this.texDirty = true;
    const old = Object.fromEntries(this.strands.map(s => [s.id, s]));
    this.strands = strands.map((s, i) => {
      const o = old[s.id];
      return Object.assign(o || { bx: 0, by: 0, vx: 0, vy: 0, cx: 0, cy: 0, fresh: true }, s, { stagger: (i % 3) });
    });
    if (rowsChanged || !this.w) this.layout(); else this.wake();
  }
  layout() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const resized = w !== this.w || h !== this.h || dpr !== this.dpr; this.w = w; this.h = h; this.dpr = dpr;
    if (resized) for (const c of [this.c3, this.c2]) { c.width = w * dpr; c.height = h * dpr; }
    const rows = Math.max(1, this.grid.length), fringe = this.strands.length || this.fringe ? clamp(h * .27, 74, 150) : 14;
    const top = this.beam ? 26 : 0, availH = h - top - fringe, side = Math.max(20, w * .04);
    const cell = Math.min((w - side * 2) / this.cols, availH / rows);
    this.cw = cell * this.cols; this.ch = cell * rows; this.x0 = (w - this.cw) / 2; this.y0 = top; this.fr = fringe;
    this.px = clamp(Math.ceil(cell * dpr), 3, 16); this.texDirty = true;
    if (!this.P || resized || this.lastRows !== rows) this.hang(this.lastRows && !resized);
    this.lastRows = rows; this.wake();
  }
  hang(grew) {
    const X = this.NX, Y = this.NY, P = [];
    for (let y = 0; y <= Y; y++) for (let x = 0; x <= X; x++) {
      const px = this.x0 + x / X * this.cw, py = this.y0 + y / Y * this.ch, z = calm.matches ? 0 : Math.sin(x * .9 + y * .35) * 5 * (y / Y);
      P.push({ x: px, y: grew ? py - 10 * (y / Y) : py, z, ox: px, oy: py, oz: z, rx: px, ry: py });
    }
    this.P = P; this.energy = 1;
  }
  wake() { this.idle = 0; if (!this.raf && this.seen !== false && this.P) this.raf = requestAnimationFrame(this.frame); }
  bump(x01, force = 9) { // a ripple from one column
    if (calm.matches || !this.P) return; const X = this.NX;
    this.P.forEach((p, i) => { const d = Math.abs((i % (X + 1)) / X - x01), k = Math.floor(i / (X + 1)) / this.NY; p.oz -= force * .8 * k * Math.exp(-d * d * 30); });
    this.wake();
  }
  drop() { if (calm.matches || !this.P) return; this.P.forEach((p, i) => { const k = Math.floor(i / (this.NX + 1)) / this.NY; p.y -= Math.min(14, this.ch * .04) * k; p.oz -= Math.sin(i % (this.NX + 1) * .7) * 3 * k; }); this.wake(); }

  step() {
    const P = this.P, X = this.NX, Y = this.NY, W = X + 1, sx = this.cw / X, sy = this.ch / Y;
    let e = 0; const t = performance.now() / 1000, blow = this.idle < 200 ? .035 : 0;
    for (let i = W; i < P.length; i++) {
      const p = P[i]; if (p.held) continue;
      const k = i / P.length, vx = (p.x - p.ox) * .975, vy = (p.y - p.oy) * .975, vz = (p.z - p.oz) * .972;
      p.ox = p.x; p.oy = p.y; p.oz = p.z;
      p.x += vx + (p.rx - p.x) * .012; p.y += vy + .14 + (p.ry - p.y) * .012; p.z += vz + Math.sin(t * 1.3 + (i % W) * .5 + k * 3) * blow * k - p.z * .02;
      if (p.y < this.y0 + 2) p.y = p.oy = this.y0 + 2; // never flips over the beam
      e += Math.abs(vx) + Math.abs(vy) + Math.abs(vz);
    }
    const link = (a, b, L, s) => {
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1, m = (d - L) / d * s;
      const fa = a.held || a.pin, fb = b.held || b.pin; if (fa && fb) return;
      const ka = fa ? 0 : fb ? 1 : .5, kb = 1 - ka;
      a.x += dx * m * ka; a.y += dy * m * ka; a.z += dz * m * ka; b.x -= dx * m * kb; b.y -= dy * m * kb; b.z -= dz * m * kb;
    };
    for (let i = 0; i < W; i++) P[i].pin = true;
    for (let n = 0; n < 5; n++) for (let y = 0; y <= Y; y++) for (let x = 0; x <= X; x++) {
      const a = P[y * W + x];
      if (y < Y) link(a, P[(y + 1) * W + x], sy, .95);
      if (x < X && y) link(a, P[y * W + x + 1], sx, .85);
    }
    return e / P.length;
  }
  bottom(x01) { const f = clamp(x01, 0, 1) * this.NX, i = Math.min(this.NX - 1, Math.floor(f)), o = this.NY * (this.NX + 1), a = this.P[o + i], b = this.P[o + i + 1]; return { x: lerp(a.x, b.x, f - i), y: lerp(a.y, b.y, f - i) }; }
  restLen(s) { return s.done ? 15 : Math.min(this.fr - 26, 34 + s.stagger * (this.strands.length > 7 ? 24 : 12)); }

  frame() {
    this.raf = 0; if (!this.P) return;
    let e = 0; const still = calm.matches && !this.grab;
    if (!still) e = this.step();
    for (const s of this.strands) {
      const a = this.bottom(s.x), L = this.restLen(s);
      if (s.fresh || still) { s.bx = a.x; s.by = a.y + (s.fresh && !still ? 4 : L); s.cx = a.x; s.cy = a.y + L / 2; s.vx = s.vy = 0; s.fresh = false; }
      if (this.grab?.s !== s) {
        s.vx = (s.vx + (a.x - s.bx) * .07) * .87; s.vy = (s.vy + (a.y + L - s.by) * .13) * .8;
        s.bx += s.vx; s.by += s.vy; e += (Math.abs(s.vx) + Math.abs(s.vy)) * .05;
      }
      s.cx = lerp(s.cx, (a.x + s.bx) / 2, .25); s.cy = lerp(s.cy, (a.y + s.by) / 2 + 3, .3);
    }
    this.draw(); this.idle++;
    if ((e > .012 || this.idle < 200 || this.grab) && this.seen !== false && !document.hidden && !still) this.raf = requestAnimationFrame(this.frame);
  }
  draw() {
    const { gl, P, NX: X, NY: Y, g, dpr } = this, W = X + 1;
    if (this.texDirty) {
      const gr = this.grid, px = this.px; this.tex.width = this.cols * px; this.tex.height = gr.length * px;
      weave(this.tex.getContext('2d'), gr, px); this.texDirty = false;
      if (gl) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.tex);
    }
    if (gl) {
      const v = this.va ||= new Float32Array(P.length * 6);
      for (let i = 0; i < P.length; i++) {
        const x = i % W, y = i / W | 0, p = P[i], l = P[i - (x ? 1 : 0)], r = P[i + (x < X ? 1 : 0)], u = P[i - (y ? W : 0)], d = P[i + (y < Y ? W : 0)];
        const nx = (r.z - l.z) / (r.x - l.x || 1), ny = (d.z - u.z) / (d.y - u.y || 1);
        v.set([p.x, p.y, 0, x / X, y / Y, 1 + nx * .95 + ny * .4], i * 6);
      }
      gl.viewport(0, 0, this.c3.width, this.c3.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND);
      gl.uniform2f(gl.getUniformLocation(this.pr, 'r'), this.w, this.h);
      gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, this.nIx, gl.UNSIGNED_SHORT, 0);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, this.w, this.h);
    if (!gl) g.drawImage(this.tex, this.x0, this.y0, this.cw, this.ch);
    this.drawStrands(g); if (this.beam) this.drawBeam(g);
  }
  drawStrands(g) {
    const ink = this.ink ||= cssVar('--ink'), edge = this.edge ||= cssVar('--paper');
    g.lineCap = 'round';
    for (const s of this.strands) {
      const a = this.bottom(s.x), on = this.grab?.s === s || this.hover === s, r = s.done ? 5.5 : on ? 12 : 9.5;
      g.lineWidth = 2.6; g.strokeStyle = s.color; g.beginPath(); g.moveTo(a.x, a.y - 2); g.quadraticCurveTo(s.cx, s.cy, s.bx, s.by); g.stroke();
      g.lineWidth = 1.5; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(s.bx + k * 2, s.by + r - 2); g.lineTo(s.bx + k * 4 - s.vx * .6, s.by + r + (s.done ? 5 : 10)); g.stroke(); }
      g.fillStyle = s.color; g.beginPath(); g.arc(s.bx, s.by, r, 0, 7); g.fill();
      g.lineWidth = 2; g.strokeStyle = on ? ink : edge; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(s.bx - r * .3, s.by - r * .35, r * .25, 0, 7); g.fill();
      if (!s.done && s.f > 0) { g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.arc(s.bx, s.by, r + 3, -1.57, -1.57 + 6.283 * s.f); g.stroke(); }
    }
  }
  drawBeam(g) {
    const l = this.x0 - 14, r = this.x0 + this.cw + 14, y = 8;
    const wood = this.wood ||= cssVar('--wood'), dark = this.dark ||= cssVar('--wood-dark');
    g.fillStyle = 'rgba(40,0,15,.18)'; g.fillRect(this.x0, y + 20, this.cw, 5);
    g.fillStyle = wood; g.beginPath(); g.roundRect(l, y, r - l, 20, 10); g.fill();
    g.fillStyle = dark; g.beginPath(); g.roundRect(l, y + 13, r - l, 7, [0, 0, 7, 7]); g.fill();
    g.fillStyle = dark; for (const x of [l + 9, r - 9]) { g.beginPath(); g.arc(x, y + 9, 3.5, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; // lashing
    for (let x = this.x0 + 6; x < this.x0 + this.cw; x += 13) { g.beginPath(); g.moveTo(x, y + 1); g.lineTo(x + 4, y + 20); g.stroke(); }
  }

  /* pointer */
  pt(e) { const b = this.c2.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
  hit(p) { let best = null, bd = 26; for (const s of this.strands) { const d = Math.hypot(s.bx - p.x, s.by - p.y); if (d < bd) { bd = d; best = s; } } return best; }
  inCloth(p) { return p.x > this.x0 && p.x < this.x0 + this.cw && p.y > this.y0 && p.y < this.y0 + this.ch * .98; }
  say(s) { const t = this.tag; t.hidden = !s; if (!s) return; t.textContent = s.label; const w = t.offsetWidth; t.style.transform = `translate(${clamp(s.bx - w / 2, 4, this.w - w - 4)}px,${Math.max(0, s.by - 52)}px)`; }
  down(e) {
    const p = this.pt(e), s = this.hit(p);
    if (s) { this.grab = { s, y: p.y, dy: p.y - s.by, dx: p.x - s.bx, far: 0 }; this.say(s); }
    else if (this.inCloth(p) && this.P) {
      let q, d = 1e9; this.P.forEach(o => { const k = Math.hypot(o.x - p.x, o.y - p.y); if (k < d && !o.pin) { d = k; q = o; } });
      this.grab = { q }; q.held = true; q.z += 14;
    } else return;
    this.c2.setPointerCapture(e.pointerId); this.wake();
  }
  move(e) {
    const p = this.pt(e), G = this.grab;
    if (!G) { const h = this.hit(p); if (h !== this.hover) { this.hover = h; this.say(h); this.c2.style.cursor = h ? 'grab' : ''; this.wake(); } return; }
    if (G.q) { G.q.x = clamp(p.x, 0, this.w); G.q.y = clamp(p.y, this.y0, this.h); this.wake(); return; }
    const a = this.bottom(G.s.x), L = this.restLen(G.s);
    G.far = Math.max(0, p.y - G.dy - a.y - L);
    const pull = 1 - Math.exp(-G.far / 70); // the thread resists
    G.s.bx = lerp(a.x, p.x - G.dx, .75); G.s.by = p.y - G.dy < a.y + L ? p.y - G.dy : a.y + L + pull * 70;
    G.ready = G.far > 34; this.say(G.s); this.tag.classList.toggle('go', G.ready); this.wake();
  }
  up() {
    const G = this.grab; if (!G) return; this.grab = null; this.tag.classList.remove('go');
    if (G.q) { G.q.held = false; G.q.ox = G.q.x; G.q.oy = G.q.y; }
    else { this.tag.hidden = true; this.hover = null; G.s.vy = -G.far * .5; if (G.ready) { this.bump(G.s.x, 13); this.onPull?.(G.s.id); } }
    this.wake();
  }
  reink() { this.ink = this.edge = this.wood = this.dark = null; this.texDirty = true; this.wake(); }
  destroy() { this.ro.disconnect(); this.io.disconnect(); cancelAnimationFrame(this.raf); this.raf = 0; this.P = null; this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.host.innerHTML = ''; }
}

/* ---------- sound: every thread is a string ---------- */

const Sound = {
  on: true, ctx: null, buf: {},
  scale: [0, 3, 5, 7, 10], // minor pentatonic
  hz(i) { return 174.6 * 2 ** ((this.scale[i % 5] + 12 * Math.floor(i / 5)) / 12); },
  pluck(i, when = 0, vol = .5) {
    if (!this.on) return;
    try {
      const A = this.ctx ||= new (window.AudioContext || webkitAudioContext)(); if (A.state === 'suspended') A.resume();
      i = clamp(i, 0, 17);
      if (!this.buf[i]) { // a plucked string: noise fed round a short loop
        const n = Math.round(A.sampleRate / this.hz(i)), b = A.createBuffer(1, A.sampleRate * 1.6, A.sampleRate), d = b.getChannelData(0), r = Float32Array.from({ length: n }, () => Math.random() * 2 - 1);
        for (let k = 0, j = 0; k < d.length; k++) { d[k] = r[j]; const nx = (j + 1) % n; r[j] = (r[j] + r[nx]) * .4985; j = nx; }
        this.buf[i] = b;
      }
      const s = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3200;
      s.buffer = this.buf[i]; g.gain.value = vol * .55; s.connect(f).connect(g).connect(A.destination); s.start(A.currentTime + when);
    } catch { /* no audio here */ }
  },
  chord(list) { list.forEach((i, k) => this.pluck(i, k * .07, .4)); },
};
