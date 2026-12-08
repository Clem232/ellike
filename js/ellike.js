'use strict';
/* Ellike : la guerrière à carapace. Son anneau n'a jamais reçu de lueur, alors elle l'a affûté.
   Coups. pre : armé, act : lame en mouvement, post : retour (annulable), o : angle balayé, r : portée, m : force. */
const COUPS = [
  { pre: .03, act: .09, post: .12, o: 3, r: 170, m: 1, s: 1 },
  { pre: .025, act: .09, post: .12, o: 3, r: 170, m: 1, s: -1 },
  { pre: .06, act: .2, post: .2, o: 7.4, r: 188, m: 2, s: 1, tour: 1 },
];
const COUP_ELAN = { pre: .01, act: .1, post: .14, o: 3.4, r: 190, m: 2, s: 1, vite: 760 }, COUP_RAPPEL = { pre: 0, act: .2, post: .12, o: 7.4, r: 190, m: 2, s: 1, tour: 1 };
const FROID = [.13, .17, .34], JAUGE = 20, EMBRASE = 8, LENT = .12;
/* regard au choix (menu) : formes peintes dans l'atlas, e : taille, un : une seule visière ; couleur null : suit la braise ; éclat 0 vif, 1 sobre, 2 traînée */
const YEUX = {
  formes: [{ id: 'lame', n: 'he_oeil', e: 1 }, { id: 'croissant', n: 'he_oeil_croissant', e: 1 }, { id: 'lune', n: 'he_oeil_lune', e: .92 }, { id: 'fente', n: 'he_oeil_fente', e: 1.02 }, { id: 'anneau', n: 'he_oeil_anneau', e: 1 }, { id: 'eclat', n: 'he_oeil_eclat', e: 1.02 }, { id: 'visiere', n: 'he_oeil_visiere', e: 1, un: 1 }, { id: 'essaim', n: 'he_oeil_essaim', e: .9 }],
  couleurs: [['braise', null], ['or', '#ffd95e'], ['corail', '#ff5f58'], ['anemone', '#ff82cf'], ['mauve', '#b795ff'], ['lagon', '#4fc3ff'], ['menthe', '#62f2bb'], ['nacre', '#f7f6ff']],
  eclats: ['vif', 'sobre', 'trainee'],
  get() { const y = Jeu.reglages.yeux || [0, 0, 0]; return { f: this.formes[y[0]] || this.formes[0], c: this.couleurs[y[1]] && this.couleurs[y[1]][1] ? hex(this.couleurs[y[1]][1]) : null, e: y[2] || 0 }; },
};
/* petits gestes quand rien ne presse : durée en secondes */
const GESTES = { toupie: 1.25, affute: 2.6, etire: 1.9 };

class Ellike {
  constructor(x, y) {
    Object.assign(this, { x, y, vx: 0, vy: 0, r: 21, k: 1, face: 1, a: -PI / 2, t: hasard(10), clin: 3, q: 0, regard: [0, 0], humeur: '', dort: 0, mue: 0, pvMax: 5, pv: 5, jauge: 0, braise: false, peutLancer: false, fige: 0, ph: hasard(6), rotT: 0, tx: x, ty: y - 20, tourne: 0, fx: 1, sx: 1, av: 0, pvx: 0, pvy: 0, gx: 0, gy: 0, nage: 0, souf: 0, vp: 0, mp: 0, et: 1, etv: 0, alerte: 0, paup: 1, oe: 1, oisif: 0, attend: 5, geste: null, iG: 0, vu: null, vuT: 0, bul: 2, vase: 0, reflet: 0 });
    this.corps = new Corde(6, 14); this.voiles = [new Corde(9, 14.5), new Corde(9, 13), new Corde(7, 11)]; this.meches = [13, 16, 15, 12].map(l => new Corde(7, l)); this.ant = [0, 1].map(() => ({ x, y, vx: 0, vy: 0, P: [] }));
    this.cordes = [this.corps, ...this.voiles, ...this.meches]; for (const c of this.cordes) c.l0 = c.l;
    this.an = { x, y, b: 2.7, g: 1 }; this.m1 = [0, 0]; this.m2 = [20, 16]; this.traces = []; this.ombres = []; this.filYeux = []; this.remet();
  }
  neuf() { for (const c of this.cordes) c.neuf = true; this.an.x = this.x; this.an.y = this.y; for (const a of this.ant) { a.x = this.x; a.y = this.y - 60; a.vx = a.vy = 0; } this.traces.length = this.ombres.length = this.filYeux.length = 0; this.fx = this.face; this.pvx = this.vx; this.pvy = this.vy; this.vu = null; }
  remet() { Object.assign(this, { inv: 0, elanT: 0, elanCd: 0, depuisElan: 9, esq: 0, esqOk: false, riposte: 0, fr: null, frN: -1, frFen: 0, fente: null, chg: 0, pret: false, perc: null, marques: null, lancee: null, zip: null, feu: 0, souffle: null, brandit: 0, mort: false, eclat: 0, vx: 0, vy: 0, guide: null, humeur: '', humeurT: 0 }); }
  get force() { return this.feu > 0 ? 1 : 0; }
  get taille() { return this.feu > 0 ? 1.3 : 1; }
  get chaud() { return this.braise ? this.feu > 0 ? [1, .86, .5] : [1, .55, .26] : FROID; }
  ressent(h, t = .6) { this.humeur = h; this.humeurT = t; }

  /* ---------------------------------------------------------------- viser : la direction voulue, corrigée vers la créature la plus plausible */
  /* la direction tenue l'emporte toujours ; la souris ne fait que l'affiner, et décide seule quand rien n'est tenu */
  vise() {
    const [x, y] = Touche.axe, t = x || y ? atan2(y, x) : null;
    if (Touche.souris.active) { const w = Jeu.versMonde(Touche.souris.x, Touche.souris.y), dx = w[0] - this.x, dy = w[1] - this.y, s = atan2(dy, dx); if (hypot(dx, dy) > 12 && (t === null || (abs(ecartAngle(t, s)) < 1.2 && !(abs(x) > .3 && cos(s) * x < 0)))) return s; }
    return t !== null ? t : this.face > 0 ? 0 : PI;
  }
  /* cote : 1 ou -1, jamais de cible de l'autre côté ; 0, peu importe */
  cible(a, portee, ouv, cote = 0) {
    let m = null, ms = 1e9;
    for (const b of Jeu.betes) {
      if (b.fini || b.cache > .5 || b.coul > 0) continue;
      const dx = b.x - this.x, dy = b.y - this.y, d = max(0, hypot(dx, dy) - b.r), e = abs(ecartAngle(a, atan2(dy, dx)));
      if (d > portee || e > ouv || dx * cote < 0) continue; const s = d + e * 130;
      if (s < ms && Monde.libre(this.x, this.y, b.x, b.y, 2)) { ms = s; m = b; }
    }
    return m;
  }
  ajuste(portee) {
    const a = this.vise(), x = Touche.axe[0], tenu = x || Touche.axe[1], S = Touche.souris.active && !tenu, c = this.cible(a, portee, S ? .7 : tenu ? 1.15 : 1.35, abs(x) > .3 ? sign(x) : tenu || S ? 0 : this.face);
    return [c ? atan2(c.y - this.y, c.x - this.x) : a, c];
  }
  tourneVers(a) { if (abs(cos(a)) > .2) this.face = sign(cos(a)); }

