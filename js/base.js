'use strict';
/* Outils communs : maths, hasard, bruit, entrées clavier / souris / manette. */
const TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, hypot, atan2, sqrt, PI, exp, sign, round } = Math;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const doux = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const vers = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
const ecartAngle = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const versAngle = (a, b, k, dt) => a + ecartAngle(a, b) * (1 - exp(-k * dt));
const rond = t => 1 - (1 - t) ** 3, rond2 = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const rebond = t => { const c = 2.2; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const hasard = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const parmi = t => t[floor(Math.random() * t.length)];
function graine(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const _h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function bruit2(x, y) { const i = floor(x), j = floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(_h(i, j), _h(i + 1, j), u), lerp(_h(i, j + 1), _h(i + 1, j + 1), u), v); }
const fbm = (x, y) => (bruit2(x, y) * .55 + bruit2(x * 2.1 + 9, y * 2.1 + 4) * .3 + bruit2(x * 4.3 + 2, y * 4.3 + 7) * .15);
const hex = c => [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const $ = s => document.querySelector(s);

/* ------------------------------------------------------------------ entrées */
const Touche = {
  carte: {
    gauche: ['ArrowLeft', 'KeyA'], droite: ['ArrowRight', 'KeyD'], haut: ['ArrowUp', 'KeyW'], bas: ['ArrowDown', 'KeyS'],
    frappe: ['KeyJ', 'KeyX', 'm0'], elan: ['Space', 'KeyK', 'ShiftLeft', 'ShiftRight'], lance: ['KeyL', 'KeyC'], embrase: ['KeyF', 'KeyR'], parle: ['KeyE', 'Enter'], carnet: ['Tab', 'KeyI'], pause: ['Escape', 'KeyP'],
  },
  bas: new Set(), tampon: {}, souris: { x: 0, y: 0, active: 0 }, axe: [0, 0], source: 'clavier', noms: {}, manetteAvant: {},
  init() {
    addEventListener('keydown', e => {
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.repeat) return; if (/^Key/.test(e.code) && /^[a-z]$/i.test(e.key)) this.noms[e.code] = e.key.toUpperCase(); this.source = 'clavier'; if (this.carte.frappe.includes(e.code) || this.carte.lance.includes(e.code)) this.souris.active = 0; this.bas.add(e.code);
      for (const a in this.carte) if (this.carte[a].includes(e.code)) this.tampon[a] = .2;
      UI.touche(e.code, e);
    });
    addEventListener('keyup', e => this.bas.delete(e.code));
    addEventListener('blur', () => { this.bas.clear(); if (typeof Jeu !== 'undefined') Jeu.perdFocus(); });
    addEventListener('mousemove', e => { this.souris.x = e.clientX; this.souris.y = e.clientY; });
    const toile = $('#toile');
    addEventListener('mousedown', e => { if (e.target.closest('button,a')) return; this.source = 'clavier'; this.souris.active = 1; if (e.button === 0) { this.bas.add('m0'); this.tampon.frappe = .2; if (UI.clic()) this.tampon.frappe = 0; } if (e.button === 1) { e.preventDefault(); this.tampon.embrase = .2; } if (e.button === 2) this.tampon.lance = .2; });
    addEventListener('mouseup', e => { if (e.button === 0) this.bas.delete('m0'); });
    addEventListener('contextmenu', e => e.preventDefault());
    if (/^fr(-FR|-BE)?$/i.test(navigator.language)) Object.assign(this.noms, { KeyW: 'Z', KeyA: 'Q' }); if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyJ', 'KeyK', 'KeyL', 'KeyE', 'KeyF', 'KeyX', 'KeyC', 'KeyI', 'KeyR', 'KeyP']) if (m.get(c)) this.noms[c] = m.get(c).toUpperCase(); }).catch(() => { });
  },
  tient(a) { for (const c of this.carte[a]) if (this.bas.has(c)) return true; return this.manette && this.manette[a]; },
  presse(a) { if (this.tampon[a] > 0) { this.tampon[a] = 0; return true; } return false; },
  code: c => ({ Space: T('espace'), ShiftLeft: T('maj'), Enter: T('entree'), Escape: T('echap'), Tab: 'Tab' })[c] || Touche.noms[c] || c.replace('Key', ''),
  nom(a) {
    if (this.source === 'manette') return { frappe: 'X', elan: 'A', lance: 'B', embrase: 'LB', parle: 'Y', carnet: 'Select', pause: 'Start' }[a] || 'Stick';
    if (a === 'bouge') return ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(c => this.noms[c] || c[3]).join(' ');
    const n = this.code(this.carte[a][0]); return a === 'frappe' ? n + ' · ' + T('clic') : a === 'lance' ? n + ' · ' + T('clicD') : n;
  },
  maj(dt) {
    for (const a in this.tampon) this.tampon[a] -= dt;
    let x = (this.tient('droite') ? 1 : 0) - (this.tient('gauche') ? 1 : 0), y = (this.tient('bas') ? 1 : 0) - (this.tient('haut') ? 1 : 0);
    const g = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected && p.mapping === 'standard') : null; this.manette = null;
    if (g) {
      const B = i => g.buttons[i] && g.buttons[i].pressed, e = { elan: B(0) || B(5), lance: B(1) || B(7), frappe: B(2), embrase: B(4), parle: B(3), carnet: B(8), pause: B(9), haut: B(12), bas: B(13), gauche: B(14), droite: B(15) };
      let gx = g.axes[0], gy = g.axes[1]; if (hypot(gx, gy) < .22) gx = gy = 0; if (B(14)) gx = -1; if (B(15)) gx = 1; if (B(12)) gy = -1; if (B(13)) gy = 1;
      const dir = { haut: gy < -.6, bas: gy > .6, gauche: gx < -.6, droite: gx > .6 };
      for (const a in e) { if (e[a] && !this.manetteAvant[a]) { this.tampon[a] = .2; this.source = 'manette'; this.souris.active = 0; } }
      for (const a in dir) if (dir[a] && !this.manetteAvant['d' + a]) UI.touche({ haut: 'ArrowUp', bas: 'ArrowDown', gauche: 'ArrowLeft', droite: 'ArrowRight' }[a]);
      if (e.elan && !this.manetteAvant.elan) UI.touche('Enter'); if (e.lance && !this.manetteAvant.lance) UI.touche('Escape', null, true); if (e.pause && !this.manetteAvant.pause) UI.touche('Escape'); if (e.carnet && !this.manetteAvant.carnet) UI.touche('Tab');
      this.manetteAvant = { ...e, dhaut: dir.haut, dbas: dir.bas, dgauche: dir.gauche, ddroite: dir.droite }; this.manette = { frappe: e.frappe }; if (gx || gy) { x = gx; y = gy; this.source = 'manette'; }
    }
    const l = hypot(x, y); if (l > 1) { x /= l; y /= l; } this.axe = [x, y];
  },
};
