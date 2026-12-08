'use strict';
/* Objets du monde : fanaux, coquilles-mémoire, campanules, ronces, souffleuses, feux de bord, portes, personnages. */
const sol = (x, y) => { let k = 0; while (Monde.dist(x, y) < 0 && k++ < 400) y += 4; while (Monde.dist(x, y) > 0 && k++ < 900) y -= 4; return y; };
const FEUX = { rouge: [1, .3, .24], vert: [.3, .95, .5], blanc: [1, .97, .85] };
class Objet {
  constructor(o) { Object.assign(this, { t: hasard(9), r: 60, v: 0 }, o); if (this.pose) this.y = sol(this.x, this.y); }
  get f() { return Jeu.f[this.id]; } maj(dt) { this.t += dt; } dessine() { } derriere() { } lum() { } lueur() { }
  proche(d = 110) { const E = Jeu.e; return hypot(E.x - this.x, E.y - (this.y + (this.dy || 0))) < d; }
}

class Fanal extends Objet { // point de repos : sa silhouette répond à celle d'Ellike
  constructor(o) { super({ pose: 1, dy: -110, r: 70, ...o }); this.ax = this.x + 52; this.ay = this.y - 178; this.v = this.f ? 1 : 0; }
  get texte() { return Jeu.e.braise ? (this.f ? 'aRepos' : 'aAllume') : null; }
  maj(dt) { super.maj(dt); this.v = vers(this.v, this.f ? 1 : 0, 2.5, dt); if (this.f && Math.random() < dt * 5) Fx.met({ x: this.ax + hasard(-10, 10), y: this.ay + hasard(-8, 10), vy: hasard(-60, -30), vx: hasard(-10, 10), vie: hasard(.7, 1.6), s0: .3, s1: .05, c: BRAISE, add: 1, l: 'l' }); }
  touche() { if (!this.f && Jeu.e.braise) { this.allume(); return true; } }
  agit() { if (Jeu.e.braise) this.allume(); }
  allume() {
    const neuf = !this.f; Jeu.f[this.id] = 1; Jeu.repos = { zone: Monde.id, x: this.x - 20, y: this.y - 110 }; Jeu.e.soigne(); Jeu.e.ressent('joie', 1.4); Jeu.sauve(); Fx.onde(this.ax, this.ay, BRAISE, neuf ? 3.2 : 1.4, neuf ? 1.1 : .6); G.onde(this.ax, this.ay, neuf ? 26 : 12, 560, .9);
    for (let i = 0; i < (neuf ? 9 : 3); i++) Fx.met({ n: 'fx_tache_' + i % 4, x: this.ax + hasard(-190, 190), y: this.ay + hasard(-90, 170), t: -i * .07, vie: 2.4, s0: .2, s1: hasard(.6, 1.3), rot: hasard(6), c: parmi([[1, .78, .42], [.98, .55, .36], [1, .9, .66]]), a: .34, sec: 1, l: 'a' }); UI.note(T('sauve'));
  }
  dessine() { G.spr('fanal_pied', this.x, this.y + 14, .62, .62, sin(this.t * .7) * .008, .42, 1); const b = sin(this.t * 1.1) * .1; G.spr('fanal_anneau', this.ax + b * 10, this.ay, .42, .42, b); }
  lum() { if (this.v > .02) { G.halo(this.ax, this.ay, 620, [1, .72, .45], .85 * this.v); G.halo(this.ax, this.ay, 260, [1, .9, .7], .6 * this.v); } }
  lueur() { if (this.v > .02) { const p = 1 + .07 * sin(this.t * 6); G.halo(this.ax, this.ay, 92 * p, BRAISE, .6 * this.v); G.halo(this.ax, this.ay, 26 * p, [1, .9, .66], this.v, 'fx_point'); } }
}
class Coquille extends Objet { // mémoire
  constructor(o) { super({ pose: 1, r: 40, ...o }); this.s = COQUILLES[this.n]; this.y -= 18; }
  maj(dt) { super.maj(dt); if (this.f) return; if (Math.random() < dt * 3) Fx.met({ x: this.x + hasard(-26, 26), y: this.y + hasard(-20, 20), vy: -26, vie: 1.4, s0: .26, s1: .05, c: [.75, .95, 1], add: 1, l: 'l' }); if (this.proche(54) && !Jeu.scene) Jeu.memoire(this); }
  dessine() { if (this.f) return; const s = G.S[this.s], k = 62 / max(s.w, s.h); G.spr(this.s, this.x, this.y + sin(this.t * 1.6) * 5 - 6, k, k, .3 + sin(this.t * .9) * .12); }
  lum() { if (!this.f) G.halo(this.x, this.y, 230, [.6, .85, 1], .7); }
  lueur() { if (!this.f) G.halo(this.x, this.y, 70 + 8 * sin(this.t * 2), [.5, .8, .95], .4); }
}
const COQUILLES = ['coquille_spire', 'animal_04', 'bete_03', 'animal_12', 'reine_07', 'animal_10', 'animal_09'];
class GoutteCorail extends Objet {
  constructor(o) { super({ r: 40, ...o }); }
  maj(dt) { super.maj(dt); if (!this.f && this.proche(54) && !Jeu.scene) { Jeu.f[this.id] = 1; const E = Jeu.e; E.pvMax++; E.soigne(); E.ressent('joie', 1.6); Fx.eclosion(this.x, this.y, [[1, .5, .42], [1, .75, .6], [.9, .3, .4]], 1.6); G.onde(this.x, this.y, 30, 600, 1); UI.annonce(T('coeur'), T('coeurS')); UI.vie(); Jeu.sauve(); } }
  dessine() { if (!this.f) G.spr('goutte_corail', this.x, this.y + sin(this.t * 1.4) * 7, .56 * (1 + .04 * sin(this.t * 3)), .56, sin(this.t) * .1); }
  lum() { if (!this.f) G.halo(this.x, this.y, 260, [1, .6, .55], .8); }
  lueur() { if (!this.f) G.halo(this.x, this.y, 80, [1, .42, .36], .5); }
}
class Campanule extends Objet { // sonne et s'ouvre quand on la frappe
  constructor(o) { super({ r: 52, dy: 40, ...o }); this.v = this.f ? 1 : 0; this.sw = 0; this.sv = 0; }
  touche(d, a) { this.sv += 4 * (sign(cos(a)) || 1); if (!this.f) { Jeu.f[this.id] = 1; Jeu.arret(.06); Jeu.secoue(6); Fx.eclosion(this.x, this.y + 40, [[.95, .75, .95], [1, .9, .7], [.75, .6, .9]], 1); Fx.onde(this.x, this.y + 30, [1, .85, 1], 2, .9); G.onde(this.x, this.y + 30, 18, 520, .8); Jeu.compte('campanule'); } return true; }
  maj(dt) { super.maj(dt); this.v = vers(this.v, this.f ? 1 : 0, 3, dt); this.sv += (-this.sw * 60 - this.sv * 3) * dt; this.sw += this.sv * dt; if (this.f && Math.random() < dt * 3) Fx.met({ x: this.x + hasard(-12, 12), y: this.y + 50, vy: 30, vx: hasard(-10, 10), vie: 2, s0: .22, s1: .04, c: [1, .85, .6], add: 1, l: 'l' }); }
  dessine() { const a = this.sw + sin(this.t * .9) * .06, h = this.h || 130, P = []; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push(this.x + sin(t * 2.6) * 40 * (1 - t) + sin(this.t * .9) * 3 * t, this.y - h + h * t); } G.bande('tige_verte', P, 11); G.spr('campanule', this.x, this.y - 6, .62 * (1 + .16 * this.v), .62 * (1 - .05 * this.v), a, .5, .03); }
  lum() { G.halo(this.x, this.y + 40, 200, [1, .8, .9], .35 + .5 * this.v); }
  lueur() { if (this.v > .02) G.halo(this.x, this.y + 56, 60, [1, .78, .5], .6 * this.v); }
}
class Rideau extends Objet { // tentacules qui barrent un passage, relevés par un drapeau
  constructor(o) { super(o); this.v = this.ouvert() ? 1 : 0; Jeu.murs.push({ x0: o.x, y0: o.y, x1: o.x, y1: o.y2, r: 26, on: () => !this.ouvert() }); }
  ouvert() { return Jeu.f[this.cle]; }
  maj(dt) { super.maj(dt); this.v = vers(this.v, this.ouvert() ? 1 : 0, 1.8, dt); }
  dessine() { const H = this.y2 - this.y; for (let i = 0; i < 6; i++) { const x = this.x + (i - 2.5) * 14, h = (H + 40) * (1 - .82 * this.v) * (1 + .06 * sin(i * 3)), bas = i % 2; G.teinte(.95, .8 + .03 * i, .95); G.plante(i % 3 ? 'corail_05' : 'corail_04', x, bas ? this.y - 20 : this.y2 + 20, h * (bas ? .9 : 1), bas ? PI : 0, sin(this.t * 1.3 + i) * .14, 7, bas ? 1 : -1); } G.reset(); }
}
class Ronce extends Objet { // barrière d'encre à couper
  constructor(o) { super({ pv: 3, r: 40, ...o }); this.n = max(2, round(hypot(o.x2 - o.x, o.y2 - o.y) / 110)); this.x0 = o.x; this.y0 = o.y; this.x = (o.x + o.x2) / 2; this.y = (o.y + o.y2) / 2; Jeu.murs.push({ x0: o.x, y0: o.y, x1: o.x2, y1: o.y2, r: 20, on: () => !this.f }); this.ecl = 0; this.fin = this.f ? 1 : 0; }
  pres(x, y, r) { const vx = this.x2 - this.x0, vy = this.y2 - this.y0, t = clamp(((x - this.x0) * vx + (y - this.y0) * vy) / (vx * vx + vy * vy)); return hypot(x - this.x0 - vx * t, y - this.y0 - vy * t) < r + 22; }
  touche(d, a) { if (this.f) return false; this.pv -= d; this.ecl = 1; Jeu.arret(.04); Jeu.secoue(4); Fx.encre(this.x, this.y, 6, 260); Fx.etincelles(this.x, this.y, 8, a, 2, 300); if (this.pv <= 0) { Jeu.f[this.id] = 1; for (let i = 0; i <= 4; i++) Fx.encre(lerp(this.x0, this.x2, i / 4), lerp(this.y0, this.y2, i / 4), 5, 200, 1.1); Fx.eclosion(this.x, this.y, [[.6, .85, .5], [.95, .9, .5], [.4, .75, .7]], 1.2); if (this.quand) this.quand(); } return true; }
  maj(dt) { super.maj(dt); this.ecl = max(0, this.ecl - dt * 6); this.fin = vers(this.fin, this.f ? 1 : 0, 3, dt); }
  dessine() {
    if (this.fin > .97) return; G.etat({ eclat: this.ecl, wash: this.fin }); const m = this.n * 4, vx = this.x2 - this.x0, vy = this.y2 - this.y0, l = hypot(vx, vy);
    for (const s of [-1, 1]) for (let k = 0; k < this.n; k++) { const Q = []; for (let i = 0; i <= 5; i++) { const t = (k + i / 5) / this.n, w = sin(t * PI * this.n + this.t * .8 * s) * 15 * s; Q.push(lerp(this.x0, this.x2, t) - vy / l * w, lerp(this.y0, this.y2, t) + vx / l * w); } G.bande('ronce', Q, 46, s < 0); } G.reset();
  }
}
class Fragile extends Objet { // paroi fendue
  constructor(o) { super({ pv: 3, r: 70, ...o }); Jeu.murs.push({ x0: o.x, y0: o.y - (o.l || 40), x1: o.x, y1: o.y + (o.l || 40), r: o.e || 46, on: () => !this.f }); this.ecl = 0; }
  touche(d, a) {
    if (this.f) return false; this.pv -= d; this.ecl = .7; Jeu.arret(.04); Jeu.secoue(6); for (let i = 0; i < 6; i++) Fx.met({ n: 'fx_ecaille', x: this.x + hasard(-30, 30), y: this.y + hasard(-50, 50), vx: hasard(-160, 160), vy: hasard(-140, 60), g: 240, fr: 1.4, vie: 1.1, s0: hasard(.4, 1), s1: .3, rot: hasard(6), vr: hasard(-5, 5), c: this.bois ? [.5, .36, .34] : [.6, .6, .46], plein: 1 });
    if (this.pv <= 0) { Jeu.f[this.id] = 1; Jeu.secoue(14); Fx.bulles(this.x, this.y, 26, 60, 160); Fx.tache(this.x, this.y, [.8, .76, .6], 1.3, 1.6); Jeu.sauve(); } return true;
  }
  maj(dt) { super.maj(dt); this.ecl = max(0, this.ecl - dt * 5); }
  dessine() {
    if (this.f) return; G.etat({ eclat: this.ecl * .6 }); if (this.bois) for (let i = 0; i < 5; i++) G.spr('madrier', this.x + (i % 2) * 8 - 4, this.y - 74 + i * 36, .27 + (i % 3) * .02, .46, (i % 2 ? .08 : -.1));
    else { const P = Monde.z.P; for (const [a, b, k, r] of [[-6, -54, .5, .4], [12, -6, .56, 2], [-8, 46, .52, 4], [4, 84, .44, 1]]) { G.teinte(...mix3(P.bord, P.roc, .4)); G.spr('recif_08', this.x + a, this.y + b, k, k * 1.1, r); } G.teinte(.06, .09, .12, .85); G.spr('fx_trait_0', this.x, this.y - 10, .25, .16, 1.3); G.spr('fx_trait_0', this.x + 10, this.y + 30, .2, .12, 2.1); } G.reset();
  }
}
class Courant extends Objet { // flux ; porté par une souffleuse (sponge) ou un évent
  constructor(o) { super(o); const l = hypot(o.dx, o.dy); this.c = { x: o.x, y: o.y, ux: o.dx / l, uy: o.dy / l, l: o.l, r: o.larg, f: o.force, f0: o.force }; Monde.courants.push(this.c); this.dort = 0; }
  touche() { if (!this.sponge) return false; if (this.dort <= 0) { Fx.onde(this.x, this.y, BRAISE, 1.4, .6); Fx.eclosion(this.x, this.y, [[1, .75, .5], [.95, .5, .5]], .8); Jeu.compte('souffleuse'); } this.dort = 7.5; return true; }
  maj(dt) {
    super.maj(dt); this.dort -= dt; const c = this.c; c.f = vers(c.f, this.dort > 0 ? 0 : c.f0, this.dort > 0 ? 5 : 1.6, dt); const k = c.f / c.f0, v = G.vue(); if (abs(this.x + c.ux * c.l / 2 - G.cam.x) > v[0] + c.l || abs(this.y - G.cam.y) > v[1] + c.l) return; const n = dt * k * c.l * c.r / 2600, a = atan2(c.uy, c.ux);
    for (let i = 0; i < floor(n) + (Math.random() < n % 1 ? 1 : 0); i++) { const l = hasard(0, c.l * .85), t = hasard(-c.r, c.r) * .86, x = c.x + c.ux * l - c.uy * t, y = c.y + c.uy * l + c.ux * t; if (this.sponge || Math.random() < .4) Fx.met({ n: 'fx_trait_0', x, y, vx: c.ux * c.f * .9, vy: c.uy * c.f * .9, fr: .4, vie: hasard(.5, 1), s0: .14, s1: .34, rot: a + PI, c: [.95, 1, .92], a: .26, ap: .25, mur: 1 }); else Fx.bulles(x, y, 1, 4, 0); }
  }
  dessine() { if (!this.sponge) return; const c = this.c, d = this.dort > 0, k = 1 + (d ? -.12 : .07 * sin(this.t * 9)), a = atan2(c.ux, -c.uy); G.etat({ gris: d ? .5 : 0 }); G.plante('recif_04', this.x - c.ux * 70, this.y - c.uy * 70, 210 * k, a, .1 * sin(this.t * 2), 5); G.plante('corail_20', this.x - c.ux * 70 - c.uy * 70, this.y - c.uy * 70 + c.ux * 70, 130 * k, a + .3, .1 * sin(this.t * 2.4), 4); G.plante('corail_06', this.x - c.ux * 70 + c.uy * 80, this.y - c.uy * 70 - c.ux * 80, 120 * k, a - .25, .06 * sin(this.t * 2.1), 4); G.reset(); }
  lum() { if (this.sponge) G.halo(this.x, this.y, 260, [1, .7, .6], .45); }
  lueur() { if (this.sponge && this.dort > 0) G.halo(this.x, this.y, 80 * (.7 + .3 * sin(this.t * (this.dort < 2 ? 16 : 5))), BRAISE, .5); }
}
class FeuDeBord extends Objet {
  constructor(o) { super({ r: 56, ...o }); this.v = this.f ? 1 : 0; this.C = FEUX[o.c]; }
  get texte() { return this.f ? null : 'aAllume'; } agit() { this.touche(); }
  touche() { if (this.f) return false; Jeu.f[this.id] = 1; Fx.onde(this.x, this.y, this.C, 3, 1); G.onde(this.x, this.y, 24, 560, .9); Fx.eclosion(this.x, this.y, [this.C, mix3(this.C, [1, 1, 1], .5)], 1); Jeu.feux(); return true; }
  maj(dt) { super.maj(dt); this.v = vers(this.v, this.f ? 1 : 0, 3, dt); }
  dessine() { G.spr('hublot', this.x, this.y, .66); G.teinte(...this.C, .35 + .5 * this.v); G.spr('fx_tache_0', this.x, this.y, .28); G.reset(); }
  lum() { G.halo(this.x, this.y, 700, this.C, .8 * this.v); G.halo(this.x, this.y, 200, this.C, .3); }
  lueur() { if (this.v > .02) G.halo(this.x, this.y, 120 + 8 * sin(this.t * 4), this.C, .6 * this.v); }
}
class Porte extends Objet {
  constructor(o) { super({ r: 90, ...o }); this.v = this.f ? 1 : 0; Jeu.murs.push({ x0: o.x, y0: o.y - 90, x1: o.x, y1: o.y + 90, r: 40, on: () => !this.f }); }
  get texte() { return this.f ? null : 'aLire'; } agit() { Histoire.dis('porte'); }
  maj(dt) { super.maj(dt); this.v = vers(this.v, this.f ? 1 : 0, 1.2, dt); }
  dessine() { const y = this.y - 200 * this.v; G.spr('porte', this.x, y, .64, .74); Object.keys(FEUX).forEach((c, i) => { G.teinte(...FEUX[c], Jeu.f['feu_' + c] ? 1 : .4); G.spr('fx_tache_1', this.x, y - 50 + i * 48, .1); }); G.reset(); }
  lueur() { Object.keys(FEUX).forEach((c, i) => { if (Jeu.f['feu_' + c]) G.halo(this.x, this.y - 200 * this.v - 50 + i * 48, 36, FEUX[c], .7 * (1 - this.v)); }); }
  lum() { G.halo(this.x, this.y, 260, [.8, .75, .9], .4); }
}
class Seuil extends Objet { // grande coquille qui ferme le puits
  constructor(o) { super({ r: 100, ...o }); this.v = Jeu.f.lampe ? 1 : 0; Jeu.murs.push({ x0: o.x - 90, y0: o.y, x1: o.x + 90, y1: o.y, r: 46, on: () => !Jeu.f.lampe }); }
  maj(dt) { super.maj(dt); this.v = vers(this.v, Jeu.f.lampe ? 1 : 0, 1.4, dt); }
  dessine() { const a = this.v; G.spr('coquille_eventail', this.x + 190 * a, this.y + 70 - 170 * a, .72, .52, 1.1 * a, .5, .8); }
}
class Decor extends Objet { // sprite du décor, légèrement animé
  constructor(o) { super({ s: 1, rot: 0, ax: .5, ay: 1, br: 0, sw: 0, ...o }); }
  maj(dt) { super.maj(dt); if (this.der) { this.x0 ??= this.x; this.y0 ??= this.y; this.x = this.x0 + sin(this.t * .21) * this.der[0]; this.y = this.y0 + sin(this.t * .34 + 1) * this.der[1]; } }
  peint() { G.etat({ brume: this.br, gris: this.gris || Jeu.encreMonde * .5 }); if (this.col) G.teinte(...this.col); G.spr(this.n, this.x, this.y, this.s * (this.flip || 1), this.s * (this.sy || 1), this.rot + sin(this.t * .6 + this.x) * this.sw, this.ax, this.ay); G.reset(); }
  derriere() { if (!this.devant) this.peint(); } dessine() { if (this.devant) this.peint(); }
  lum() { const k = 1 - Jeu.encreMonde; if (this.feu && k > .02) G.halo(this.x + this.feu[0], this.y + this.feu[1], this.feu[2] * 3, [1, .8, .55], .4 * k); }
  lueur() { const k = 1 - Jeu.encreMonde; if (this.feu && k > .02) G.halo(this.x + this.feu[0], this.y + this.feu[1], this.feu[2] * (1 + .05 * sin(this.t * 3)), this.fc || [1, .68, .3], .55 * k); }
}
/* ------------------------------------------------------------------ personnages */
class Habitante extends Objet { // autre veilleuse
  constructor(o) { super({ r: 60, k: 1, face: 1, flotte: 1, ...o }); this.V = new Veilleuse(this.x, this.y, { k: this.k, teinte: this.teinte, lueur: this.c, face: this.face }); this.ox = this.x; this.oy = this.y; if (Jeu.f.lampe) this.endort(true); }
  endort(net) { const V = this.V; V.dort = 1; V.lueur = null; this.va = null; this.ox = this.x; this.oy = sol(this.x, this.y) - 26 * this.k; if (net) { V.gris = 1; this.y = this.oy; } }
  get texte() { return this.V.dort ? 'aLire' : this.dit ? 'aParle' : null; }
  agit() { if (this.V.dort) Histoire.dis('dormeuse'); else if (this.dit) Histoire[this.dit](this); }
  maj(dt) {
    super.maj(dt); const V = this.V, E = Jeu.e; if (V.dort) V.gris = vers(V.gris, 1, 1.2, dt); else { const d = hypot(E.x - this.x, E.y - this.y); if (d < 360) V.face = sign(E.x - this.x) || 1; V.regard = [clamp((E.x - this.x) / 200, -1, 1) * V.face, clamp((E.y - this.y) / 200, -1, 1)]; }
    const tx = this.va ? this.va[0] : this.ox, ty = (this.va ? this.va[1] : this.oy) + (V.dort ? 0 : sin(this.t * 1.1) * 9 * this.flotte), k = V.dort ? .7 : 2.2, nx = vers(this.x, tx, k, dt), ny = vers(this.y, ty, k, dt); V.vx = (nx - this.x) / max(dt, .001); V.vy = (ny - this.y) / max(dt, .001); this.x = nx; this.y = ny; V.x = nx; V.y = ny; V.anime(dt);
  }
  dessine() { this.V.dessine(); } lueur() { if (this.V.lueur) this.V.lueurs(); } lum() { if (this.V.lueur) G.halo(this.V.an.x, this.V.an.y, 220, this.V.lueur, .5); }
}
class Cabestan extends Objet { // bernard-l'ermite
  constructor(o) { super({ pose: 1, dy: -50, r: 70, ...o }); this.fx = -1; } get texte() { return 'aParle'; } agit() { Histoire.cabestan(); }
  maj(dt) { super.maj(dt); this.fx = vers(this.fx, Jeu.e.x > this.x ? 1 : -1, 8, dt); }
  dessine() { const b = sin(this.t * 1.5), k = .56; G.spr('reine_01', this.x, this.y + 8, k * (abs(this.fx) < .15 ? .15 : this.fx), k * (1 + .025 * b), b * .02, .5, 1); }
  lum() { G.halo(this.x, this.y - 50, 280, [1, .85, .7], .7 * Jeu.encreMonde); }
}
class Amarre extends Objet { // tortue entravée
  constructor(o) { super({ r: 100, ...o }); this.gr = Jeu.f.amarre ? 0 : 1; } get texte() { return 'aParle'; } agit() { Histoire.amarre(); }
  maj(dt) { super.maj(dt); this.gr = vers(this.gr, Jeu.f.amarre ? 0 : 1, .8, dt); }
  dessine() { const b = sin(this.t * .9), y = this.y + b * (Jeu.f.amarre ? 12 : 3); G.etat({ encre: this.gr * .52 }); G.spr('reine_08', this.x, y, -.86, .86 * (1 + .015 * b), b * .03 * (1 - this.gr) + .05); G.reset(); }
  lum() { G.halo(this.x, this.y, 340, [.8, .95, .8], .4); }
}
class Nid extends Objet { // nid d'encre : des yeux s'ouvrent, les créatures en sortent par vagues ; rincé, il laisse sa couleur
  constructor(o) { super({ r: 60, port: 400, vg: 0, att: 0, actif: 0, file: [], ...o }); this.v = this.f ? 0 : 1; this.c = this.f ? 1 : 0; this.ou = 0; this.yeux = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, d = 24 + 19 * Math.sqrt(i) * 1.5; return [cos(a) * d * 1.25, sin(a) * d * .85, hasard(.26, .5), hasard(6)]; }); }
  naitre(k) { const E = Jeu.e; let x = this.x, y = this.y; for (let i = 0; i < 24; i++) { const a = hasard(TAU), d = hasard(110, 300), u = this.x + cos(a) * d, w = this.y + sin(a) * d; if (Monde.dist(u, w) < -58 && hypot(u - E.x, w - E.y) > 170) { x = u; y = w; break; } } const g = k === 'gros', b = new BETES[g ? 'barbouille' : k](x, y, g ? { gros: 1 } : {}); b.nid = this; Jeu.surgit(b); const a = atan2(y - this.y, x - this.x), l = hypot(x - this.x, y - this.y); for (let i = 1; i < 7; i++) Fx.met({ n: 'fx_eclat_' + i % 4, x: this.x + cos(a) * l * i / 7, y: this.y + sin(a) * l * i / 7, vie: .6, s0: .22, s1: .06, rot: hasard(6), c: [.05, .07, .13], a: .9, sec: 1 }); }
  maj(dt) {
    super.maj(dt); this.v = vers(this.v, this.f ? 0 : 1 - .24 * this.vg, 2.5, dt); this.c = vers(this.c, this.f ? 1 : 0, 1.5, dt); this.ou = vers(this.ou, this.actif ? 1 : .35, 5, dt); if (this.f || !Jeu.e.braise || Jeu.scene || Jeu.etat !== 'jeu') return;
    const E = Jeu.e, d = hypot(E.x - this.x, E.y - this.y); if (!this.actif) { if (d < this.port && Monde.libre(E.x, E.y, this.x, this.y, 4)) { this.actif = 1; this.att = .55; Jeu.secoue(8); G.onde(this.x, this.y, 22, 560, .8); Fx.encre(this.x, this.y, 16, 420, 1.4); } return; }
    if (d > 1300) { this.actif = this.vg = 0; this.file.length = 0; for (const b of Jeu.betes) if (b.nid === this) b.fini = true; return; }
    if (this.att > 0) { this.att -= dt; if (this.att <= 0) { this.vagues[this.vg++].forEach((k, i) => this.file.push({ k, t: i * .24 })); Jeu.secoue(6); } return; }
    for (const q of this.file) if ((q.t -= dt) <= 0) this.naitre(q.k); this.file = this.file.filter(q => q.t > 0); if (this.file.length) return;
    const n = Jeu.betes.reduce((s, b) => s + (b.nid === this && !b.fini ? 1 : 0), 0); if (this.vg < this.vagues.length) { if (n < 2) this.att = .6; } else if (!n) this.fin();
  }
  fin() { const E = Jeu.e; Jeu.f[this.id] = 1; Jeu.ralentit(.3, .45); Jeu.secoue(14); Fx.eclosion(this.x, this.y, [[.98, .5, .38], [.45, .82, .86], [1, .86, .55], [.75, .6, .92]], 2.6); Fx.onde(this.x, this.y, [1, .9, .7], 3.4, .9); G.onde(this.x, this.y, 34, 800, 1); if (E.pv < E.pvMax) { E.pv++; UI.vie(); } E.recolte(3); UI.note(T('nid')); Jeu.sauve(); }
  derriere() {
    const t = this.t, v = this.v, c = this.c; if (c > .02) [[.98, .55, .42], [.5, .84, .86], [1, .87, .58]].forEach((q, i) => { G.teinte(q[0], q[1], q[2], .5 * c); G.etat({ wash: .35 }); G.spr('fx_tache_' + i, this.x + cos(i * 2.1) * 70, this.y + sin(i * 2.1) * 50, 1.1 * c, 1 * c, i * 1.7 + sin(t * .2 + i) * .06); }); G.reset(); if (v < .03) return;
    for (let i = 0; i < 4; i++) { const s = (1.05 - i * .16) * v * (1 + .05 * sin(t * 1.7 + i * 1.4) + .1 * this.actif * max(0, sin(t * 5 + i))); G.teinte(.05, .07, .14, .5 + i * .13); G.spr('fx_tache_' + i, this.x + sin(t * .5 + i * 2) * 7, this.y + cos(t * .43 + i) * 6, s * 1.15, s * .92, i * 1.9 + t * .05 * (i % 2 ? 1 : -1)); } G.reset();
  }
  dessine() { if (this.v < .1) return; const E = Jeu.e; this.yeux.forEach(([x, y, s, p], i) => { if (i > 8 * this.v) return; const cl = sin(this.t * .9 + p * 3) > .965 ? .1 : 1, a = atan2(E.y - this.y - y, E.x - this.x - x); G.spr('encre_oeil', this.x + x * this.v + cos(a) * 3, this.y + y * this.v + sin(a) * 3, s * (cos(a) > 0 ? -1 : 1), s * this.ou * cl); }); G.reset(); }
  lum() { G.halo(this.x, this.y, 300, [.6, .66, .95], .4 + .4 * this.c); }
}
const OBJ = { nid: Nid, fanal: Fanal, coquille: Coquille, corail: GoutteCorail, campanule: Campanule, rideau: Rideau, ronce: Ronce, fragile: Fragile, courant: Courant, feu: FeuDeBord, porte: Porte, seuil: Seuil, decor: Decor, habitante: Habitante, cabestan: Cabestan, amarre: Amarre };