  /* ---------------------------------------------------------------- chaque image */
  maj(dt) {
    const libre = !this.fige && !this.mort && !this.souffle; let [ax, ay] = libre ? Touche.axe : [0, 0];
    if (this.guide) { const dx = this.guide[0] - this.x, dy = this.guide[1] - this.y, d = hypot(dx, dy); if (d < 12) this.guide = null; else { const k = min(1, d / 120) * (this.guide[2] || .75); ax = dx / d * k; ay = dy / d * k; } }
    this.inv -= dt; this.elanCd -= dt; this.frFen -= dt; this.esq -= dt; this.riposte -= dt; this.depuisElan += dt; this.brandit -= dt; this.eclat = max(0, this.eclat - dt * 5);
    if (this.humeurT > 0 && (this.humeurT -= dt) <= 0) this.humeur = '';
    if (this.souffle) this.inspire(dt); else if (this.feu > 0) { this.feu -= dt; if (this.feu <= 0) { this.feu = 0; this.retombe(); } UI.jauge(); }
    if (this.braise && this.mue < 1) this.mue = min(1, this.mue + dt * .6);
    if (libre) this.agit(dt); else { this.chg = 0; this.pret = false; }
    this.deplace(dt, ax, ay);
    if (abs(ax) > .2 && !this.fr && !this.perc && this.chg < .2) this.face = sign(ax);
    if (this.elanT > 0 || this.perc || this.zip || (this.feu > 0 && hypot(this.vx, this.vy) > 260)) { this.ombT = (this.ombT || 0) - dt; if (this.ombT < 0) { this.ombT = this.perc ? .02 : this.elanT > 0 || this.zip ? .035 : .06; this.ombres.push({ x: this.x, y: this.y, a: this.a, f: this.face, rot: this.rotT, ax: this.an.x, ay: this.an.y, b: this.an.b, t: 0 }); } }
    for (const o of this.ombres) o.t += dt; this.ombres = this.ombres.filter(o => o.t < .28);
    this.observe(dt, libre); this.sillage(dt);
    if (this.marques && (this.marques.t -= dt) <= 0) this.eclatePercee();
    this.majCoup(dt); this.majLancee(dt); this.anime(dt);
    if (this.mue > .3 && Math.random() < dt * (this.feu > 0 ? 34 : 9)) { const m = parmi(this.meches).P, i = 2 * (1 + floor(hasard(5))); Fx.met({ x: m[i] + hasard(-5, 5), y: m[i + 1] + hasard(-5, 5), vy: -40, vx: hasard(-16, 16), vie: hasard(.3, .8), s0: hasard(.14, .34), s1: .03, c: parmi([BRAISE, [1, .8, .4], [1, .4, .22]]), add: 1, l: 'l' }); }
  }
  /* ce qu'elle regarde (bête, personnage, poisson curieux), et ce qu'elle fait quand rien ne presse */
  observe(dt, libre) {
    if ((this.vuT -= dt) < 0) {
      this.vuT = .2; let m = null, d = 520; for (const b of Jeu.betes) { if (b.fini || b.cache > .5 || b.coul > 0) continue; const l = hypot(b.x - this.x, b.y - this.y) - b.r; if (l < d) { d = l; m = b; } } this.danger = !!m;
      if (!m) { d = 320; for (const o of Jeu.objets) if (o.texte || o instanceof Habitante) { const l = hypot(o.x - this.x, o.y + (o.dy || 0) - this.y); if (l < d) { d = l; m = { x: o.x, y: o.y + (o.dy || 0) }; } } } this.vu = m || Faune.voisin(this.x, this.y, 250);
    }
    if (!libre) { this.oisif = 0; this.geste = null; return; } const w = Touche.axe, bouge = w[0] || w[1], V = this.vu; let x = w[0] * this.face * .9, y = w[1]; if (V) { const k = bouge ? this.danger ? .5 : .2 : 1; x = lerp(x, clamp((V.x - this.x) / 150, -1, 1) * this.face, k); y = lerp(y, clamp((V.y - this.y) / 150, -1, 1), k); } this.regard[0] = vers(this.regard[0], x, 7, dt); this.regard[1] = vers(this.regard[1], y, 7, dt);
    const calme = !bouge && !this.fr && !this.perc && !this.lancee && !this.chg && !this.danger && this.feu <= 0 && this.inv <= 0 && hypot(this.vx, this.vy) < 60; if (!calme) { this.oisif = 0; this.attend = hasard(4, 6); this.geste = null; return; }
    this.oisif += dt; const g = this.geste; if (g) { g.t += dt; if (g.t > GESTES[g.n]) { if (g.n === 'etire') Fx.bulles(...this.P(36, 12), 5, 5, 16); this.geste = null; this.attend = this.oisif + hasard(5, 9); } } else if (this.oisif > this.attend) this.geste = { n: ['toupie', 'affute', 'etire'][this.iG++ % 3], t: 0 };
  }
  /* ce que l'eau garde de son passage : souffle, vase soulevée, filets d'eau */
  sillage(dt) {
    const sp = hypot(this.vx, this.vy), z = Monde.z; if (this.P && !this.mort && (this.bul -= dt * (1 + this.q * .9)) < 0) { this.bul = hasard(2.4, 4.2); const p = this.P(36, 12); for (let i = 0; i < 3; i++) Fx.met({ n: 'fx_bulle', x: p[0] + hasard(-3, 3), y: p[1] + hasard(-3, 3), t: -i * .09, vx: this.vx * .3 + this.fx * 22, vy: this.vy * .3 - 8, g: -64, fr: 1.4, vie: hasard(1.2, 2.4), s0: hasard(.03, .05), s1: hasard(.05, .11), a: .8, osc: hasard(3, 6), c: [.94, 1, 1], mur: 1, plein: 1 }); }
    if (sp < 150 || (this.vase -= dt) > 0) return; this.vase = .065; const q = this.corps.P, tx = q[10], ty = q[11], a = atan2(this.vy, this.vx); if (Math.random() < .3) Fx.bulles(tx, ty, 1, 8, 10);
    if (sp > 300) Fx.met({ n: 'fx_trait_1', x: tx - cos(a) * 16, y: ty - sin(a) * 16 + hasard(-9, 9), vx: this.vx * .16, vy: this.vy * .16, vie: .55, s0: .1, s1: .2, rot: a + PI, c: [.92, 1, 1], a: .17, sec: 1, l: 'a' });
    if (Monde.dist(this.x, this.y + 66) > 0 && Monde.dist(this.x, this.y + 20) < 0) { const y = sol(this.x, this.y), c = mix3(z.P.bord, z.P.mousse, hasard()); Fx.met({ n: 'fx_tache_' + floor(hasard(4)), x: this.x + hasard(-16, 16), y: y - 4, vx: -this.vx * .1 + hasard(-20, 20), vy: hasard(-46, -14), g: 16, fr: 1.8, vie: hasard(.7, 1.3), s0: .04, s1: hasard(.12, .24), rot: hasard(6), c, a: .42, sec: 1, l: 'a' }); }
  }
  deplace(dt, ax, ay) {
    const c = Monde.courant(this.x, this.y), fort = hypot(c[0], c[1]) > 500; this.vent = c; let pas = 1;
    if (this.perc) { const P = this.perc; P.t += dt; this.vx = cos(P.a) * 2500; this.vy = sin(P.a) * 2500; pas = 4; if (P.t > .17 || fort) this.finPercee(); }
    else if (this.zip) this.majZip(dt, fort), pas = 4;
    else if (this.elanT > 0) { this.elanT -= dt; this.vx = cos(this.ea) * 1000; this.vy = sin(this.ea) * 1000; if (Math.random() < dt * 60) Fx.bulles(this.x, this.y, 1, 12, 20); if (this.elanT <= 0) { this.vx *= .5; this.vy *= .5; } }
    else if (this.fente) { const F = this.fente; F.t -= dt; this.vx = cos(F.a) * F.v + c[0] * .4; this.vy = sin(F.a) * F.v + c[1] * .4; pas = 2; if (F.t <= 0) { this.fente = null; this.vx *= .35; this.vy *= .35; } }
    else { const K = 7.4, A = 3180 * (this.chg > .2 ? .42 : this.fr ? .62 : 1) * (this.feu > 0 ? 1.12 : 1); this.vx += (ax * A + c[0] * K) * dt; this.vy += (ay * A + c[1] * K + 26) * dt; const q = exp(-K * dt); this.vx *= q; this.vy *= q; }
    for (let i = 0; i < pas; i++) {
      this.x += this.vx * dt / pas; this.y += this.vy * dt / pas; const n = Monde.pousse(this, this.r); Jeu.pousseMurs(this, this.r);
      if (this.perc) {
        for (const b of Jeu.betes) if (!b.fini && !(b.cache > .5) && !this.perc.vus.has(b) && (b.proche ? b.proche(this.x, this.y, 60) : hypot(b.x - this.x, b.y - this.y) < b.r + 74)) { this.perc.vus.add(b); if (!b.lourd) b.fige = .34; b.ecl = .6; }
        if (n && n[0] * cos(this.perc.a) + n[1] * sin(this.perc.a) < -.7) { this.finPercee(); break; }
      } else if (n && this.elanT > 0 && n[0] * cos(this.ea) + n[1] * sin(this.ea) < -.8) { this.elanT = 0; Fx.bulles(this.x - n[0] * 20, this.y - n[1] * 20, 4); }
    }
    const z = Monde.z; if (this.y < z.limiteHaut) { this.y = vers(this.y, z.limiteHaut, 12, dt); this.vy = max(this.vy, 0); }
  }
  majZip(dt, fort) {
    const L = this.lancee; this.zip.t += dt; if (!L || this.zip.t > .7 || fort) { this.zip = null; return; }
    const dx = L.x - this.x, dy = L.y - this.y, d = hypot(dx, dy) || 1; this.vx = dx / d * 1900; this.vy = dy / d * 1900; this.inv = max(this.inv, .2);
    if (d < 1900 * dt + 30) { this.zip = null; this.lancee = null; this.vx *= .28; this.vy *= .28; this.face = sign(dx) || this.face; this.coup(COUP_RAPPEL, atan2(dy, dx)); Jeu.arret(.04); }
  }

