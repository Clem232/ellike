'use strict';
/* Créatures prises par l'encre. On ne les tue pas : on les rince, et elles retrouvent leurs couleurs. */
class Bete {
  constructor(x, y, o = {}) { Object.assign(this, { x, y, x0: x, y0: y, vx: 0, vy: 0, r: 30, pv: 3, st: 'erre', t: 0, age: hasard(10), face: -1, ecl: 0, etour: 0, fige: 0, a: 0, secoue: 0, lueurs: 3, poids: 1 }, o); this.pvM = this.pv; }
  get vif() { return !this.fini; }
  get attaque() { return false; } // vrai quand le contact blesse ; frappée à ce moment-là, la créature est contrée
  etat(s) { this.st = s; this.t = 0; }
  voit(d) { const E = Jeu.e, l = hypot(E.x - this.x, E.y - this.y); return !E.mort && !Jeu.scene && l < d && Monde.libre(this.x, this.y, E.x, E.y, 6); }
  /* d : force, a : direction du coup, src : ce qui frappe */
  touche(d, a, src = {}) {
    if (this.fini) return false; const E = Jeu.e, px = this.x - cos(a) * this.r * .7, py = this.y - sin(a) * this.r * .7;
    if (this.garde && this.garde(src)) { Fx.etincelles(px, py, 14, a + PI, 2, 380, [.85, .9, 1]); Fx.met({ n: 'fx_choc_0', x: px, y: py, vie: .14, s0: .12, s1: .36, rot: hasard(6), c: [.85, .92, 1], add: 1, l: 'l' }); if (src.pre !== undefined) { E.fente = null; E.vx = -cos(a) * 300; E.vy = -sin(a) * 300; } Jeu.arret(.05); Jeu.secoue(5); return false; }
    const contre = this.attaque && src.pre !== undefined; if (contre) { d += 1; Jeu.ralentit(.28, .24); Jeu.zoome(.04); Fx.onde(px, py, [1, .95, .8], 1.5, .4); E.recolte(1); Jeu.compte('contre'); }
    const fort = d > 1 || contre, chasse = src.tour || src.perce || src.boule || contre; this.pv -= d; this.ecl = 1; this.secoue = .25;
    if (!this.lourd) { const k = (chasse ? 900 : fort ? 520 : 170) * this.poids; this.vx = cos(a) * k; this.vy = sin(a) * k; this.etour = max(this.etour, (contre ? 1.1 : fort ? .62 : .36) * min(1, this.poids + .25)); this.mur = chasse ? 0 : 1; this.quilles = chasse ? new Set([this]) : null; if (this.apres) this.etat(this.apres); }
    if (!src.perce) { Jeu.arret(contre ? .1 : fort ? .085 : .05); Jeu.secoue(fort ? 9 : 5); if (fort) Jeu.zoome(.025); Jeu.pousseCam(a, fort ? 12 : 6); }
    Fx.choc(px, py, a, fort, this.cols, this.r / 34); if (this.quandTouche) this.quandTouche(a, src); if (this.pv <= 0) this.rince(a); return true;
  }
  rince(a) {
    this.fini = true; Jeu.arret(.1); Jeu.secoue(11); Jeu.zoome(.03); Fx.eclosion(this.x, this.y, this.cols, this.r / 27); Fx.encre(this.x, this.y, 12, 460, this.r / 32); G.onde(this.x, this.y, 18, 620, .6); Fx.bulles(this.x, this.y, 10, this.r, 120); Fx.met({ n: 'fx_choc_1', x: this.x, y: this.y, vie: .2, s0: .3, s1: this.r / 26, rot: hasard(6), c: [1, .95, .85], add: 1, l: 'l' });
    for (let i = 0; i < this.lueurs; i++) { const b = hasard(TAU); Fx.met({ x: this.x, y: this.y, vx: cos(b) * 300, vy: sin(b) * 300, fr: 2.6, vie: 6, s0: .55, s1: .5, c: [1, .8, .45], add: 1, l: 'l', att: .35 + i * .05, vers: () => [Jeu.e.x, Jeu.e.y], fin: () => Jeu.e.recolte(1), plein: 1 }); }
    if (this.vide) return; Jeu.liberes.push(new Libere(this.x, this.y, this.libre, a)); Jeu.rincee(this);
  }
  bouge(dt, fr = 3) { const c = Monde.courant(this.x, this.y); this.vx += c[0] * dt * 2; this.vy += c[1] * dt * 2; const q = exp(-fr * dt); this.vx *= q; this.vy *= q; this.x += this.vx * dt; this.y += this.vy * dt; const n = Monde.pousse(this, this.r * .8); Jeu.pousseMurs(this, this.r * .8); return n; }
  maj(dt) {
    this.age += dt; this.ecl = max(0, this.ecl - dt * 7); this.secoue = max(0, this.secoue - dt); const E = Jeu.e; if (this.traine) this.traine(dt);
    if (this.fige > 0) { this.fige -= dt; this.secoue = .12; return; }
    if (this.etour > 0) return this.vole(dt);
    this.t += dt; this.vit(dt, E); if (this.attaque && hypot(E.x - this.x, E.y - this.y) < this.r * .86 + E.r * .8) E.mal(1, this.x, this.y);
  }
  /* projetée : s'écrase contre la roche, renverse les autres */
  vole(dt) {
    this.etour -= dt; const v = hypot(this.vx, this.vy), a = atan2(this.vy, this.vx), n = this.bouge(dt, 2.7); if (v > 260 && Math.random() < dt * 50) Fx.encre(this.x, this.y, 1, 50, .7);
    if (n && v > 380 && !this.mur && n[0] * cos(a) + n[1] * sin(a) < -.35) { this.mur = 1; this.pv -= 1; this.ecl = 1; this.etour = max(this.etour, .7); const d = -(this.vx * n[0] + this.vy * n[1]); this.vx += n[0] * d * .5; this.vy += n[1] * d * .5; Jeu.secoue(10); Jeu.arret(.05); Fx.choc(this.x - n[0] * this.r, this.y - n[1] * this.r, atan2(n[1], n[0]), true, this.cols, 1.2); Fx.tache(this.x - n[0] * this.r, this.y - n[1] * this.r, this.cols[0], .8, 2.4, 'a'); if (this.pv <= 0) return this.rince(atan2(n[1], n[0])); }
    if (this.quilles && v > 300) for (const b of Jeu.betes) if (!b.fini && !this.quilles.has(b) && !b.proche && hypot(b.x - this.x, b.y - this.y) < b.r + this.r + 6) { this.quilles.add(b); b.touche(1, a, { m: 1, boule: 1 }); }
  }
  eloigne(dt) { const E = Jeu.e; for (const b of [...Jeu.betes, E]) if (b !== this && !b.fini) { const dx = this.x - b.x, dy = this.y - b.y, d = hypot(dx, dy), m = this.r + b.r + (b === E ? 26 : 14); if (d < m && d > 0 && !(b === E && this.attaque)) { this.vx += dx / d * (m - d) * 14 * dt; this.vy += dy / d * (m - d) * 14 * dt; } } }
  /* éclat avant l'attaque : le moment de s'élancer */
  signal(x, y) { Fx.met({ n: 'fx_choc_0', x, y, vie: .26, s0: .05, s1: .3, rot: hasard(6), c: [1, .5, .35], add: 1, l: 'l' }); Fx.onde(x, y, [1, .42, .3], .42, .26); }
  dessine() { const s = this.secoue > 0 ? sin(this.age * 70) * this.secoue * 16 : 0; G.etat({ eclat: this.ecl }); this.peint(this.x + s, this.y); G.reset(); if (this.etour > .5 && !this.lourd) for (let i = 0; i < 3; i++) { const a = this.age * 7 + i * TAU / 3; G.teinte(1, .95, .7, .9); G.spr('fx_ecaille', this.x + cos(a) * this.r * .9, this.y - this.r * 1.1 + sin(a) * 7, .34, .34, a); } G.reset(); }
  lum() { G.halo(this.x, this.y, this.r * 5.5, [.55, .66, .95], .5); }
}
class Barbouille extends Bete { // petite tache qui fonce ; la grosse crache en fin de course et se divise
  constructor(x, y, o = {}) { super(x, y, { r: 30, pv: 3, apres: 'suit', cle: 'barbouille', cols: [[.98, .45, .34], [.4, .78, .86], [1, .86, .6]], libre: parmi(['poisson_rouge', 'poisson_raye', 'bete_10', 'poisson_rose']), ...(o.gros ? { r: 54, pv: 11, lueurs: 6, poids: .5 } : {}), ...o }); this.K = this.gros ? 1.8 : 1; this.hate = hasard(.4, .95); }
  get attaque() { return this.st === 'fonce' && this.etour <= 0; }
  vit(dt, E) {
    if (this.st === 'erre') { const a = this.age * .5 + this.x0, tx = this.x0 + cos(a) * 110, ty = this.y0 + sin(a * 1.6) * 60; this.vx += (tx - this.x) * 1.4 * dt; this.vy += (ty - this.y) * 1.4 * dt; if (abs(this.vx) > 8) this.face = sign(this.vx); if (this.t > .4 && this.voit(this.loin ? 1000 : 470)) this.etat('suit'); }
    else if (this.st === 'suit') { const dx = E.x - this.x, dy = E.y - this.y, d = hypot(dx, dy) || 1; this.face = sign(dx) || 1; const k = d > 600 ? 1000 : d > 230 ? 600 : -160, l = sin(this.age * 1.3 + this.x0) * 170; this.vx += (dx / d * k - dy / d * l) * dt; this.vy += (dy / d * k + dx / d * l) * dt; if (this.t > this.hate && d < 370 && Jeu.betes.reduce((s, b) => s + (b.st === 'gonfle' || b.st === 'fonce' ? 1 : 0), 0) < 2) { this.etat('gonfle'); this.sig = 0; this.hate = hasard(.15, .6); } const l2 = this.loin ? 1100 : 760; if (d > l2 || !this.voit(l2)) this.etat('erre'); }
    else if (this.st === 'gonfle') { const a = atan2(E.y - this.y, E.x - this.x), T = this.gros ? .62 : .46; this.ea = this.t < T - .14 ? a : this.ea; this.vx -= cos(a) * 260 * dt; this.vy -= sin(a) * 260 * dt; if (!this.sig && this.t > T - .2) { this.sig = 1; this.signal(this.x + this.face * 16 * this.K, this.y - 8 * this.K); } if (this.t > T) { this.etat('fonce'); const v = this.gros ? 920 : 880; this.vx = cos(this.ea) * v; this.vy = sin(this.ea) * v; Fx.bulles(this.x, this.y, 5); } }
    else if (this.st === 'fonce') { if (Math.random() < dt * 40) Fx.encre(this.x, this.y, 1, 30, .6 * this.K); if (this.t > .48) { this.etat('souffle'); if (this.gros) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + this.age; Jeu.goutte(this.x, this.y, cos(a) * 300, sin(a) * 300, 13, 0); } Fx.encre(this.x, this.y, 8, 260, 1.3); Jeu.secoue(5); } } } else if (this.t > .5) this.etat('suit'); this.eloigne(dt); this.bouge(dt, this.st === 'fonce' ? 1.2 : 2.8);
  }
  rince(a) { super.rince(a); if (this.gros) for (const s of [-1, 1]) { const b = new Barbouille(this.x, this.y, { pv: 2, vide: 1, lueurs: 2 }); Jeu.surgit(b); b.etour = .5; b.vx = cos(a + s * 1.1) * 420; b.vy = sin(a + s * 1.1) * 420; b.mur = 1; b.nid = this.nid; } }
  peint(x, y) {
    const z = this.K, g = (this.st === 'gonfle' ? 1 + .26 * doux(0, .4, this.t) : this.st === 'fonce' ? .94 : 1) * z, al = this.st === 'fonce' ? 1.2 : 1, f = -this.face, v = this.etour > 0 ? this.age * 9 : this.st === 'fonce' ? clamp(this.vy / 500, -.9, .9) * this.face : clamp(this.vy / 260, -.5, .5) * this.face, k = .42, b = sin(this.age * (this.st === 'gonfle' ? 30 : 8));
    const q = [x + cos(v) * 25 * f * g, y + sin(v) * 25 * f * g]; G.spr('barb_queue', q[0], q[1], .44 * f * z * (1 + .25 * b * .6), .44 * g, v + b * .16, .06, .5); G.spr('barb_corps', x, y, k * f * g * al, k * g / al * (1 + .03 * b), v);
    const ex = x - cos(v) * 15 * f * g + sin(v) * 5 * z, ey = y - sin(v) * 15 * f * g - 7 * g; G.spr('encre_oeil', ex, ey, (this.st === 'gonfle' ? .58 : .44) * f * z, (this.st === 'erre' ? .3 : this.etour > 0 ? .14 : .46) * z, v);
  }
}
class Plume extends Bete { // bec de plume : trace un trait droit et se plante dans la roche
  constructor(x, y, o) { super(x, y, { r: 27, pv: 4, lueurs: 4, apres: 'repos', cle: 'plume', cols: [[.98, .78, .36], [.36, .55, .85], [.95, .95, .85]], libre: parmi(['reine_04', 'bete_17', 'vie_04']), ...o }); this.a = hasard() < .5 ? 0 : PI; this.traits = []; }
  get attaque() { return this.st === 'trace' && this.etour <= 0; }
  vit(dt, E) {
    const d = hypot(E.x - this.x, E.y - this.y), b = atan2(E.y - this.y, E.x - this.x);
    if (this.st === 'vise' && this.t > .68 && !this.sig) { this.sig = 1; this.signal(this.x + cos(this.a) * 50, this.y + sin(this.a) * 50); } if (this.st !== 'vise') this.sig = 0;
    if (this.st === 'erre') { const tx = this.x0 + sin(this.age * .45) * 200, ty = this.y0 + sin(this.age * .8) * 40; this.vx += (tx - this.x) * .9 * dt; this.vy += (ty - this.y) * .9 * dt; this.a = versAngle(this.a, atan2(this.vy * .4, this.vx), 3, dt); if (this.t > .6 && this.voit(600)) this.etat('vise'); }
    else if (this.st === 'vise') { if (this.t < .62) this.a = versAngle(this.a, b, 9, dt); const k = d < 260 ? -520 : d > 430 ? 260 : 0; this.vx += cos(b) * k * dt; this.vy += sin(b) * k * dt; if (this.t > .95) { this.etat('trace'); this.vx = cos(this.a) * 1350; this.vy = sin(this.a) * 1350; this.tr = { x0: this.x, y0: this.y, x1: this.x, y1: this.y, t: 0 }; this.traits.push(this.tr); Fx.bulles(this.x, this.y, 8, 12, 90); } if (!this.voit(800) && this.t < .5) this.etat('erre'); }
    else if (this.st === 'trace') { this.vx = cos(this.a) * 1350; this.vy = sin(this.a) * 1350; this.tr.x1 = this.x; this.tr.y1 = this.y; if (Math.random() < dt * 50) Fx.encre(this.x, this.y, 1, 40, .5); const nx = this.x + cos(this.a) * 44, ny = this.y + sin(this.a) * 44; if (Monde.dist(nx, ny) > 0 && this.t > .04) { this.etat('plante'); this.vx = this.vy = 0; Jeu.secoue(5); Fx.etincelles(nx, ny, 12, this.a + PI, 2, 300, [1, .9, .6]); Fx.encre(nx, ny, 5, 160); } else if (this.t > .62) this.etat('repos'); }
    else if (this.st === 'plante') { this.vx = this.vy = 0; if (this.t > 1.7) { this.etat('repos'); this.vx = -cos(this.a) * 240; this.vy = -sin(this.a) * 240; Fx.bulles(this.x, this.y, 6); } } else if (this.t > .9) this.etat('vise');
    for (const s of this.traits) { s.t += dt; if (s.t < .4 && s !== (this.st === 'trace' ? this.tr : 0)) { const vx = s.x1 - s.x0, vy = s.y1 - s.y0, L = vx * vx + vy * vy || 1, t = clamp(((E.x - s.x0) * vx + (E.y - s.y0) * vy) / L); if (hypot(E.x - s.x0 - vx * t, E.y - s.y0 - vy * t) < 22) E.mal(1, s.x0 + vx * t, s.y0 + vy * t); } } this.traits = this.traits.filter(s => s.t < 1.3);
    if (this.st !== 'plante') { this.eloigne(dt); this.bouge(dt, this.st === 'trace' ? 0 : 2.4); }
  }
  
