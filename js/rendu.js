'use strict';
/* Rendu WebGL2 : un lot de quads texturés, des passes plein écran et trois cibles (scène, lumière, lueurs). */
const G = {
  H: 900, W: 1600, ech: 1, col: [1, 1, 1, 1], brume: 0, eclat: 0, add: 0, wash: 0, encre: 0, gris: 0,
  cam: { x: 0, y: 0, z: 1 }, marge: [22, 22, 22, 22], encoche: [0, 0], sec: 1, mal: 0, flou: 0, papier: [.95, .93, .87], flash: [1, 1, 1], flashA: 0, feu: 0, ondes: [],
  async init(toile) {
    const gl = this.gl = toile.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.ESSAI });
    if (!gl) throw new Error('WebGL2 indisponible'); this.toile = toile;
    const im = u => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; });
    const [a0, a1, a2, br, ma] = await Promise.all([im(ART.atlas[0]), im(ART.atlas[1]), im(ART.atlas[2]), im(ART.tex.bruit), im(ART.tex.matiere)]);
    const tex = (i, rep, pm) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pm); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const r = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, r); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, r); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return t; };
    this.tA0 = tex(a0, false, true); this.tA1 = tex(a1, false, true); this.tA2 = tex(a2, false, true); this.tBruit = tex(br, true, false); this.tMat = tex(ma, true, false); this.glyphe('');
    this.S = {}; for (const n in ART.spr) { const [k, x, y, w, h] = ART.spr[n], [W, H] = ART.dims[k]; this.S[n] = { k, w, h, u0: x / W, v0: y / H, u1: (x + w) / W, v1: (y + h) / H }; }
    this.img = [a0, a1, a2]; ART.atlas = null;
    const prog = (v, f, at) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } at.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p, i).name; u[q.replace('[0]', '')] = gl.getUniformLocation(p, q); } return { p, u }; };
    this.pFond = prog(VS_PLEIN, FS_FOND, ['a']); this.pRoche = prog(VS_PLEIN, FS_ROCHE, ['a']); this.pPost = prog(VS_PLEIN, FS_POST, ['a']); this.pLot = prog(VS_LOT, FS_LOT, ['aP', 'aU', 'aC', 'aA', 'aB']);
    this.vPlein = gl.createVertexArray(); gl.bindVertexArray(this.vPlein); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const MQ = this.MQ = 8000; this.buf = new ArrayBuffer(MQ * 4 * 28); this.f32 = new Float32Array(this.buf); this.u32 = new Uint32Array(this.buf); this.nq = 0;
    this.vLot = gl.createVertexArray(); gl.bindVertexArray(this.vLot); this.bLot = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bLot); gl.bufferData(gl.ARRAY_BUFFER, this.buf.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 28, 8);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.UNSIGNED_BYTE, true, 28, 16 + i * 4); }
    const ix = new Uint16Array(MQ * 6); for (let i = 0, j = 0; i < MQ; i++) { const b = i * 4; ix[j++] = b; ix[j++] = b + 1; ix[j++] = b + 2; ix[j++] = b + 1; ix[j++] = b + 3; ix[j++] = b + 2; }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null);
    this.f16 = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    gl.disable(gl.DEPTH_TEST); this.taille();
  },
  cible(w, h, flottant) { const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); if (flottant && this.f16) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; },
  taille() {
    const w = innerWidth, h = innerHeight; if (!w || !h) return; let r = min(devicePixelRatio || 1, 1440 / h, 2560 / w) * this.ech; const W = max(2, round(w * r)), H = max(2, round(h * r));
    this.W = 900 * w / h; document.documentElement.style.setProperty('--u', h / 900 + 'px'); if (this.toile.width === W && this.toile.height === H && this.fS) return;
    this.toile.width = W; this.toile.height = H; const gl = this.gl; for (const k of ['fS', 'fL', 'fG']) if (this[k]) { gl.deleteTexture(this[k].t); gl.deleteFramebuffer(this[k].f); }
    this.fS = this.cible(W, H); this.fL = this.cible(W >> 2 || 1, H >> 2 || 1, true); this.fG = this.cible(W >> 1 || 1, H >> 1 || 1);
  },
  /* nom d'une touche, en calligraphie : distance au contour (128 = le trait), pour le peindre ou le laisser en blanc dans FS_POST */
  glyphe(n) {
    const gl = this.gl, N = 160, R = 16, o = new Uint8Array(N * N); if (n) {
      const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }), m = s => { x.font = `${s}px Almendra, serif`; const b = x.measureText(n); return [b.actualBoundingBoxLeft, b.actualBoundingBoxLeft + b.actualBoundingBoxRight, b.actualBoundingBoxAscent, b.actualBoundingBoxAscent + b.actualBoundingBoxDescent]; };
      const a = m(100), b = m(100 * min(86 / a[3], 100 / a[1])); x.fillStyle = '#fff'; x.fillText(n, (N - b[1]) / 2 + b[0], (N - b[3]) / 2 + b[2]); const d = x.getImageData(0, 0, N, N).data, I = (i, j) => i >= 0 && j >= 0 && i < N && j < N && d[(j * N + i) * 4 + 3] > 127;
      const H = [0, 1].map(q => { const h = new Float32Array(N * N).fill(99); for (let j = 0; j < N; j++) { let l = 99; for (let i = 0; i < N; i++) { l = +I(i, j) === q ? 0 : l + 1; h[j * N + i] = l; } l = 99; for (let i = N - 1; i >= 0; i--) { l = +I(i, j) === q ? 0 : l + 1; if (l < h[j * N + i]) h[j * N + i] = l; } } return h; });
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const s = I(i, j), h = H[s ? 0 : 1]; let b = R * R; for (let k = max(0, j - R); k <= min(N - 1, j + R); k++) { const g = h[k * N + i], e = g * g + (k - j) * (k - j); if (e < b) b = e; } o[j * N + i] = clamp(128 + (s ? 1 : -1) * (Math.sqrt(b) - .5) / R * 127, 0, 255); }
    }
    if (this.tGlyphe) gl.deleteTexture(this.tGlyphe); const t = this.tGlyphe = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, o); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  },
  sdfTexture(d, w, h) { const gl = this.gl; if (this.tSdf) gl.deleteTexture(this.tSdf); const t = this.tSdf = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, w, h, 0, gl.RG, gl.FLOAT, d); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); },
  vers(c) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, c ? c.f : null); gl.viewport(0, 0, c ? c.w : this.toile.width, c ? c.h : this.toile.height); },
  vide(r, g, b, a) { this.gl.clearColor(r, g, b, a); this.gl.clear(this.gl.COLOR_BUFFER_BIT); },
  vue() { return [this.W / 2 / this.cam.z, 450 / this.cam.z]; },
  plein(P, u) { const gl = this.gl; gl.useProgram(P.p); let n = 0; for (const k in u) { const l = P.u[k], v = u[k]; if (l === undefined) continue; if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, n++); } else if (v instanceof Float32Array) gl.uniform4fv(l, v); else if (typeof v === 'number') gl.uniform1f(l, v); else gl['uniform' + v.length + 'f'](l, ...v); } gl.bindVertexArray(this.vPlein); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
  melange(b) { const gl = this.gl; if (b) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND); },
  /* ------------------------------------------------------------------ lot */
  /* voile : 0 net, 1 à 3 de plus en plus fondu dans le lointain */
  debut(par = 1, brume = [0, 0, 0], ox = 0, oy = 0, voile = 0) { this.par = par; this.voile = voile; const v = this.vue(); this.bx = this.cam.x * par + ox; this.by = this.cam.y * par + oy; this.vx = v[0]; this.vy = v[1]; this.cBrume = brume; this.nq = 0; this.reset(); },
  reset() { const c = this.col; c[0] = c[1] = c[2] = c[3] = 1; this.brume = this.eclat = this.add = this.wash = this.encre = this.gris = 0; this._k(); },
  _k() { const c = this.col, b = v => v <= 0 ? 0 : v >= 1 ? 255 : v * 255 | 0; this.kc = (b(c[3]) << 24 | b(c[2]) << 16 | b(c[1]) << 8 | b(c[0])) >>> 0; this.ka = (b(this.add) << 24 | b(this.eclat) << 16 | b(this.brume) << 8) >>> 0; this.kb = (b(this.gris) << 16 | b(this.encre) << 8 | b(this.wash)) >>> 0; },
  teinte(r, g, b, a = 1) { const c = this.col; c[0] = r; c[1] = g; c[2] = b; c[3] = a; this._k(); },
  alpha(a) { this.col[3] = a; this._k(); },
  etat(o) { for (const k in o) this[k] = o[k]; this._k(); },
  fin() { if (!this.nq) return; const gl = this.gl, P = this.pLot; gl.useProgram(P.p); gl.uniform2f(P.u.uCam, this.bx, this.by); gl.uniform2f(P.u.uVue, this.vx, this.vy); gl.uniform3f(P.u.uBrume, ...this.cBrume); gl.uniform3f(P.u.uEclat, 1, .95, .84);
    [this.tA0, this.tA1, this.tBruit, this.tA2].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.uniform1i(P.u.uA0, 0); gl.uniform1i(P.u.uA1, 1); gl.uniform1i(P.u.uBruit, 2); gl.uniform1i(P.u.uA2, 3); gl.uniform1f(P.u.uVoile, this.voile);
    gl.bindVertexArray(this.vLot); gl.bindBuffer(gl.ARRAY_BUFFER, this.bLot); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.f32.subarray(0, this.nq * 28)); gl.drawElements(gl.TRIANGLES, this.nq * 6, gl.UNSIGNED_SHORT, 0); this.nq = 0; },
  quad(k, x0, y0, x1, y1, x2, y2, x3, y3, u0, v0, u1, v1) { // hg hd bg bd
    if (this.nq >= this.MQ) this.fin(); let i = this.nq++ * 28; const f = this.f32, u = this.u32, c = this.kc, a = this.ka | k, b = this.kb;
    f[i] = x0; f[i + 1] = y0; f[i + 2] = u0; f[i + 3] = v0; u[i + 4] = c; u[i + 5] = a; u[i + 6] = b; i += 7; f[i] = x1; f[i + 1] = y1; f[i + 2] = u1; f[i + 3] = v0; u[i + 4] = c; u[i + 5] = a; u[i + 6] = b; i += 7;
    f[i] = x2; f[i + 1] = y2; f[i + 2] = u0; f[i + 3] = v1; u[i + 4] = c; u[i + 5] = a; u[i + 6] = b; i += 7; f[i] = x3; f[i + 1] = y3; f[i + 2] = u1; f[i + 3] = v1; u[i + 4] = c; u[i + 5] = a; u[i + 6] = b;
  },
  /* sprite : sx/sy = échelle (négatif = miroir), ancre en fraction */
  spr(n, x, y, sx = 1, sy = sx, rot = 0, ax = .5, ay = .5) {
    const s = this.S[n]; if (!s) { if (window.ESSAI) console.error('sprite absent', n); return; } const w = s.w * sx, h = s.h * sy, l = -w * ax, t = -h * ay, r = l + w, b = t + h, c = cos(rot), d = sin(rot);
    this.quad(s.k, x + l * c - t * d, y + l * d + t * c, x + r * c - t * d, y + r * d + t * c, x + l * c - b * d, y + l * d + b * c, x + r * c - b * d, y + r * d + b * c, s.u0, s.v0, s.u1, s.v1);
  },
  /* sprite souple : F(u, v, q, s) donne la place de chaque point (q.X, q.Y, en pixels du dessin) et sa clarté (q.l) */
  maille(n, x, y, sx, sy, rot, nx, ny, F, q) {
    const s = this.S[n]; if (!s) { if (window.ESSAI) console.error('sprite absent', n); return; } const c = cos(rot), d = sin(rot), V = this.tm || (this.tm = new Float32Array(1600)), K = this.tk || (this.tk = new Uint32Array(800)), m = nx + 1, C = this.col, al = (C[3] * 255 | 0) << 24; let k = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, k++) { F(i / nx, j / ny, q, s); const X = q.X * sx, Y = q.Y * sy, l = q.l * 255; V[k * 2] = x + X * c - Y * d; V[k * 2 + 1] = y + X * d + Y * c; K[k] = (al | (C[2] * l | 0) << 16 | (C[1] * l | 0) << 8 | (C[0] * l | 0)) >>> 0; }
    const du = (s.u1 - s.u0) / nx, dv = (s.v1 - s.v0) / ny, U = this.u32; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * m + i, b = a + m; this.quad(s.k, V[a * 2], V[a * 2 + 1], V[a * 2 + 2], V[a * 2 + 3], V[b * 2], V[b * 2 + 1], V[b * 2 + 2], V[b * 2 + 3], s.u0 + du * i, s.v0 + dv * j, s.u0 + du * (i + 1), s.v0 + dv * (j + 1)); const o = (this.nq - 1) * 28; U[o + 4] = K[a]; U[o + 11] = K[a + 1]; U[o + 18] = K[b]; U[o + 25] = K[b + 1]; }
  },
  /* bande pleine courbée sur la ligne P (n points) : colonne 0 du côté cote ; F(t, c, q) ajuste la largeur (q.k) et la clarté (q.l) en chaque point */
  ruban(n, P, m, larg, cote, nc, F, q) {
    const s = this.S[n], V = this.tm || (this.tm = new Float32Array(1600)), K = this.tk || (this.tk = new Uint32Array(800)), C = this.col, al = (C[3] * 255 | 0) << 24, w = nc + 1; let k = 0;
    for (let i = 0; i < m; i++) { const a = max(i - 1, 0) * 2, b = min(i + 1, m - 1) * 2; let dx = P[b] - P[a], dy = P[b + 1] - P[a + 1]; const l = hypot(dx, dy) || 1; dx *= cote / l; dy *= cote / l; for (let j = 0; j <= nc; j++, k++) { q.k = q.l = 1; if (F) F(i / (m - 1), j / nc, q); const d = (j / nc - .5) * larg * q.k, v = clamp(q.l) * 255; V[k * 2] = P[i * 2] + dy * d; V[k * 2 + 1] = P[i * 2 + 1] - dx * d; K[k] = (al | (C[2] * v | 0) << 16 | (C[1] * v | 0) << 8 | (C[0] * v | 0)) >>> 0; } }
    const du = (s.u1 - s.u0) / nc, dv = (s.v1 - s.v0) / (m - 1), U = this.u32; for (let i = 0; i < m - 1; i++) for (let j = 0; j < nc; j++) { const a = i * w + j, b = a + w; this.quad(s.k, V[a * 2], V[a * 2 + 1], V[a * 2 + 2], V[a * 2 + 3], V[b * 2], V[b * 2 + 1], V[b * 2 + 2], V[b * 2 + 3], s.u0 + du * j, s.v0 + dv * i, s.u0 + du * (j + 1), s.v0 + dv * (i + 1)); const o = (this.nq - 1) * 28; U[o + 4] = K[a]; U[o + 11] = K[a + 1]; U[o + 18] = K[b]; U[o + 25] = K[b + 1]; }
  },
  halo(x, y, r, c, a = 1, n = 'fx_halo') { this.teinte(c[0], c[1], c[2], a); this.etat({ add: 1 }); this.spr(n, x, y, r * 2 / this.S[n].w); },
  /* bande texturée le long d'une ligne ; P = [x,y,x,y...], l0/l1 ou fonction largeur ; v de 0 à 1 */
  bande(n, P, larg, inv = false) {
    const s = this.S[n], m = P.length / 2 - 1; let px0, py0, px1, py1; const u0 = inv ? s.u1 : s.u0, u1 = inv ? s.u0 : s.u1;
    for (let i = 0; i <= m; i++) { const a = max(i - 1, 0) * 2, b = min(i + 1, m) * 2; let dx = P[b] - P[a], dy = P[b + 1] - P[a + 1]; const l = hypot(dx, dy) || 1; dx /= l; dy /= l; const w = (typeof larg === 'function' ? larg(i / m) : larg) / 2, x = P[i * 2], y = P[i * 2 + 1], ax = x + dy * w, ay = y - dx * w, bx = x - dy * w, by = y + dx * w;
      if (i) this.quad(s.k, px1, py1, px0, py0, bx, by, ax, ay, u0, lerp(s.v0, s.v1, (i - 1) / m), u1, lerp(s.v0, s.v1, i / m)); px0 = ax; py0 = ay; px1 = bx; py1 = by; }
  },
  /* plante ancrée en (x,y), poussant selon l'angle (0 = vers le haut) ; plie = courbure au sommet */
  plante(n, x, y, h, rot, plie, seg = 6, flip = 1, ondulation = 0, phase = 0) {
    const s = this.S[n], w = h * s.w / s.h * flip / 2; let px = x, py = y, a = rot; const pas = h / seg; let lx = x - cos(a) * w, ly = y - sin(a) * w, rx = x + cos(a) * w, ry = y + sin(a) * w;
    for (let i = 1; i <= seg; i++) { const t = i / seg; a = rot + plie * t * t + ondulation * sin(phase - t * 5.2) * t * t; px += sin(a) * pas; py -= cos(a) * pas; const ux = px - cos(a) * w, uy = py - sin(a) * w, vx = px + cos(a) * w, vy = py + sin(a) * w;
      this.quad(s.k, ux, uy, vx, vy, lx, ly, rx, ry, s.u0, lerp(s.v1, s.v0, t), s.u1, lerp(s.v1, s.v0, (i - 1) / seg)); lx = ux; ly = uy; rx = vx; ry = vy; }
  },
  onde(x, y, force = 22, vit = 620, vie = .7) { this.ondes.push({ x, y, r: 8, f: force, vit, t: 0, vie }); if (this.ondes.length > 4) this.ondes.shift(); },
  majOndes(dt) { for (const o of this.ondes) { o.t += dt; o.r += o.vit * dt * (1 - o.t / o.vie * .6); } this.ondes = this.ondes.filter(o => o.t < o.vie); },
  final(t) {
    const u = new Float32Array(16); this.ondes.forEach((o, i) => u.set([o.x, o.y, o.r, o.f * (1 - o.t / o.vie)], i * 4)); this.vers(null); this.melange(false); const m = this.marge;
    this.plein(this.pPost, { uScene: this.fS.t, uLum: this.fL.t, uLueur: this.fG.t, uBruit: this.tBruit, uMat: this.tMat, uGlyphe: this.tGlyphe, uRes: [this.W, 900], uCam: [this.cam.x, this.cam.y], uVue: this.vue(), uT: t, uSec: this.sec, uMal: this.mal, uFlou: this.flou, uGrain: .62, uMarge: m, uEncoche: [0, 0, this.encoche[0], this.encoche[1]], uPapier: this.papier, uFlash: this.flash, uFlashA: this.flashA, uFeu: this.feu, uReserve: UI.resB, uOuv: UI.resO, uJauge: UI.jgB, uJaugeE: UI.jgE, uTrait: UI.trB, uTraitV: UI.trV, uOnde: u, uLav: UI.lavB, uLavO: UI.lavO, uLavC: UI.lavC, uLavN: UI.lavN, uLavS: UI.sombre ? 1 : 0 });
  },
};
