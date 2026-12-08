'use strict';
/* Faune du décor : bancs, promeneurs, méduses, crabes, grandes silhouettes au loin.
   RIGS décrit chaque dessin : h museau, q bout de la queue (fractions de l'image), m : -1 si l'image regarde à gauche, inc : redressement,
   mode : façon de nager, nag : membres [pivot x, y, bout x, y, largeur, ampleur, décalage, cadence], c : centre, g : finesse du maillage. */
const RIGS = {
  poisson_encre_1: { mode: 'flanc', m: 1, h: [1, .44], q: [.06, .3], c: [.6, .46], g: [8, 2] },
  poisson_encre_0: { mode: 'flanc', m: -1, h: [0, .2], q: [.84, .5], c: [.36, .38], g: [8, 3], inc: .22 },
  poisson_rouge: { mode: 'flanc', m: 1, h: [1, .5], q: [0, .5], c: [.55, .5], g: [8, 2] },
  poisson_rose: { mode: 'flanc', m: -1, h: [0, .46], q: [1, .5], c: [.42, .48], g: [8, 4], mou: 1.5 },
  poisson_raye: { mode: 'flanc', m: -1, h: [0, .5], q: [1, .5], c: [.45, .5], g: [8, 2] },
  bete_10: { mode: 'flanc', m: -1, h: [0, .5], q: [1, .46], c: [.45, .5], g: [7, 2] },
  bete_02: { mode: 'flanc', m: 1, h: [1, .46], q: [.1, .66], c: [.6, .5], g: [7, 2], inc: .12 },
  animal_11: { mode: 'flanc', m: 1, h: [.56, 1], q: [.53, .02], c: [.54, .55], g: [5, 7], inc: -1.56, mou: 1.2 },
  bete_00: { mode: 'flanc', m: -1, h: [.35, .95], q: [.95, .1], c: [.25, .45], g: [8, 8], inc: -1.05, mou: .5 },
  reine_02: { mode: 'dos', m: 1, h: [1, .1], q: [.04, .2], c: [.55, .5], g: [12, 7], inc: .16, nag: [[.58, .62, .4, .98, .13, .34, 0, 1], [.74, .6, .67, .93, .08, .3, .7, 1]] },
  bete_19: { mode: 'dos', m: 1, h: [1, .4], q: [.04, .3], c: [.55, .5], g: [12, 6], nag: [[.6, .62, .46, .98, .14, .36, 0, 1], [.78, .78, .7, .97, .08, .3, .7, 1]] },
  baleine: { mode: 'dos', libre: 1, h: [.36, 0], q: [.3, .95], c: [.45, .42], g: [6, 14], nag: [[.6, .36, .78, .63, .12, .3, 0, 1], [.68, .22, .98, .28, .08, .34, .8, 1]] },
  bete_07: { mode: 'dos', m: -1, h: [0, .25], q: [.96, .95], c: [.45, .35], g: [10, 8], inc: .2, nag: [[.42, .32, .46, .55, .08, .4, 0, 1]] },
  animal_15: { mode: 'aile', m: -1, h: [.02, .02], q: [.98, .98], c: [.5, .4], g: [9, 9], inc: .6 },
  vie_02: { mode: 'rame', m: 1, h: [1, .12], q: [.04, .75], c: [.48, .42], g: [12, 10], inc: .3, nag: [[.69, .4, .61, .98, .13, .42, 0, 1], [.8, .36, .84, .82, .06, .2, .5, 1], [.2, .62, .08, .88, .14, .34, 2.2, 1], [.7, .3, .98, .1, .16, .07, 1, .5]] },
  tortue: { mode: 'rame', libre: 1, h: [0, .32], q: [1, .57], c: [.52, .56], g: [12, 11], nag: [[.37, .28, .56, .01, .13, .62, 0, 1], [.2, .58, .08, .97, .13, -.62, 0, 1], [.73, .83, .83, .99, .09, -.4, 2, 1], [.83, .6, 1, .56, .08, .3, 2, 1], [.22, .42, .02, .33, .12, .1, 1, .5]] },
  reine_03: { mode: 'cloche', libre: 1, h: [.86, .06], q: [.16, 1], c: [.74, .2], g: [8, 13], b: .3 },
  meduse_bleue: { mode: 'cloche', libre: 1, h: [.14, .04], q: [.82, 1], c: [.22, .16], g: [8, 13], b: .27 },
  animal_01: { mode: 'cloche', libre: 1, h: [.36, .02], q: [.56, 1], c: [.37, .16], g: [7, 12], b: .28 },
  bete_08: { mode: 'cloche', libre: 1, h: [.5, 0], q: [.52, 1], c: [.5, .14], g: [5, 12], b: .26 },
  reine_04: { mode: 'cloche', libre: 1, h: [.82, 0], q: [.46, 1], c: [.7, .3], g: [8, 13], b: .5, jet: 1 },
  vie_03: { mode: 'debout', m: -1, h: [.4, 0], q: [.7, 1], c: [.5, .4], g: [6, 14], nag: [[.45, .14, .05, .34, .2, .1, 0, .4], [.74, .58, .9, .62, .08, .5, 0, 7]] },
  vie_04: { mode: 'debout', m: -1, h: [.5, 0], q: [.55, 1], c: [.5, .4], g: [6, 14], nag: [[.6, .12, .05, .28, .2, .1, 0, .4], [.78, .58, .97, .56, .09, .5, 0, 7]] },
  hippocampe: { mode: 'debout', m: -1, h: [.6, 0], q: [.55, 1], c: [.5, .4], g: [6, 14], nag: [[.6, .14, .02, .2, .16, .1, 0, .4], [.74, .52, .97, .5, .1, .4, 0, 7]] },
  reine_00: { mode: 'crabe', m: 1, h: [.5, 0], q: [.5, 1], c: [.5, .98], g: [14, 10], nag: [[.16, .42, .3, .03, .16, .3, 0, .35], [.84, .42, .7, .03, .16, .3, 2, .35], [.3, .6, .02, .6, .06, .34, 0, 1], [.3, .68, .12, .88, .09, .4, 2.1, 1], [.4, .72, .34, .98, .08, .34, 4.2, 1], [.7, .55, .98, .46, .06, .34, 3, 1], [.7, .66, .9, .86, .09, .4, 5.1, 1], [.6, .72, .66, .98, .08, .34, 1.2, 1]] },
};