  /* ---------------------------------------------------------------- commandes */
  agit(dt) {
    if (this.elanCd <= 0 && !this.perc && !this.zip && Touche.presse('elan')) this.elance();
    if (this.braise && (this.feu > 0 ? this.feu < EMBRASE - .7 : this.jauge >= JAUGE) && Touche.presse('embrase')) return this.embrase(this.feu > 0 ? 1 : 0);
    const L = this.lancee; if (L) { if (!this.zip && L.t > .1 && Touche.presse('frappe')) { L.va = false; L.but = null; L.n = max(L.n, .4); L.frappe = 1; } // l'anneau revient vite, et le coup part dès qu'il est en main
      if (!this.zip && L.t > .1 && Touche.presse('lance')) { this.zip = { t: 0 }; this.fr = null; this.elanT = 0; this.ombT = 0; Fx.bulles(this.x, this.y, 10, 18, 120); Fx.onde(this.x, this.y, BRAISE, .8, .3); Jeu.compte('rappel'); } this.chg = 0; this.pret = false; return; }
    const f = this.fr; if (this.braise && this.peutLancer && !this.perc && !(f && f.t < f.pre + f.act) && Touche.presse('lance')) return this.lance();
    const dispo = !this.perc && (!f || f.t > f.pre + f.act + (f.tour ? .1 : .035));
    if (dispo && Touche.presse('frappe')) {
      const [a, c] = this.ajuste(this.riposte > 0 ? 420 : 250);
      if (this.depuisElan < .3 && this.braise) { this.elanT = 0; this.frN = 0; this.coup(COUP_ELAN, a, c); } else { this.frN = this.frFen > 0 ? (this.frN + 1) % 3 : 0; this.coup(COUPS[this.frN], a, c); }
      this.chg = 0; Jeu.compte('frappe'); return;
    }
    // garder la touche : la lame s'arme ; relâcher : percée
    if (this.braise && dispo && Touche.tient('frappe')) {
      this.chg += dt; const A = this.an; if (this.chg > .06 && Math.random() < .7) { const b = hasard(TAU), d = hasard(50, 100); Fx.met({ x: A.x + cos(b) * d, y: A.y + sin(b) * d, vx: -cos(b) * d * 3.4, vy: -sin(b) * d * 3.4, vie: .26, s0: .1, s1: .34, c: this.pret ? [1, .9, .6] : BRAISE, add: 1, l: 'l', etire: .004 }); }
      if (this.chg > .27 && !this.pret) { this.pret = true; Fx.onde(A.x, A.y, [1, .9, .6], .9, .3); Fx.met({ n: 'fx_choc_0', x: A.x, y: A.y, vie: .2, s0: .2, s1: .62, rot: hasard(6), c: [1, .95, .7], add: 1, l: 'l' }); }
      if (this.chg > .08) this.tourneVers(this.vise());
    } else { if (this.pret && !this.perc) this.percee(); this.chg = 0; this.pret = false; }
  }
  elance() {
    const [x, y] = Touche.axe, a = x || y ? atan2(y, x) : this.vise(); Object.assign(this, { elanT: .16, elanCd: .4, depuisElan: 0, inv: max(this.inv, .24), esq: .22, esqOk: false, ea: a, fr: null, fente: null, chg: 0, pret: false, ombT: 0 }); this.tourneVers(a);
    Fx.bulles(this.x, this.y, 8, 16, 60); Fx.met({ n: 'fx_trait_0', x: this.x - cos(a) * 20, y: this.y - sin(a) * 20, vx: cos(a) * 300, vy: sin(a) * 300, fr: 5, vie: .36, s0: .36, s1: .5, rot: a + PI, c: this.braise ? [1, .7, .45] : [.95, .98, 1], a: .6, l: 'a', sec: 1 }); Fx.onde(this.x, this.y, [.7, .9, 1], .5, .3, 's'); Jeu.compte('elan');
  }
  coup(F, a, c) {
    this.tourneVers(a); const R = this.riposte > 0; this.riposte = 0; this.fr = { ...F, a, t: 0, u: 0, b: a - .5 * F.o * F.s * this.face, vus: new Set(), s: F.s * this.face, m: (F.m + this.force) * (R ? 2 : 1), r: F.r * this.taille * (R ? 1.12 : 1) }; this.frFen = F.pre + F.act + F.post + .34; this.ressent('rage', .4);
    if (c) { const d = hypot(c.x - this.x, c.y - this.y) - c.r - 62 - (c.pq > .3 ? 34 : 0), T = .1; this.fente = { a, v: clamp(d / T, 0, R ? 2400 : F.vite ? 1500 : 1150), t: T }; } else this.fente = { a, v: F.vite || (F.tour ? 120 : 250), t: .1 };
  }
  majCoup(dt) {
    for (const T of this.traces) T.t += dt; this.traces = this.traces.filter(T => T.t < T.vie); const f = this.fr; if (!f) return;
    f.t += dt; const u = f.u = clamp((f.t - f.pre) / f.act); f.b = f.a + ((1 - (1 - u) ** (f.tour ? 1.5 : 2.2)) - .5) * f.o * f.s;
    if (u > 0 && !f.tr) { f.tr = { a0: f.a - .5 * f.o * f.s, a1: f.b, s: f.s, r: f.r, t: 0, vie: f.act + .17, c: this.chaud, x: this.x, y: this.y }; this.traces.push(f.tr); if (this.feu > 0) Jeu.vagues.push({ x: this.x + cos(f.a) * 70, y: this.y + sin(f.a) * 70, a: f.a, t: 0, vx: cos(f.a) * 1050, vy: sin(f.a) * 1050, m: 1, vus: new Set(), s: f.s }); }
    if (f.tr) {
      f.tr.a1 = f.b; f.tr.x = this.x; f.tr.y = this.y;
      if (u < 1) { const R = f.r * .82; for (let i = 0; i < (f.m > 1 ? 3 : 2); i++) Fx.met({ n: i ? 'fx_point' : 'fx_ecaille', x: this.x + cos(f.b) * R * hasard(.6, 1.1), y: this.y + sin(f.b) * R * hasard(.6, 1.1), vx: -sin(f.b) * f.s * hasard(120, 420), vy: cos(f.b) * f.s * hasard(120, 420), fr: 3, vie: hasard(.15, .45), s0: hasard(.14, .4), s1: .04, rot: f.b, c: this.braise ? parmi([BRAISE, [1, .82, .45]]) : [.9, .97, 1], add: 1, l: this.braise ? 'l' : 's', etire: i ? .004 : 0 }); }
    }
    if (f.t > f.pre * .6 && u < 1) Jeu.frappeArc(this.x, this.y, f.a, f.r, f.tour ? PI : f.o / 2 + .12, f);
    if (f.t > f.pre + f.act + f.post) this.fr = null;
  }
  /* appelé quand un coup porte */
  aTouche(f) { if (this.braise) this.recolte(f.m > 1 ? .7 : .4); if (this.fente) this.fente.t = min(this.fente.t, .02); }

  /* ---------------------------------------------------------------- percée : on traverse, puis tout éclate d'un coup */
  percee() {
    const [a] = this.ajuste(560); this.perc = { a, t: 0, x: this.x, y: this.y, vus: new Set() }; this.tourneVers(a); this.inv = max(this.inv, .42); this.fr = this.fente = null; this.ombT = 0; this.ressent('rage', .5);
    Fx.bulles(this.x, this.y, 18, 26, 200); Fx.onde(this.x, this.y, BRAISE, 1.4, .35); G.onde(this.x, this.y, 18, 900, .4); Jeu.pousseCam(a, -16); Jeu.compte('percee');
  }
  finPercee() {
    const P = this.perc; if (!P) return; this.perc = null; this.vx *= .12; this.vy *= .12; const L = hypot(this.x - P.x, this.y - P.y), mx = (P.x + this.x) / 2, my = (P.y + this.y) / 2; this.marques = { t: P.vus.size ? .13 : .01, vus: P.vus, a: P.a };
    for (const [s, v, c, l, add] of [[.95 * this.taille, .34, [1, .42, .18], 's', .2], [.55, .24, [1, .7, .34], 'l', 1], [.26, .2, [1, 1, .9], 'l', 1]]) Fx.met({ n: 'fx_fente', x: mx, y: my, vie: v, sx: (L + 260) / 640, s0: s * 1.5, s1: .04, rot: P.a, c, a: 1, l, add, ap: .001 });
    Fx.met({ n: 'fx_trait_0', x: mx, y: my, vie: .7, s0: (L + 120) / 440, s1: (L + 160) / 440, rot: P.a + PI, c: [.95, .36, .2], a: .75, sec: 1, ap: .01 });
    for (let i = 0; i < 26; i++) { const k = hasard(), n = hasard() < .5 ? 1 : -1; Fx.met({ x: lerp(P.x, this.x, k), y: lerp(P.y, this.y, k), vx: -sin(P.a) * n * hasard(60, 420) + cos(P.a) * 200, vy: cos(P.a) * n * hasard(60, 420) + sin(P.a) * 200, fr: 4, vie: hasard(.2, .6), s0: hasard(.2, .5), s1: .04, c: parmi([BRAISE, [1, .85, .5]]), add: 1, l: 'l', etire: .004 }); }
    Jeu.secoue(P.vus.size ? 5 : 3); if (P.vus.size) Jeu.ralentit(.16, .13);
    const S = { m: 3 + this.force, perce: 1, vus: new Set() }; for (let i = 0; i <= 6; i++) Jeu.frappeObjets(lerp(P.x, this.x, i / 6), lerp(P.y, this.y, i / 6), 62, P.a, S);
  }
  eclatePercee() {
    const M = this.marques; this.marques = null; let n = 0; const f = (3 + this.force) * (this.riposte > 0 ? 2 : 1);
    for (const b of M.vus) if (!b.fini) { b.fige = 0; b.touche(f, M.a, { m: 3, perce: 1 }); n++; Fx.met({ n: 'fx_fente', x: b.x, y: b.y, vie: .22, sx: .55, s0: 1.2, s1: .05, rot: M.a + hasard(-.5, .5), c: [1, .95, .8], add: 1, l: 'l', ap: .001 }); }
    if (n) { this.riposte = 0; this.recolte(n); Jeu.arret(.11); Jeu.secoue(12 + n * 2); Jeu.zoome(.06); }
  }

