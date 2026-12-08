'use strict';
/* Monde : champ de distance du terrain, collisions, flore, parallaxe, bancs de poissons. */
const CEL = 12;
const Monde = {
  z: null, id: '', plantes: [], fonds: [], avant: [], bancs: [], courants: [], cache: {},
  seg(px, py, T) { let d = 1e9; for (let i = 0; i < T.length - 1; i++) { const [ax, ay, ar] = T[i], [bx, by, br] = T[i + 1], vx = bx - ax, vy = by - ay, t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)); d = min(d, hypot(px - ax - vx * t, py - ay - vy * t) - lerp(ar, br, t)); } return d; },
  forme(f, x, y) { if (f[0] === 'T') return this.seg(x, y, f[1]); if (f[0] === 'E') { const a = (x - f[1]) / f[3], b = (y - f[2]) / f[4]; return (hypot(a, b) - 1) * min(f[3], f[4]); } const [, x0, y0, x1, y1] = f, dx = max(x0 - x, x - x1), dy = max(y0 - y, y - y1); return min(max(dx, dy), 0) + hypot(max(dx, 0), max(dy, 0)); },
  courbe(P, x) { for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const a = P[i - 1], b = P[i], t = clamp((x - a[0]) / (b[0] - a[0])); return lerp(a[1], b[1], t * t * (3 - 2 * t)); } return P[P.length - 1][1]; },
  calcule(id) {
    const z = ZONES[id], W = Math.ceil(z.w / CEL) + 1, H = Math.ceil(z.h / CEL) + 1;
    if (!this.cache[id]) {
      const D = new Float32Array(W * H), M = new Float32Array(W * H), smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const x = i * CEL, y = j * CEL; let d = z.roche ? 500 : -900;
        if (z.sol) d = max(d, (y - this.courbe(z.sol, x)) * .88); if (z.plafond) d = -smin(-d, -(this.courbe(z.plafond, x) - y) * .88, 90);
        if (z.murs) d = max(d, z.murs[0] - x, x - z.murs[1]);
        let bois = 0;
        if (z.coque) { let c = min(...z.coque.map(f => this.forme(f, x, y))); c += (fbm(x / 160, y / 160) - .5) * 60; d = max(d, -c); bois = doux(20, -10, c); }
        for (const f of z.creuse) d = smin(d, this.forme(f, x, y), 70);
        for (const f of z.plein) d = -smin(-d, this.forme(f, x, y), 60);
        if (z.creuse2) for (const f of z.creuse2) d = smin(d, this.forme(f, x, y), 40);
        let n = (fbm(x / 150 + z.graine, y / 150) - .5) * 62 + (fbm(x / 52, y / 52 + z.graine) - .5) * 20; 
        if (z.pieces) { let p = 1e9; for (const r of z.pieces) p = min(p, this.forme(['B', ...r], x, y)); p = min(p, this.forme(['B', ...z.cabine], x, y)); const q = (fbm(x / 60, y / 60) - .5) * 14; d = min(d + n, p + q); n = 0; }
        d += n; D[j * W + i] = d; M[j * W + i] = bois;
      }
      this.redresse(D, W, H); this.cache[id] = { D, M };
    }
    return this.cache[id];
  },
  /* vraie distance au contour : sans elle, les raccords entre pièces deviennent des murs invisibles */
  redresse(D, W, H) {
    const N = W * H, U = new Float32Array(N).fill(1e6), S = new Int8Array(N); for (let k = 0; k < N; k++) S[k] = D[k] > 0 ? 1 : -1;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, a = abs(D[k]); let tx = 1e6, ty = 1e6; for (const [o, ok, ax] of [[-1, i > 0, 1], [1, i < W - 1, 1], [-W, j > 0, 0], [W, j < H - 1, 0]]) if (ok && S[k + o] !== S[k]) { const t = CEL * a / (a + abs(D[k + o]) + 1e-6); if (ax) tx = min(tx, t); else ty = min(ty, t); } if (tx < 1e6 || ty < 1e6) U[k] = tx < 1e6 && ty < 1e6 ? tx * ty / (hypot(tx, ty) || 1) : min(tx, ty); }
    const fixe = U.map(v => v < 1e6 ? 1 : 0); for (let p = 0; p < 8; p++) { const dx = p & 1 ? -1 : 1, dy = p & 2 ? -1 : 1; for (let j = dy > 0 ? 0 : H - 1; j >= 0 && j < H; j += dy) for (let i = dx > 0 ? 0 : W - 1; i >= 0 && i < W; i += dx) { const k = j * W + i; if (fixe[k]) continue; const a = min(i > 0 ? U[k - 1] : 1e6, i < W - 1 ? U[k + 1] : 1e6), b = min(j > 0 ? U[k - W] : 1e6, j < H - 1 ? U[k + W] : 1e6), d = abs(a - b), u = d >= CEL ? min(a, b) + CEL : (a + b + Math.sqrt(2 * CEL * CEL - d * d)) / 2; if (u < U[k]) U[k] = u; } }
    for (let k = 0; k < N; k++) D[k] = S[k] * min(U[k], 900);
  },
  charge(id) {
    const z = this.z = ZONES[id]; this.id = id; const W = this.gw = Math.ceil(z.w / CEL) + 1, H = this.gh = Math.ceil(z.h / CEL) + 1; z.P = {}; for (const k in z.pal) z.P[k] = typeof z.pal[k] === 'string' ? hex(z.pal[k]) : z.pal[k];
    const { D, M } = this.calcule(id); this.D = D; const T = new Float32Array(W * H * 2); for (let i = 0; i < W * H; i++) { T[i * 2] = D[i]; T[i * 2 + 1] = M[i]; } G.sdfTexture(T, W, H);
    this.seme(); return z;
  },
  dist(x, y) { const u = clamp(x / CEL, 0, this.gw - 1.001), v = clamp(y / CEL, 0, this.gh - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, D = this.D, k = j * this.gw + i, g = this.gw; return (D[k] * (1 - a) + D[k + 1] * a) * (1 - b) + (D[k + g] * (1 - a) + D[k + g + 1] * a) * b; },
  norm(x, y) { const e = 10, gx = this.dist(x + e, y) - this.dist(x - e, y), gy = this.dist(x, y + e) - this.dist(x, y - e), l = hypot(gx, gy) || 1; return [-gx / l, -gy / l]; },
  /* repousse un cercle hors de la roche ; renvoie la normale touchée ou null */
  pousse(o, r) { let n = null; for (let k = 0; k < 3; k++) { const d = this.dist(o.x, o.y) + r; if (d <= 0) break; n = this.norm(o.x, o.y); o.x += n[0] * min(d, 22); o.y += n[1] * min(d, 22); } if (n && o.vx !== undefined) { const v = o.vx * n[0] + o.vy * n[1]; if (v < 0) { o.vx -= v * n[0]; o.vy -= v * n[1]; } } return n; },
  libre(x0, y0, x1, y1, m = 0) { const l = hypot(x1 - x0, y1 - y0), n = Math.ceil(l / 24); for (let i = 0; i <= n; i++) if (this.dist(lerp(x0, x1, i / n), lerp(y0, y1, i / n)) > -m) return false; return true; },
  rayon(x, y, a, l) { for (let d = 0; d < l; d += 14) if (this.dist(x + cos(a) * d, y + sin(a) * d) > 0) return d; return l; },
  /* ------------------------------------------------------------------ semis */
  seme() {
    const z = this.z, R = graine(z.graine * 977), F = z.flore, pl = this.plantes = []; const tire = L => { let s = 0; for (const e of L) s += e[3]; let r = R() * s; for (const e of L) if ((r -= e[3]) <= 0) return e; return L[0]; };
    let groupe = null, reste = 0;
    for (let pass = 0; pass < 2; pass++) for (let x = 40; x < z.w - 40; x += 21) for (let y = 30; y < z.h - 30; y += CEL) {
      const a = this.dist(x, y), b = this.dist(x, y + CEL); let type = null, sy;
      if (a <= 0 && b > 0) { type = 'sol'; sy = y + CEL * (a / (a - b)); } else if (a > 0 && b <= 0) { type = 'plafond'; sy = y + CEL * (a / (a - b)); } if (!type) continue;
      const n = this.norm(x, sy); if (abs(n[1]) < .55) type = 'mur'; const dens = F.densite * (type === 'sol' ? .62 : type === 'mur' ? .34 : .3) * (pass ? .5 : 1) * (.35 + 1.3 * doux(.35, .62, fbm(x / 260 + 5, sy / 260)));
      if (R() > dens) { if (type === 'sol' && R() < .05) { const s = F.petit[R() * F.petit.length | 0], S = G.S[s]; if (S) pl.push({ n: s, x, y: sy + 6, h: 26 + R() * 24, rot: R() * 6, seg: 0, c: 1 }); } continue; }
      if (reste-- <= 0 || !groupe || groupe.type !== type) { groupe = { type, e: tire(F[type]) }; reste = 1 + R() * 4 | 0; } const e = R() < .68 ? groupe.e : tire(F[type]); if (!G.S[e[0]]) continue;
      let h = lerp(e[1], e[2], R() ** 1.4) * (pass ? .8 : 1); const rot = atan2(n[0], -n[1]) * (type === 'sol' ? .55 : 1) + (R() - .5) * .24, li = this.dist(x + n[0] * h, sy + n[1] * h); if (li > -10) h *= .55;
      const s = G.S[e[0]], souple = /algue|corail_(00|09|11|17)|varech|recif_01|goemon|anemone|corail_0[45]/.test(e[0]);
      pl.push({ n: e[0], x: x - n[0] * 7, y: sy - n[1] * 9, h, rot, seg: souple ? 7 : 3, amp: souple ? .3 : .045, ph: R() * 6.28, f: R() < .5 ? -1 : 1, c: pass, b: 0, bv: 0, lum: e[4] || 0, souple, w: h * s.w / s.h, t: .84 + R() * .16 });
    }
    pl.sort((a, b) => a.x - b.x);
    this.fonds = z.fonds.map(f => { const L = []; for (let i = 0; i < f.nb; i++) L.push({ n: f.n[R() * f.n.length | 0], x: (i + R() * .9) / f.nb * (z.w * f.p + 1900) - 900 + (z.w * f.p * 0), y: z.h * f.p * f.base + (R() - .2) * 260 + 250, h: lerp(f.h[0], f.h[1], R()), ph: R() * 6, f: R() < .5 ? -1 : 1 }); return { ...f, L }; });
    this.avant = []; const A = z.avant; for (let i = 0; i < A.nb; i++) { const x = (i + R()) / A.nb * z.w; let y = R() * z.h; for (let k = 0; k < 60 && !(this.dist(x, y) < 0 && this.dist(x, y + 30) > 0); k++) y = R() * z.h; this.avant.push({ n: A.n[R() * A.n.length | 0], x, y: y + 260, h: lerp(A.h[0], A.h[1], R()), ph: R() * 6, f: R() < .5 ? -1 : 1 }); }
    this.bancs = z.bancs.map(b => ({ ...b, x0: b.x, y0: b.y, ph: R() * 6, p: Array.from({ length: b.n }, () => ({ x: b.x + (R() - .5) * 340, y: b.y + (R() - .5) * 180, vx: 0, vy: 0, ox: (R() - .5) * 340, oy: (R() - .5) * 190, ph: R() * 6, k: .75 + R() * .5 })) }));
  },
  /* ------------------------------------------------------------------ vie */
  courant(x, y) { let fx = 0, fy = 0; for (const c of this.courants) { if (c.f <= .01) continue; const dx = x - c.x, dy = y - c.y, l = dx * c.ux + dy * c.uy, t = abs(-dx * c.uy + dy * c.ux); if (l < -20 || l > c.l || t > c.r) continue; const k = c.f * doux(c.r, c.r * .55, t) * doux(c.l, c.l * .82, l); fx += c.ux * k; fy += c.uy * k; } return [fx, fy]; },
  maj(dt, t) {
    const E = Jeu.e, v = G.vue(), x0 = G.cam.x - v[0] - 400, x1 = G.cam.x + v[0] + 400, y0 = G.cam.y - v[1] - 500, y1 = G.cam.y + v[1] + 500;
    for (const p of this.plantes) { if (p.x < x0) continue; if (p.x > x1) break; if (!p.seg || p.y < y0 || p.y > y1) continue;
      let f = 0; const px = p.x + sin(p.rot) * p.h * .5, py = p.y - cos(p.rot) * p.h * .5, dx = E.x - px, dy = E.y - py, r = p.h * .42 + 46; if (abs(dx) < r && abs(dy) < r) { const k = 1 - hypot(dx, dy) / r; if (k > 0) f += k * (E.vx * .018 + (dx > 0 ? -1 : 1) * 2.4) * (p.souple ? 1 : .14) * (cos(p.rot)); }
      if (this.courants.length) { const c = this.courant(px, py); f += c[0] * .009 * cos(p.rot); }
      p.bv += (f * 6 - p.b * 24 - p.bv * 4.4) * dt; p.b = clamp(p.b + p.bv * dt, -1.3, 1.3); }
    for (const b of this.bancs) { b.ph += dt * .16; const cx = b.x0 + sin(b.ph) * 560, cy = b.y0 + sin(b.ph * 1.7) * 130; if (cx < x0 - 700 || cx > x1 + 700) continue;
      for (const p of b.p) { const tx = cx + p.ox + sin(t * .5 + p.ph) * 26, ty = cy + p.oy * (1 + .2 * sin(t * .3)); let ax = (tx - p.x) * 1.1, ay = (ty - p.y) * 1.1; const dx = p.x - E.x, dy = p.y - E.y, d = hypot(dx, dy); if (d < 170) { const k = (1 - d / 170) * 1900; ax += dx / (d + 1) * k; ay += dy / (d + 1) * k; } const s = this.dist(p.x, p.y) + 34; if (s > 0) { const n = this.norm(p.x, p.y); ax += n[0] * s * 22; ay += n[1] * s * 22; } p.vx += ax * dt; p.vy += ay * dt; const q = exp(-1.5 * dt); p.vx *= q; p.vy *= q; p.x += p.vx * dt; p.y += p.vy * dt; } }
  },
  dessineFonds(t) {
    const z = this.z, P = z.P, br = Jeu.teinteBrume(); for (const f of this.fonds) { G.debut(f.p, br); G.etat({ brume: f.brume }); const v = G.vue(), pe = z.penche || 0; for (const s of f.L) { if (s.x < G.bx - v[0] - 600 || s.x > G.bx + v[0] + 600) continue; G.plante(s.n, s.x, s.y, s.h, pe * .4, pe + sin(t * .5 + s.ph) * .13, 8, s.f); } if (f.sup) f.sup(t); G.fin(); }
  },
  dessineBancs(t, par) { for (const b of this.bancs) for (const p of b.p) { const sp = hypot(p.vx, p.vy), s = G.S[b.s]; const dir = p.vx >= 0 ? 1 : -1, k = b.t * p.k / s.w, m = b.m ? -1 : 1; G.spr(b.s, p.x, p.y, k * dir * m * (.9 + .12 * sin(t * (6 + sp * .03) + p.ph)), k, clamp(p.vy / (abs(p.vx) + 40), -.7, .7) * dir); } },
  dessinePlantes(c, t) {
    const v = G.vue(), x0 = G.cam.x - v[0] - 320, x1 = G.cam.x + v[0] + 320, y0 = G.cam.y - v[1] - 60, y1 = G.cam.y + v[1] + 430, pe = (this.z.penche || 0), gr = Jeu.encreMonde * .55;
    for (const p of this.plantes) { if (p.x < x0) continue; if (p.x > x1) break; if (p.c !== c || p.y < y0 || p.y > y1) continue; const k = p.t || 1; G.col[0] = G.col[1] = G.col[2] = c ? k : k * .78; G.gris = gr; G.brume = c ? 0 : .16; G._k(); if (!p.seg) { const s = G.S[p.n]; G.spr(p.n, p.x, p.y, p.h / s.h, p.h / s.h, p.rot); continue; } G.plante(p.n, p.x, p.y, p.h, p.rot + (p.souple ? pe * .3 : 0), p.b + sin(t * (p.souple ? .9 : .6) + p.ph + p.x * .004) * p.amp + (p.souple ? pe * .7 * cos(p.rot) : 0), p.seg, p.f); }
  },
  dessineAvant(t) { const A = this.z.avant, par = 1.32; G.debut(par); const v = G.vue(); for (const s of this.avant) { const x = s.x * par; if (x < G.bx - v[0] - 400 || x > G.bx + v[0] + 400) { s.k = 0; continue; } const wx = G.cam.x + x - G.bx, d = this.dist(wx, G.cam.y + v[1] - 20); s.k = vers(s.k || 0, clamp(d / 90 + .4), 2.6, 1 / 60); if (s.k < .02) continue; const y = G.by + v[1] + 60 + (1 - s.k) * s.h; G.teinte(A.teinte[0], A.teinte[1], A.teinte[2], .94); G.etat({ brume: 0 }); G.plante(s.n, x, y, s.h * 1.25, (this.z.penche || 0) * .4, (this.z.penche || 0) + sin(t * .7 + s.ph) * .16, 8, s.f); } G.fin(); },
};