const Faune = {
  q: { X: 0, Y: 0, l: 1, ph: 0, am: 1, co: 0, r: null }, L: [], sol: [], loin: [], noir: [], calme: 0, peur: 80,
  prepare(r, s) {
    const W = s.w, H = s.h; r.Hx = r.h[0] * W; r.Hy = r.h[1] * H; const dx = r.q[0] * W - r.Hx, dy = r.q[1] * H - r.Hy; r.L = hypot(dx, dy); r.ex = dx / r.L; r.ey = dy / r.L; r.nx = -r.ey; r.ny = r.ex; r.Cx = r.c[0] * W; r.Cy = r.c[1] * H; r.m = r.m || 1; r.mou = r.mou || 1;
    const i = r.libre ? -atan2(-r.ey, -r.ex * r.m) : r.inc || 0; r.ci = cos(i); r.si = sin(i); r.T = max(W, H);
    r.N = (r.nag || []).map(([a, b, c, d, l, am, ph, ca]) => { const X = (c - a) * W, Y = (d - b) * H, n = hypot(X, Y); return { x: a * W, y: b * H, ux: X / n, uy: Y / n, n, l: l * r.T, am, ph, ca, a: 0 }; });
  },
  /* un animal. taille : longueur du dessin à l'écran ; dir de -1 à 1, passe par 0 quand il se retourne ; ph battement, am ampleur, co courbure, my : miroir autour de son axe */
  trace(n, x, y, taille, dir = 1, rot = 0, ph = 0, am = 1, co = 0, my = 1) {
    const r = RIGS[n], s = G.S[n]; if (!r || !s) return; if (!r.N) this.prepare(r, s); const q = this.q, k = taille / r.T; q.r = r; q.ph = ph; q.am = am; q.co = co;
    for (const N of r.N) N.a = N.am * am * sin(ph * N.ca + N.ph); if (abs(dir) < .16) dir = dir < 0 ? -.16 : .16;
    const loin = taille < 36; G.maille(n, x, y, k * dir, k * my, rot, loin ? 4 : r.g[0], loin ? 1 : r.g[1], this.forme, q);
  },
  /* place un point du dessin dans la pose neutre, museau à droite */
  forme(u, v, q, s) {
    const r = q.r, L = r.L, am = q.am; let x = u * s.w, y = v * s.h; q.l = 1;
    for (const N of r.N) { const a = x - N.x, b = y - N.y, t = (a * N.ux + b * N.uy) / N.n; if (t <= 0 || t > 1.5) continue; const p = (b * N.ux - a * N.uy) / N.l, w = doux(0, .55, t) * exp(-p * p * 1.4); if (w < .02) continue; const f = N.a * w, c = cos(f), d = sin(f); x = N.x + a * c - b * d; y = N.y + a * d + b * c; }
    const a = x - r.Hx, b = y - r.Hy, S = (a * r.ex + b * r.ey) / L, e = S > 0 ? S : 0; let D = a * r.nx + b * r.ny, A = S * L;
    switch (r.mode) {
      case 'flanc': { // la queue balaie vers nous puis s'éloigne : elle se raccourcit, grandit, s'assombrit ; les nageoires traînent derrière le corps
        const w = q.ph - S * 2.7, g = (.07 + .93 * e ** 1.7) * am, z = sin(w); A = L * (S - .17 * g * e * z * z) + abs(D) * .2 * r.mou * am * sin(w - 1.1);
        D = D * (1 + .17 * g * z) + L * (.05 * r.mou * g * sin(w + .7) + q.co * e * e * .3); q.l = 1 - .2 * g * (.5 - .5 * z); break;
      }
      case 'dos': { // baleines, dauphins : l'onde part des épaules et finit dans la queue
        const w = q.ph - S * 2, p = e ** 1.8, y0 = .13 * am * p * sin(w), pe = .13 * am * (1.8 * e ** .8 * sin(w) - 2 * p * cos(w)); A -= D * pe * .8; D += L * (y0 - .02 * am * sin(q.ph) * (1 - S) + q.co * e * e * .25); break;
      }
      case 'aile': { // raie : l'aile monte, se replie, la pointe suit
        const w = q.ph - S * 1.1, k = D < 0 ? 1 : 0; A += k * abs(D) * .22 * am * cos(w); D = D * (1 + k * am * (.34 * sin(w) - .2)) + L * .05 * am * doux(.6, 1, S) * sin(q.ph * 1.3 - S * 7); q.l = 1 - k * .14 * (.5 - .5 * sin(w)); break;
      }
      case 'rame': D += L * .012 * am * sin(q.ph + 1) * (1 - S); break;
      case 'cloche': { // la cloche se referme, l'eau part, les filaments suivent avec retard
        const b0 = r.b, k0 = Faune.pouls(q.ph), h = b0 * (1 + am * (.14 * k0 - .05));
        if (S < b0) { D *= 1 + am * (.1 - (r.jet ? .16 : .3) * k0 * (.25 + .75 * doux(0, b0, S))); A = L * S / b0 * h; }
        else { const t = (S - b0) / (1 - b0), k = Faune.pouls(q.ph - .06 - t * .26); D = D * (1 + am * (.1 - (r.jet ? .52 : .3) * k)) + L * (.045 * am * t * sin(q.ph * PI - t * 5.5 + D * .02) + q.co * t * t * .5); A = L * (h + (1 - b0) * t * (1 + am * (.12 * k - .05))); } break;
      }
      case 'debout': D += L * (.028 * am * (.3 + e) * sin(q.ph * .5 - S * 2.2) + q.co * (S - .3) * .25); if (S > .72) A -= L * .05 * am * (S - .72) * (1 + sin(q.ph * .37));
    }
    x = (r.Hx + r.ex * A + r.nx * D - r.Cx) * r.m; y = r.Hy + r.ey * A + r.ny * D - r.Cy; q.X = x * r.ci - y * r.si; q.Y = x * r.si + y * r.ci;
  },
  /* battement de méduse : contraction brève, relâche longue */
  pouls(h) { h -= floor(h); return h < .24 ? sin(h / .24 * PI / 2) : (1 - (h - .24) / .76) ** 1.7; },

  /* ---------------------------------------------------------------- peuplement */
  seme(id) {
    const z = FAUNE[id] || {}, R = graine(ZONES[id].graine * 313), L = this.L = []; this.sol = []; this.loin = []; this.calme = 0;
    for (const b of z.boules || []) this.loin.push(new Boule(b, R)); for (const p of z.passants || []) this.loin.push(new Passant(p, R, ZONES[id].w)); this.loin.sort((a, b) => a.par - b.par);
    for (const [n, x, y, t, nb, fc] of z.meduses || []) for (let i = 0; i < nb; i++) L.push(new Meduse({ n, x: x + (nb > 1 ? (R() - .5) * 460 : 0), y: y + (nb > 1 ? (R() - .5) * 300 : 0), long: t * (.7 + R() * .5), br: .12 + R() * .25, pale: 1, ...(fc ? { feu: [0, 0, t * .7], fc } : {}) }));
    for (const b of z.bancs || []) L.push(new Banc(b, R));
    for (const [n, x, y, t, nb, ray] of z.seuls || []) for (let i = 0; i < nb; i++) L.push(new Flaneur({ n, x, y, t, ray: ray || 420 }, R));
    for (const [n, x, y, t] of z.hippos || []) L.push(new Hippo({ n, x, y, t }, R)); for (const [x, y, t] of z.crabes || []) this.sol.push(new Crabe({ x, y, t }, R));
    let a = 0, av = -999; if (z.clowns) for (const p of Monde.plantes) if (p.n === 'anemone_bleue' && a < z.clowns && p.x > av + 260) { av = p.x; a++; for (let i = 0; i < 3; i++) L.push(new Clown(p, R)); }
  },
  maj(dt, t) {
    const E = Jeu.e, v = hypot(E.vx, E.vy); this.calme = v < 45 && !E.fr && Jeu.etat === 'jeu' ? this.calme + dt : 0;
    this.peur = 78 + v * .24 + (E.fr || E.perc || E.zip || E.feu > 0 ? 150 : 0); this.noir = Jeu.betes.filter(b => !b.fini && !b.proche && abs(b.x - E.x) < 1500); // ce qui fait fuir
    const w = G.vue(), X = w[0] + 900, Y = w[1] + 900, pres = a => a.partout || (abs(a.x - G.cam.x) < X && abs(a.y - G.cam.y) < Y); for (const a of this.L) if (pres(a)) a.maj(dt, t); for (const a of this.sol) if (pres(a)) a.maj(dt, t); for (const a of this.loin) a.maj(dt, t);
  },
  dessine() { const w = G.vue(), gr = Jeu.encreMonde * .4; for (const a of this.L) if (a.partout || (abs(a.x - G.cam.x) < w[0] + 200 && abs(a.y - G.cam.y) < w[1] + 200)) a.dessine(gr, w); G.reset(); },
  dessineSol() { const w = G.vue(), gr = Jeu.encreMonde * .4; for (const a of this.sol) if (abs(a.x - G.cam.x) < w[0] + 100 && abs(a.y - G.cam.y) < w[1] + 100) a.dessine(gr); G.reset(); },
  lum() { for (const a of this.L) if (a.feu) a.lum(); }, lueur() { for (const a of this.L) if (a.feu) a.lueur(); },
  dessineLoin() { const br = Jeu.teinteBrume(); for (const a of this.loin) { G.debut(a.par, br); a.dessine(); G.fin(); } },
  /* l'animal le plus proche, pour le regard d'Ellike */
  voisin(x, y, d) { let m = null; for (const a of this.L) { if (a.p) { if (abs(a.x - x) > 1100) continue; for (const p of a.p) { const l = hypot(p.x - x, p.y - y); if (l < d) { d = l; m = p; } } } else { const l = hypot(a.x - x, a.y - y); if (l < d) { d = l; m = a; } } } return m; },
  neuf: (x, y, R) => ({ x, y, vx: (R() - .5) * 60 + 20, vy: 0, ph: R() * 6, g: R(), d: 1, sens: 1, pi: 0, co: 0, am: .5, pe: 0, cad: .85 + R() * .3 }),
  /* nage d'un poisson : quelques coups de queue, puis il se laisse glisser ; il se retourne en pivotant au lieu de basculer d'un coup */
  nage(p, dt, ax, ay, v0, vmax) {
    p.g -= dt; if (p.g < 0) { p.pousse = !p.pousse; p.g = p.pousse ? hasard(.5, 1.3) : hasard(.35, 1.1); }
    const ef = p.pe > .12 || p.pousse, sp = hypot(p.vx, p.vy) || 1, av = (v0 * (1 + p.pe * 3.4) * (ef ? 1.35 : .5) - sp) / sp * (ef ? 2.6 : .7); p.vx += (ax + p.vx * av) * dt; p.vy += (ay + p.vy * av - p.vy * 1.1) * dt; const s = hypot(p.vx, p.vy), M = vmax * (1 + p.pe * 2.2); if (s > M) { p.vx *= M / s; p.vy *= M / s; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.pe = max(0, p.pe - dt * .9); if (abs(p.vx) > 9) p.sens = sign(p.vx); const q = dt * (5 + p.pe * 9); p.d += clamp(p.sens - p.d, -q, q);
    const pi = clamp(p.vy / (abs(p.vx) + 50), -.75, .75) + (p.pique || 0), an = p.pi; p.pi = vers(p.pi, pi, 5 + p.pe * 6, dt); p.co = vers(p.co, clamp((an - p.pi) / max(dt, .004) * .12, -.5, .5), 8, dt);
    p.am = vers(p.am, ef ? .75 + min(.5, s * .0016) + p.pe * .4 : .22, ef ? 6 : 2.4, dt); p.ph += dt * (3 + s * .05 + p.am * 4) * p.cad;
  },
  /* fuir, éviter la roche. Renvoie l'alarme ressentie. */
  fuit(p, F, r = 1) {
    const E = Jeu.e, R = this.peur * r; let a = 0, dx = p.x - E.x, dy = p.y - E.y, d = hypot(dx, dy) + .1; if (d < R) { const k = 1 - d / R; F[0] += dx / d * k * 1500; F[1] += dy / d * k * 1300; if (this.peur > 130) a = k; }
    for (const b of this.noir) { dx = p.x - b.x; dy = p.y - b.y; if (abs(dx) > 150 || abs(dy) > 150) continue; d = hypot(dx, dy) + .1; if (d < 150) { const k = 1 - d / 150; F[0] += dx / d * k * 1100; F[1] += dy / d * k * 1000; a = max(a, k * .7); } }
    const s = Monde.dist(p.x + p.vx * .35, p.y + p.vy * .35) + 42; if (s > 0) { const n = Monde.norm(p.x, p.y); F[0] += n[0] * s * 16; F[1] += n[1] * s * 16; } return a;
  },
};

/* ------------------------------------------------------------------ banc : chacun garde sa distance, suit ses voisins, et la peur court de l'un à l'autre */
class Banc {
  constructor(b, R) {
    Object.assign(this, { x0: b.x, y0: b.y, n: b.s, t: b.t, ph: R() * 6, partout: 1, x: b.x, y: b.y, va: b.va || 560 }); const l = 38 * sqrt(b.n) * b.t / 52;
    this.p = Array.from({ length: b.n }, () => { const a = R() * TAU, r = sqrt(R()) * l, ox = cos(a) * r * 1.5, oy = sin(a) * r * .7; return { ...Faune.neuf(b.x + ox, b.y + oy, R), ox, oy, z: R(), k: .84 + R() * .34, cur: R() }; }).sort((a, b) => a.z - b.z);
  }
  maj(dt, t) {
    this.ph += dt * .11; const cx = this.x = this.x0 + sin(this.ph) * this.va, cy = this.y = this.y0 + sin(this.ph * 1.7) * 130; if (abs(cx - G.cam.x) > G.vue()[0] + 900) return;
    const P = this.p, D = this.t * 1.15, E = Jeu.e, F = [0, 0], et = 1 + .25 * sin(t * .23 + this.ph), cu = Faune.calme > 2.6;
    for (const p of P) {
      F[0] = (cx + p.ox * et - p.x) * .55; F[1] = (cy + p.oy / et - p.y) * .8; let mx = 0, my = 0, n = 0, al = 0;
      for (const q of P) { const dx = p.x - q.x, dy = p.y - q.y; if (q === p || abs(dx) > 130 || abs(dy) > 100) continue; const d = hypot(dx, dy) + .1; if (d < D) { const k = (1 - d / D) * 300; F[0] += dx / d * k; F[1] += dy / d * k * 1.3; } mx += q.vx; my += q.vy; n++; if (q.pe > al) al = q.pe; }
      if (n) { F[0] += (mx / n - p.vx) * 1.5; F[1] += (my / n - p.vy) * 1.5; }
      if (cu && p.cur > .7 && hypot(p.x - E.x, p.y - E.y) < 520) { const a = p.cur * 40 + t * .45 * (p.cur > .8 ? 1 : -1), r = 128 + p.cur * 60; F[0] = F[0] * .2 + (E.x + cos(a) * r - p.x) * 2.4; F[1] = F[1] * .2 + (E.y + sin(a) * r * .7 - p.y) * 2.4; } // Ellike ne bouge plus : les plus curieux viennent voir
      const peur = Faune.fuit(p, F, cu ? .7 : 1); if (al > .3) p.pe = max(p.pe, al - .16); if (peur > .15) p.pe = max(p.pe, min(1, peur + .35)); Faune.nage(p, dt, F[0], F[1], 62, 150);
    }
  }
  dessine(gr, w) { for (const p of this.p) { if (abs(p.x - G.cam.x) > w[0] + 90 || abs(p.y - G.cam.y) > w[1] + 90) continue; G.etat({ brume: .4 * (1 - p.z), gris: gr, eclat: .2 * (1 - abs(p.d)) + .14 * p.pe * (.5 + .5 * sin(p.ph)) }); Faune.trace(this.n, p.x, p.y, this.t * p.k * (.74 + .4 * p.z), p.d, p.pi * (p.d < 0 ? -1 : 1), p.ph, p.am, p.co); } }
}
/* flâneur : va d'un corail à l'autre, picore, repart */
class Flaneur {
  constructor(o, R) { Object.assign(this, Faune.neuf(o.x + (R() - .5) * 360, o.y + (R() - .5) * 120, R), { n: o.n, t: o.t, ray: o.ray, hx: o.x, hy: o.y, k: .86 + R() * .3, z: .5 + R() * .5 }); this.choisit(); }
  choisit() {
    const C = Monde.plantes.filter(p => p.c === 0 && p.seg && abs(p.x - this.hx) < this.ray && abs(p.y - this.hy) < this.ray * .9 && cos(p.rot) > .4), p = C.length && Math.random() < .75 ? parmi(C) : null;
    this.but = p ? [p.x + hasard(-.4, .4) * p.w, p.y - p.h * hasard(.5, .95), 1] : [this.hx + hasard(-1, 1) * this.ray, this.hy + hasard(-.5, .3) * this.ray, 0]; if (Monde.dist(this.but[0], this.but[1]) > -30) this.but = [this.hx, this.hy, 0]; this.at = hasard(2, 6); this.tr = 0;
  }
  maj(dt, t) {
    const B = this.but, dx = B[0] - this.x, dy = B[1] - this.y, d = hypot(dx, dy) + .1, la = d < 60, F = [dx / d * min(d * 1.6, 130), dy / d * min(d * 1.8, 120)]; this.tr += dt; this.pique = la && B[2] ? .6 * max(0, sin(t * 2.2 + this.k * 30)) ** 3 : 0; if (la) { this.at -= dt; F[0] -= this.vx * 1.6; F[1] -= this.vy * 1.6; }
    if (this.at < 0 || this.tr > 16) this.choisit(); const a = Faune.fuit(this, F, .85); if (a > .2) { this.pe = max(this.pe, a); if (Math.random() < dt * 3) this.choisit(); } Faune.nage(this, dt, F[0], F[1], la ? 14 : 58, 130);
  }
  dessine(gr) { G.etat({ brume: .22 * (1 - this.z), gris: gr, eclat: .16 * (1 - abs(this.d)) }); Faune.trace(this.n, this.x, this.y, this.t * this.k, this.d, this.pi * (this.d < 0 ? -1 : 1), this.ph, this.am, this.co); }
}
/* poisson-clown : ne quitte pas son anémone, s'y cache, ressort voir */
class Clown extends Flaneur {
  constructor(p, R) { super({ n: 'bete_10', x: p.x + sin(p.rot) * p.h * .7, y: p.y - cos(p.rot) * p.h * .8, t: 46, ray: 110 }, R); this.x = this.hx; this.y = this.hy; this.pl = p; this.cache = 0; }
  choisit() { this.but = [this.hx + hasard(-70, 70), this.hy + hasard(-60, 10), 0]; this.at = hasard(.4, 1.6); this.tr = 0; }
  maj(dt, t) {
    const E = Jeu.e, p = this.pl; if (Faune.calme < 1.5 && hypot(E.x - this.hx, E.y - this.hy) < 120 + Faune.peur * .5) this.cache = hasard(1.2, 2.6); if ((this.cache -= dt) <= 0) return super.maj(dt, t);
    this.tr = 0; this.pe = max(this.pe, .12); const bx = p.x + sin(p.rot) * p.h * .4 + (this.k - 1) * 60, by = p.y - cos(p.rot) * p.h * .4; Faune.nage(this, dt, (bx - this.x) * 14 - this.vx * 3, (by - this.y) * 14 - this.vy * 3, 20, 220);
  }
}
/* boule de poissons : une coquille qui tourne dans l'espace, vue de loin */
class Boule {
  constructor(b, R) { Object.assign(this, { par: .7, br: .5, v: .5, ...b, a: R() * 6 }); this.P = Array.from({ length: b.nb }, () => { const h = R() * 2 - 1; return { a: R() * TAU, h, r: sqrt(1 - h * h) * (.72 + R() * .3), v: .8 + R() * .4, ph: R() * 6, k: .8 + R() * .4 }; }); }
  maj(dt) { this.a += dt; }
  dessine() {
    const A = this.a, X = (this.x + sin(A * .09) * this.va) * this.par, Y = this.y * this.par + sin(A * .13 + 1) * 70, v = G.vue(), s0 = sin(A * .21), rx = this.rx * (1 + .3 * s0), ry = this.ry * (1.1 - .2 * s0), sg = sign(this.v); if (abs(X - G.bx) > v[0] + 420 || abs(Y - G.by) > v[1] + 320) return;
    for (let devant = 0; devant < 2; devant++) for (const p of this.P) { const a = p.a + A * this.v * p.v, s = sin(a); if ((s > 0) !== !!devant) continue; const on = sin(A * .7 + p.h * 3), z = s * p.r; G.etat({ brume: this.br + .08 * (1 - z), eclat: max(0, sin(a * 2 + A * .5) - .9) * 2.4 }); Faune.trace(this.n, X + cos(a) * p.r * rx + on * 8, Y + p.h * ry + z * ry * .22 + sin(A * 1.1 + p.ph) * 5, this.t * p.k * (1 + z * .25), -s * sg, s * .12 + on * .08, A * 11 + p.ph, .9); }
  }
}
/* grand animal qui traverse le lointain, seul, suivi d'un petit ou en file */
class Passant {
  constructor(p, R, W) { Object.assign(this, { par: .46, br: .74, v: 26, t: 420, cad: .9, sens: 1, dec: 0, on: 40, suite: 0, ...p }); this.a = this.dec; this.ph = R() * 6; this.W = W; }
  maj(dt) { this.a += dt; this.ph += dt * this.cad * (1 + .35 * sin(this.a * .31)); }
  dessine() {
    const W = this.W * this.par, l = W + G.W + this.t * 3, k = (this.a * this.v) % l - l / 2 + W / 2, S = this.sens, x = S > 0 ? k : W - k, f = this.a * .22, y = this.y * this.par + sin(f) * this.on + sin(this.ph) * this.t * .018; if (abs(x - G.bx) > G.vue()[0] + this.t * (1.2 + this.suite)) return;
    const pi = cos(f) * this.on * .3 / this.v, un = (n, X, Y, t, ph, b) => { G.etat({ brume: b }); if (RIGS[n].libre) Faune.trace(n, X, Y, t, 1, (S > 0 ? 0 : PI) + pi * S, ph, 1, 0, S); else Faune.trace(n, X, Y, t, S, pi * S, ph); };
    if (this.petit) un(this.petit, x - S * this.t * .12 + sin(this.a * .3) * 30, y + this.t * .34 + sin(this.a * .41) * 14, this.t * .42, this.ph * 1.7 + 1, this.br + .04); for (let i = this.suite; i; i--) un(this.n, x - S * this.t * i * .8, y + sin(i * 2.4 + this.a * .5) * this.t * .4, this.t * (1 - i * .08), this.ph + i * 1.9, this.br + .03 * i); un(this.n, x, y, this.t, this.ph, this.br);
  }
}
/* méduse : se propulse à chaque contraction, retombe, et s'écarte quand on la frôle */
class Meduse extends Decor {
  constructor(o) { super(o); this.long = o.long || this.s * max(G.S[this.n].w, G.S[this.n].h); Object.assign(this, { hx: this.x, hy: this.y, ph: hasard(1), vx: 0, vy: 0, rot: -PI / 2 + hasard(-.2, .2), co: 0, monte: 1, my: Math.random() < .5 ? 1 : -1, ray: o.der ? o.der[0] : 170, cad: .4 * (130 / max(90, this.long)) ** .35 }); }
  maj(dt) {
    this.t += dt; const a = floor(this.ph), E = Jeu.e; this.ph += dt * this.cad; const c = this.ph - floor(this.ph), bx = this.hx + sin(this.t * .17 + this.hx) * this.ray - this.x; this.rot = versAngle(this.rot, -PI / 2 + clamp(bx / 260, -.7, .7) + .16 * sin(this.t * .5 + this.hy), .7, dt); if (a !== floor(this.ph)) this.monte = this.y > this.hy - 50 ? 1 : .3;
    if (c < .24) { const f = this.monte * 330 * dt; this.vx += cos(this.rot) * f; this.vy += sin(this.rot) * f; } this.vy += 13 * dt; const q = exp(-.95 * dt); this.vx *= q; this.vy *= q; const dx = this.x - E.x, dy = this.y - E.y, d = hypot(dx, dy) + .1; if (d < 90) { const k = (1 - d / 90) * (200 + hypot(E.vx, E.vy)) * 3 * dt; this.vx += dx / d * k; this.vy += dy / d * k; }
    const s = Monde.dist(this.x, this.y) + 60; if (s > 0) { const n = Monde.norm(this.x, this.y); this.vx += n[0] * s * 4 * dt; this.vy += n[1] * s * 4 * dt; } this.x += this.vx * dt; this.y += this.vy * dt; this.co = vers(this.co, clamp((this.vy * cos(this.rot) - this.vx * sin(this.rot)) * .012 * this.my, -.6, .6), 1.6, dt);
  }
  peint() { G.etat({ brume: this.br, gris: Jeu.encreMonde * .5 }); if (this.pale) G.alpha(.88); Faune.trace(this.n, this.x, this.y, this.long, 1, this.rot, this.ph, 1, this.co, this.my); G.reset(); }
  derriere() { this.peint(); } dessine() { if (this.pale) this.peint(); }
  lueur() { if (this.feu) G.halo(this.x, this.y, this.feu[2] * (1 + .25 * Faune.pouls(this.ph)), this.fc, .42 + .22 * Faune.pouls(this.ph)); }
}
OBJ.meduse = Meduse;
/* hippocampe : se tient droit dans les algues, se laisse bercer, regarde passer */
class Hippo {
  constructor(o, R) { Object.assign(this, o, { hx: o.x, hy: o.y, ph: R() * 9, a: R() * 9, d: 1, sens: 1, vx: 0, vy: 0, co: 0 }); }
  maj(dt) {
    const E = Jeu.e, dx = this.x - E.x, dy = this.y - E.y, d = hypot(dx, dy) + .1; this.a += dt; this.ph += dt * 2.6; this.vx += (this.hx + sin(this.a * .23) * 46 + sin(this.a * .9 + this.hx) * 7 - this.x) * 1.4 * dt; this.vy += (this.hy + sin(this.a * .31 + 2) * 26 - this.y) * 1.4 * dt;
    if (d < 110) { const k = (1 - d / 110) * 400 * dt; this.vx += dx / d * k; this.vy += dy / d * k; } const q = exp(-1.7 * dt); this.vx *= q; this.vy *= q; this.x += this.vx * dt; this.y += this.vy * dt; this.sens = d < 380 ? -sign(dx) || 1 : sin(this.a * .12 + this.hx) > 0 ? 1 : -1; this.d += clamp(this.sens - this.d, -dt * 2.4, dt * 2.4); this.co = vers(this.co, clamp(-this.vx * .006, -.5, .5), 2.4, dt);
  }
  dessine(gr) { G.etat({ brume: .1, gris: gr }); Faune.trace(this.n, this.x, this.y, this.t, this.d, sin(this.a * .7) * .06 + clamp(this.vx * .004, -.3, .3), this.ph, 1, this.co * (this.d < 0 ? -1 : 1)); }
}
/* crabe : trottine de côté, s'arrête, lève les pinces si on approche, détale si on insiste */
class Crabe {
  constructor(o, R) { Object.assign(this, o, { hx: o.x, ph: R() * 9, at: R() * 3, v: 0, but: o.x, lev: 0, rot: 0 }); this.y = this.py = sol(o.x, o.y); }
  maj(dt) {
    const E = Jeu.e, dx = this.x - E.x, d = hypot(dx, this.y - E.y), peur = d < 120; this.lev = vers(this.lev, d < 210 ? 1 : 0, 5, dt); if (peur) { this.but = this.x + (sign(dx) || 1) * 150; this.at = 0; } else if ((this.at -= dt) < 0 && abs(this.but - this.x) < 8) { this.but = this.hx + hasard(-150, 150); this.at = hasard(1.2, 4.5); }
    const ec = this.but - this.x; this.v = vers(this.v, abs(ec) < 6 || this.at > 0 ? 0 : sign(ec) * (peur ? 170 : 46), 9, dt); const nx = this.x + this.v * dt, ny = sol(nx, this.py - 40); if (abs(ny - this.py) < 26) { this.x = nx; this.py = ny; } else this.but = this.x;
    this.rot = vers(this.rot, clamp(atan2(sol(this.x + 16, this.py - 40) - sol(this.x - 16, this.py - 40), 32), -.6, .6), 9, dt); this.y = vers(this.y, this.py, 18, dt); this.ph += dt * (1.4 + abs(this.v) * .16);
  }
  dessine(gr) { const m = min(1, abs(this.v) / 40), r = RIGS.reine_00; G.etat({ gris: gr }); if (!r.N) Faune.prepare(r, G.S.reine_00); r.N.forEach((N, i) => { N.am = i < 2 ? (i ? -1 : 1) * (.12 + .3 * this.lev) : .05 + .36 * m; }); Faune.trace('reine_00', this.x, this.y + 7 - abs(sin(this.ph * 1.5)) * 2.6 * m, this.t, 1, this.rot, this.ph); }
}

/* ------------------------------------------------------------------ qui vit où. t : taille à l'écran. par : profondeur du plan (1 = celui d'Ellike) */
const FAUNE = {
  anse: {
    bancs: [{ x: 2400, y: 900, n: 28, s: 'poisson_encre_1', t: 66 }, { x: 3300, y: 1300, n: 13, s: 'poisson_rouge', t: 74 }, { x: 1700, y: 700, n: 12, s: 'poisson_raye', t: 78 }, { x: 900, y: 760, n: 18, s: 'bete_10', t: 46, va: 420 }, { x: 4400, y: 900, n: 16, s: 'poisson_rose', t: 76 }],
    boules: [{ n: 'poisson_encre_1', x: 3000, y: 760, nb: 90, rx: 210, ry: 120, t: 25, va: 900, par: .62, br: .56 }], clowns: 5,
    passants: [{ n: 'reine_02', petit: 'bete_19', y: 820, t: 430, v: 22, cad: .8, dec: 60 }, { n: 'bete_07', y: 420, t: 130, v: 74, cad: 3.4, on: 70, suite: 2, dec: 12, par: .58, br: .66, sens: -1 }, { n: 'vie_02', y: 1150, t: 150, v: 24, cad: 1.7, dec: 70, par: .74, br: .4 }],
    seuls: [['poisson_raye', 2150, 1250, 92, 2], ['poisson_rose', 3700, 1050, 88, 2], ['poisson_rouge', 2900, 1700, 84, 2], ['poisson_raye', 4700, 1250, 88, 2], ['poisson_rouge', 1150, 1080, 78, 2]],
    meduses: [['animal_01', 2000, 520, 150, 3], ['animal_01', 4050, 480, 140, 2], ['bete_08', 3050, 620, 110, 2]], hippos: [['vie_03', 2620, 1780, 92], ['vie_04', 3480, 1640, 84], ['vie_04', 1620, 1500, 78]], crabes: [[2240, 1800, 62], [2780, 1800, 54], [3180, 1780, 66], [4420, 1300, 58], [980, 1150, 50]],
  },
  foret: {
    bancs: [{ x: 1800, y: 1200, n: 20, s: 'bete_02', t: 62 }, { x: 3300, y: 800, n: 26, s: 'poisson_encre_1', t: 62 }, { x: 5000, y: 1900, n: 15, s: 'animal_11', t: 58 }, { x: 4400, y: 600, n: 14, s: 'bete_02', t: 66 }],
    boules: [{ n: 'bete_02', x: 2900, y: 1150, nb: 70, rx: 190, ry: 130, t: 28, va: 800, par: .64, br: .5 }],
    passants: [{ n: 'animal_15', y: 900, t: 300, v: 34, cad: 1.5, par: .6, br: .62, on: 80, suite: 1, dec: 40 }, { n: 'tortue', y: 1300, t: 210, v: 20, cad: 1.3, par: .7, br: .46, dec: 100, sens: -1 }],
    seuls: [['poisson_raye', 2100, 1500, 84, 2], ['poisson_encre_0', 3500, 1450, 92, 2], ['bete_02', 4700, 2100, 74, 3], ['poisson_rose', 1200, 900, 80, 2]], hippos: [['vie_04', 2200, 1780, 88], ['hippocampe', 3050, 1620, 104], ['vie_04', 4250, 1950, 84], ['hippocampe', 5150, 2180, 96]], meduses: [['bete_08', 3600, 620, 110, 2]], crabes: [[1900, 1700, 54], [3350, 1600, 58], [4700, 2250, 60]],
  },
  epave: {
    bancs: [{ x: 600, y: 1330, n: 16, s: 'poisson_encre_0', t: 66, va: 320 }, { x: 2900, y: 430, n: 16, s: 'poisson_encre_1', t: 54, va: 380 }], passants: [{ n: 'bete_00', y: 900, t: 300, v: 40, cad: 2, par: .44, br: .72, dec: 30 }, { n: 'bete_00', y: 1800, t: 220, v: 34, cad: 2.2, par: .5, br: .7, dec: 90, sens: -1 }],
    seuls: [['poisson_encre_0', 1750, 1500, 82, 2, 260], ['poisson_rouge', 2700, 1580, 74, 2, 260], ['poisson_encre_0', 3750, 1520, 82, 2, 300], ['poisson_rouge', 2300, 890, 70, 2, 260], ['poisson_raye', 3800, 840, 74, 2, 260]], meduses: [['bete_08', 5100, 1950, 120, 2, [.95, .4, .5]]], crabes: [[1700, 1700, 54], [2760, 1780, 54], [3600, 1740, 58]],
  },
  tombant: {
    bancs: [{ x: 1500, y: 1500, n: 22, s: 'poisson_encre_1', t: 58, va: 300 }, { x: 1300, y: 2700, n: 20, s: 'poisson_encre_0', t: 66, va: 340 }, { x: 1560, y: 3600, n: 18, s: 'poisson_encre_1', t: 54, va: 280 }], seuls: [['poisson_encre_0', 1300, 1150, 86, 2, 300], ['poisson_encre_0', 1600, 4150, 86, 2, 240]],
    boules: [{ n: 'poisson_encre_1', x: 1500, y: 2050, nb: 80, rx: 170, ry: 120, t: 26, va: 260, par: .66, br: .5 }], meduses: [['reine_04', 1500, 1750, 150, 2, [.25, .55, 1]], ['reine_04', 1350, 3050, 170, 2, [.3, .6, 1]], ['animal_01', 1560, 2250, 130, 3, [.4, .75, 1]], ['reine_04', 1450, 4250, 150, 1, [.25, .55, 1]]],
  },
};