  /* ---------------------------------------------------------------- embrasement
     1. elle prend son souffle : le temps se fige, les braises rentrent dans l'anneau
     2. détonation : une goutte rendue, une couronne de vagues, la feuille prend feu dans la marge (G.feu)
     3. huit secondes de lame géante, chaque coup lance une vague
     4. un second appui lâche d'un coup tout le feu qui reste ; sinon il retombe en une petite gerbe */
  embrase(fin = 0) {
    this.souffle = { t: 0, d: fin ? .2 : .44, fin }; this.inv = max(this.inv, 1.2); this.fr = this.fente = this.perc = this.zip = this.lancee = null; this.elanT = this.chg = 0; this.pret = false; this.ressent('rage', 1.4); this.vx *= .2; this.vy *= .2;
    Jeu.lent = { k: LENT, t: this.souffle.d + .1, h: 1 / LENT }; Jeu.compte(fin ? 'final' : 'embrase'); Fx.bulles(this.x, this.y, 8, 24, 60);
  }
  inspire(dt) {
    const S = this.souffle, s = min(1, (S.t += dt) / S.d), q = exp(-9 * dt); this.vx *= q; this.vy *= q; Jeu.penombre = doux(0, .6, s); if (Jeu.reglages.secousses) Jeu.zp = .1 * s * s; this.eclat = s * .3;
    for (let i = 0; i < 3; i++) { const b = hasard(TAU), d = hasard(150, 380), v = hasard(.14, .3) * LENT, w = hasard(-.5, .5); Fx.met({ n: i ? 'fx_point' : 'fx_ecaille', x: this.x + cos(b) * d, y: this.y + sin(b) * d, vx: -cos(b + w) * d / v, vy: -sin(b + w) * d / v, fr: 0, vie: v, s0: hasard(.14, .4), s1: .1, lin: 1, rot: b, c: parmi([BRAISE, [1, .8, .42], [1, .42, .2]]), add: 1, l: 'l', ap: v * .3, plein: 1, etire: i ? .0009 * LENT : 0 }); }
    if (s >= 1) this.eclate(S.fin);
  }
  eclate(fin) {
    const x = this.x, y = this.y, vus = new Set(), reste = this.feu / EMBRASE; this.souffle = null; this.brandit = .7; this.inv = max(this.inv, .9); this.eclat = 1; Jeu.lent = null; if (fin) this.feu = .001; else { this.feu = EMBRASE; if (this.pv < this.pvMax) { this.pv++; UI.vie(); } }
    Jeu.arret(fin ? .17 : .13); Jeu.secoue(fin ? 30 : 25); if (Jeu.reglages.secousses) Jeu.zp = fin ? -.13 : -.09; G.flash = fin ? [1, .9, .66] : [1, .72, .4]; G.flashA = fin ? .5 : .36; G.feu = 1.25; G.onde(x, y, 54, 1500, 1); this.gerbe(fin ? 1.3 : 1);
    Jeu.frappeRond(x, y, fin ? 380 : 290, { m: fin ? 2 + Math.ceil(4 * reste) : 2, vus, centre: this }); for (const g of Jeu.gouttes) if (!g.feu && hypot(g.x - x, g.y - y) < 460) Jeu.renvoie(g, atan2(g.y - y, g.x - x));
    for (let i = 0, n = fin ? 14 : 10, o = hasard(TAU); i < n; i++) { const a = o + i / n * TAU; Jeu.vagues.push({ x: x + cos(a) * 90, y: y + sin(a) * 90, a, t: 0, vx: cos(a) * 1050, vy: sin(a) * 1050, m: 1, vus, s: i % 2 ? 1 : -1 }); } UI.jauge();
  }
  /* la gerbe : lumière, traits de pinceau qui partent du centre, flaques de pigment qui sèchent derrière elle */
  gerbe(k) {
    const x = this.x, y = this.y, C = [[1, .55, .25], [1, .78, .4], [.92, .28, .2], [.98, .42, .3]]; Fx.met({ n: 'fx_choc_1', x, y, vie: .24, s0: .5 * k, s1: 2.5 * k, rot: hasard(6), c: [1, .8, .48], a: .9, add: 1, l: 'l', ap: .001 }); Fx.met({ n: 'fx_choc_0', x, y, vie: .34, s0: .3 * k, s1: 1.7 * k, rot: hasard(6), c: [1, .97, .84], add: 1, l: 'l', ap: .001 }); [[3.4, .5, 0], [5.4, .75, -.05], [2.2, .9, -.12]].forEach(([s, v, t]) => Fx.met({ n: 'fx_onde', x, y, t, vie: v, s0: .1, s1: s * k, rot: hasard(6), c: BRAISE, a: .85, add: 1, l: 'l' }));
    for (let i = 0, n = 11 * k | 0; i < n; i++) { const b = (i + hasard(.8)) / n * TAU, d = hasard(90, 170) * k, l = hasard(.45, .95) * k; Fx.met({ n: 'fx_trait_' + i % 2, x: x + cos(b) * d, y: y + sin(b) * d, vx: cos(b) * 620 * k, vy: sin(b) * 620 * k, fr: 5, vie: hasard(.4, .8), sx: l, s0: hasard(.7, 1.3), s1: .5, rot: b, c: C[i % 4], a: .95, sec: 1, ap: .01 }); if (i % 2) Fx.met({ n: 'fx_fente', x: x + cos(b) * d * 1.4, y: y + sin(b) * d * 1.4, vx: cos(b) * 500, vy: sin(b) * 500, fr: 3, vie: .26, sx: hasard(.45, .75) * k, s0: .62, s1: .05, rot: b, c: [1, .86, .56], add: 1, l: 'l', ap: .001 }); }
    for (let i = 0; i < 13 * k; i++) { const b = hasard(TAU), d = hasard(30, 230) * k; Fx.met({ n: 'fx_tache_' + i % 4, x: x + cos(b) * d, y: y + sin(b) * d, t: -i * .012, vx: cos(b) * 150, vy: sin(b) * 150, fr: 2, vie: hasard(1.3, 2.6), s0: .2, s1: hasard(.7, 1.5) * k, rot: hasard(6), vr: hasard(-.15, .15), c: C[i % 4], a: .62, sec: 1, l: 'a', ap: .04 }); } for (let i = 0; i < 22 * k; i++) { const b = hasard(TAU), v = hasard(260, 980) * k; Fx.met({ n: 'fx_eclat_' + i % 4, x, y, vx: cos(b) * v, vy: sin(b) * v, g: 50, fr: 3.2, vie: hasard(.6, 1.3), s0: hasard(.05, .12), s1: hasard(.12, .3), rot: b, vr: hasard(-2, 2), c: C[i % 4], a: .92, sec: 1 }); } Fx.etincelles(x, y, 46 * k | 0, 0, TAU, 1050 * k); Fx.bulles(x, y, 16, 60, 190);
  }
  /* le feu s'est éteint tout seul */
  retombe() { this.jauge = 0; if (Jeu.aidant && Jeu.aidant.id === 'final') { Jeu.aidant = null; UI.aide(null); } if (this.brandit > 0) return; this.gerbe(.42); Jeu.secoue(7); G.onde(this.x, this.y, 18, 800, .6); Jeu.frappeRond(this.x, this.y, 190, { m: 1, vus: new Set(), centre: this }); }