  peint(x, y) {
    for (const s of this.traits) { const t = s.t / 1.3, l = hypot(s.x1 - s.x0, s.y1 - s.y0); if (l < 30) continue; G.teinte(.06, .08, .15, 1 - t * .4); G.etat({ wash: doux(.4, 1, t) }); const a = atan2(s.y1 - s.y0, s.x1 - s.x0); G.spr('fx_trait_1', (s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, -l / 430, .5, a); G.reset(); G.etat({ eclat: this.ecl }); }
    if (this.st === 'vise') { const L = Monde.rayon(x, y, this.a, 900), k = clamp(this.t / .9), n = 14; G.teinte(.07, .09, .17, .2 + .6 * k); for (let i = 1; i < n; i++) { const d = 50 + (L - 50) * i / n; if (i / n > k * 1.3) break; G.spr('fx_ecaille', x + cos(this.a) * d, y + sin(this.a) * d, .55, .2, this.a); } G.reset(); G.etat({ eclat: this.ecl }); }
    const tr = this.st === 'vise' && this.t > .62 ? sin(this.age * 60) * 2.4 : 0, rec = this.st === 'vise' ? -14 * doux(.5, .95, this.t) : 0, dir = cos(this.a) >= 0 ? -1 : 1, rot = dir < 0 ? this.a : this.a - PI, vib = this.st === 'plante' ? sin(this.age * 26) * .12 : 0, b = sin(this.age * (this.st === 'trace' ? 34 : 9)); x += cos(this.a) * rec - sin(this.a) * tr; y += sin(this.a) * rec + cos(this.a) * tr;
    const bx = x - cos(this.a) * 46, by = y - sin(this.a) * 46; G.spr('plume_queue', bx, by, .42 * dir * (1 + b * .12), .42, rot + b * .2 + vib, .05, .5); G.spr('plume_corps', x, y, .42 * dir, .42, rot + vib, .46, .5); const ex = x - cos(this.a) * -4 + sin(this.a) * 6 * -dir * -1, ey = y - sin(this.a) * -4 - 7; G.spr('encre_oeil', ex, ey, .24, .24);
  }
}
class Pleureuse extends Bete { // méduse qui pleure de l'encre
  constructor(x, y, o) { super(x, y, { r: 42, pv: 6, lueurs: 5, poids: .7, apres: 'erre', cle: 'pleureuse', cols: [[.72, .5, .9], [.95, .6, .8], [.6, .85, .95]], libre: parmi(['reine_03', 'bete_08', 'meduse_bleue']), ...o }); this.fils = Array.from({ length: 6 }, () => new Corde(7, 13)); }
  vit(dt, E) {
    const proche = this.voit(620), cyc = (this.age * .62) % 1; this.pul = cyc < .3 ? sin(cyc / .3 * PI) : 0; let tx = this.x0 + sin(this.age * .3) * 90, ty = this.y0 + sin(this.age * .5) * 50; if (proche) { tx = E.x + (this.x > E.x ? 130 : -130); ty = E.y - 170; } const dx = tx - this.x, dy = ty - this.y, d = hypot(dx, dy) || 1, f = min(1, d / 120) * (cyc < .3 ? 420 : 40); this.vx += dx / d * f * dt; this.vy += dy / d * f * dt + 14 * dt; this.a = vers(this.a, clamp(this.vx / 260, -.4, .4), 4, dt);
    if (proche && this.st === 'erre' && this.t > 1.6) { this.etat('pleure'); this.signal(this.x, this.y + 24); } if (this.st === 'pleure' && this.t > .45) { this.etat('erre'); const a = atan2(E.y - this.y - 30, E.x - this.x); for (let i = -1; i <= 1; i++) Jeu.goutte(this.x + i * 20, this.y + 30, cos(a + i * .3) * 360, sin(a + i * .3) * 360, 13, 0); Fx.encre(this.x, this.y + 30, 4, 140, .7); } this.eloigne(dt); this.bouge(dt, 1.6); for (const l of this.fils) { const q = l.P; if (hypot(E.x - q[8], E.y - q[9]) < 20) E.mal(1, this.x, this.y); }
  }
  traine(dt) { const c = cos(this.a), s = sin(this.a); this.fils.forEach((l, i) => { const o = (i - 2.5) * 11; l.maj(this.x + o * c - 20 * s, this.y + o * s + 20 * c, -s * .3, 1, 5, dt, 2.6, this.age, i * 1.7); }); }
  peint(x, y) { G.alpha(.94); for (const l of this.fils) G.bande('encre_fil', l.P, 13); G.alpha(1); const p = this.pul || 0, pl = this.st === 'pleure' ? 1 + .12 * sin(this.age * 40) : 1; G.spr('pleur_cloche', x, y, .56 * (1 - .12 * p) * pl, .56 * (1 + .14 * p), this.a, .5, .58); }
  lum() { G.halo(this.x, this.y + 10, 280, [.66, .62, 1], .7); }
}
class Pate extends Bete { // oursin qui longe la roche ; piques sorties, seuls un coup fort, la percée ou l'anneau lancé passent
  constructor(x, y, o) { super(x, y, { r: 27, pv: 4, lueurs: 4, lourd: 1, cle: 'pate', cols: [[.95, .45, .6], [1, .75, .5], [.6, .4, .75]], libre: parmi(['etoile_05', 'etoile_03', 'bete_01']), sens: hasard() < .5 ? 1 : -1, ...o }); this.pq = 0; this.rot = 0; this.cy = hasard(3); }
  garde(src) { return this.pq > .5 && !(src.va !== undefined || src.perce || src.m > 1); }
  vit(dt) {
    this.cy = (this.cy + dt) % 4.6; const s = this.cy; this.pq = vers(this.pq, s > 2.9 ? 1 : s > 2.5 ? .25 : .1, s > 2.9 ? 22 : 8, dt); this.trem = s > 2.5 && s < 2.9; const n = Monde.norm(this.x, this.y), v = s < 2.4 ? 46 : 0; this.x += -n[1] * v * this.sens * dt; this.y += n[0] * v * this.sens * dt; this.rot += v * this.sens * dt / 30; const e = Monde.dist(this.x, this.y) + 22; this.x += n[0] * clamp(e, -9, 9); this.y += n[1] * clamp(e, -9, 9); if (hypot(this.x - this.x0, this.y - this.y0) > 170 && this.t > 1) { this.sens *= -1; this.t = 0; }
    const E = Jeu.e; if (this.pq > .6 && hypot(E.x - this.x, E.y - this.y) < 62 + E.r * .5) E.mal(1, this.x, this.y);
  }
  peint(x, y) { const t = this.trem ? sin(this.age * 70) * 2 : 0; for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + this.rot + sin(this.age * 2 + i) * .05, l = (.16 + .4 * this.pq * (i % 2 ? 1 : .8)); G.spr('pate_pique', x + t + cos(a) * 12, y + sin(a) * 12, .42, l, a + PI / 2, .5, 1); } G.spr('pate_corps', x + t, y, .52, .52, this.rot); const o = this.pq > .5 ? .1 : .3; for (const d of [-9, 9]) G.spr('encre_oeil', x + t + d, y - 2, .3, o); }
}
/* créature rendue à ses couleurs : l'encre s'en va, elle fait un tour et part */
class Libere {
  constructor(x, y, n, a = 0) { Object.assign(this, { x, y, n, t: 0, vx: cos(a) * 130, vy: sin(a) * 130 - 40, a0: hasard(TAU), dir: cos(a) >= 0 ? 1 : -1 }); const s = G.S[n]; this.k = (/reine_03|meduse/.test(n) ? 130 : /reine_04|vie_04|bete_17/.test(n) ? 100 : 74) / max(s.w, s.h) * (s.w > s.h ? 1 : 1); this.m = /poisson_(raye|rose)|bete_17|vie_04/.test(n) ? -1 : 1; this.droit = /reine_0[34]|vie|bete_(08|17|01)|meduse|etoile/.test(n); }
  maj(dt) { this.t += dt; const t = this.t; if (t > 1.1) { this.vx += this.dir * 210 * dt; this.vy -= (60 + 70 * sin(t * 3 + this.a0)) * dt; } else { this.vx *= exp(-2 * dt); this.vy *= exp(-2 * dt); } this.x += this.vx * dt; this.y += this.vy * dt; if (t > .4 && Math.random() < dt * 7) Fx.met({ n: 'fx_point', x: this.x + hasard(-20, 20), y: this.y + hasard(-14, 14), vie: .8, s0: .25, s1: .05, c: [1, .9, .6], add: 1, l: 'l' }); return t < 6; }
  dessine() { const t = this.t, e = 1 - doux(.1, 1.3, t), sw = 1 + .1 * sin(t * 11), k = this.k * (t < .5 ? rebond(min(1, t * 2)) : 1); G.etat({ encre: e, brume: doux(3, 6, t) * .7 }); G.alpha(doux(6, 4.4, t)); const d = (abs(this.vx) > 12 ? sign(this.vx) : this.dir) * this.m; G.spr(this.n, this.x, this.y, k * (this.droit ? (d < 0 && this.m < 0 ? 1 : d) : d) * sw, k, this.droit ? sin(t * 3) * .18 : clamp(this.vy / 240, -.5, .5) * sign(this.vx || 1)); G.reset(); }
}
const BETES = { barbouille: Barbouille, plume: Plume, pleureuse: Pleureuse, pate: Pate };
