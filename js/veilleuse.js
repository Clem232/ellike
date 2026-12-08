'use strict';
/* Les veilleuses de l'anse : petites lumières au bout d'une tige. Ellike n'est pas faite comme elles (voir ellike.js). */
const BRAISE = [1, .62, .27];
class Veilleuse {
  constructor(x, y, o = {}) { Object.assign(this, { x, y, vx: 0, vy: 0, face: 1, a: -PI / 2, k: 1, teinte: 'azur', teinte2: null, mue: 0, lueur: null, dort: 0, humeur: '', t: hasard(10), clin: hasard(1, 4), regard: [0, 0], gris: 0, bat: 0 }, o); this.man = new Corde(5, 12.5 * this.k); this.r1 = new Corde(9, 8.5 * this.k); this.r2 = new Corde(9, 9.5 * this.k); this.an = { x, y: y - 60 * this.k, vx: 0, vy: 0 }; this.anF = null; this.ph = hasard(6); }
  anime(dt) {
    const k = this.k, sp = hypot(this.vx, this.vy); this.t += dt; this.bat += dt * (2.2 + sp * .03); this.clin -= dt; if (this.clin < -.13) this.clin = hasard(1.6, 5);
    const q = sp / 330, tx = this.vx / 330 * 1.5, ty = this.vy / 330 * 1.35 - .62; if (hypot(tx, ty) > .12) this.a = versAngle(this.a, this.dort > .5 ? -PI / 2 + .5 * this.face : atan2(ty, tx), 7.5, dt); this.q = q;
    const hx = cos(this.a), hy = sin(this.a); this.tx = this.x + hx * 13 * k; this.ty = this.y + hy * 13 * k + sin(this.t * 1.7 + this.ph) * 1.6;
    const bx = -hx, by = -hy, cx = this.x + bx * 1, cy = this.y + by * 1; this.man.maj(cx, cy, bx, by, 11, dt, .9 + q * 2, this.t, this.ph); const M = this.man.P, n = 8, ex = M[n], ey = M[n + 1]; let dx = M[n] - M[n - 2], dy = M[n + 1] - M[n - 1]; const l = hypot(dx, dy) || 1; dx /= l; dy /= l;
    this.r1.maj(ex - dy * 10 * k - dx * 8, ey + dx * 10 * k - dy * 8, dx * .4, dy * .4 + .35, 5, dt, 2.4 + q * 2, this.t, this.ph); this.r2.maj(ex + dy * 10 * k - dx * 8, ey - dx * 10 * k - dy * 8, dx * .4, dy * .4 + .35, 5, dt, 2.4 + q * 2, this.t * .93, this.ph + 2);
    const rot = this.rotT = ecartAngle(-PI / 2, this.a) * .5, c = cos(rot), s = sin(rot), f = this.face, lx = 31 * k * f, ly = (-54 + (this.dort > .5 ? 40 : 0)) * k; this.sx = this.tx + (-3 * f * k) * c + 19 * k * s; this.sy = this.ty - 19 * k * c + (-3 * f * k) * s; const gx = this.tx + lx * c - ly * s, gy = this.ty + lx * s + ly * c, A = this.an;
    if (this.anF) { A.x = this.anF[0]; A.y = this.anF[1]; A.vx = A.vy = 0; } else { A.vx += (gx - A.x) * 260 * dt; A.vy += (gy - A.y) * 260 * dt; const e = exp(-13 * dt); A.vx *= e; A.vy *= e; A.x += A.vx * dt; A.y += A.vy * dt; if (hypot(A.x - gx, A.y - gy) > 60 * k) { A.x = vers(A.x, gx, 20, dt); A.y = vers(A.y, gy, 20, dt); } }
  }
  corps(n, al) {
    const k = this.k, f = this.face, pulse = 1 + .13 * sin(this.bat * 2.6) * min(1, .35 + this.q); G.alpha(al * (this.transp ?? 1));
    G.bande('el_ruban_' + n, this.r1.P, 13 * k); G.bande('el_ruban_' + n, this.r2.P, 13 * k);
    const bat = sin(this.bat * 2.6 + .8) * (.3 + this.q * .5), N = 'el_nageoire_' + n, sc = .36 * k, hx = cos(this.a), hy = sin(this.a);
    G.spr(N, this.x - hy * 11 * k * f, this.y + hx * 11 * k * f, sc * -f, sc, this.a + PI / 2 + (.5 + bat) * -f * -1, .08, .4);
    G.bande('el_corps_' + n, this.man.P, 57 * k * pulse, f < 0);
    G.spr('el_tete_' + n, this.tx, this.ty, .345 * k * f * (1 + .02 * sin(this.t * 2)), .345 * k, this.rotT);
    G.spr(N, this.x + hy * 9 * k * f - hx * 4, this.y - hx * 9 * k * f - hy * 4, sc * f * -1, sc * .95, this.a + PI / 2 + (.6 - bat) * f - .2 * f, .08, .4);
  }
  dessine() {
    const k = this.k, f = this.face, c = cos(this.rotT), s = sin(this.rotT), A = this.an; G.etat({ gris: this.gris, eclat: this.eclat || 0 });
    const P = (x, y) => [this.tx + x * f * k * c - y * k * s, this.ty + x * f * k * s + y * k * c];
    this.corps(this.teinte, 1); if (this.teinte2 && this.mue > 0) { G.etat({ wash: 1 - this.mue }); this.corps(this.teinte2, 1); G.etat({ wash: 0 }); } G.alpha(1);
    // visage
    const gx = this.regard[0] * 2.2, gy = this.regard[1] * 2, clos = this.dort > .4 || this.clin < 0 || this.humeur === 'mal', joie = this.humeur === 'joie', es = .37 * k;
    for (const [ex, e2] of [[1, .94], [17.5, 1]]) { const p = P(ex + gx * f, 2 + gy); G.spr(clos ? 'el_oeil_clos' : joie ? 'el_oeil_joie' : 'el_oeil', p[0], p[1], es * f * e2 * (clos || joie ? .95 : 1), es * e2, this.rotT); }
    for (const jx of [-5, 21.5]) { const p = P(jx, 9); G.alpha(.75); G.spr('el_joue', p[0], p[1], .26 * k, .26 * k, this.rotT); } G.alpha(1);
    const b = P(9.6 + gx * f, 10 + gy); G.spr('el_bouche', b[0], b[1], .3 * k, .3 * k * (this.humeur === 'oh' ? 1.5 : 1), this.rotT);
    // tige et anneau
    const mx = (this.sx + A.x) / 2 - (A.y - this.sy) * .28 * f, my = (this.sy + A.y) / 2 + (A.x - this.sx) * .28 * f - 8 * k, d = hypot(A.x - mx, A.y - my) || 1, r = 14 * k, ax = A.x - (A.x - mx) / d * r, ay = A.y - (A.y - my) / d * r, T = []; for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; T.push(u * u * this.sx + 2 * u * t * mx + t * t * ax, u * u * this.sy + 2 * u * t * my + t * t * ay); }
    G.bande('el_tige', T, t => (6.5 - 2.5 * t) * k); G.spr('el_anneau', A.x, A.y, .4 * k, .4 * k, sin(this.t) * .1); G.reset();
  }
  lueurs(c = this.lueur, f = 1) { if (!c) return; const A = this.an, v = 1 + .08 * sin(this.t * 7) + .05 * sin(this.t * 13.3), k = this.k; G.halo(A.x, A.y, 210 * k * v * f, c, .13); G.halo(A.x, A.y, 60 * k * v * f, c, .6); G.halo(A.x, A.y, 15 * k * v * f, mix3(c, [1, 1, .9], .65), 1, 'fx_point'); G.halo(A.x, A.y, 9 * k * f, [1, 1, .92], 1, 'fx_point'); }
}