  /* ---------------------------------------------------------------- anneau lancé : ricoche de créature en créature, puis revient ; un second appui emmène Ellike jusqu'à lui */
  lance() {
    const [a] = this.ajuste(520); this.tourneVers(a); this.fr = null; this.chg = 0; this.pret = false; this.lancee = { x: this.x + cos(a) * 50, y: this.y + sin(a) * 50, vx: cos(a) * 1500, vy: sin(a) * 1500, t: 0, n: 0, ric: 0, va: true, vus: new Set(), tr: [], m: 1 };
    this.vx -= cos(a) * 160; this.vy -= sin(a) * 160; Fx.etincelles(this.an.x, this.an.y, 10, a, 1.2, 420); Jeu.pousseCam(a, 8); Jeu.compte('lance');
  }
  majLancee(dt) {
    const L = this.lancee; if (!L) return; L.t += dt; L.n += dt; this.tourne += dt * 30 * this.face;
    if (this.zip) { const q = exp(-9 * dt); L.vx *= q; L.vy *= q; }
    else if (L.va) {
      if (L.but && !L.but.fini) { const dx = L.but.x - L.x, dy = L.but.y - L.y, d = hypot(dx, dy) || 1; L.vx = dx / d * 1500; L.vy = dy / d * 1500; } else { const q = exp(-2.6 * dt); L.vx *= q; L.vy *= q; }
      if (L.n > .62) { L.va = false; L.n = 0; L.vus = new Set(); L.but = null; }
    } else {
      const dx = this.x - L.x, dy = this.y - L.y, d = hypot(dx, dy), v = min(1900, 300 + L.n * 3400); L.vx = dx / (d + .1) * v; L.vy = dy / (d + .1) * v;
      if (d < v * dt + 26) { this.lancee = null; if (L.frappe) Touche.tampon.frappe = .2; this.an.x = this.x; this.an.y = this.y; Fx.etincelles(this.x, this.y, 8, 0, TAU, 220); Fx.onde(this.x, this.y, BRAISE, .5, .25); return; }
    }
    L.x += L.vx * dt; L.y += L.vy * dt;
    if (L.va && Monde.dist(L.x, L.y) > -10) { const n = Monde.norm(L.x, L.y), v = L.vx * n[0] + L.vy * n[1]; if (v < 0) { L.vx -= 1.8 * v * n[0]; L.vy -= 1.8 * v * n[1]; Fx.etincelles(L.x, L.y, 10, atan2(n[1], n[0]), 2, 320); Jeu.secoue(3); } L.x += n[0] * 10; L.y += n[1] * 10; L.but = null; }
    L.tr.push(L.x, L.y); if (L.tr.length > 26) L.tr.splice(0, 2); if (Math.random() < .8) Fx.met({ x: L.x + hasard(-30, 30), y: L.y + hasard(-30, 30), vie: hasard(.2, .5), s0: .5, s1: .05, c: BRAISE, add: 1, l: 'l' });
    const av = L.vus.size; L.m = 1 + this.force; Jeu.frappeRond(L.x, L.y, 48 * this.taille, L);
    if (L.va && L.vus.size > av && ++L.ric < 6) {
      let m = null, md = 470; for (const b of Jeu.betes) { if (b.fini || L.vus.has(b) || b.cache > .5 || b.coul > 0) continue; const d = hypot(b.x - L.x, b.y - L.y); if (d < md && Monde.libre(L.x, L.y, b.x, b.y, 4)) { md = d; m = b; } }
      L.but = m; if (m) L.n = min(L.n, .2); else if ([...L.vus].some(b => b instanceof Bete)) L.n = max(L.n, .5);
    }
  }

  /* ---------------------------------------------------------------- dégâts et esquive */
  mal(d, x, y) {
    if (this.mort || this.fige || Jeu.scene) return false; if (this.esq > 0 && !this.esqOk) { this.parfaite(x, y); return false; } if (this.inv > 0) return false;
    this.pv -= d; this.inv = 1.3; const a = atan2(this.y - y, this.x - x); this.vx = cos(a) * 620; this.vy = sin(a) * 620; this.elanT = 0; this.fr = this.fente = null; this.chg = 0; this.pret = false; this.eclat = 1; this.ressent('mal', .5);
    Jeu.arret(.1); Jeu.secoue(14); Jeu.pousseCam(a, 18); G.onde(this.x, this.y, 13, 760, .6); Fx.tache(this.x, this.y, [.9, .36, .3], .7, 1.2); Fx.encre(this.x, this.y, 5, 240, .8); Fx.bulles(this.x, this.y, 6, 16, 80); UI.vie(); if (this.pv <= 0) { this.feu = 0; this.lancee = this.zip = null; Jeu.meurt(); } return true;
  }
  parfaite(x, y) { // élan au dernier moment : le temps ralentit, le coup suivant frappe double et de plus loin
    this.esqOk = true; this.riposte = 1.5; this.inv = max(this.inv, .55); this.elanCd = min(this.elanCd, .05); this.depuisElan = 1; Jeu.ralentit(.22, .5); Jeu.zoome(.05); G.flash = [.7, .9, 1]; G.flashA = .28; Fx.onde(this.x, this.y, [.75, .95, 1], 1.8, .5);
    Fx.met({ n: 'fx_choc_0', x: (this.x + x) / 2, y: (this.y + y) / 2, vie: .26, s0: .3, s1: .9, rot: hasard(6), c: [.85, .97, 1], add: 1, l: 'l' }); if (this.braise) this.recolte(1.5); Jeu.compte('parfaite');
  }
  recolte(n = 1) { if (this.feu > 0) return; const av = this.jauge; this.jauge = min(JAUGE, this.jauge + n); if (this.jauge >= JAUGE && av < JAUGE) { Fx.onde(this.x, this.y, BRAISE, 1.3, .5); if (!Jeu.comptes.embrase) Jeu.aide('aEmbrase', 'embrase', 'embrase'); } UI.jauge(); }
  soigne() { this.pv = this.pvMax; UI.vie(); }

  /* ---------------------------------------------------------------- posture : corps souple, cape, crinière, antennes, lame
     Le corps et l'étirement sont des ressorts (ils dépassent un peu, puis se posent) ; chaque ondulation garde sa propre phase, pour ne jamais sauter quand la vitesse change. */
  anime(dt) {
    const k = this.k, f = this.face, sp = hypot(this.vx, this.vy), q = this.q = min(1.5, sp / 420), n1 = min(1, q), dor = this.dort > .5, F = this.fr, arme = this.chg > .08, vis = F ? F.a : this.perc ? this.perc.a : arme ? this.vise() : null, so = this.souffle, vif = !!(vis !== null || this.zip || this.elanT > 0 || so || this.brandit > .4), mal = this.humeur === 'mal', ar = this.feu > 0, g = this.geste, T = g ? g.t / GESTES[g.n] : 0, las = this.pv === 1 && this.pvMax > 1 && !dor; this.t += dt;
    const iv = 1 / max(dt, .002); this.gx = vers(this.gx, clamp((this.vx - this.pvx) * iv, -3600, 3600), 12, dt); this.gy = vers(this.gy, clamp((this.vy - this.pvy) * iv, -3600, 3600), 12, dt); this.pvx = this.vx; this.pvy = this.vy; // élan ressenti : on se penche pour partir, on se cambre pour freiner
    const p = (vif ? 34 : 11) * dt; this.fx += clamp(f - this.fx, -p, p); this.sx = abs(this.fx) < .3 ? this.fx < 0 ? -.3 : .3 : this.fx; const fx = this.fx; // se retourner, c'est pivoter
    this.nage += dt * (dor ? .9 : 1.9 + q * 8.2); this.souf += dt * (1.5 + q * 1.4 + (las ? 2 : 0)); this.vp += dt * (.8 + q * .5); this.mp += dt * (ar ? 2.6 : 1.7); const H = this.houle = sin(this.t * .9 + this.x * .004), V = this.vent || [0, 0], wx = clamp(V[0] / 700, -1.3, 1.3) + H * .24 * (1 - n1 * .6), wy = clamp(V[1] / 700, -1.3, 1.3);
    const etire = g && g.n === 'etire' ? sin(T * PI) : 0, lx = this.vx + this.gx * .05, ly = this.vy + this.gy * .04;
    const but = dor ? -PI / 2 + 1.3 * f : so ? -PI / 2 + .75 * f : this.brandit > .15 ? -PI / 2 - .3 * f : mal && sp > 90 ? atan2(-this.vy / sp * .8 - .5, -this.vx / sp * .9) : vis !== null ? atan2(sin(vis) * .6 - .7, cos(vis) * (this.perc ? 2 : arme ? .7 : .95)) : atan2(ly / 420 * 1.2 - .8, lx / 420 * 1.3 + fx * .16) + sin(this.nage) * .075 * n1 * fx + H * .05 * (1 - n1) - etire * .34 * f;
    const K = vif ? 620 : 130, C = vif ? 44 : 15; this.av = (this.av + ecartAngle(this.a, but) * K * dt) / (1 + C * dt); this.a += this.av * dt;
    const ce = so ? .8 : this.perc ? 1.3 : this.zip ? 1.22 : this.elanT > 0 ? 1.2 : mal ? .88 : this.brandit > 0 ? 1.08 + .2 * doux(.35, .7, this.brandit) : 1 + etire * .1 + .022 * sin(this.nage) * n1; this.etv = (this.etv + (ce - this.et) * 420 * dt) / (1 + 19 * dt); this.et = clamp(this.et + this.etv * dt, .78, 1.4);
    const hx = cos(this.a), hy = sin(this.a), bx = -hx, by = -hy, re = (sin(this.souf) * 1.5 + (dor ? 0 : sin(this.t * .7 + this.ph) * 1.6 * (1 - n1))) * k, su = sin(this.nage + .6) * 2.6 * n1 * k, ox = this.x + hx * su + cos(this.t * .53) * 1.4 * (1 - n1) * k, oy = this.y + hy * su + re; this.ox = ox; this.oy = oy; this.tx = ox + hx * 21 * k * this.et; this.ty = oy + hy * 21 * k * this.et;
    const rt = ecartAngle(-PI / 2, this.a) * .5 + (vis !== null ? sin(vis) * .3 * f : this.regard[1] * .17 * f - sin(this.nage) * .06 * n1 * f) + (dor ? .35 * f : las ? .12 * f : 0) - etire * .3 * f; this.rotT = vers(this.rotT, clamp(rt, -1, 1), vif ? 30 : 15, dt); for (const c of this.cordes) c.l = c.l0 * k * (this.meches.includes(c) ? 1 : this.et);
    this.corps.maj(ox + hx * 14 * k, oy + hy * 14 * k, bx, by, 16, dt, .34 + q * .95, this.nage / 4.2, this.ph);
    this.voiles.forEach((v, i) => v.maj(ox + hx * (10 - i * 12) * k - fx * (7 - i * 2) * k, oy + hy * (10 - i * 12) * k, (-fx * .75 + bx * .5) * (1 - i * .25) + wx, .62 + by * .25 + i * .2 + wy, dor ? 4 : 13, dt, .6 + q * .5, this.vp * (1 + i * .08), this.ph + i * 1.9));
    const c = cos(this.rotT), s = sin(this.rotT); this.P = (x, y) => [this.tx + x * this.sx * k * c - y * k * s, this.ty + x * this.sx * k * s + y * k * c];
    this.meches.forEach((m, i) => { const r = this.P(-5 - i * 4.5, -23 + i * 5.5); m.maj(r[0], r[1], -fx * (.8 + i * .1) + wx * .8, (-1.05 + i * .3) * (ar ? 1.1 : las ? .5 : .85) + wy * .8, ar ? 34 : 26, dt, (ar ? 2 : 1.3) + q * .5, this.mp, i * 1.6); });
    this.alerte = vers(this.alerte, this.danger && !dor ? 1 : 0, 5, dt); const al = this.alerte; // une bête approche : les antennes se dressent et pointent vers l'avant
    this.ant.forEach((m, i) => {
      const r = this.P(25 - i * 5, -15), gx = r[0] + fx * lerp(-66 - i * 16, 34 - i * 22, al) * k - this.vx * .03 + wx * 14, gy = r[1] - lerp(50 - i * 20, 70 - i * 8, al) * k - this.vy * .03 + sin(this.t * 1.6 + i * 2) * 5 * k; m.vx += (gx - m.x) * 120 * dt; m.vy += (gy - m.y) * 120 * dt; const e = exp(-7 * dt); m.vx *= e; m.vy *= e; m.x += m.vx * dt; m.y += m.vy * dt;
      const cx = r[0] + fx * lerp(22, 4, al) * k, cy = r[1] - lerp(62 - i * 12, 46, al) * k; m.P.length = 0; for (let j = 0; j <= 10; j++) { const t = j / 10, u = 1 - t, w = sin(this.t * 3.1 - j * .6 + i) * 2.2 * t * k; m.P.push(u * u * r[0] + 2 * u * t * cx + t * t * m.x, u * u * r[1] + 2 * u * t * cy + t * t * m.y + w); }
    });
    this.placeLame(dt, f, k, sp, q, dor, F, arme ? vis : null, re); this.mains(dt, hx, hy, n1, T);
    this.ev = vers(this.ev ?? .5, this.elanT > 0 || this.perc ? 1.15 : q > .25 ? .22 + .34 * max(0, sin(this.nage + .9)) : .5 + .1 * sin(this.souf), 14, dt);
    // paupières : un clignement se ferme et se rouvre ; parfois deux de suite
    this.clin -= dt; if (this.clin < -.17) this.clin = Math.random() < .2 ? .09 : hasard(2, 6); const cl = this.clin < 0 ? abs(1 + this.clin / .085) : 1, po = dor || mal ? 0 : etire > .3 ? .05 : this.oisif > 16 ? .55 : las ? .72 : 1; this.paup = vers(this.paup, po, 16, dt); this.lid = min(cl, this.paup); this.oe = vers(this.oe, { rage: 1.22, oh: 1.5 }[this.humeur] || (al > .5 ? 1.1 : 1), 14, dt);
    const z = Monde.z, ca = z && z.pal.caust ? z.pal.caust * (1 - Jeu.encreMonde) : 0; this.reflet = ca * .15 * max(0, sin(this.x * .013 + this.t * 1.1) * sin(this.y * .017 - this.t * .9) + .25);
    const y = this.P(20, 0); if (!this.filYeux.length || dt > 0) { if (UI.page === 'yeux') for (let i = 0; i < this.filYeux.length; i += 2) this.filYeux[i] -= f * 430 * dt; this.filYeux.push(y[0], y[1]); if (this.filYeux.length > 52) this.filYeux.splice(0, 2); }
  }
  /* m1 : main arrière, tient la lame ; m2 : main avant, libre. Positions relatives au corps, pour ne jamais traîner derrière. */
  mains(dt, hx, hy, n1, T) {
    const k = this.k, A = this.an, fx = this.fx, nx = sin(A.b) * 9 * k, ny = cos(A.b) * 9 * k, g = this.geste, D = this.devant && !g; let a = [A.x - (D ? nx : 0), A.y + (D ? ny : 0)], b, v = 16;
    if (D) { b = [A.x + nx, A.y - ny]; v = 200; } else if (this.lancee) b = [A.x, A.y];
    else if (g && g.n === 'toupie') { b = [A.x, A.y]; a = [this.x - fx * 12 * k, this.y + 22 * k]; v = 60; }
    else if (g && g.n === 'affute') { const s = A.b + .55 * sin(g.t * 5.2), R = 52 * k * A.g; b = [A.x + cos(s) * R, A.y + sin(s) * R]; v = 40; if (T > .12 && T < .9 && abs(cos(g.t * 5.2)) > .5 && Math.random() < dt * 34) Fx.met({ x: b[0], y: b[1], vx: hasard(-70, 70), vy: hasard(-120, -20), g: 90, fr: 2, vie: hasard(.2, .5), s0: hasard(.1, .22), s1: .03, c: this.braise ? parmi([BRAISE, [1, .85, .5]]) : [.85, .95, 1], add: 1, l: this.braise ? 'l' : 's', etire: .003 }); }
    else if (g) { b = [A.x + nx, A.y - ny]; a = [A.x - nx, A.y + ny]; }
    else { // repos : la main berce l'eau ; nage : elle attrape, tire, revient ; pleine vitesse : le bras se range le long du corps
      const n = this.nage * .5, c = min(1, n1 * 1.5), r = doux(.85, 1.35, this.q), vx = -hy * fx, vy = hx * fx, sx = this.x + hx * 9 * k, sy = this.y + hy * 9 * k, X = lerp(this.x + fx * (22 + 5 * sin(this.souf)) * k, sx + (hx * cos(n) * 24 + vx * (15 + 13 * sin(n))) * k, c), Y = lerp(this.y + (17 + 3 * cos(this.souf * .8)) * k, sy + (hy * cos(n) * 24 + vy * (15 + 13 * sin(n))) * k, c); b = [lerp(X, sx - (hx * 34 - vx * 9) * k, r), lerp(Y, sy - (hy * 34 - vy * 9) * k, r)];
    }
    const e = 1 - exp(-v * dt), e1 = g ? 1 - exp(-20 * dt) : 1; this.m1[0] += (a[0] - this.x - this.m1[0]) * e1; this.m1[1] += (a[1] - this.y - this.m1[1]) * e1; this.m2[0] += (b[0] - this.x - this.m2[0]) * e; this.m2[1] += (b[1] - this.y - this.m2[1]) * e;
  }
  placeLame(dt, f, k, sp, q, dor, F, C, re) {
    const A = this.an, L = this.lancee; let mx, my, b, v = 13, g = 1;
    if (L) { const d = hypot(L.x - this.x, L.y - this.y) + 1; mx = this.x + (L.x - this.x) / d * 34 * k; my = this.y + (L.y - this.y) / d * 34 * k; b = A.b; v = 20; }
    else if (dor) { mx = this.x - f * 30 * k; my = this.y + 20 * k; b = -PI / 2 + .5 * f; }
    else if (this.souffle) { const s = min(1, this.souffle.t / this.souffle.d); mx = this.x + f * 6 * k; my = this.y + (6 - 10 * s) * k; b = A.b + (6 + 46 * s) * dt * f; v = 400; g = 1 + .4 * s; } // l'anneau tourne de plus en plus vite devant elle
    else if (this.brandit > 0) { mx = this.x + f * 8 * k; my = this.y - 58 * k; b = -PI / 2; v = 16; g = 1.15; }
    else if (this.geste) { const G0 = this.geste, t = G0.t / GESTES[G0.n]; v = 14; if (G0.n === 'toupie') { b = (f > 0 ? 2.72 : PI - 2.72) + rond2(clamp(t * 1.08)) * TAU * 2 * f; mx = this.x + f * 40 * k; my = this.y + (14 - sin(t * PI) * 12) * k; v = 26; if (t > .15 && t < .85 && Math.random() < dt * 40) { const R = 54 * k, e = hasard(-1.2, 1.2); Fx.met({ x: A.x + cos(A.b + e) * R, y: A.y + sin(A.b + e) * R, vie: .3, s0: .2, s1: .03, c: this.braise ? BRAISE : [.85, .95, 1], add: 1, l: this.braise ? 'l' : 's' }); } } else if (G0.n === 'affute') { mx = this.x + f * 15 * k; my = this.y + 33 * k; b = -PI / 2 + .12 * f; } else { mx = this.x - f * 4 * k; my = this.y - 50 * k; b = -PI / 2 - .1 * f; } }
    else if (F) { const av = F.t < F.pre, ar = F.t > F.pre + F.act ? (F.t - F.pre - F.act) / F.post : 0, R = lerp(64, 30, ar) * k; b = F.b; mx = this.x + cos(b) * R; my = this.y + sin(b) * R; v = av ? 70 : ar > 0 ? 20 : 400; g = ar > .5 ? 1.1 : F.m > 1 ? 1.5 : 1.36; }
    else if (this.perc) { b = this.perc.a; mx = this.x + cos(b) * 52 * k; my = this.y + sin(b) * 52 * k; v = 90; g = 1.25; }
    else if (C !== null) { const tr = this.pret ? 2.6 : 1; b = C + PI - .7 * f; mx = this.x - cos(C) * 34 * k + hasard(-tr, tr); my = this.y - sin(C) * 30 * k + hasard(-tr, tr); v = 22; g = 1.1 + .1 * min(1, this.chg * 2); }
    else { const tb = f > 0 ? 2.72 : PI - 2.72; b = tb + clamp(ecartAngle(tb, atan2(-this.vy, -this.vx)), -.8, .8) * doux(.15, 1, q) + sin(this.souf) * .05 + sin(this.nage) * .07 * min(1, q) * f; mx = this.x + (-this.fx * 13 - this.vx * .012) * k; my = this.y + (1 - this.vy * .012) * k + re; }
    const e = v > 300 ? 1 : 1 - exp(-v * dt); A.x += (mx - A.x) * e; A.y += (my - A.y) * e; A.b += ecartAngle(A.b, b) * e; A.g = vers(A.g, g * this.taille, F ? 60 : 18, dt); if (hypot(A.x - this.x, A.y - this.y) > 120 * k) { A.x = mx; A.y = my; }
    this.devant = !!(F || this.souffle || this.perc || C !== null || this.brandit > 0 || (this.geste && this.geste.n !== 'etire'));
  }

  /* ---------------------------------------------------------------- dessin */
  bras(sx, sy, hx, hy, pli, n, k) {
    const l1 = 21 * k, l2 = 25 * k, d = clamp(hypot(hx - sx, hy - sy), 4, l1 + l2 - .5), a = atan2(hy - sy, hx - sx), w = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * pli, ex = sx + cos(a + w) * l1, ey = sy + sin(a + w) * l1, b = atan2(hy - ey, hx - ex);
    G.bande('he_bras_' + n, [sx, sy, ex + cos(a + w) * 3, ey + sin(a + w) * 3], 11 * k); G.spr('he_gant_' + n, ex - cos(b) * 3 * k, ey - sin(b) * 3 * k, .25 * k, .25 * k * (this.face > 0 ? 1 : -1), b, .14, .57);
  }
  lame(n, x, y, b, g = 1) { const s = .345 * this.k * g; G.spr('he_lame_' + n, x, y, s, s, b, .558, .5); }
  peint(n, al) {
    const k = this.k, X = this.sx, fx = this.fx, f = X < 0 ? -1 : 1, A = this.an, L = this.lancee, le = 1 / sqrt(this.et), hx = cos(this.a), hy = sin(this.a), sx = this.ox + hx * 9 * k, sy = this.oy + hy * 9 * k, so = sin(this.souf), w = this.nage; G.alpha(al);
    for (const a of this.ant) G.bande('he_antenne_' + n, a.P, 4.4 * k); const bat = (l, d) => t => l * k * (1 + .1 * sin(w * .5 - t * 4 + d) * t); G.bande('he_voile_' + n, this.voiles[1].P, bat(36, 1.7), f > 0); G.bande('he_voile_' + n, this.voiles[0].P, bat(43, 0), f < 0);
    if (!this.devant && !L) this.lame(n, A.x, A.y, A.b, A.g); this.bras(sx - fx * 4 * k, sy - so * .6 * k, this.x + this.m1[0], this.y + this.m1[1], f, n, k);
    const C = this.corps.P, m = 10, d = atan2(C[m + 1] - C[m - 1], C[m] - C[m - 2]); for (const e of [-1, 1, 0]) G.spr('he_queue_' + n, C[m] - cos(d) * 6 * k, C[m + 1] - sin(d) * 6 * k, .27 * k * (e ? .92 : 1), .27 * k * (e ? .92 : 1.06), d - PI / 2 + e * this.ev, .5, .03);
    for (let i = 0; i < 4; i++) { const u = 2.1 + i * .66, j = floor(u), t = u - j, px = lerp(C[j * 2], C[j * 2 + 2], t), py = lerp(C[j * 2 + 1], C[j * 2 + 3], t), b = atan2(C[j * 2 + 3] - C[j * 2 + 1], C[j * 2 + 2] - C[j * 2]), o = b - f * (.85 + (.16 + .5 * min(1, this.q)) * sin(w * 1.5 - i * 1.15)), r = (9.5 - i * 1.3) * k; G.spr('he_queue_' + n, px + sin(b) * f * r * .7, py - cos(b) * f * r * .7, (.1 - i * .006) * k, (.115 - i * .008) * k, o - PI / 2, .5, .03); } // petites rames du ventre, l'une après l'autre
    const avant = () => this.bras(sx + fx * 5 * k, sy + (1 - so * .8) * k, this.x + this.m2[0], this.y + this.m2[1], f, n, k), leve = this.geste && this.geste.n === 'etire'; if (leve) avant();
    G.bande('he_corps_' + n, C, t => 40 * k * le * (1 + .055 * so * doux(.55, .1, t)), f < 0); G.bande('he_voile_' + n, this.voiles[2].P, bat(25, 3), f < 0);
    this.meches.forEach((q, i) => G.bande('he_flamme_' + n, q.P, (this.feu > 0 ? 46 : 31) * k * (1 + .07 * sin(this.mp * 3 + i * 2)))); const b = this.P(0, 0); G.spr('he_tete_' + n, b[0], b[1], .275 * k * X, .275 * k, this.rotT, .37, .68);
    if (this.devant && !L) this.lame(n, A.x, A.y, A.b, A.g); if (!leve) avant(); G.spr('he_epaule_' + n, sx + fx * 3 * k, sy + (1 - so * 1.3) * k, .235 * k * X, .235 * k, this.rotT * .8 - so * .03 * f, .5, .55);
  }
  yeux(c, al, g = 1) {
    const k = this.k, Y = YEUX.get().f, l = this.lid ?? 1, clos = l < .2, joie = this.humeur === 'joie' && !clos, X = this.sx, de = 1 - abs(this.fx), rx = this.regard[0] * 1.5, ry = this.regard[1] * 1.4, pe = this.humeur === 'rage' ? .13 * sign(X) : 0; G.teinte(c[0], c[1], c[2], al);
    if (Y.un && !joie) { const p = this.P(21 + rx, -.4 + ry); G.spr(Y.n, p[0], p[1], .23 * k * X * g, .23 * k * (clos ? .16 : l * this.oe) * g, this.rotT + pe); return; }
    for (const [x, s, m] of [[16.5, .24, 1], [27.2, .16 + .06 * de, -1]]) { const p = this.P(x + rx, -.5 + ry), e = s * k * (clos || joie ? 1 : Y.e) * g; G.spr(clos ? 'he_oeil_clos' : joie ? 'he_oeil_joie' : Y.n, p[0], p[1], e * X * m, e * (clos || joie ? 1 : l * this.oe), this.rotT + pe * m); }
  }
  dessineTout() {
    if (!this.P) return; G.teinte(.05, .1, .2, .26); G.spr('fx_halo', this.x, this.y, 2.5 * this.k); G.reset();
    const al = this.inv > 0 && !this.mort && this.inv < 1.25 && this.esq < -.2 && !this.perc && !this.zip && this.feu < EMBRASE - 1 && !this.souffle && !(this.brandit > 0) && sin(this.inv * 34) > .35 ? .45 : 1, m = this.braise ? this.mue : 0; G.etat({ eclat: max(this.eclat, this.reflet), brume: .045 });
    if (m < 1) this.peint('cendre', al); if (m > 0) { G.etat({ wash: 1 - m }); this.peint('feu', al); G.etat({ wash: 0 }); } G.alpha(1); if (this.lancee) this.lame('feu', this.lancee.x, this.lancee.y, this.tourne, 1.1 * this.taille);
    G.etat({ eclat: 0, brume: 0 }); const y = YEUX.get().c; this.yeux(y ? mix3(y, [1, 1, 1], .35) : m > .5 ? [1, .95, .7] : [.88, .97, 1], 1); G.reset(); this.trainees(false);
  }
  trainees(lueur) {
    for (const T of this.traces) {
      const ec = T.a1 - T.a0, fin = doux(T.vie - .17, T.vie, T.t), deb = max(max(0, abs(ec) - 4.2), abs(ec) * .6 * fin) * sign(ec), N = max(6, min(30, abs(ec - deb) / .12 | 0)), P = [], R = T.r * (1 + fin * .05), c = T.c, inv = T.s < 0, l = t => R * .64 * (1 - fin * .45) * min(1, abs(ec)) * (.03 + .97 * (t < .62 ? sin(t / .62 * PI / 2) ** 1.2 : cos((t - .62) / .38 * PI / 2))); for (let i = 0; i <= N; i++) { const a = T.a0 + deb + (ec - deb) * i / N, q = R - l(i / N) / 2; P.push(T.x + cos(a) * q, T.y + sin(a) * q); }
      const bande = (n, a, b, d, al) => { G.teinte(a, b, d, al); G.etat({ add: 1 }); G.bande(n, P, l, inv); };
      if (!lueur) { G.teinte(c[0], c[1] * .8, c[2] * .8, .95 * (1 - fin * .6)); G.etat({ wash: fin * .9 }); G.bande('fx_lame', P, l, inv); } else if (this.braise) { bande('fx_lame', c[0], c[1], c[2], .55 * (1 - fin)); bande('fx_fil', 1, .93, .7, .95 * (1 - fin)); } else { bande('fx_fil', .9, .97, 1, 1 - fin); bande('fx_fil', .8, .93, 1, .7 * (1 - fin)); }
      G.reset();
    }
  }
  lumiere() { if (!this.braise) { G.halo(this.x, this.y, 240, [.5, .58, .72], .4); return; } const p = this.lancee || this, S = this.souffle, g = (this.feu > 0 ? 1.4 + .06 * sin(this.t * 9) : 1) * (S ? 1 - .45 * min(1, S.t / S.d) : 1); G.halo(p.x, p.y, 480 * g, [1, .74, .5], .72); G.halo(this.x, this.y, 220 * g, [1, .86, .7], .7); }
  lueursTout() {
    if (!this.P) return; const k = this.k, L = this.lancee, m = this.braise ? this.mue : 0, n = this.braise ? 'feu' : 'cendre', o1 = this.braise ? [1, .42, .2] : [.4, .65, .9];
    for (const o of this.ombres) { G.teinte(o1[0], o1[1], o1[2], (1 - o.t / .28) * .5); G.etat({ add: 1 }); G.spr('he_corps_' + n, o.x, o.y, .3 * k, .3 * k, o.a + PI / 2, .5, .2); G.spr('he_tete_' + n, o.x + cos(o.a) * 21 * k, o.y + sin(o.a) * 21 * k, .275 * k * o.f, .275 * k, o.rot, .37, .68); this.lame(n, o.ax, o.ay, o.b); } G.reset(); this.trainees(true);
    if (this.dort < .4) {
      const Y = YEUX.get(), p = this.P(20, 0), so = Y.e === 1, c = Y.c || (m > .5 ? [1, .6, .25] : [.4, .7, 1]), l = this.lid ?? 1, N = this.filYeux; if (!so) G.halo(p[0], p[1], 26 * k, c, (m > .5 ? .5 : Y.c ? .42 : .3) * (.3 + .7 * l)); this.yeux(Y.c || (m > .5 ? [1, .8, .45] : [.6, .85, 1]), so ? .3 : .8); G.reset();
      if (Y.e === 2 && N.length > 6) { const s = UI.page === 'yeux' ? 1 : doux(90, 420, hypot(this.vx, this.vy)); if (s > .02) for (const [h, w] of [[40, 1], [22, .7]]) for (let i = 0; i < N.length - 2; i += 2) { const L = N.length - 2, m = j => { const u = 1 - j / L; return N[j + 1] - k * (h * sqrt(u) + 5 * u * sin(this.t * 7 - u * 9 + h)); }, t = i / L, y0 = m(i), y1 = m(i + 2), dx = N[i + 2] - N[i], dy = y1 - y0, d = hypot(dx, dy); if (d < 1) continue; G.teinte(c[0], c[1], c[2], (.25 + .75 * t) * min(1, t * 2.2) * (1 - .65 * t ** 5) * s); G.etat({ add: 1 }); G.spr('fx_halo', (N[i] + N[i + 2]) / 2, (y0 + y1) / 2, (d * 3.2 + 14) / 128, (9 + 17 * t) * w * k / 128, atan2(dy, dx)); } G.reset(); }
    } if (m < .05) return;
    const v = 1 + .08 * sin(this.t * 7) + .05 * sin(this.t * 13.3), g = this.feu > 0 ? 1.5 : 1, a = L || this.an, ch = this.pret ? 1 : clamp(this.chg * 2.6); G.teinte(1, .42, .16, .26 * m); G.etat({ add: 1 }); for (const q of this.meches) G.bande('he_flamme_feu', q.P, (this.feu > 0 ? 50 : 31) * k); G.reset();
    G.halo(a.x, a.y, 210 * k * v * g, BRAISE, .13 * m); G.halo(a.x, a.y, (46 + 40 * ch) * k * v * g, BRAISE, (.34 + .4 * ch) * m); G.teinte(1, .55, .22, (.2 + .5 * ch + (this.feu > 0 ? .22 : 0)) * m); G.etat({ add: 1 });
    if (L) { this.lame('feu', L.x, L.y, this.tourne, 1.12 * this.taille); if (L.tr.length > 4) { G.teinte(1, .55, .24, .75); G.etat({ add: 1 }); G.bande('fx_trait_0', L.tr, t => 14 + 84 * t); } } else this.lame('feu', a.x, a.y, a.b, a.g);
    G.reset(); if (this.riposte > 0) G.halo(this.x, this.y, 120 * k, [.4, .75, 1], .3 + .15 * sin(this.t * 20));
    const S = this.souffle; if (S) { const s = min(1, S.t / S.d); for (let i = 0; i < 3; i++) { const u = (s * 1.5 + i / 3) % 1; G.teinte(1, .5 + .3 * u, .22 + .2 * u, s * u * .9); G.etat({ add: 1 }); G.spr('fx_onde', this.x, this.y, lerp(2.9, .25, u * u), lerp(2.9, .25, u * u), this.t * 2 + i * 2); } G.reset(); G.halo(this.x, this.y, (60 + 130 * s) * k, BRAISE, .5 * s); G.halo(this.x, this.y, (14 + 46 * s * s) * k, [1, .95, .8], s); }
    else if (this.feu > 0) { const f = min(1, this.feu / .8), o = doux(EMBRASE, EMBRASE - .6, this.feu); G.halo(this.x, this.y, (330 + 22 * sin(this.t * 5.3)) * k, [1, .34, .12], .17 * f); G.teinte(1, .5, .2, .34 * f); G.etat({ add: 1 }); G.bande('he_corps_feu', this.corps.P, 44 * k, this.sx < 0); for (const w of this.voiles) G.bande('he_flamme_feu', w.P, (34 + 6 * sin(this.t * 8 + w.n)) * k * (.5 + .5 * o)); G.reset(); }
  }
}
